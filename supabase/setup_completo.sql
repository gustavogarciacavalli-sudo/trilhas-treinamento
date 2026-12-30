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
-- ============================================================================
-- MIGRATION 0002: FUNÇÕES ATÔMICAS DE SEGURANÇA E ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- 1. FUNÇÕES AUXILIARES SECURITY DEFINER (evitam recursão de RLS)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.user_has_trail_access(p_trail_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.user_kits uk
      INNER JOIN public.kits k ON k.id = uk.kit_id AND k.is_active = true
      INNER JOIN public.kit_trails kt ON kt.kit_id = k.id
      WHERE uk.user_id = auth.uid()
        AND kt.trail_id = p_trail_id
    );
$$;

CREATE OR REPLACE FUNCTION public.user_has_lesson_access(p_lesson_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.lessons l
      INNER JOIN public.modules m ON m.id = l.module_id
      INNER JOIN public.trails t ON t.id = m.trail_id AND t.is_published = true
      INNER JOIN public.kit_trails kt ON kt.trail_id = t.id
      INNER JOIN public.kits k ON k.id = kt.kit_id AND k.is_active = true
      INNER JOIN public.user_kits uk ON uk.kit_id = k.id
      WHERE l.id = p_lesson_id
        AND l.is_published = true
        AND uk.user_id = auth.uid()
    );
$$;

-- 2. PROTEÇÃO EM DUPLA CAMADA CONTRA ESCALAÇÃO DE ROLE EM PROFILES
CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF auth.role() = 'authenticated' AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Operação negada: você não tem permissão para alterar o perfil de acesso.'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_role ON public.profiles;
CREATE TRIGGER trg_protect_profile_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_role();

-- 3. FUNÇÃO ATÔMICA DE RESGATE DE CÓDIGO DE USO ÚNICO
CREATE OR REPLACE FUNCTION public.redeem_activation_code(p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_clean_code text;
  v_code_row public.activation_codes%ROWTYPE;
  v_kit_row public.kits%ROWTYPE;
  v_updated_rows integer := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Sessão expirada. Faça login novamente para resgatar seu código.'
      USING ERRCODE = '28000';
  END IF;

  v_clean_code := upper(regexp_replace(trim(coalesce(p_code, '')), '\s+', '', 'g'));

  IF char_length(v_clean_code) < 4 THEN
    RAISE EXCEPTION 'Informe um código de ativação válido.'
      USING ERRCODE = '22023';
  END IF;

  -- Lock pessimista na linha do código: impede uso simultâneo / race condition
  SELECT ac.*
    INTO v_code_row
    FROM public.activation_codes ac
   WHERE ac.code = v_clean_code
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Código de ativação inválido ou não encontrado.'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_code_row.redeemed_by IS NOT NULL OR v_code_row.redeemed_at IS NOT NULL THEN
    RAISE EXCEPTION 'Este código de ativação já foi utilizado.'
      USING ERRCODE = '23505';
  END IF;

  IF NOT v_code_row.is_active THEN
    RAISE EXCEPTION 'Este código de ativação foi desativado.'
      USING ERRCODE = '22023';
  END IF;

  IF v_code_row.expires_at IS NOT NULL AND v_code_row.expires_at <= now() THEN
    RAISE EXCEPTION 'Este código de ativação está expirado.'
      USING ERRCODE = '22023';
  END IF;

  SELECT k.*
    INTO v_kit_row
    FROM public.kits k
   WHERE k.id = v_code_row.kit_id
     AND k.is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'O kit associado a este código não está disponível no momento.'
      USING ERRCODE = 'P0002';
  END IF;

  IF EXISTS (
    SELECT 1
      FROM public.user_kits uk
     WHERE uk.user_id = v_user_id
       AND uk.kit_id = v_kit_row.id
  ) THEN
    RAISE EXCEPTION 'Você já possui o % ativo na sua conta.', v_kit_row.name
      USING ERRCODE = '23505';
  END IF;

  UPDATE public.activation_codes
     SET redeemed_by = v_user_id,
         redeemed_at = now()
   WHERE id = v_code_row.id
     AND redeemed_by IS NULL;

  GET DIAGNOSTICS v_updated_rows = ROW_COUNT;
  IF v_updated_rows <> 1 THEN
    RAISE EXCEPTION 'Este código de ativação já foi utilizado.'
      USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.user_kits (user_id, kit_id, source, activation_code_id)
  VALUES (v_user_id, v_kit_row.id, 'code', v_code_row.id);

  RETURN jsonb_build_object(
    'success', true,
    'kit_id', v_kit_row.id,
    'kit_slug', v_kit_row.slug,
    'kit_name', v_kit_row.name
  );
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_activation_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_activation_code(text) TO authenticated, service_role;

-- ============================================================================
-- 4. ATIVAÇÃO DE RLS EM 100% DAS TABELAS
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kit_trails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_kits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activation_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_scores ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 5. POLÍTICAS DE RLS POR TABELA
-- ============================================================================

-- PROFILES
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role = 'aluno');

