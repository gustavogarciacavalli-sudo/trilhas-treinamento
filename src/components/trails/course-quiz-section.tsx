"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Lock,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { submitQuizAttemptAction, type SubmitQuizResult } from "@/actions/quiz";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { StudentQuizData } from "@/types/database";
import { cn } from "@/lib/utils";

interface CourseQuizSectionProps {
  quiz: StudentQuizData;
  trailSlug: string;
  courseId: string;
  nextCourse?: { id: string; title: string } | null;
}

export function CourseQuizSection({
  quiz,
  trailSlug,
  courseId,
  nextCourse,
}: CourseQuizSectionProps) {
  const router = useRouter();
  const [answers, setAnswers] = React.useState<Record<string, number>>({});
  const [lastResult, setLastResult] = React.useState<SubmitQuizResult | null>(null);
  const [passed, setPassed] = React.useState<boolean>(quiz.passed);
  const [isPending, startTransition] = React.useTransition();

  if (!quiz.questions || quiz.questions.length === 0) {
    return null;
  }

  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === quiz.questions.length;

  function selectOption(questionId: string, optionIndex: number) {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  }

  function handleReset() {
    setAnswers({});
    setLastResult(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!allAnswered) {
      toast.error("Responda todas as perguntas antes de enviar.");
      return;
    }

    startTransition(async () => {
      const res = await submitQuizAttemptAction(
        quiz.id,
        answers,
        trailSlug,
        courseId
      );

      if (res.error) {
        toast.error(res.error);
        return;
      }

      setLastResult(res);
      if (res.passed) {
        setPassed(true);
        toast.success(
          `Parabéns! Você atingiu ${res.score_pct}% e foi aprovado!`
        );
      } else {
        toast.error(
          `Você atingiu ${res.score_pct}%. A nota mínima é ${quiz.passing_score}%. Tente novamente!`
        );
      }
      router.refresh();
    });
  }

  return (
    <Card id="prova" featured={!passed} className="mt-2">
      <CardHeader className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={passed ? "success" : "accent"}>
            {passed ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Aprovado
              </>
            ) : (
              <>
                <ClipboardCheck className="h-3.5 w-3.5" />
                Avaliação do curso
              </>
            )}
          </Badge>

          {quiz.lock_next_course && !passed && (
            <Badge variant="warning">
              <Lock className="h-3 w-3" />
              Obrigatória para liberar o próximo curso
            </Badge>
          )}

          <span className="text-xs text-muted-foreground">
            Nota mínima: <strong>{quiz.passing_score}%</strong>
            {quiz.best_score !== null && ` • Sua melhor nota: ${quiz.best_score}%`}
          </span>
        </div>

        <CardTitle className="text-xl sm:text-2xl">{quiz.title}</CardTitle>
        {quiz.description && (
          <CardDescription>{quiz.description}</CardDescription>
        )}
      </CardHeader>

      <CardContent className="space-y-6">
        {lastResult && (
          <div
            role="status"
            className={cn(
              "flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between",
              lastResult.passed
                ? "border-success/40 bg-success/10 text-success"
                : "border-destructive/40 bg-destructive/10 text-destructive"
            )}
          >
            <div className="flex items-start gap-3">
              {lastResult.passed ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
              )}
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">
                  {lastResult.passed
                    ? `Aprovado com ${lastResult.score_pct}%!`
                    : `Nota: ${lastResult.score_pct}% (mínimo exigido: ${quiz.passing_score}%)`}
                </p>
                <p className="text-xs opacity-90">
                  Você acertou {lastResult.correct_count} de{" "}
                  {lastResult.total_questions} perguntas.
                  {lastResult.passed && nextCourse
                    ? ` O curso "${nextCourse.title}" já está liberado!`
                    : !lastResult.passed
                      ? " Revise as aulas e tente novamente."
                      : ""}
                </p>
              </div>
            </div>

            {lastResult.passed && nextCourse ? (
              <Button asChild variant="success" className="shrink-0">
                <Link href={`/trilhas/${trailSlug}/cursos/${nextCourse.id}`}>
                  Ir para próximo curso
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            ) : (
              !lastResult.passed && (
                <Button variant="outline" size="sm" onClick={handleReset}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Tentar novamente
                </Button>
              )
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {quiz.questions.map((q, qIdx) => {
            const chosen = answers[q.id];
            return (
              <div
                key={q.id}
                className="space-y-3 rounded-2xl border border-border bg-secondary/25 p-4 sm:p-5"
              >
                <p className="text-sm font-semibold text-foreground sm:text-base">
                  {qIdx + 1}. {q.prompt}
                </p>

                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const selected = chosen === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => selectOption(q.id, optIdx)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all cursor-pointer",
                          selected
                            ? "border-primary bg-primary/14 font-medium text-foreground"
                            : "border-border/80 bg-card/70 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold",
                            selected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-muted-foreground/40 text-muted-foreground"
                          )}
                        >
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                        <span className="flex-1">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-muted-foreground">
              {answeredCount} de {quiz.questions.length} respondidas
            </p>

            <div className="flex flex-wrap items-center gap-2">
              {passed && nextCourse && (
                <Button asChild variant="outline">
                  <Link href={`/trilhas/${trailSlug}/cursos/${nextCourse.id}`}>
                    Próximo curso
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              )}
              <Button type="submit" disabled={isPending || !allAnswered}>
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Corrigindo...
                  </>
                ) : (
                  <>
                    <ClipboardCheck className="h-4 w-4" />
                    {passed ? "Refazer prova" : "Enviar respostas"}
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
