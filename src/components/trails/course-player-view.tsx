"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  MessageCircle,
  Play,
} from "lucide-react";
import { toast } from "sonner";
import { toggleLessonProgressAction } from "@/actions/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { EnrichedLesson } from "@/lib/data/academy";
import { cn, formatDuration } from "@/lib/utils";

interface CoursePlayerViewProps {
  trailSlug: string;
  trailTitle: string;
  courseId: string;
  courseTitle: string;
  lessons: EnrichedLesson[];
  initialLessonId?: string;
  nextCourse?: { id: string; title: string } | null;
  whatsappSupportNumber: string;
}

export function CoursePlayerView({
  trailSlug,
  trailTitle,
  courseId,
  courseTitle,
  lessons,
  initialLessonId,
  nextCourse,
  whatsappSupportNumber,
}: CoursePlayerViewProps) {
  const router = useRouter();
  const [completedMap, setCompletedMap] = React.useState<Record<string, boolean>>(
    () =>
      Object.fromEntries(lessons.map((lesson) => [lesson.id, lesson.completed]))
  );

  const defaultLesson =
    lessons.find((l) => l.id === initialLessonId) ||
    lessons.find((l) => !l.completed) ||
    lessons[0];

  const [activeLessonId, setActiveLessonId] = React.useState<string>(
    defaultLesson?.id || ""
  );
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setCompletedMap(
      Object.fromEntries(lessons.map((lesson) => [lesson.id, lesson.completed]))
    );
  }, [lessons]);

  const activeIndex = Math.max(
    0,
    lessons.findIndex((l) => l.id === activeLessonId)
  );
  const activeLesson = lessons[activeIndex] || lessons[0];
  const nextLesson =
    activeIndex + 1 < lessons.length ? lessons[activeIndex + 1] : null;

  const isCompleted = activeLesson ? Boolean(completedMap[activeLesson.id]) : false;
  const completedCount = lessons.filter((l) => completedMap[l.id]).length;
  const courseProgressPct =
    lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;

  function handleSelectLesson(lessonId: string) {
    setActiveLessonId(lessonId);
    const url = `/trilhas/${trailSlug}/cursos/${courseId}?aula=${lessonId}`;
    window.history.replaceState(null, "", url);
  }

  function handleToggleCompleted() {
    if (!activeLesson) return;
    const nextValue = !isCompleted;

    setCompletedMap((prev) => ({ ...prev, [activeLesson.id]: nextValue }));

    startTransition(async () => {
      const result = await toggleLessonProgressAction(
        activeLesson.id,
        nextValue,
        trailSlug,
        courseId
      );

      if (result.error) {
        setCompletedMap((prev) => ({ ...prev, [activeLesson.id]: !nextValue }));
        toast.error(result.error);
        return;
      }

      toast.success(
        nextValue
          ? "Aula marcada como concluída!"
          : "Marcação de conclusão removida."
      );
      router.refresh();
    });
  }

  if (!activeLesson) {
    return null;
  }

  const sanitizedPhone = whatsappSupportNumber.replace(/\D/g, "");
  const whatsappMessage = encodeURIComponent(
    `Olá! Preciso de ajuda na aula "${activeLesson.title}" (${courseTitle} — ${trailTitle}) na Vendpago Academy.`
  );
  const whatsappUrl = sanitizedPhone
    ? `https://wa.me/${sanitizedPhone}?text=${whatsappMessage}`
    : `https://wa.me/?text=${whatsappMessage}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      {/* Coluna principal: Player + Ações */}
      <div className="space-y-5">
        <div className="overflow-hidden rounded-[22px] border border-border bg-black shadow-[0_14px_44px_-16px_var(--primary-glow)]">
          <div className="relative aspect-video w-full">
            <iframe
              key={activeLesson.youtube_id}
              src={`https://www.youtube-nocookie.com/embed/${activeLesson.youtube_id}?rel=0&modestbranding=1`}
              title={activeLesson.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 h-full w-full border-0"
            />
          </div>
        </div>

        <Card>
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={isCompleted ? "success" : "accent"}>
                {isCompleted ? "Concluída" : `Aula ${activeIndex + 1} de ${lessons.length}`}
              </Badge>
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5 text-primary" />
                {formatDuration(activeLesson.duration_seconds)}
              </span>
            </div>

            <CardTitle className="text-xl sm:text-2xl">
              {activeLesson.title}
            </CardTitle>

            {activeLesson.description && (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {activeLesson.description}
              </p>
            )}
          </CardHeader>

          <CardContent className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              onClick={handleToggleCompleted}
              variant={isCompleted ? "success" : "default"}
              disabled={isPending}
              className="flex-1 sm:flex-none"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              {isCompleted ? "Aula concluída" : "Marcar como concluída"}
            </Button>

            {nextLesson ? (
              <Button
                variant="outline"
                onClick={() => handleSelectLesson(nextLesson.id)}
                className="flex-1 sm:flex-none"
              >
                Próxima aula
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : nextCourse ? (
              <Button asChild variant="outline" className="flex-1 sm:flex-none">
                <Link href={`/trilhas/${trailSlug}/cursos/${nextCourse.id}`}>
                  Próximo curso
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            ) : null}

            <Button
              asChild
              variant="secondary"
              className="w-full sm:ml-auto sm:w-auto"
            >
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4 text-success" />
                Preciso de ajuda
              </a>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Coluna lateral: Lista de aulas do curso */}
      <Card className="h-fit">
        <CardHeader className="space-y-3 pb-4">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-base">Aulas deste curso</CardTitle>
            <span className="text-xs font-semibold text-accent-foreground">
              {courseProgressPct}%
            </span>
          </div>
          <Progress value={courseProgressPct} />
          <p className="text-xs text-muted-foreground">
            {completedCount} de {lessons.length} aulas concluídas
          </p>
        </CardHeader>

        <CardContent className="space-y-2 pb-5">
          {lessons.map((lesson, idx) => {
            const done = Boolean(completedMap[lesson.id]);
            const isCurrent = lesson.id === activeLesson.id;

            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => handleSelectLesson(lesson.id)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer",
                  isCurrent
                    ? "border-primary/50 bg-primary/12 text-foreground"
                    : "border-transparent bg-secondary/40 text-muted-foreground hover:border-border hover:bg-secondary/75 hover:text-foreground"
                )}
              >
                <div className="mt-0.5 shrink-0">
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 text-success" />
                  ) : isCurrent ? (
                    <Play className="h-4 w-4 fill-primary text-primary" />
                  ) : (
                    <Circle className="h-4 w-4 opacity-50" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <p
                    className={cn(
                      "text-sm leading-snug",
                      isCurrent ? "font-semibold text-foreground" : "font-medium"
                    )}
                  >
                    {idx + 1}. {lesson.title}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatDuration(lesson.duration_seconds)}
                  </p>
                </div>
              </button>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
