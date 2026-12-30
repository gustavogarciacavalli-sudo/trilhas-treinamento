"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface ToggleProgressResult {
  success?: boolean;
  completed?: boolean;
  error?: string;
}

export async function toggleLessonProgressAction(
  lessonId: string,
  completed: boolean,
  trailSlug?: string,
  courseId?: string
): Promise<ToggleProgressResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  const { error } = await supabase.from("lesson_progress").upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      completed,
      completed_at: new Date().toISOString(),
    },
    { onConflict: "user_id,lesson_id" }
  );

  if (error) {
    return {
      error: "Não foi possível salvar seu progresso nesta aula.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/trilhas");
  revalidatePath("/certificados");
  if (trailSlug) {
    revalidatePath(`/trilhas/${trailSlug}`);
    if (courseId) {
      revalidatePath(`/trilhas/${trailSlug}/cursos/${courseId}`);
    }
  }

  return { success: true, completed };
}
