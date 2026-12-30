import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { EmptyState } from "@/components/shared/empty-state";
import { MotionFade } from "@/components/shared/motion-fade";
import { RedeemCodeDialog } from "@/components/kits/redeem-code-dialog";
import { CoursePlayerView } from "@/components/trails/course-player-view";
import { Button } from "@/components/ui/button";
import { getStudentAcademyData } from "@/lib/data/academy";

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

  const nextCourse =
    courseIndex + 1 < trail.courses.length
      ? {
          id: trail.courses[courseIndex + 1].id,
          title: trail.courses[courseIndex + 1].title,
        }
      : null;

  const whatsappSupportNumber =
    process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT_NUMBER || "";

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
          trailSlug={trail.slug}
          trailTitle={trail.title}
          courseId={course.id}
          courseTitle={course.title}
          lessons={course.lessons}
          initialLessonId={aula}
          nextCourse={nextCourse}
          whatsappSupportNumber={whatsappSupportNumber}
        />
      )}
    </MotionFade>
  );
}
