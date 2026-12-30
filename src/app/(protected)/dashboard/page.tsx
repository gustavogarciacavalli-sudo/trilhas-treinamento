import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Lock,
  PackageCheck,
  Play,
  Search,
  TrendingUp,
} from "lucide-react";
import { DynamicGreeting } from "@/components/shared/dynamic-greeting";
import { EmptyState } from "@/components/shared/empty-state";
import { MotionFade } from "@/components/shared/motion-fade";
import { MotionStagger, MotionStaggerItem } from "@/components/shared/motion-primitives";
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

  const { stats, continueLearning, unlockedTrails, lockedTrails, newLessons } = data;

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
    <MotionFade className="space-y-8">
      {/* Saudação dinâmica + ações rápidas */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <DynamicGreeting firstName={data.firstName} />
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="secondary" className="flex-1 sm:flex-none">
            <Link href="/buscar">
              <Search className="h-4 w-4 text-primary" />
              Buscar problema
            </Link>
          </Button>
          <RedeemCodeDialog
            triggerLabel="Ativar meu código"
            triggerVariant="outline"
            triggerClassName="flex-1 sm:flex-none"
          />
        </div>
      </div>

      {/* Aviso de aulas novas em kits que o aluno possui */}
      {newLessons.length > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-primary/35 bg-primary/10 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/20 text-primary">
              <Bell className="bell-swing h-4 w-4" />
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-foreground">
                {newLessons.length === 1
                  ? "Nova aula disponível no seu kit!"
                  : `${newLessons.length} novas aulas disponíveis nos seus kits!`}
              </p>
              <p className="text-xs text-muted-foreground">
                Última atualização: <strong className="text-foreground">{newLessons[0].lessonTitle}</strong> ({newLessons[0].trailTitle})
              </p>
            </div>
          </div>

          <Button asChild size="sm" variant="outline" className="shrink-0">
            <Link
              href={`/trilhas/${newLessons[0].trailSlug}/cursos/${newLessons[0].courseId}?aula=${newLessons[0].lessonId}`}
            >
              Assistir agora
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      )}

      {/* Card em destaque: Continuar de onde parou */}
      {continueLearning ? (
        <Card featured className="overflow-hidden">
          <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="accent">
                  <Play className="h-3 w-3 fill-current" />
                  {continueLearning.isReview
                    ? "Revisar treinamento"
                    : "Continuar de onde parou"}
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
                {continueLearning.isReview
                  ? "Assistir novamente"
                  : "Continuar de onde parei"}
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
              triggerLabel="Ativar meu código"
              triggerVariant="default"
            />
          }
        />
      )}

      {/* Métricas úteis */}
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

      {/* 3 trilhas mais assistidas */}
      {unlockedTrails.length > 0 && (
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

          <MotionStagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {topUnlockedTrails.map((trail) => (
              <MotionStaggerItem key={trail.id}>
                <TrailCard trail={trail} />
              </MotionStaggerItem>
            ))}
          </MotionStagger>
        </section>
      )}

      {/* Trilhas bloqueadas (vendem kit!) */}
      {lockedTrails.length > 0 && (
        <section className="space-y-4 border-t border-border pt-7">
          <div className="flex items-end justify-between gap-2">
            <div className="space-y-1">
              <h2 className="text-xl font-bold tracking-[-0.04em] text-foreground">
                Outras trilhas disponíveis
              </h2>
              <p className="text-sm text-muted-foreground">
                Adquiriu um novo kit? Ative seu código para liberar na hora.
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
