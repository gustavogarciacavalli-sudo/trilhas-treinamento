"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  FileText,
  History,
  Lock,
  MessageCircle,
  PlayCircle,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  getHighlightParts,
  searchLessons,
  searchLockedTrails,
  type SearchableLesson,
  type SearchableLockedTrail,
} from "@/lib/search/academy-search-engine";
import { cn, formatDuration } from "@/lib/utils";

type StatusFilter = "todas" | "pendentes" | "concluidas" | "anexos";
type SortOrder = "relevancia" | "rapidas" | "ordem";

const QUICK_TERMS = [
  "Payblu",
  "maquininha",
  "ERP",
  "LED",
  "Pix",
  "trava não abre",
  "rede offline",
  "instalação",
];

const RECENT_STORAGE_KEY = "vendpago_recent_searches";
const MAX_RECENT = 6;

function HighlightText({
  text,
  terms,
}: {
  text: string;
  terms: string[];
}) {
  const parts = getHighlightParts(text, terms);
  return (
    <>
      {parts.map((part, idx) =>
        part.matched ? (
          <mark
            key={idx}
            className="rounded bg-primary/20 px-0.5 font-semibold text-foreground"
          >
            {part.text}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part.text}</React.Fragment>
        )
      )}
    </>
  );
}

interface AcademySearchClientProps {
  items: SearchableLesson[];
  lockedTrails?: SearchableLockedTrail[];
  initialQuery?: string;
  initialTrail?: string;
  initialStatus?: StatusFilter;
  initialSort?: SortOrder;
  whatsappSupportNumber?: string;
  studentName?: string;
}