DROP POLICY IF EXISTS "profiles_admin_all" ON public.profiles;
CREATE POLICY "profiles_admin_all"
  ON public.profiles
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- KITS (usuários autenticados veem kits ativos para saber qual kit libera cada trilha)
DROP POLICY IF EXISTS "kits_select_authenticated" ON public.kits;
CREATE POLICY "kits_select_authenticated"
  ON public.kits
  FOR SELECT
  TO authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "kits_admin_write" ON public.kits;
CREATE POLICY "kits_admin_write"
  ON public.kits
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- TRAILS (trilhas não adquiridas aparecem com título e descrição e cadeado, sem expor aulas)
DROP POLICY IF EXISTS "trails_select_authenticated" ON public.trails;
CREATE POLICY "trails_select_authenticated"
  ON public.trails
  FOR SELECT
  TO authenticated
  USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "trails_admin_write" ON public.trails;
CREATE POLICY "trails_admin_write"
  ON public.trails
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- KIT_TRAILS
DROP POLICY IF EXISTS "kit_trails_select_authenticated" ON public.kit_trails;
CREATE POLICY "kit_trails_select_authenticated"
  ON public.kit_trails
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "kit_trails_admin_write" ON public.kit_trails;
CREATE POLICY "kit_trails_admin_write"
  ON public.kit_trails
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- MODULES (somente quem tem kit que libera a trilha ou admin)
DROP POLICY IF EXISTS "modules_select_authorized" ON public.modules;
CREATE POLICY "modules_select_authorized"
  ON public.modules
  FOR SELECT
  TO authenticated
  USING (public.user_has_trail_access(trail_id));

DROP POLICY IF EXISTS "modules_admin_write" ON public.modules;
CREATE POLICY "modules_admin_write"
  ON public.modules
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- LESSONS (protege youtube_id e todos os dados da aula diretamente no banco)
DROP POLICY IF EXISTS "lessons_select_authorized" ON public.lessons;
CREATE POLICY "lessons_select_authorized"
  ON public.lessons
  FOR SELECT
  TO authenticated
  USING (public.user_has_lesson_access(id));

DROP POLICY IF EXISTS "lessons_admin_write" ON public.lessons;
CREATE POLICY "lessons_admin_write"
  ON public.lessons
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- USER_KITS (usuário NUNCA insere/edita/remove diretamente; apenas lê os seus ou via RPC/Admin)
DROP POLICY IF EXISTS "user_kits_select_own_or_admin" ON public.user_kits;
CREATE POLICY "user_kits_select_own_or_admin"
  ON public.user_kits
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "user_kits_admin_write" ON public.user_kits;
CREATE POLICY "user_kits_admin_write"
  ON public.user_kits
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ACTIVATION_CODES (somente admin pode listar/criar/editar; alunos usam apenas a RPC atômica)
DROP POLICY IF EXISTS "activation_codes_admin_only" ON public.activation_codes;
CREATE POLICY "activation_codes_admin_only"
  ON public.activation_codes
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- LESSON_PROGRESS (usuário só lê/grava o próprio progresso E apenas de aulas às quais tem acesso)
DROP POLICY IF EXISTS "lesson_progress_select_own_or_admin" ON public.lesson_progress;
CREATE POLICY "lesson_progress_select_own_or_admin"
  ON public.lesson_progress
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "lesson_progress_insert_own_authorized" ON public.lesson_progress;
CREATE POLICY "lesson_progress_insert_own_authorized"
  ON public.lesson_progress
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND public.user_has_lesson_access(lesson_id)
  );

