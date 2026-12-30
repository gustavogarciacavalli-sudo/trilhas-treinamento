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
