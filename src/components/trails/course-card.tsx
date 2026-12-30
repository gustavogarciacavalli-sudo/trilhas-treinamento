import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Lock,
  PlayCircle,
} from "lucide-react";
import { MediaCover } from "@/components/shared/media-cover";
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
import type { CourseStatus, EnrichedCourse } from "@/lib/data/academy";
import { formatDuration } from "@/lib/utils";

const STATUS_META: Record<
  CourseStatus,
  { label: string; variant: "secondary" | "accent" | "success" | "warning" }
> = {
  nao_iniciado: { label: "Não iniciado", variant: "secondary" },
  em_andamento: { label: "Em andamento", variant: "accent" },
  concluido: { label: "Concluído", variant: "success" },
  bloqueado: { label: "Bloqueado", variant: "warning" },
};

export function CourseCard({
  trailSlug,
  course,
}: {
  trailSlug: string;
  course: EnrichedCourse;
}) {
  const statusInfo = STATUS_META[course.status];
  const href = `/trilhas/${trailSlug}/cursos/${course.id}`;

  if (course.isLockedByQuiz && course.blockingCourse) {
    return (
      <Card className="group flex flex-col overflow-hidden opacity-90">
        <div className="relative">
          <MediaCover
            src={course.thumbnail_url}
            alt={course.title}
            locked
            variant="course"
          />
          <div className="absolute left-4 top-4">
            <Badge
              variant="warning"
              className="bg-background/85 backdrop-blur-md"
            >
              <Lock className="h-3 w-3" />
              Bloqueado
            </Badge>
          </div>
        </div>

        <CardHeader className="flex-1 space-y-2 pb-3">
          <CardTitle className="line-clamp-2 text-lg">{course.title}</CardTitle>
          <CardDescription className="line-clamp-3">
            Conclua e seja aprovado na prova de{" "}
            <strong className="text-foreground">
              {course.blockingCourse.title}
            </strong>{" "}
            para liberar este módulo.
          </CardDescription>
        </CardHeader>

        <CardFooter className="pt-0">
          <Button asChild variant="outline" className="w-full">
            <Link href={`/trilhas/${trailSlug}/cursos/${course.blockingCourse.id}#prova`}>
              <ClipboardCheck className="h-4 w-4" />
              Ir para a prova
            </Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="group flex flex-col overflow-hidden transition-all duration-200 hover:border-primary/45">
      <Link href={href} className="relative block">
        <MediaCover
          src={course.thumbnail_url}
          alt={course.title}
          variant="course"
        />
        <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
          <Badge
            variant={statusInfo.variant}
            className="bg-background/85 backdrop-blur-md"
          >
            {course.status === "concluido" && (
              <CheckCircle2 className="h-3 w-3" />
            )}
            {statusInfo.label}
          </Badge>
          {course.hasActiveQuiz && (
            <Badge
              variant={course.quizPassed ? "success" : "accent"}
              className="bg-background/85 backdrop-blur-md"
            >
              <ClipboardCheck className="h-3 w-3" />
              {course.quizPassed ? "Prova aprovada" : "Tem prova"}
            </Badge>
          )}
          {course.is_published === false && (
            <Badge
              variant="secondary"
              className="bg-background/85 backdrop-blur-md"
            >
              Oculto (Admin)
            </Badge>
          )}
        </div>
      </Link>

      <CardHeader className="flex-1 space-y-2 pb-3">
        <Link href={href} className="hover:underline">
          <CardTitle className="line-clamp-2 text-lg">{course.title}</CardTitle>
        </Link>
        {course.description && (
          <CardDescription className="line-clamp-2">
            {course.description}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="space-y-3 pb-4">
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <PlayCircle className="h-3.5 w-3.5 text-primary" />
            {course.lessonCount}{" "}
            {course.lessonCount === 1 ? "aula" : "aulas"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-primary" />
            {formatDuration(course.totalDurationSeconds)}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              {course.completedCount} de {course.lessonCount} concluídas
            </span>
            <span className="font-semibold text-foreground">
              {course.progressPct}%
            </span>
          </div>
          <Progress value={course.progressPct} />
        </div>
      </CardContent>

      <CardFooter className="pt-0">
        <Button
          asChild
          variant={course.status === "concluido" ? "outline" : "default"}
          className="w-full"
        >
          <Link href={href}>
            {course.status === "concluido"
              ? "Rever aulas"
              : course.status === "em_andamento"
                ? "Continuar curso"
                : "Acessar curso"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