DROP POLICY IF EXISTS "lesson_progress_update_own_authorized" ON public.lesson_progress;
CREATE POLICY "lesson_progress_update_own_authorized"
  ON public.lesson_progress
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    AND public.user_has_lesson_access(lesson_id)
  );

DROP POLICY IF EXISTS "lesson_progress_delete_own_or_admin" ON public.lesson_progress;
CREATE POLICY "lesson_progress_delete_own_or_admin"
  ON public.lesson_progress
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

-- GAME_SCORES (histórico imutável de pontuações do minijogo)
DROP POLICY IF EXISTS "game_scores_select_authenticated" ON public.game_scores;
CREATE POLICY "game_scores_select_authenticated"
  ON public.game_scores
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "game_scores_insert_own" ON public.game_scores;
CREATE POLICY "game_scores_insert_own"
  ON public.game_scores
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "game_scores_delete_admin" ON public.game_scores;
CREATE POLICY "game_scores_delete_admin"
  ON public.game_scores
  FOR DELETE
  TO authenticated
  USING (public.is_admin());
-- ============================================================================
-- MIGRATION 0003: RANKING SEGURO (SEM EXPOR DADOS PRIVADOS DE OUTROS USUÁRIOS)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_leaderboard(p_limit integer DEFAULT 50)
RETURNS TABLE (
  rank_position bigint,
  user_id uuid,
  display_name text,
  best_game_score integer,
  completed_lessons bigint,
  total_points bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH best_scores AS (
    SELECT
      gs.user_id,
      MAX(gs.score)::integer AS best_score
    FROM public.game_scores gs
    GROUP BY gs.user_id
  ),
  completed_counts AS (
    SELECT
      lp.user_id,
      COUNT(*)::bigint AS lessons_done
    FROM public.lesson_progress lp
    WHERE lp.completed = true
    GROUP BY lp.user_id
  ),
  combined AS (
    SELECT
      p.id AS user_id,
      COALESCE(NULLIF(trim(p.full_name), ''), 'Aluno') AS display_name,
      COALESCE(bs.best_score, 0)::integer AS best_game_score,
      COALESCE(cc.lessons_done, 0)::bigint AS completed_lessons,
      (COALESCE(bs.best_score, 0)::bigint + (COALESCE(cc.lessons_done, 0)::bigint * 100)) AS total_points
    FROM public.profiles p
    LEFT JOIN best_scores bs ON bs.user_id = p.id
    LEFT JOIN completed_counts cc ON cc.user_id = p.id
    WHERE COALESCE(bs.best_score, 0) > 0
       OR COALESCE(cc.lessons_done, 0) > 0
       OR p.id = auth.uid()
  )
  SELECT
    ROW_NUMBER() OVER (
      ORDER BY c.total_points DESC, c.best_game_score DESC, c.completed_lessons DESC, c.display_name ASC
    ) AS rank_position,
    c.user_id,
    c.display_name,
    c.best_game_score,
    c.completed_lessons,
    c.total_points
  FROM combined c
  ORDER BY rank_position ASC
  LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 50), 200));
$$;

