import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ClipboardCheck, Lock } from "lucide-react";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { EmptyState } from "@/components/shared/empty-state";
import { MotionFade } from "@/components/shared/motion-fade";
import { RedeemCodeDialog } from "@/components/kits/redeem-code-dialog";
import { CoursePlayerView } from "@/components/trails/course-player-view";
import { CourseQuizSection } from "@/components/trails/course-quiz-section";
import { Button } from "@/components/ui/button";
import { getStudentAcademyData } from "@/lib/data/academy";
import { createClient } from "@/lib/supabase/server";
import type { StudentQuizData } from "@/types/database";

export const metadata: Metadata = {
  title: "Curso",
};

export default async function CoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; courseId: string }>;
  searchParams: Promise<{ aula?: string }>;
}) {
  const { slug, courseId } = await params;
  const { aula } = await searchParams;

  const data = await getStudentAcademyData();
  if (!data) redirect("/login");

  const trail = data.trails.find((t) => t.slug === slug);
  if (!trail) notFound();

  if (!trail.hasAccess) {
    return (
      <MotionFade className="space-y-6">
        <Breadcrumb
          items={[
            { label: "Minhas trilhas", href: "/trilhas" },
            { label: trail.title, href: `/trilhas/${trail.slug}` },
            { label: "Conteúdo bloqueado" },
          ]}
        />

        <EmptyState
          icon={Lock}
          title="Você não tem acesso a este curso"
          description="Ative o código do kit correspondente para liberar todas as aulas em vídeo desta trilha."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <RedeemCodeDialog
                triggerLabel="Tenho um código"
                triggerVariant="default"
                trailHint={trail.title}
              />
              <Button asChild variant="outline">
                <Link href="/trilhas">Voltar para minhas trilhas</Link>
              </Button>
            </div>
          }
        />
      </MotionFade>
    );
  }

  const courseIndex = trail.courses.findIndex((c) => c.id === courseId);
  const course = courseIndex >= 0 ? trail.courses[courseIndex] : null;
  if (!course) notFound();

  // Trava server-side: impede acesso direto pela URL se houver prova obrigatória pendente antes deste curso
  if (course.isLockedByQuiz && course.blockingCourse) {
    return (
      <MotionFade className="space-y-6">
        <Breadcrumb
          items={[
            { label: "Minhas trilhas", href: "/trilhas" },
            { label: trail.title, href: `/trilhas/${trail.slug}` },
            { label: course.title },
          ]}
        />

        <EmptyState
          icon={Lock}
          title="Módulo bloqueado por avaliação anterior"
          description={`Para liberar "${course.title}", conclua e seja aprovado na prova do módulo "${course.blockingCourse.title}".`}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild>
                <Link href={`/trilhas/${trail.slug}/cursos/${course.blockingCourse.id}#prova`}>
                  <ClipboardCheck className="h-4 w-4" />
                  Ir para a prova pendente
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href={`/trilhas/${trail.slug}`}>Voltar para a trilha</Link>
              </Button>
            </div>
          }
        />
      </MotionFade>
    );
  }

  const nextCourse =
    courseIndex + 1 < trail.courses.length
      ? {
          id: trail.courses[courseIndex + 1].id,
          title: trail.courses[courseIndex + 1].title,
        }
      : null;

  const whatsappSupportNumber =
    process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT_NUMBER || "";

  // Busca prova do curso sem o gabarito via RPC segura (resiliente se migration 0005 não rodou ainda)
  const supabase = await createClient();
  const { data: quizData, error: quizErr } = await supabase.rpc(
    "get_quiz_for_student",
    { p_module_id: course.id }
  );
  const quiz = !quizErr && quizData ? (quizData as StudentQuizData) : null;

  return (
    <MotionFade className="space-y-6">
      <Breadcrumb
        items={[
          { label: "Minhas trilhas", href: "/trilhas" },
          { label: trail.title, href: `/trilhas/${trail.slug}` },
          { label: course.title },
        ]}
      />

      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-[-0.045em] text-foreground sm:text-3xl">
          {course.title}
        </h1>
        {course.description && (
          <p className="text-sm text-muted-foreground">{course.description}</p>
        )}
      </div>

      {course.lessons.length === 0 ? (
        <EmptyState
          title="Nenhuma aula publicada neste curso"
          description="Em breve adicionaremos as aulas em vídeo deste curso."
        />
      ) : (
        <CoursePlayerView
          trailId={trail.id}
          trailSlug={trail.slug}
          trailTitle={trail.title}
          trailLessonCount={trail.lessonCount}
          trailTotalDurationSeconds={trail.totalDurationSeconds}
          studentName={data.fullName}
          courseId={course.id}
          courseTitle={course.title}
          lessons={course.lessons}
          initialLessonId={aula}
          nextCourse={nextCourse}
          isLastCourse={!nextCourse}
          requiresQuizPass={Boolean(quiz?.is_active && quiz?.lock_next_course && quiz.questions.length > 0)}
          quizPassed={Boolean(quiz?.passed)}
          whatsappSupportNumber={whatsappSupportNumber}
        />
      )}

      {quiz && quiz.questions.length > 0 && (
        <CourseQuizSection
          quiz={quiz}
          trailSlug={trail.slug}
          courseId={course.id}
          nextCourse={nextCourse}
        />
      )}
    </MotionFade>
  );
}
