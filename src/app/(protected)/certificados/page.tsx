import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Award, CheckCircle2, Clock } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { MotionFade } from "@/components/shared/motion-fade";
import { PageHeader } from "@/components/shared/page-header";
import { CertificateDownloadButton } from "@/components/trails/certificate-download-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getStudentAcademyData } from "@/lib/data/academy";
import { formatDatePtBr, formatDuration } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Certificados",
};

export default async function CertificatesPage() {
  const data = await getStudentAcademyData();
  if (!data) redirect("/login");

  const { completedTrails, unlockedTrails } = data;
  const inProgressTrails = unlockedTrails.filter((t) => !t.isCompleted);

  return (
    <MotionFade className="space-y-8">
      <PageHeader
        eyebrow="Conquistas"
        title="Seus"
        highlight="certificados"
        description="Ao concluir 100% das aulas de uma trilha, seu certificado oficial da Vendpago Academy fica disponível para download em PDF."
      />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">
          Disponíveis para download ({completedTrails.length})
        </h2>

        {completedTrails.length === 0 ? (
          <EmptyState
            icon={Award}
            title="Nenhum certificado emitido ainda"
            description="Complete todas as aulas de uma trilha para liberar automaticamente o seu certificado oficial em PDF."
            action={
              <Button asChild>
                <Link href="/trilhas">
                  Ir para minhas trilhas
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {completedTrails.map((trail) => (
              <Card key={trail.id} featured>
                <CardHeader className="space-y-2">
                  <Badge variant="success" className="w-fit">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Concluída em {formatDatePtBr(trail.completedAt)}
                  </Badge>
                  <CardTitle className="text-xl">{trail.title}</CardTitle>
                  <CardDescription>
                    {trail.lessonCount} aulas concluídas • Carga horária:{" "}
                    {formatDuration(trail.totalDurationSeconds)}
                  </CardDescription>
                </CardHeader>
                <CardFooter>
                  <CertificateDownloadButton
                    studentName={data.fullName}
                    trailTitle={trail.title}
                    totalDurationSeconds={trail.totalDurationSeconds}
                    lessonCount={trail.lessonCount}
                    completedAt={trail.completedAt}
                    className="w-full"
                  />
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>

      {inProgressTrails.length > 0 && (
        <section className="space-y-4 border-t border-border pt-7">
          <h2 className="text-lg font-semibold text-foreground">
            Em andamento ({inProgressTrails.length})
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            {inProgressTrails.map((trail) => {
              const remaining = trail.lessonCount - trail.completedLessonCount;
              return (
                <Card key={trail.id}>
                  <CardHeader className="space-y-2 pb-3">
                    <CardTitle className="text-base">{trail.title}</CardTitle>
                    <CardDescription className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-primary" />
                      Faltam {remaining}{" "}
                      {remaining === 1 ? "aula" : "aulas"} para liberar o
                      certificado
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Progresso</span>
                      <span className="font-semibold text-foreground">
                        {trail.progressPct}%
                      </span>
                    </div>
                    <Progress value={trail.progressPct} />
                  </CardContent>
                  <CardFooter>
                    <Button asChild variant="outline" className="w-full">
                      <Link href={`/trilhas/${trail.slug}`}>
                        Continuar trilha
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        </section>
      )}
    </MotionFade>
  );
}
