-- ============================================================================
-- MIGRATION 0001: SCHEMA PRINCIPAL DA PLATAFORMA DE TRILHAS POR KITS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enum de perfil de acesso
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE public.user_role AS ENUM ('aluno', 'admin');
  END IF;
END
$$;

-- Helper genérico para updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- 1. PROFILES (compatível tanto com banco limpo quanto com projeto Supabase que já possua public.profiles)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  avatar_url text,
  role public.user_role NOT NULL DEFAULT 'aluno',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS full_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS role public.user_role NOT NULL DEFAULT 'aluno',
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'profiles'
      AND column_name = 'name'
  ) THEN
    EXECUTE 'UPDATE public.profiles SET full_name = COALESCE(NULLIF(trim(name), ''''), full_name) WHERE full_name = ''''';
  END IF;
END
$$;

-- 2. KITS
CREATE TABLE IF NOT EXISTS public.kits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  badge_label text NOT NULL DEFAULT 'Kit',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. TRAILS (Trilhas)
CREATE TABLE IF NOT EXISTS public.trails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  thumbnail_url text,
  order_index integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. KIT_TRAILS (Relação N:N entre Kits e Trilhas)
CREATE TABLE IF NOT EXISTS public.kit_trails (
  kit_id uuid NOT NULL REFERENCES public.kits(id) ON DELETE CASCADE,
  trail_id uuid NOT NULL REFERENCES public.trails(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kit_id, trail_id)
);

-- 5. MODULES (Módulos de uma Trilha)
CREATE TABLE IF NOT EXISTS public.modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trail_id uuid NOT NULL REFERENCES public.trails(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 6. LESSONS (Aulas em vídeo do YouTube não listadas)
CREATE TABLE IF NOT EXISTS public.lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  youtube_id text NOT NULL CHECK (char_length(trim(youtube_id)) >= 5),
  order_index integer NOT NULL DEFAULT 0,
  duration_seconds integer NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 7. ACTIVATION_CODES (Códigos de uso único vinculados a um Kit)
CREATE TABLE IF NOT EXISTS public.activation_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code = upper(trim(code)) AND char_length(code) >= 4),
  kit_id uuid NOT NULL REFERENCES public.kits(id) ON DELETE CASCADE,
  is_active boolean NOT NULL DEFAULT true,
  expires_at timestamptz,
  redeemed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  redeemed_at timestamptz,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT activation_codes_redemption_consistency
    CHECK ((redeemed_by IS NULL) = (redeemed_at IS NULL))
);

-- 8. USER_KITS (Kits adquiridos/concedidos a cada usuário)
CREATE TABLE IF NOT EXISTS public.user_kits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kit_id uuid NOT NULL REFERENCES public.kits(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'code' CHECK (source IN ('code', 'admin', 'seed')),
  activation_code_id uuid UNIQUE REFERENCES public.activation_codes(id) ON DELETE SET NULL,
  granted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  granted_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, kit_id)
);

-- 9. LESSON_PROGRESS (Progresso individual por aula)
CREATE TABLE IF NOT EXISTS public.lesson_progress (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  completed boolean NOT NULL DEFAULT true,
  completed_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);

-- 10. GAME_SCORES (Pontuação do minijogo de ordenação)
CREATE TABLE IF NOT EXISTS public.game_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  challenge_slug text NOT NULL DEFAULT 'instalacao-padrao',
  score integer NOT NULL CHECK (score >= 0 AND score <= 10000),
  time_seconds integer NOT NULL CHECK (time_seconds >= 0),
  moves_count integer NOT NULL CHECK (moves_count >= 0),
  accuracy_pct integer NOT NULL DEFAULT 100 CHECK (accuracy_pct >= 0 AND accuracy_pct <= 100),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- ÍNDICES DE PERFORMANCE PARA RLS E CONSULTAS FREQUENTES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_kit_trails_trail_id ON public.kit_trails(trail_id);
CREATE INDEX IF NOT EXISTS idx_kit_trails_kit_id ON public.kit_trails(kit_id);
CREATE INDEX IF NOT EXISTS idx_modules_trail_order ON public.modules(trail_id, order_index);
CREATE INDEX IF NOT EXISTS idx_lessons_module_order ON public.lessons(module_id, order_index);
CREATE INDEX IF NOT EXISTS idx_user_kits_user_id ON public.user_kits(user_id);
CREATE INDEX IF NOT EXISTS idx_user_kits_kit_id ON public.user_kits(kit_id);
CREATE INDEX IF NOT EXISTS idx_activation_codes_code ON public.activation_codes(code);
CREATE INDEX IF NOT EXISTS idx_activation_codes_kit_id ON public.activation_codes(kit_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_user_id ON public.lesson_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_game_scores_user_score ON public.game_scores(user_id, score DESC);
CREATE INDEX IF NOT EXISTS idx_game_scores_challenge_score ON public.game_scores(challenge_slug, score DESC);

-- ============================================================================
-- TRIGGERS DE UPDATED_AT E CRIAÇÃO AUTOMÁTICA DE PROFILE
-- ============================================================================
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_kits_updated_at ON public.kits;
CREATE TRIGGER trg_kits_updated_at
  BEFORE UPDATE ON public.kits
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_trails_updated_at ON public.trails;
CREATE TRIGGER trg_trails_updated_at
  BEFORE UPDATE ON public.trails
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_modules_updated_at ON public.modules;
CREATE TRIGGER trg_modules_updated_at
  BEFORE UPDATE ON public.modules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_lessons_updated_at ON public.lessons;
CREATE TRIGGER trg_lessons_updated_at
  BEFORE UPDATE ON public.lessons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_lesson_progress_updated_at ON public.lesson_progress;
CREATE TRIGGER trg_lesson_progress_updated_at
  BEFORE UPDATE ON public.lesson_progress
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Cria automaticamente o registro em public.profiles sempre que um usuário se cadastra
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
      split_part(COALESCE(NEW.email, 'Aluno'), '@', 1)
    ),
    'aluno'
  )
  ON CONFLICT (id) DO UPDATE
    SET full_name = CASE
      WHEN COALESCE(trim(public.profiles.full_name), '') = '' THEN EXCLUDED.full_name
      ELSE public.profiles.full_name
    END;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