export function AcademySearchClient({
  items,
  lockedTrails = [],
  initialQuery = "",
  initialTrail = "todas",
  initialStatus = "todas",
  initialSort = "relevancia",
  whatsappSupportNumber = "",
  studentName = "",
}: AcademySearchClientProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [query, setQuery] = React.useState(initialQuery);
  const [selectedTrail, setSelectedTrail] = React.useState(initialTrail);
  const [statusFilter, setStatusFilter] =
    React.useState<StatusFilter>(initialStatus);
  const [sortOrder, setSortOrder] = React.useState<SortOrder>(initialSort);
  const [recentSearches, setRecentSearches] = React.useState<string[]>([]);
  const [showAllUnfiltered, setShowAllUnfiltered] = React.useState(false);

  // Carrega buscas recentes do localStorage
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setRecentSearches(
            parsed.filter((s): s is string => typeof s === "string").slice(0, MAX_RECENT)
          );
        }
      }
    } catch {
      // ignora
    }
  }, []);

  // Atalho "/" e "Ctrl+K" / "Cmd+K" para focar rapidamente na busca
  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Sincroniza filtros com a URL (permite compartilhar links de busca no WhatsApp)
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (selectedTrail !== "todas") params.set("trilha", selectedTrail);
      if (statusFilter !== "todas") params.set("status", statusFilter);
      if (sortOrder !== "relevancia") params.set("ordem", sortOrder);
      const qs = params.toString();
      const targetUrl = qs ? `/buscar?${qs}` : "/buscar";
      window.history.replaceState(null, "", targetUrl);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query, selectedTrail, statusFilter, sortOrder]);

  function persistRecent(term: string) {
    const clean = term.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const next = [
        clean,
        ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase()),
      ].slice(0, MAX_RECENT);
      try {
        window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignora
      }
      return next;
    });
  }

  function removeRecent(term: string) {
    setRecentSearches((prev) => {
      const next = prev.filter((t) => t !== term);
      try {
        window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignora
      }
      return next;
    });
  }

  function clearAllRecent() {
    setRecentSearches([]);
    try {
      window.localStorage.removeItem(RECENT_STORAGE_KEY);
    } catch {
      // ignora
    }
  }

  function applyQuery(nextTerm: string) {
    setQuery(nextTerm);
    setShowAllUnfiltered(false);
    persistRecent(nextTerm);
    inputRef.current?.focus();
  }

  function resetFilters() {
    setSelectedTrail("todas");
    setStatusFilter("todas");
    setSortOrder("relevancia");
  }

  // Lista única de trilhas liberadas
  const availableTrails = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      if (!map.has(item.trailSlug)) {
        map.set(item.trailSlug, item.trailTitle);
      }
    }
    return Array.from(map.entries()).map(([slug, title]) => ({ slug, title }));
  }, [items]);

  // Busca inteligente com pesos, sinônimos e tolerância a erro de digitação
  const searchOutput = React.useMemo(
    () => searchLessons(items, query),
    [items, query]
  );

  // Contagem por trilha considerando a busca textual + filtro de status
  const trailCounts = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of searchOutput.results) {
      if (statusFilter === "pendentes" && entry.item.completed) continue;
      if (statusFilter === "concluidas" && !entry.item.completed) continue;
      if (statusFilter === "anexos" && entry.item.attachments.length === 0)
        continue;
      counts.set(
        entry.item.trailSlug,
        (counts.get(entry.item.trailSlug) || 0) + 1
      );
    }
    return counts;
  }, [searchOutput.results, statusFilter]);

  // Aplica filtros de trilha, status e ordenação
  const filteredResults = React.useMemo(() => {
    const list = searchOutput.results.filter(({ item }) => {
      if (selectedTrail !== "todas" && item.trailSlug !== selectedTrail) {
        return false;
      }
      if (statusFilter === "pendentes" && item.completed) return false;
      if (statusFilter === "concluidas" && !item.completed) return false;
      if (statusFilter === "anexos" && item.attachments.length === 0) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortOrder === "rapidas") {
      sorted.sort((a, b) => a.item.durationSeconds - b.item.durationSeconds);
    } else if (sortOrder === "ordem") {
      sorted.sort((a, b) => a.item.orderRank - b.item.orderRank);
    } else if (searchOutput.tokens.length === 0) {
      sorted.sort((a, b) => a.item.orderRank - b.item.orderRank);
    }
    return sorted;
  }, [
    searchOutput.results,
    searchOutput.tokens.length,
    selectedTrail,
    statusFilter,
    sortOrder,
  ]);

  // Trilhas bloqueadas relacionadas (apenas metadados públicos: título, descrição e kit)
  const matchingLockedTrails = React.useMemo(
    () => searchLockedTrails(lockedTrails, query),
    [lockedTrails, query]
  );

  const hasActiveFilters =
    selectedTrail !== "todas" ||
    statusFilter !== "todas" ||
    sortOrder !== "relevancia";

  const hasQuery = searchOutput.tokens.length > 0;
  const visibleResults =
    !hasQuery && !showAllUnfiltered
      ? filteredResults.slice(0, 12)
      : filteredResults;

  const cleanPhone = whatsappSupportNumber.replace(/\D/g, "");
  const whatsappText = encodeURIComponent(
    `Olá! Sou ${studentName || "aluno"} da Vendpago Academy e não encontrei ajuda para: "${query.trim() || "minha dúvida em campo"}". Pode me orientar?`
  );
  const whatsappUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${whatsappText}`
    : `https://wa.me/?text=${whatsappText}`;

  const statusTabs: { value: StatusFilter; label: string }[] = [
    { value: "todas", label: "Todas" },
    { value: "pendentes", label: "Não concluídas" },
    { value: "concluidas", label: "Concluídas" },
    { value: "anexos", label: "Com PDF" },
  ];

  return (
    <div className="space-y-6">
      {/* Barra de busca + atalho */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          persistRecent(query);
        }}
        className="space-y-3"
      >
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-primary" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowAllUnfiltered(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape" && query) {
                e.preventDefault();
                setQuery("");
              }
            }}
            placeholder='Ex.: "trava não abre", "Payblu piscando", "diagrama", "ERP"...'
            aria-label="Buscar aulas, problemas ou equipamentos"
            className="h-13 pl-12 pr-24 text-base"
            autoFocus
          />
          <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
                aria-label="Limpar busca"
                className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <kbd className="hidden rounded-md border border-border bg-secondary/70 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-block">
                Ctrl K
              </kbd>
            )}
          </div>
        </div>

        {/* Sugestões rápidas */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Sugestões:</span>
          {QUICK_TERMS.map((term) => {
            const active = query.trim().toLowerCase() === term.toLowerCase();
            return (
              <button
                key={term}
                type="button"
                onClick={() => applyQuery(term)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "border-primary/60 bg-primary/15 text-foreground"
                    : "border-border bg-secondary/45 text-muted-foreground hover:border-primary/45 hover:text-foreground"
                )}
              >
                {term}
              </button>
            );
          })}
        </div>

        {/* Buscas recentes */}
        {recentSearches.length > 0 && !query.trim() && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <History className="h-3.5 w-3.5" />
              Recentes:
            </span>
            {recentSearches.map((term) => (
              <span
                key={term}
                className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-card/80 pl-3 pr-1.5 py-0.5 text-xs text-muted-foreground"
              >
                <button
                  type="button"
                  onClick={() => applyQuery(term)}
                  className="hover:text-foreground cursor-pointer"
                >
                  {term}
                </button>
                <button
                  type="button"
                  onClick={() => removeRecent(term)}
                  aria-label={`Remover "${term}" do histórico`}
                  className="rounded-full p-0.5 hover:bg-secondary hover:text-foreground cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={clearAllRecent}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              Limpar
            </button>
          </div>
        )}
      </form>

      {/* Filtros por trilha, status e ordenação */}
      <Card className="border-border/80 bg-card/65">
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
                Status:
              </span>
              {statusTabs.map((tab) => {
                const active = statusFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setStatusFilter(tab.value)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                      active
                        ? "border-primary/50 bg-primary/15 text-foreground"
                        : "border-transparent bg-secondary/45 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="search-sort"
                className="text-xs font-medium text-muted-foreground"
              >
                Ordenar:
              </label>
              <select
                id="search-sort"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                className="h-8 rounded-lg border border-border bg-background/80 px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="relevancia">Mais relevantes</option>
                <option value="rapidas">Mais rápidas primeiro</option>
                <option value="ordem">Ordem da trilha</option>
              </select>
            </div>
          </div>

          {availableTrails.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-3">
              <span className="mr-1 text-xs font-medium text-muted-foreground">
                Trilha:
              </span>
              <button
                type="button"
                onClick={() => setSelectedTrail("todas")}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer",
                  selectedTrail === "todas"
                    ? "border-primary/50 bg-primary/15 text-foreground"
                    : "border-border bg-secondary/35 text-muted-foreground hover:text-foreground"
                )}
              >
                Todas ({Array.from(trailCounts.values()).reduce((a, b) => a + b, 0)})
              </button>
              {availableTrails.map((trail) => {
                const count = trailCounts.get(trail.slug) || 0;
                const active = selectedTrail === trail.slug;
                return (
                  <button
                    key={trail.slug}
                    type="button"
                    onClick={() => setSelectedTrail(trail.slug)}
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer",
                      active
                        ? "border-primary/50 bg-primary/15 text-foreground"
                        : "border-border bg-secondary/35 text-muted-foreground hover:text-foreground",
                      count === 0 && !active && "opacity-55"
                    )}
                  >
                    {trail.title} ({count})
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Aviso quando sinônimos/tolerância a erro ampliaram a busca */}
      {hasQuery && searchOutput.usedFallback && filteredResults.length > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs text-foreground">
          <Sparkles className="h-4 w-4 shrink-0 text-primary" />
          <span>
            Não encontramos correspondência exata para{" "}
            <strong>&ldquo;{query.trim()}&rdquo;</strong> — exibindo resultados
            aproximados e termos relacionados.
          </span>
        </div>
      )}

      {/* Resultados liberados */}
      {filteredResults.length === 0 ? (
        <EmptyState
          icon={Search}
          title={
            hasQuery
              ? `Nenhum resultado para "${query.trim()}"`
              : "Nenhuma aula encontrada com esses filtros"
          }
          description="Tente termos mais curtos (ex.: Payblu, rede, LED, pagamento) ou fale diretamente com nosso suporte técnico pelo WhatsApp."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              {hasActiveFilters && (
                <Button variant="outline" onClick={resetFilters}>
                  Limpar filtros
                </Button>
              )}
              {query && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                >
                  Limpar busca
                </Button>
              )}
              <Button asChild>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="h-4 w-4" />
                  Perguntar no WhatsApp
                </a>
              </Button>
            </div>
          }
        />
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              {!hasQuery && !hasActiveFilters
                ? `Mostrando ${visibleResults.length} de ${filteredResults.length} aulas liberadas na sua conta`
                : `${filteredResults.length} ${filteredResults.length === 1 ? "resultado encontrado" : "resultados encontrados"}`}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-medium text-primary hover:underline cursor-pointer"
              >
                Limpar filtros
              </button>
            )}
          </div>

          <div className="grid gap-3">
            {visibleResults.map(({ item, matchedTerms, matchedAttachments, matchKind }) => (
              <Card
                key={item.lessonId}
                className="transition-colors hover:border-primary/45"
              >
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="accent">{item.trailTitle}</Badge>
                      <span className="text-xs text-muted-foreground">
                        <HighlightText
                          text={item.courseTitle}
                          terms={matchedTerms}
                        />
                      </span>
                      {item.completed && (
                        <Badge variant="success">Concluída</Badge>
                      )}
                      {hasQuery && matchKind === "exact" && (
                        <Badge variant="outline" className="text-[10px]">
                          Relevante
                        </Badge>
                      )}
                    </div>

                    <h3 className="text-base font-semibold text-foreground">
                      <HighlightText
                        text={item.lessonTitle}
                        terms={matchedTerms}
                      />
                    </h3>

                    {item.lessonDescription && (
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        <HighlightText
                          text={item.lessonDescription}
                          terms={matchedTerms}
                        />
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-primary" />
                        {formatDuration(item.durationSeconds)}
                      </span>
                      {item.attachments.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-foreground/85">
                          <FileText className="h-3.5 w-3.5 text-primary" />
                          {matchedAttachments.length > 0 ? (
                            <span>
                              Anexo:{" "}
                              <HighlightText
                                text={matchedAttachments[0].title}
                                terms={matchedTerms}
                              />
                            </span>
                          ) : (
                            <span>
                              {item.attachments.length}{" "}
                              {item.attachments.length === 1
                                ? "material PDF"
                                : "materiais PDF"}
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  <Button
                    asChild
                    size="sm"
                    className="w-full shrink-0 sm:w-auto"
                    onClick={() => {
                      if (query.trim()) persistRecent(query);
                    }}
                  >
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

          {!hasQuery && !showAllUnfiltered && filteredResults.length > 12 && (
            <div className="flex justify-center pt-1">
              <Button
                variant="outline"
                onClick={() => setShowAllUnfiltered(true)}
              >
                Ver todas as {filteredResults.length} aulas
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Trilhas/Kits bloqueados que combinam com a busca (sem expor vídeos ou aulas) */}
      {matchingLockedTrails.length > 0 && (
        <div className="space-y-3 border-t border-border/70 pt-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Lock className="h-4 w-4 text-muted-foreground" />
            <span>Disponível em outros kits</span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {matchingLockedTrails.map(({ trail, matchedTerms }) => (
              <Card
                key={trail.id}
                className="border-dashed border-border/90 bg-card/45"
              >
                <CardContent className="flex h-full flex-col justify-between gap-3 p-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="gap-1">
                        <Lock className="h-3 w-3" />
                        Bloqueada
                      </Badge>
                      {trail.requiredKitNames.map((kitName) => (
                        <Badge key={kitName} variant="secondary">
                          {kitName}
                        </Badge>
                      ))}
                    </div>
                    <h4 className="text-sm font-semibold text-foreground">
                      <HighlightText text={trail.title} terms={matchedTerms} />
                    </h4>
                    <p className="line-clamp-2 text-xs text-muted-foreground">
                      <HighlightText
                        text={trail.description}
                        terms={matchedTerms}
                      />
                    </p>
                  </div>
                  <Button asChild size="sm" variant="outline" className="w-full sm:w-auto self-start">
                    <Link href="/ativar">Tenho um código</Link>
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
