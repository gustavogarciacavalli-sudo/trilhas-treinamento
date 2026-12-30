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
