"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteCourseQuizAction,
  saveCourseQuizAction,
  type QuizQuestionInput,
} from "@/actions/admin";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { CourseQuiz, Module, QuizQuestion } from "@/types/database";

interface QuizEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  course: Module | null;
  existingQuiz: CourseQuiz | null;
  existingQuestions: QuizQuestion[];
}

function makeEmptyQuestion(): QuizQuestionInput {
  return {
    prompt: "",
    options: ["", "", ""],
    correct_option_index: 0,
  };
}

export function QuizEditorDialog({
  open,
  onOpenChange,
  course,
  existingQuiz,
  existingQuestions,
}: QuizEditorDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  const [title, setTitle] = React.useState("Avaliação do Módulo");
  const [description, setDescription] = React.useState("");
  const [passingScore, setPassingScore] = React.useState("70");
  const [isActive, setIsActive] = React.useState(true);
  const [lockNextCourse, setLockNextCourse] = React.useState(true);
  const [questions, setQuestions] = React.useState<QuizQuestionInput[]>([
    makeEmptyQuestion(),
  ]);

  React.useEffect(() => {
    if (!open || !course) return;
    if (existingQuiz) {
      setTitle(existingQuiz.title);
      setDescription(existingQuiz.description);
      setPassingScore(String(existingQuiz.passing_score));
      setIsActive(existingQuiz.is_active);
      setLockNextCourse(existingQuiz.lock_next_course);
    } else {
      setTitle(`Prova: ${course.title}`);
      setDescription("Responda corretamente para liberar o próximo módulo da trilha.");
      setPassingScore("70");
      setIsActive(true);
      setLockNextCourse(true);
    }

    if (existingQuestions.length > 0) {
      setQuestions(
        [...existingQuestions]
          .sort((a, b) => a.order_index - b.order_index)
          .map((q) => ({
            id: q.id,
            prompt: q.prompt,
            options: Array.isArray(q.options) && q.options.length >= 2
              ? [...q.options]
              : ["", ""],
            correct_option_index: q.correct_option_index,
          }))
      );
    } else {
      setQuestions([makeEmptyQuestion()]);
    }
  }, [open, course, existingQuiz, existingQuestions]);

  function addQuestion() {
    setQuestions((prev) => [...prev, makeEmptyQuestion()]);
  }

  function removeQuestion(qIdx: number) {
    setQuestions((prev) => prev.filter((_, idx) => idx !== qIdx));
  }

  function updatePrompt(qIdx: number, value: string) {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === qIdx ? { ...q, prompt: value } : q))
    );
  }

  function updateOption(qIdx: number, optIdx: number, value: string) {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIdx) return q;
        const nextOpts = [...q.options];
        nextOpts[optIdx] = value;
        return { ...q, options: nextOpts };
      })
    );
  }

  function addOption(qIdx: number) {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIdx || q.options.length >= 5) return q;
        return { ...q, options: [...q.options, ""] };
      })
    );
  }

  function removeOption(qIdx: number, optIdx: number) {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIdx || q.options.length <= 2) return q;
        const nextOpts = q.options.filter((_, i) => i !== optIdx);
        const nextCorrect =
          q.correct_option_index >= nextOpts.length
            ? 0
            : q.correct_option_index === optIdx
              ? 0
              : q.correct_option_index > optIdx
                ? q.correct_option_index - 1
                : q.correct_option_index;
        return { ...q, options: nextOpts, correct_option_index: nextCorrect };
      })
    );
  }

  function setCorrectOption(qIdx: number, optIdx: number) {
    setQuestions((prev) =>
      prev.map((q, idx) =>
        idx === qIdx ? { ...q, correct_option_index: optIdx } : q
      )
    );
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!course) return;

    startTransition(async () => {
      const res = await saveCourseQuizAction({
        module_id: course.id,
        title,
        description,
        passing_score: Number(passingScore) || 70,
        is_active: isActive,
        lock_next_course: lockNextCourse,
        questions,
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message || "Prova salva!");
      onOpenChange(false);
      router.refresh();
    });
  }

  function handleDeleteQuiz() {
    if (!existingQuiz) return;
    if (!window.confirm("Remover esta prova e liberar automaticamente o próximo módulo?")) {
      return;
    }

    startTransition(async () => {
      const res = await deleteCourseQuizAction(existingQuiz.id);
      if (res.error) toast.error(res.error);
      else {
        toast.success("Prova removida.");
        onOpenChange(false);
        router.refresh();
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-primary" />
            Prova do módulo {course ? `— ${course.title}` : ""}
          </DialogTitle>
          <DialogDescription>
            Crie perguntas de múltipla escolha e defina se o aluno precisa ser
            aprovado para desbloquear os próximos módulos da trilha.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-[1fr_130px]">
            <div className="space-y-2">
              <Label htmlFor="quiz-title">Título da prova</Label>
              <Input
                id="quiz-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="quiz-score">Nota mínima (%)</Label>
              <Input
                id="quiz-score"
                type="number"
                min={1}
                max={100}
                value={passingScore}
                onChange={(e) => setPassingScore(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="quiz-desc">Instruções para o aluno</Label>
            <Textarea
              id="quiz-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex.: Acerte pelo menos 70% para liberar a próxima etapa."
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/25 px-3.5 py-2.5">
              <div>
                <p className="text-sm font-medium text-foreground">Prova ativa</p>
                <p className="text-[11px] text-muted-foreground">Visível aos alunos</p>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/25 px-3.5 py-2.5">
              <div>
                <p className="text-sm font-medium text-foreground">Travar próximo</p>
                <p className="text-[11px] text-muted-foreground">
                  Exige aprovação para avançar
                </p>
              </div>
              <Switch
                checked={lockNextCourse}
                onCheckedChange={setLockNextCourse}
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-border pt-4">
            <div className="flex items-center justify-between">
              <Label className="text-base">
                Perguntas ({questions.length})
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addQuestion}
              >
                <Plus className="h-3.5 w-3.5" />
                Nova pergunta
              </Button>
            </div>

            <div className="space-y-4">
              {questions.map((q, qIdx) => (
                <div
                  key={qIdx}
                  className="space-y-3 rounded-xl border border-border bg-secondary/20 p-4"
                >
                  <div className="flex items-start gap-2">
                    <div className="flex-1 space-y-1.5">
                      <Label htmlFor={`q-prompt-${qIdx}`}>
                        Pergunta {qIdx + 1}
                      </Label>
                      <Input
                        id={`q-prompt-${qIdx}`}
                        value={q.prompt}
                        onChange={(e) => updatePrompt(qIdx, e.target.value)}
                        placeholder="Digite o enunciado da pergunta..."
                      />
                    </div>
                    {questions.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeQuestion(qIdx)}
                        className="mt-6 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        title="Remover pergunta"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">
                      Alternativas (clique no círculo para marcar a correta):
                    </p>
                    {q.options.map((opt, optIdx) => {
                      const isCorrect = q.correct_option_index === optIdx;
                      return (
                        <div key={optIdx} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setCorrectOption(qIdx, optIdx)}
                            title={isCorrect ? "Resposta correta" : "Marcar como correta"}
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                              isCorrect
                                ? "border-success bg-success text-success-foreground"
                                : "border-border bg-card text-muted-foreground hover:border-primary"
                            }`}
                          >
                            {isCorrect ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : (
                              String.fromCharCode(65 + optIdx)
                            )}
                          </button>

                          <Input
                            value={opt}
                            onChange={(e) =>
                              updateOption(qIdx, optIdx, e.target.value)
                            }
                            placeholder={`Alternativa ${String.fromCharCode(65 + optIdx)}`}
                            className="h-9 text-sm"
                          />

                          {q.options.length > 2 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeOption(qIdx, optIdx)}
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      );
                    })}

                    {q.options.length < 5 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => addOption(qIdx)}
                        className="text-xs"
                      >
                        <Plus className="h-3 w-3" />
                        Adicionar alternativa
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
            <div>
              {existingQuiz && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleDeleteQuiz}
                  disabled={isPending}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                  Excluir prova
                </Button>
              )}
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Salvar prova
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
