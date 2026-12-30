import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  Sparkles,
} from "lucide-react";
import { MediaCover } from "@/components/shared/media-cover";
import { RedeemCodeDialog } from "@/components/kits/redeem-code-dialog";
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
import type { EnrichedTrail } from "@/lib/data/academy";
import { formatDuration } from "@/lib/utils";

export function TrailCard({ trail }: { trail: EnrichedTrail }) {
  if (!trail.hasAccess) {
    const kitNames = trail.requiredKits.map((k) => k.name).join(" ou ");

    return (
      <Card className="card-lift-glow group flex flex-col overflow-hidden opacity-95">
        <div className="relative">
          <MediaCover
            src={trail.thumbnail_url}
            alt={trail.title}
            locked
            variant="trail"
          />
          <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
            <Badge
              variant="secondary"
              className="bg-background/85 backdrop-blur-md"
            >
              <Lock className="h-3 w-3" />
              Bloqueada
            </Badge>
            {trail.isNew && (
              <Badge
                variant="accent"
                className="badge-pulse-soft bg-background/85 backdrop-blur-md"
              >
                <Sparkles className="h-3 w-3" />
                Novo
              </Badge>
            )}
          </div>
        </div>

        <CardHeader className="flex-1 space-y-2 pb-4">
          <CardTitle className="line-clamp-2 text-lg">{trail.title}</CardTitle>
          <CardDescription className="line-clamp-2">
            {trail.description}
          </CardDescription>
          {kitNames && (
            <p className="pt-1 text-xs font-medium text-accent-foreground">
              Liberada pelo <span className="underline">{kitNames}</span>
            </p>
          )}
        </CardHeader>

        <CardFooter className="pt-0">
          <RedeemCodeDialog
            triggerLabel="Ativar meu código"
            triggerVariant="outline"
            triggerClassName="w-full"
            trailHint={trail.title}
          />
        </CardFooter>
      </Card>
    );
  }

  const ctaLabel = trail.isCompleted
    ? "Revisar trilha"
    : trail.progressPct > 0
      ? "Continuar trilha"
      : "Iniciar trilha";

  return (
    <Card
      featured={trail.progressPct > 0 && !trail.isCompleted}
      className="card-lift-glow group flex flex-col overflow-hidden hover:border-primary/45"
    >
      <Link href={`/trilhas/${trail.slug}`} className="relative block">
        <MediaCover
          src={trail.thumbnail_url}
          alt={trail.title}
          variant="trail"
        />
        <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
          {trail.isCompleted ? (
            <Badge
              variant="success"
              className="bg-background/85 backdrop-blur-md"
            >
              <CheckCircle2 className="h-3 w-3" />
              Concluído
            </Badge>
          ) : trail.isNew ? (
            <Badge
              variant="accent"
              className="bg-background/85 backdrop-blur-md"
            >
              <Sparkles className="h-3 w-3" />
              Novo
            </Badge>
          ) : (
            trail.requiredKits.map((kit) => (
              <Badge
                key={kit.id}
                variant="accent"
                className="bg-background/85 backdrop-blur-md"
              >
                {kit.badge_label}
              </Badge>
            ))
          )}
        </div>
      </Link>

      <CardHeader className="flex-1 space-y-2 pb-3">
        <Link href={`/trilhas/${trail.slug}`} className="hover:underline">
          <CardTitle className="line-clamp-2 text-lg">{trail.title}</CardTitle>
        </Link>
        <CardDescription className="line-clamp-2">
          {trail.description}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3 pb-4">
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-primary" />
            {trail.courseCount}{" "}
            {trail.courseCount === 1 ? "módulo" : "módulos"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-primary" />
            {formatDuration(trail.totalDurationSeconds)}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Progresso</span>
            <span className="font-semibold text-foreground">
              {trail.progressPct}%
            </span>
          </div>
          <Progress value={trail.progressPct} />
        </div>
      </CardContent>

      <CardFooter className="pt-0">
        <Button asChild className="w-full">
          <Link href={`/trilhas/${trail.slug}`}>
            {ctaLabel}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
