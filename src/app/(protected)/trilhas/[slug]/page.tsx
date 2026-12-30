import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BookOpen, CheckCircle2, Clock, Lock, Trophy } from "lucide-react";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { EmptyState } from "@/components/shared/empty-state";
import { MotionFade } from "@/components/shared/motion-fade";
import { RedeemCodeDialog } from "@/components/kits/redeem-code-dialog";
import { CertificateDownloadButton } from "@/components/trails/certificate-download-button";
import { CourseCard } from "@/components/trails/course-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getStudentAcademyData } from "@/lib/data/academy";
import { formatDuration } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Trilha",
};

export default async function TrailDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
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
            { label: trail.title },
          ]}
        />

        <EmptyState
          icon={Lock}
          title="Esta trilha ainda está bloqueada"
          description={`${trail.description} Para liberar os cursos e aulas desta trilha, ative o código do kit correspondente.`}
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

  return (
    <MotionFade className="space-y-7">
      <Breadcrumb
        items={[
          { label: "Minhas trilhas", href: "/trilhas" },
          { label: trail.title },
        ]}
      />

      <Card featured>
        <CardContent className="space-y-5 p-6 sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {trail.requiredKits.map((kit) => (
                  <Badge key={kit.id} variant="accent">
                    {kit.badge_label}
                  </Badge>
                ))}
                {trail.isCompleted && (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Concluído
                  </Badge>
                )}
              </div>

              <h1 className="text-2xl font-bold tracking-[-0.05em] text-foreground sm:text-3xl">
                {trail.title}
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                {trail.description}
              </p>
            </div>

            {trail.isCompleted && (
              <CertificateDownloadButton
                trailId={trail.id}
                trailTitle={trail.title}
                studentName={data.fullName}
                lessonCount={trail.lessonCount}
                totalDurationSeconds={trail.totalDurationSeconds}
                className="w-full shrink-0 sm:w-auto"
              />
            )}
          </div>

          {trail.isCompleted && (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-success/40 bg-success/10 px-4 py-3 text-sm text-success">
              <Trophy className="h-5 w-5 shrink-0" />
              <span className="font-medium">
                Parabéns! Você concluiu 100% deste curso. Seu status foi
                atualizado automaticamente para <strong>Concluído</strong>.
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-5 text-xs text-muted-foreground sm:text-sm">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-primary" />
              {trail.courseCount} {trail.courseCount === 1 ? "curso" : "cursos"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-primary" />
              {formatDuration(trail.totalDurationSeconds)}
            </span>
            <span>
              {trail.completedLessonCount} de {trail.lessonCount} aulas concluídas
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Progresso da trilha</span>
              <span className="font-semibold text-foreground">
                {trail.progressPct}%
              </span>
            </div>
            <Progress value={trail.progressPct} />
          </div>
        </CardContent>
      </Card>

      <section className="space-y-4">
        <h2 className="text-xl font-bold tracking-[-0.04em] text-foreground">
          Cursos desta trilha
        </h2>

        {trail.courses.length === 0 ? (
          <EmptyState
            title="Nenhum curso disponível ainda"
            description="Em breve novos cursos serão publicados nesta trilha."
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {trail.courses.map((course) => (
              <CourseCard key={course.id} trailSlug={trail.slug} course={course} />
            ))}
          </div>
        )}
      </section>
    </MotionFade>
  );
}
