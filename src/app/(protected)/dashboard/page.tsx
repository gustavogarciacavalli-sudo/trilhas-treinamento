import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  PackageCheck,
  Play,
  TrendingUp,
} from "lucide-react";
import { DynamicGreeting } from "@/components/shared/dynamic-greeting";
import { EmptyState } from "@/components/shared/empty-state";
import { MotionFade } from "@/components/shared/motion-fade";
import { StatCard } from "@/components/shared/stat-card";
import { RedeemCodeDialog } from "@/components/kits/redeem-code-dialog";
import { TrailCard } from "@/components/trails/trail-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getStudentAcademyData } from "@/lib/data/academy";
import { formatDuration } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Início",
};

export default async function DashboardPage() {
  const data = await getStudentAcademyData();
  if (!data) redirect("/login");

  const { stats, continueLearning, unlockedTrails, lockedTrails } = data;

  return (
    <MotionFade className="space-y-8">
      {/* Saudação dinâmica com primeiro nome (sem repetir a anterior) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <DynamicGreeting firstName={data.firstName} />
        <RedeemCodeDialog
          triggerLabel="Tenho um código"
          triggerVariant="outline"
          triggerClassName="w-full sm:w-auto"
        />
      </div>

      {/* Card em destaque: Continue de onde parou */}
      {continueLearning ? (
        <Card featured className="overflow-hidden">
          <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="accent">
                  <Play className="h-3 w-3 fill-current" />
                  {continueLearning.isReview
                    ? "Revisar treinamento"
                    : "Continue de onde parou"}
                </Badge>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  {formatDuration(continueLearning.durationSeconds)}
                </span>
              </div>

              <h2 className="text-xl font-bold tracking-[-0.04em] text-foreground sm:text-2xl">
                {continueLearning.lessonTitle}
              </h2>

              <p className="text-sm text-muted-foreground">
                {continueLearning.trailTitle} • {continueLearning.courseTitle}
              </p>

              <div className="max-w-md space-y-1 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    Progresso da trilha
                  </span>
                  <span className="font-semibold text-foreground">
                    {continueLearning.trailProgressPct}%
                  </span>
                </div>
                <Progress value={continueLearning.trailProgressPct} />
              </div>
            </div>

            <Button asChild size="lg" className="w-full shrink-0 sm:w-auto">
              <Link
                href={`/trilhas/${continueLearning.trailSlug}/cursos/${continueLearning.courseId}?aula=${continueLearning.lessonId}`}
              >
                {continueLearning.isReview ? "Assistir novamente" : "Continuar aula"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <EmptyState
          icon={Lock}
          title="Ative seu primeiro kit para começar"
          description="Você ainda não possui trilhas liberadas na sua conta. Clique abaixo para inserir o código que acompanha o seu equipamento."
          action={
            <RedeemCodeDialog
              triggerLabel="Ativar código do kit"
              triggerVariant="default"
            />
          }
        />
      )}

      {/* Métricas úteis do aluno */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Progresso geral"
          value={`${stats.overallProgressPct}%`}
          helper="Média das suas trilhas liberadas"
          icon={TrendingUp}
        />
        <StatCard
          label="Aulas concluídas"
          value={`${stats.completedLessonsCount}/${stats.totalAccessibleLessons}`}
          helper="Seu histórico fica sempre salvo"
          icon={CheckCircle2}
        />
        <StatCard
          label="Kits ativos"
          value={data.isAdmin ? "Todos" : stats.activeKitsCount}
          helper={
            data.isAdmin
              ? "Visão completa de administrador"
              : `${unlockedTrails.length} ${unlockedTrails.length === 1 ? "trilha liberada" : "trilhas liberadas"}`
          }
          icon={PackageCheck}
        />
      </div>

      {/* Minhas trilhas liberadas (exibe somente as 3 mais assistidas) */}
      {unlockedTrails.length > 0 && (() => {
        const topUnlockedTrails = [...unlockedTrails]
          .sort((a, b) => {
            if (b.completedLessonCount !== a.completedLessonCount) {
              return b.completedLessonCount - a.completedLessonCount;
            }
            if (b.progressPct !== a.progressPct) {
              return b.progressPct - a.progressPct;
            }
            const timeA = a.lastActivityAt ? new Date(a.lastActivityAt).getTime() : 0;
            const timeB = b.lastActivityAt ? new Date(b.lastActivityAt).getTime() : 0;
            if (timeB !== timeA) return timeB - timeA;
            return a.order_index - b.order_index;
          })
          .slice(0, 3);

        return (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-bold tracking-[-0.04em] text-foreground">
                Mais assistidas
              </h2>
              <Link
                href="/trilhas"
                className="inline-flex items-center gap-1 text-sm font-medium text-accent-foreground hover:underline"
              >
                {unlockedTrails.length > 3
                  ? `Ver todas (${unlockedTrails.length})`
                  : "Ver todas"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {topUnlockedTrails.map((trail) => (
                <TrailCard key={trail.id} trail={trail} />
              ))}
            </div>
          </section>
        );
      })()}

      {/* Trilhas disponíveis para desbloqueio (máximo 3 no Início) */}
      {lockedTrails.length > 0 && (
        <section className="space-y-4 border-t border-border pt-7">
          <div className="flex items-end justify-between gap-2">
            <div className="space-y-1">
              <h2 className="text-xl font-bold tracking-[-0.04em] text-foreground">
                Outras trilhas disponíveis
              </h2>
              <p className="text-sm text-muted-foreground">
                Adquiriu um novo kit? Use seu código de ativação para liberar o
                conteúdo na hora.
              </p>
            </div>
            {lockedTrails.length > 3 && (
              <Link
                href="/trilhas"
                className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-accent-foreground hover:underline"
              >
                Ver todas ({lockedTrails.length})
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {lockedTrails.slice(0, 3).map((trail) => (
              <TrailCard key={trail.id} trail={trail} />
            ))}
          </div>
        </section>
      )}
    </MotionFade>
  );
}
