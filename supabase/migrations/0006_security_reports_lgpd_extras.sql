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
