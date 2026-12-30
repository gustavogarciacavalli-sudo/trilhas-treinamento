"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Clock, PlayCircle, Search, X } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDuration } from "@/lib/utils";

export interface SearchableLesson {
  lessonId: string;
  lessonTitle: string;
  lessonDescription: string;
  durationSeconds: number;
  courseId: string;
  courseTitle: string;
  trailSlug: string;
  trailTitle: string;
  completed: boolean;
}

const QUICK_TERMS = [
  "Payblu",
  "maquininha",
  "ERP",
  "LED",
  "Pix",
  "pagamento",
  "trava",
];

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function AcademySearchClient({
  items,
  initialQuery = "",
}: {
  items: SearchableLesson[];
  initialQuery?: string;
}) {
  const [query, setQuery] = React.useState(initialQuery);
  const terms = normalize(query)
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  const results = React.useMemo(() => {
    if (terms.length === 0) return items.slice(0, 12);
    return items.filter((item) => {
      const haystack = normalize(
        `${item.lessonTitle} ${item.lessonDescription} ${item.courseTitle} ${item.trailTitle}`
      );
      return terms.every((t) => haystack.includes(t));
    });
  }, [items, terms]);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-primary" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Busque por problema ou equipamento (ex.: "trava não abre", "Payblu", "ERP")...'
            className="h-13 pl-12 pr-10 text-base"
            autoFocus
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Limpar busca"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Sugestões:</span>
          {QUICK_TERMS.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => setQuery(term)}
              className="rounded-full border border-border bg-secondary/45 px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/45 hover:text-foreground cursor-pointer"
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon={Search}
          title={`Nenhum resultado para "${query}"`}
          description="Tente buscar por palavras mais curtas (ex.: Payblu, rede, LED, pagamento) ou fale com o suporte pelo WhatsApp."
          action={
            <Button variant="outline" onClick={() => setQuery("")}>
              Limpar busca
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            {terms.length === 0
              ? `Mostrando ${results.length} aulas liberadas na sua conta`
              : `${results.length} ${results.length === 1 ? "resultado encontrado" : "resultados encontrados"}`}
          </p>

          <div className="grid gap-3">
            {results.map((item) => (
              <Card
                key={item.lessonId}
                className="transition-colors hover:border-primary/45"
              >
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="accent">{item.trailTitle}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {item.courseTitle}
                      </span>
                      {item.completed && (
                        <Badge variant="success">Concluída</Badge>
                      )}
                    </div>

                    <h3 className="text-base font-semibold text-foreground">
                      {item.lessonTitle}
                    </h3>

                    {item.lessonDescription && (
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {item.lessonDescription}
                      </p>
                    )}

                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3.5 w-3.5 text-primary" />
                      {formatDuration(item.durationSeconds)}
                    </span>
                  </div>

                  <Button asChild size="sm" className="w-full shrink-0 sm:w-auto">
                    <Link
                      href={`/trilhas/${item.trailSlug}/cursos/${item.courseId}?aula=${item.lessonId}`}
                    >
                      <PlayCircle className="h-4 w-4" />
                      Assistir
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
