"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock,
  Download,
  FileText,
  Loader2,
  MessageCircle,
  Play,
  ThumbsDown,
  ThumbsUp,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import { submitLessonFeedbackAction } from "@/actions/extras";
import { toggleLessonProgressAction } from "@/actions/progress";
import { CertificateDownloadButton } from "@/components/trails/certificate-download-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import type { EnrichedLesson } from "@/lib/data/academy";
import { cn, formatDuration } from "@/lib/utils";

interface CoursePlayerViewProps {
  trailId: string;
  trailSlug: string;
  trailTitle: string;
  trailLessonCount: number;
  trailTotalDurationSeconds: number;
  studentName: string;
  courseId: string;
  courseTitle: string;
  lessons: EnrichedLesson[];
  initialLessonId?: string;
  nextCourse?: { id: string; title: string } | null;
  isLastCourse: boolean;
  requiresQuizPass?: boolean;
  quizPassed?: boolean;
  whatsappSupportNumber: string;
}

export function CoursePlayerView({
  trailId,
  trailSlug,
  trailTitle,
  trailLessonCount,
  trailTotalDurationSeconds,
  studentName,
  courseId,
  courseTitle,
  lessons,
  initialLessonId,
  nextCourse,
  isLastCourse,
  requiresQuizPass = false,
  quizPassed = false,
  whatsappSupportNumber,
}: CoursePlayerViewProps) {
  const router = useRouter();
  const [completedMap, setCompletedMap] = React.useState<Record<string, boolean>>(
    () =>
      Object.fromEntries(lessons.map((lesson) => [lesson.id, lesson.completed]))
  );

  const [feedbackMap, setFeedbackMap] = React.useState<
    Record<string, { helpful: boolean | null; comment: string }>
  >(() =>
    Object.fromEntries(
      lessons.map((l) => [
        l.id,
        { helpful: l.feedbackHelpful, comment: l.feedbackComment || "" },
      ])
    )
  );
  const [showCommentBox, setShowCommentBox] = React.useState(false);
  const [commentDraft, setCommentDraft] = React.useState("");
  const [savingFeedback, setSavingFeedback] = React.useState(false);
  const [finishModalOpen, setFinishModalOpen] = React.useState(false);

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
  const isModuleFinished = lessons.length > 0 && completedCount === lessons.length;
  const quizBlocksFinish = requiresQuizPass && !quizPassed;

  async function handleFinishCourse() {
    if (!activeLesson) return;

    // Se a última aula ainda não estiver marcada, conclui automaticamente antes de finalizar
    if (!completedMap[activeLesson.id]) {
      setCompletedMap((prev) => ({ ...prev, [activeLesson.id]: true }));
      const res = await toggleLessonProgressAction(
        activeLesson.id,
        true,
        trailSlug,
        courseId
      );
      if (res.error) {
        setCompletedMap((prev) => ({ ...prev, [activeLesson.id]: false }));
        toast.error(res.error);
        return;
      }
    }

    router.refresh();
    setFinishModalOpen(true);
    toast.success("Parabéns! Curso finalizado com sucesso!");
  }

  const currentFeedback = activeLesson
    ? feedbackMap[activeLesson.id] || { helpful: null, comment: "" }
    : { helpful: null, comment: "" };

  function handleSelectLesson(lessonId: string) {
    setActiveLessonId(lessonId);
    setShowCommentBox(false);
    setCommentDraft(feedbackMap[lessonId]?.comment || "");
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
          ? completedCount + 1 === lessons.length
            ? isLastCourse
              ? "Módulo concluído! Clique em 'Finalizar curso' para encerrar a trilha."
              : "Módulo concluído automaticamente! Avance para o próximo módulo."
            : "Aula marcada como concluída!"
          : "Marcação de conclusão removida."
      );
      router.refresh();
    });
  }

  async function saveFeedback(helpful: boolean, comment = "") {
    if (!activeLesson) return;
    setSavingFeedback(true);
    const res = await submitLessonFeedbackAction({
      lesson_id: activeLesson.id,
      helpful,
      comment,
    });
    setSavingFeedback(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    setFeedbackMap((prev) => ({
      ...prev,
      [activeLesson.id]: { helpful, comment },
    }));
    setShowCommentBox(false);
    toast.success(
      helpful
        ? "Obrigado pelo retorno!"
        : "Feedback enviado! Vamos usar isso para melhorar esta aula."
    );
  }

  if (!activeLesson) {
    return null;
  }

  const sanitizedPhone = whatsappSupportNumber.replace(/\D/g, "");
  const whatsappMessage = encodeURIComponent(
    `Olá! Tive dúvida na aula "${activeLesson.title}" (${courseTitle} — ${trailTitle}) na Vendpago Academy.`
  );
  const whatsappUrl = sanitizedPhone
    ? `https://wa.me/${sanitizedPhone}?text=${whatsappMessage}`
    : `https://wa.me/?text=${whatsappMessage}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      {/* Coluna principal: Player + Ações + Anexos + Feedback */}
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

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeLesson.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            <Card>
              <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={isCompleted ? "success" : "accent"}>
                {isCompleted
                  ? "Concluída"
                  : `Aula ${activeIndex + 1} de ${lessons.length}`}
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

          <CardContent className="space-y-5 pt-1">
            <div className="flex flex-wrap items-center gap-3">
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
                    Próximo módulo
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              ) : quizBlocksFinish ? (
                <Button asChild variant="default" className="flex-1 sm:flex-none">
                  <a href="#prova">
                    <ClipboardCheck className="h-4 w-4" />
                    Fazer prova para finalizar
                  </a>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="success"
                  onClick={() => void handleFinishCourse()}
                  disabled={isPending}
                  className="flex-1 sm:flex-none"
                >
                  <Trophy className="h-4 w-4" />
                  Finalizar curso
                </Button>
              )}

              <Button
                asChild
                variant="secondary"
                className="w-full sm:ml-auto sm:w-auto"
              >
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4 text-success" />
                  Tive dúvida nesta aula
                </a>
              </Button>
            </div>

            {/* PDFs e Diagramas de ligação anexados */}
            {activeLesson.attachments && activeLesson.attachments.length > 0 && (
              <div className="space-y-2.5 border-t border-border pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Materiais e diagramas de ligação
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {activeLesson.attachments.map((att) => (
                    <a
                      key={att.id}
                      href={att.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-sm transition-colors hover:border-primary/45 hover:bg-secondary/75"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <FileText className="h-4 w-4 shrink-0 text-primary" />
                        <span className="truncate font-medium text-foreground">
                          {att.title}
                        </span>
                      </span>
                      <Download className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Avaliação "Isso resolveu?" */}
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-medium text-foreground">
                  Isso resolveu seu problema?
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={currentFeedback.helpful === true ? "success" : "outline"}
                    disabled={savingFeedback}
                    onClick={() => void saveFeedback(true, "")}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    Sim, resolveu
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={currentFeedback.helpful === false ? "destructive" : "outline"}
                    disabled={savingFeedback}
                    onClick={() => {
                      setCommentDraft(currentFeedback.comment || "");
                      setShowCommentBox(true);
                    }}
                  >
                    <ThumbsDown className="h-3.5 w-3.5" />
                    Ainda não
                  </Button>
                </div>
              </div>

              {showCommentBox && (
                <div className="space-y-2.5 rounded-xl border border-border bg-secondary/30 p-3.5">
                  <p className="text-xs text-muted-foreground">
                    Conte rapidinho o que ficou confuso ou faltando para melhorarmos esta aula:
                  </p>
                  <Textarea
                    value={commentDraft}
                    onChange={(e) => setCommentDraft(e.target.value)}
                    placeholder="Ex.: faltou mostrar o fio azul do chicote..."
                    className="min-h-[70px] text-sm"
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowCommentBox(false)}
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={savingFeedback}
                      onClick={() => void saveFeedback(false, commentDraft)}
                    >
                      {savingFeedback && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Enviar feedback
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Coluna lateral: Lista de aulas do curso */}
      <Card className="h-fit">
        <CardHeader className="space-y-3 pb-4">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-base">Aulas deste módulo</CardTitle>
            {isModuleFinished ? (
              <Badge variant="success">
                <CheckCircle2 className="h-3 w-3" />
                Concluído
              </Badge>
            ) : (
              <span className="text-xs font-semibold text-accent-foreground">
                {courseProgressPct}%
              </span>
            )}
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
                    <motion.div
                      initial={{ scale: 0.5 }}
                      animate={{ scale: [0.5, 1.25, 1] }}
                      transition={{ duration: 0.35 }}
                    >
                      <CheckCircle2 className="h-4 w-4 text-success" />
                    </motion.div>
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
                    {lesson.attachments && lesson.attachments.length > 0 && " • PDF/Diagrama"}
                  </p>
                </div>
              </button>
            );
          })}
        </CardContent>
      </Card>

      {/* Modal comemorativo ao clicar em "Finalizar curso" no último módulo */}
      <Dialog open={finishModalOpen} onOpenChange={setFinishModalOpen}>
        <DialogContent className="max-w-md text-center">
          <DialogHeader className="items-center space-y-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-success/40 bg-success/15 text-success shadow-[0_0_28px_rgba(16,185,129,0.28)]">
              <Trophy className="h-8 w-8" />
            </div>
            <DialogTitle className="text-2xl">Curso finalizado!</DialogTitle>
            <DialogDescription className="text-sm leading-relaxed">
              Parabéns, <strong>{studentName}</strong>! O status da trilha{" "}
              <strong className="text-foreground">{trailTitle}</strong> foi
              atualizado automaticamente para <strong>Concluído</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2.5 pt-2">
            <CertificateDownloadButton
              trailId={trailId}
              trailTitle={trailTitle}
              studentName={studentName}
              lessonCount={trailLessonCount}
              totalDurationSeconds={trailTotalDurationSeconds}
              label="Emitir certificado (PDF)"
              className="w-full"
            />
          </div>

          <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-center">
            <Button asChild variant="outline" className="w-full sm:w-auto">
              <Link href="/certificados">
                <Award className="h-4 w-4" />
                Meus certificados
              </Link>
            </Button>
            <Button asChild variant="ghost" className="w-full sm:w-auto">
              <Link href="/trilhas">Voltar para trilhas</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
