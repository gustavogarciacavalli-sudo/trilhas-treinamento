import type { Metadata } from "next";
import { TrailsManager } from "@/components/admin/trails-manager";
import { MotionFade } from "@/components/shared/motion-fade";
import { createClient } from "@/lib/supabase/server";
import type {
  CourseQuiz,
  Lesson,
  LessonAttachment,
  Module,
  QuizQuestion,
  Trail,
} from "@/types/database";

export const metadata: Metadata = {
  title: "Admin — Trilhas, Módulos e Aulas",
};

export default async function AdminTrailsPage() {
  const supabase = await createClient();

  const [
    trailsRes,
    coursesRes,
    lessonsRes,
    quizzesRes,
    questionsRes,
    attachmentsRes,
  ] = await Promise.all([
    supabase
      .from("trails")
      .select("*")
      .order("order_index", { ascending: true })
      .returns<Trail[]>(),
    supabase
      .from("modules")
      .select("*")
      .order("order_index", { ascending: true })
      .returns<Module[]>(),
    supabase
      .from("lessons")
      .select("*")
      .order("order_index", { ascending: true })
      .returns<Lesson[]>(),
    supabase.from("course_quizzes").select("*").returns<CourseQuiz[]>(),
    supabase
      .from("quiz_questions")
      .select("*")
      .order("order_index", { ascending: true })
      .returns<QuizQuestion[]>(),
    supabase
      .from("lesson_attachments")
      .select("*")
      .order("created_at", { ascending: true })
      .returns<LessonAttachment[]>(),
  ]);

  return (
    <MotionFade>
      <TrailsManager
        trails={trailsRes.data || []}
        courses={coursesRes.data || []}
        lessons={lessonsRes.data || []}
        quizzes={quizzesRes.error ? [] : quizzesRes.data || []}
        quizQuestions={questionsRes.error ? [] : questionsRes.data || []}
        attachments={attachmentsRes.error ? [] : attachmentsRes.data || []}
      />
    </MotionFade>
  );
}