REVOKE ALL ON FUNCTION public.get_leaderboard(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_leaderboard(integer) TO authenticated, service_role;
-- ============================================================================
-- MIGRATION 0004: MINIATURA NOS CURSOS (MODULES) E BUCKET DE IMAGENS NO STORAGE
-- ============================================================================

ALTER TABLE public.modules
  ADD COLUMN IF NOT EXISTS thumbnail_url text;

-- Bucket público para capas de trilhas e cursos (upload restrito a admins)
INSERT INTO storage.buckets (id, name, public)
VALUES ('course-media', 'course-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "course_media_public_read" ON storage.objects;
CREATE POLICY "course_media_public_read"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'course-media');

DROP POLICY IF EXISTS "course_media_admin_insert" ON storage.objects;
CREATE POLICY "course_media_admin_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'course-media' AND public.is_admin());

DROP POLICY IF EXISTS "course_media_admin_update" ON storage.objects;
CREATE POLICY "course_media_admin_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'course-media' AND public.is_admin())
  WITH CHECK (bucket_id = 'course-media' AND public.is_admin());

DROP POLICY IF EXISTS "course_media_admin_delete" ON storage.objects;
CREATE POLICY "course_media_admin_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'course-media' AND public.is_admin());
-- ============================================================================
-- MIGRATION 0005: ATIVAR/DESATIVAR CURSOS (MODULES) E PROVAS COM TRAVA
-- ============================================================================

-- 1. Coluna is_published em modules (cursos)
ALTER TABLE public.modules
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true;

-- Atualiza user_has_lesson_access para respeitar cursos desativados
CREATE OR REPLACE FUNCTION public.user_has_lesson_access(p_lesson_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.lessons l
      INNER JOIN public.modules m ON m.id = l.module_id AND m.is_published = true
      INNER JOIN public.trails t ON t.id = m.trail_id AND t.is_published = true
      INNER JOIN public.kit_trails kt ON kt.trail_id = t.id
      INNER JOIN public.kits k ON k.id = kt.kit_id AND k.is_active = true
      INNER JOIN public.user_kits uk ON uk.kit_id = k.id
      WHERE l.id = p_lesson_id
        AND l.is_published = true
        AND uk.user_id = auth.uid()
    );
$$;

-- Atualiza política SELECT de modules para ocultar cursos desativados de alunos
DROP POLICY IF EXISTS "modules_select_authorized" ON public.modules;
CREATE POLICY "modules_select_authorized"
  ON public.modules
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR (is_published = true AND public.user_has_trail_access(trail_id))
  );

