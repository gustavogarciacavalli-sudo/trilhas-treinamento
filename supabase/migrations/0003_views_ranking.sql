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
