"use client";

import { Download, ThumbsDown, ThumbsUp, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export interface StudentReportRow {
  userId: string;
  fullName: string;
  email: string;
  kitsCount: number;
  completedLessons: number;
  totalAvailableLessons: number;
  progressPct: number;
  lastActivity: string;
}

export interface LessonQualityRow {
  lessonId: string;
  lessonTitle: string;
  trailTitle: string;
  completionsCount: number;
  helpfulYes: number;
  helpfulNo: number;
  abandonScore: number;
}

function escapeCsv(val: string | number): string {
  const s = String(val ?? "");
  if (s.includes(";") || s.includes('"') || s.includes("\n")) {
    return `"${s.replaceAll('"', '""')}"`;
  }
  return s;
}

export function AdminReportsClient({
  students,
  lessonQuality,
}: {
  students: StudentReportRow[];
  lessonQuality: LessonQualityRow[];
}) {
  function exportStudentsCsv() {
    const header = [
      "Aluno",
      "Email",
      "Kits Ativos",
      "Aulas Concluidas",
      "Aulas Liberadas",
      "Progresso (%)",
      "Ultima Atividade",
    ].join(";");

    const lines = students.map((s) =>
      [
        escapeCsv(s.fullName),
        escapeCsv(s.email),
        s.kitsCount,
        s.completedLessons,
        s.totalAvailableLessons,
        s.progressPct,
        escapeCsv(s.lastActivity),
      ].join(";")
    );

    const blob = new Blob(["\uFEFF" + [header, ...lines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `relatorio-alunos-vendpago-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.045em] text-foreground">
            Relatórios e Qualidade das Aulas
          </h1>
          <p className="text-sm text-muted-foreground">
            Acompanhe o progresso por aluno e identifique aulas com baixa conclusão ou feedback negativo.
          </p>
        </div>

        <Button onClick={exportStudentsCsv} variant="outline">
          <Download className="h-4 w-4" />
          Exportar CSV
        </Button>
      </div>

      {/* Progresso por aluno */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="h-4 w-4 text-primary" />
            Progresso por aluno ({students.length})
          </CardTitle>
          <CardDescription>
            Percentual calculado sobre as aulas liberadas pelos kits de cada aluno.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {students.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum aluno cadastrado.
            </p>
          ) : (
            students.map((s) => (
              <div
                key={s.userId}
                className="flex flex-col gap-3 rounded-xl border border-border/70 bg-secondary/25 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-semibold text-foreground">
                      {s.fullName}
                    </p>
                    <Badge variant="accent">
                      {s.kitsCount} {s.kitsCount === 1 ? "kit" : "kits"}
                    </Badge>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {s.email || "—"} • Última atividade: {s.lastActivity}
                  </p>
                </div>

                <div className="w-full space-y-1 sm:w-56">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      {s.completedLessons}/{s.totalAvailableLessons} aulas
                    </span>
                    <span className="font-semibold text-foreground">
                      {s.progressPct}%
                    </span>
                  </div>
                  <Progress value={s.progressPct} />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Aulas com menor conclusão / feedback */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Aulas para atenção (abandono e avaliação)
          </CardTitle>
          <CardDescription>
            Ordenadas por menor número de conclusões e maior quantidade de &quot;Ainda não resolveu&quot;.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {lessonQuality.slice(0, 15).map((item) => (
            <div
              key={item.lessonId}
              className="flex flex-col gap-2 rounded-xl border border-border/70 bg-secondary/25 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {item.lessonTitle}
                </p>
                <p className="text-xs text-muted-foreground">
                  {item.trailTitle} • {item.completionsCount} conclusões
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Badge variant="success">
                  <ThumbsUp className="h-3 w-3" />
                  {item.helpfulYes}
                </Badge>
                <Badge variant={item.helpfulNo > 0 ? "destructive" : "secondary"}>
                  <ThumbsDown className="h-3 w-3" />
                  {item.helpfulNo}
                </Badge>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