-- 2. TABELAS DE PROVAS (QUIZZES)
CREATE TABLE IF NOT EXISTS public.course_quizzes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL UNIQUE REFERENCES public.modules(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Avaliação do Curso',
  description text NOT NULL DEFAULT '',
  passing_score integer NOT NULL DEFAULT 70 CHECK (passing_score >= 1 AND passing_score <= 100),
  is_active boolean NOT NULL DEFAULT true,
  lock_next_course boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.quiz_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.course_quizzes(id) ON DELETE CASCADE,
  prompt text NOT NULL,
  options jsonb NOT NULL,
  correct_option_index integer NOT NULL CHECK (correct_option_index >= 0),
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  quiz_id uuid NOT NULL REFERENCES public.course_quizzes(id) ON DELETE CASCADE,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  score_pct integer NOT NULL CHECK (score_pct >= 0 AND score_pct <= 100),
  correct_count integer NOT NULL DEFAULT 0,
  total_questions integer NOT NULL DEFAULT 0,
  passed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz_order ON public.quiz_questions(quiz_id, order_index);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_quiz ON public.quiz_attempts(user_id, quiz_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_course_quizzes_updated_at ON public.course_quizzes;
CREATE TRIGGER trg_course_quizzes_updated_at
  BEFORE UPDATE ON public.course_quizzes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_quiz_questions_updated_at ON public.quiz_questions;
CREATE TRIGGER trg_quiz_questions_updated_at
  BEFORE UPDATE ON public.quiz_questions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. RLS NAS TABELAS DE PROVA
ALTER TABLE public.course_quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "course_quizzes_select_authorized" ON public.course_quizzes;
CREATE POLICY "course_quizzes_select_authorized"
  ON public.course_quizzes
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR (
      is_active = true
      AND EXISTS (
        SELECT 1
        FROM public.modules m
        WHERE m.id = module_id
          AND m.is_published = true
          AND public.user_has_trail_access(m.trail_id)
      )
    )
  );

DROP POLICY IF EXISTS "course_quizzes_admin_write" ON public.course_quizzes;
CREATE POLICY "course_quizzes_admin_write"
  ON public.course_quizzes
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- IMPORTANTE: quiz_questions (que contém o gabarito correct_option_index) só é legível por admin!
-- Alunos recebem as perguntas SEM o gabarito via RPC get_quiz_for_student().
DROP POLICY IF EXISTS "quiz_questions_admin_only" ON public.quiz_questions;
CREATE POLICY "quiz_questions_admin_only"
  ON public.quiz_questions
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "quiz_attempts_select_own_or_admin" ON public.quiz_attempts;
CREATE POLICY "quiz_attempts_select_own_or_admin"
  ON public.quiz_attempts
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "quiz_attempts_delete_admin" ON public.quiz_attempts;
CREATE POLICY "quiz_attempts_delete_admin"
  ON public.quiz_attempts
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 4. RPC SEGURA PARA ALUNO OBTER PERGUNTAS SEM GABARITO
CREATE OR REPLACE FUNCTION public.get_quiz_for_student(p_module_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_trail_id uuid;
  v_quiz public.course_quizzes%ROWTYPE;
  v_questions jsonb;
  v_best_score integer;
  v_passed boolean;
  v_attempts_count integer;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT m.trail_id INTO v_trail_id
  FROM public.modules m
  WHERE m.id = p_module_id
    AND (m.is_published = true OR public.is_admin());

  IF v_trail_id IS NULL OR NOT public.user_has_trail_access(v_trail_id) THEN
    RETURN NULL;
  END IF;

  SELECT cq.* INTO v_quiz
  FROM public.course_quizzes cq
  WHERE cq.module_id = p_module_id
    AND (cq.is_active = true OR public.is_admin());

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', qq.id,
        'prompt', qq.prompt,
        'options', qq.options,
        'order_index', qq.order_index
      ) ORDER BY qq.order_index ASC, qq.created_at ASC
    ),
    '[]'::jsonb
  )
  INTO v_questions
  FROM public.quiz_questions qq
  WHERE qq.quiz_id = v_quiz.id;

  SELECT
    MAX(qa.score_pct),
    COALESCE(BOOL_OR(qa.passed), false),
    COUNT(*)::integer
  INTO v_best_score, v_passed, v_attempts_count
  FROM public.quiz_attempts qa
  WHERE qa.user_id = v_user_id
    AND qa.quiz_id = v_quiz.id;

  RETURN jsonb_build_object(
    'id', v_quiz.id,
    'module_id', v_quiz.module_id,
    'title', v_quiz.title,
    'description', v_quiz.description,
    'passing_score', v_quiz.passing_score,
    'is_active', v_quiz.is_active,
    'lock_next_course', v_quiz.lock_next_course,
    'questions', v_questions,
    'best_score', v_best_score,
    'passed', COALESCE(v_passed, false),
    'attempts_count', COALESCE(v_attempts_count, 0)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_quiz_for_student(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_quiz_for_student(uuid) TO authenticated, service_role;

-- 5. RPC ATÔMICA DE CORREÇÃO NO SERVIDOR (IMPEDE FRAUDE NO CLIENTE)
CREATE OR REPLACE FUNCTION public.submit_quiz_attempt(p_quiz_id uuid, p_answers jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_quiz public.course_quizzes%ROWTYPE;
  v_trail_id uuid;
  v_q record;
  v_total integer := 0;
  v_correct integer := 0;
  v_chosen_text text;
  v_chosen_index integer;
  v_score_pct integer;
  v_passed boolean;
  v_attempt_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Sessão expirada. Faça login novamente.'
      USING ERRCODE = '28000';
  END IF;

  SELECT cq.*
    INTO v_quiz
    FROM public.course_quizzes cq
    INNER JOIN public.modules m ON m.id = cq.module_id
   WHERE cq.id = p_quiz_id
     AND (cq.is_active = true OR public.is_admin())
     AND (m.is_published = true OR public.is_admin());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Avaliação não encontrada ou indisponível.'
      USING ERRCODE = 'P0002';
  END IF;

  SELECT m.trail_id
    INTO v_trail_id
    FROM public.modules m
   WHERE m.id = v_quiz.module_id;

  IF NOT public.user_has_trail_access(v_trail_id) THEN
    RAISE EXCEPTION 'Você não tem permissão para realizar esta avaliação.'
      USING ERRCODE = '42501';
  END IF;

  FOR v_q IN
    SELECT qq.id, qq.correct_option_index
    FROM public.quiz_questions qq
    WHERE qq.quiz_id = v_quiz.id
    ORDER BY qq.order_index ASC
  LOOP
    v_total := v_total + 1;
    v_chosen_text := p_answers ->> (v_q.id::text);
    IF v_chosen_text IS NOT NULL AND v_chosen_text ~ '^\d+$' THEN
      v_chosen_index := v_chosen_text::integer;
      IF v_chosen_index = v_q.correct_option_index THEN
        v_correct := v_correct + 1;
      END IF;
    END IF;
  END LOOP;

  IF v_total = 0 THEN
    RAISE EXCEPTION 'Esta avaliação ainda não possui perguntas cadastradas.'
      USING ERRCODE = '22023';
  END IF;

  v_score_pct := ROUND((v_correct::numeric / v_total::numeric) * 100)::integer;
  v_passed := v_score_pct >= v_quiz.passing_score;

  INSERT INTO public.quiz_attempts (
    user_id, quiz_id, answers, score_pct, correct_count, total_questions, passed
  )
  VALUES (
    v_user_id, v_quiz.id, COALESCE(p_answers, '{}'::jsonb), v_score_pct, v_correct, v_total, v_passed
  )
  RETURNING id INTO v_attempt_id;

  RETURN jsonb_build_object(
    'attempt_id', v_attempt_id,
    'score_pct', v_score_pct,
    'correct_count', v_correct,
    'total_questions', v_total,
    'passing_score', v_quiz.passing_score,
    'passed', v_passed
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_quiz_attempt(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_quiz_attempt(uuid, jsonb) TO authenticated, service_role;
-- ============================================================================
-- MIGRATION 0006: AUDITORIA, RATE LIMIT DE CÓDIGOS, ANEXOS, FEEDBACK,
-- CERTIFICADOS COM CÓDIGO DE VALIDAÇÃO E LGPD
-- ============================================================================

-- 1. AUDITORIA DE ACESSOS (quem concedeu/revogou kits ou alterou perfil)
CREATE TABLE IF NOT EXISTS public.access_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  target_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  kit_id uuid REFERENCES public.kits(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN ('grant_kit', 'revoke_kit', 'code_redeem', 'role_change')),
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_access_audit_logs_created_at
  ON public.access_audit_logs(created_at DESC);

ALTER TABLE public.access_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "access_audit_logs_admin_read" ON public.access_audit_logs;
CREATE POLICY "access_audit_logs_admin_read"
  ON public.access_audit_logs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "access_audit_logs_admin_insert" ON public.access_audit_logs;
CREATE POLICY "access_audit_logs_admin_insert"
  ON public.access_audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- 2. RATE LIMIT DE TENTATIVAS DE RESGATE DE CÓDIGO
CREATE TABLE IF NOT EXISTS public.code_redemption_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  attempted_code text NOT NULL DEFAULT '',
  success boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_code_attempts_user_time
  ON public.code_redemption_attempts(user_id, created_at DESC);

ALTER TABLE public.code_redemption_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "code_attempts_admin_read" ON public.code_redemption_attempts;
CREATE POLICY "code_attempts_admin_read"
  ON public.code_redemption_attempts
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- Atualiza redeem_activation_code: transação atômica + rate limit (8 falhas / 15min) + log de auditoria
CREATE OR REPLACE FUNCTION public.redeem_activation_code(p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_clean_code text;
  v_code_row public.activation_codes%ROWTYPE;
  v_kit_row public.kits%ROWTYPE;
  v_updated_rows integer := 0;
  v_recent_failures integer := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Sessão expirada. Faça login novamente para resgatar seu código.'
      USING ERRCODE = '28000';
  END IF;

  -- Rate limit: no máximo 8 tentativas inválidas nos últimos 15 minutos
  SELECT COUNT(*)::integer
    INTO v_recent_failures
    FROM public.code_redemption_attempts cra
   WHERE cra.user_id = v_user_id
     AND cra.success = false
     AND cra.created_at >= now() - interval '15 minutes';

  IF v_recent_failures >= 8 THEN
    RAISE EXCEPTION 'Muitas tentativas inválidas. Aguarde 15 minutos antes de tentar novamente.'
      USING ERRCODE = '42900';
  END IF;

  v_clean_code := upper(regexp_replace(trim(coalesce(p_code, '')), '\s+', '', 'g'));

  IF char_length(v_clean_code) < 4 THEN
    INSERT INTO public.code_redemption_attempts (user_id, attempted_code, success)
    VALUES (v_user_id, left(v_clean_code, 32), false);
    RAISE EXCEPTION 'Informe um código de ativação válido.'
      USING ERRCODE = '22023';
  END IF;

  -- Lock pessimista na linha do código (impede uso duplo simultâneo)
  SELECT ac.*
    INTO v_code_row
    FROM public.activation_codes ac
   WHERE ac.code = v_clean_code
   FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.code_redemption_attempts (user_id, attempted_code, success)
    VALUES (v_user_id, left(v_clean_code, 32), false);
    RAISE EXCEPTION 'Código de ativação inválido ou não encontrado.'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_code_row.redeemed_by IS NOT NULL OR v_code_row.redeemed_at IS NOT NULL THEN
    INSERT INTO public.code_redemption_attempts (user_id, attempted_code, success)
    VALUES (v_user_id, left(v_clean_code, 32), false);
    RAISE EXCEPTION 'Este código de ativação já foi utilizado.'
      USING ERRCODE = '23505';
  END IF;

  IF NOT v_code_row.is_active THEN
    INSERT INTO public.code_redemption_attempts (user_id, attempted_code, success)
    VALUES (v_user_id, left(v_clean_code, 32), false);
    RAISE EXCEPTION 'Este código de ativação foi desativado.'
      USING ERRCODE = '22023';
  END IF;

  IF v_code_row.expires_at IS NOT NULL AND v_code_row.expires_at <= now() THEN
    INSERT INTO public.code_redemption_attempts (user_id, attempted_code, success)
    VALUES (v_user_id, left(v_clean_code, 32), false);
    RAISE EXCEPTION 'Este código de ativação está expirado.'
      USING ERRCODE = '22023';
  END IF;

  SELECT k.*
    INTO v_kit_row
    FROM public.kits k
   WHERE k.id = v_code_row.kit_id
     AND k.is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'O kit associado a este código não está disponível no momento.'
      USING ERRCODE = 'P0002';
  END IF;

  IF EXISTS (
    SELECT 1
      FROM public.user_kits uk
     WHERE uk.user_id = v_user_id
       AND uk.kit_id = v_kit_row.id
  ) THEN
    RAISE EXCEPTION 'Você já possui o % ativo na sua conta.', v_kit_row.name
      USING ERRCODE = '23505';
  END IF;

  UPDATE public.activation_codes
     SET redeemed_by = v_user_id,
         redeemed_at = now()
   WHERE id = v_code_row.id
     AND redeemed_by IS NULL;

  GET DIAGNOSTICS v_updated_rows = ROW_COUNT;
  IF v_updated_rows <> 1 THEN
    RAISE EXCEPTION 'Este código de ativação já foi utilizado.'
      USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.user_kits (user_id, kit_id, source, activation_code_id)
  VALUES (v_user_id, v_kit_row.id, 'code', v_code_row.id);

  INSERT INTO public.code_redemption_attempts (user_id, attempted_code, success)
  VALUES (v_user_id, left(v_clean_code, 32), true);

  INSERT INTO public.access_audit_logs (actor_id, target_user_id, kit_id, action, details)
  VALUES (
    v_user_id,
    v_user_id,
    v_kit_row.id,
    'code_redeem',
    jsonb_build_object('code', v_clean_code)
  );

  RETURN jsonb_build_object(
    'success', true,
    'kit_id', v_kit_row.id,
    'kit_slug', v_kit_row.slug,
    'kit_name', v_kit_row.name
  );
END;
$$;

-- 3. ANEXOS DAS AULAS (PDFs e diagramas de ligação)
CREATE TABLE IF NOT EXISTS public.lesson_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  title text NOT NULL,
  file_url text NOT NULL,
  file_type text NOT NULL DEFAULT 'pdf',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lesson_attachments_lesson_id
  ON public.lesson_attachments(lesson_id);

ALTER TABLE public.lesson_attachments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "lesson_attachments_select_authorized" ON public.lesson_attachments;
CREATE POLICY "lesson_attachments_select_authorized"
  ON public.lesson_attachments
  FOR SELECT
  TO authenticated
  USING (public.user_has_lesson_access(lesson_id));

DROP POLICY IF EXISTS "lesson_attachments_admin_write" ON public.lesson_attachments;
CREATE POLICY "lesson_attachments_admin_write"
  ON public.lesson_attachments
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Bucket de anexos das aulas
INSERT INTO storage.buckets (id, name, public)
VALUES ('lesson-attachments', 'lesson-attachments', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "lesson_attachments_storage_read" ON storage.objects;
CREATE POLICY "lesson_attachments_storage_read"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'lesson-attachments');

DROP POLICY IF EXISTS "lesson_attachments_storage_admin_insert" ON storage.objects;
CREATE POLICY "lesson_attachments_storage_admin_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'lesson-attachments' AND public.is_admin());

DROP POLICY IF EXISTS "lesson_attachments_storage_admin_delete" ON storage.objects;
CREATE POLICY "lesson_attachments_storage_admin_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'lesson-attachments' AND public.is_admin());

-- 4. AVALIAÇÃO "ISSO RESOLVEU?" POR AULA
CREATE TABLE IF NOT EXISTS public.lesson_feedback (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  helpful boolean NOT NULL,
  comment text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_lesson_feedback_lesson_id
  ON public.lesson_feedback(lesson_id);

ALTER TABLE public.lesson_feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "lesson_feedback_select_own_or_admin" ON public.lesson_feedback;
CREATE POLICY "lesson_feedback_select_own_or_admin"
  ON public.lesson_feedback
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "lesson_feedback_insert_own" ON public.lesson_feedback;
CREATE POLICY "lesson_feedback_insert_own"
  ON public.lesson_feedback
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.user_has_lesson_access(lesson_id));

DROP POLICY IF EXISTS "lesson_feedback_update_own" ON public.lesson_feedback;
CREATE POLICY "lesson_feedback_update_own"
  ON public.lesson_feedback
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND public.user_has_lesson_access(lesson_id));

-- 5. CERTIFICADOS COM CÓDIGO DE VALIDAÇÃO ÚNICO
CREATE TABLE IF NOT EXISTS public.certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  trail_id uuid NOT NULL REFERENCES public.trails(id) ON DELETE CASCADE,
  validation_code text NOT NULL UNIQUE,
  student_name text NOT NULL,
  trail_title text NOT NULL,
  lesson_count integer NOT NULL DEFAULT 0,
  total_duration_seconds integer NOT NULL DEFAULT 0,
  issued_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, trail_id)
);

ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "certificates_select_own_or_admin" ON public.certificates;
CREATE POLICY "certificates_select_own_or_admin"
  ON public.certificates
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "certificates_insert_own" ON public.certificates;
CREATE POLICY "certificates_insert_own"
  ON public.certificates
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.user_has_trail_access(trail_id));

-- RPC pública de validação por código (não expõe e-mail nem IDs privados)
CREATE OR REPLACE FUNCTION public.validate_certificate(p_code text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'valid', true,
    'validation_code', c.validation_code,
    'student_name', c.student_name,
    'trail_title', c.trail_title,
    'lesson_count', c.lesson_count,
    'total_duration_seconds', c.total_duration_seconds,
    'issued_at', c.issued_at
  )
  FROM public.certificates c
  WHERE upper(c.validation_code) = upper(trim(p_code))
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.validate_certificate(text) TO anon, authenticated, service_role;
