"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface SubmitQuizResult {
  success?: boolean;
  attempt_id?: string;
  score_pct?: number;
  correct_count?: number;
  total_questions?: number;
  passing_score?: number;
  passed?: boolean;
  error?: string;
}

export async function submitQuizAttemptAction(
  quizId: string,
  answers: Record<string, number>,
  trailSlug?: string,
  courseId?: string
): Promise<SubmitQuizResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  const { data, error } = await supabase.rpc("submit_quiz_attempt", {
    p_quiz_id: quizId,
    p_answers: answers,
  });

  if (error) {
    return {
      error: error.message || "Não foi possível corrigir a avaliação agora.",
    };
  }

  const payload = data as Omit<SubmitQuizResult, "success" | "error">;

  revalidatePath("/dashboard");
  revalidatePath("/trilhas");
  if (trailSlug) {
    revalidatePath(`/trilhas/${trailSlug}`);
    if (courseId) {
      revalidatePath(`/trilhas/${trailSlug}/cursos/${courseId}`);
    }
  }

  return {
    success: true,
    ...payload,
  };
}
