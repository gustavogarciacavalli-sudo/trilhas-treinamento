import { type LucideIcon } from "lucide-react";
import { AnimatedCounter } from "@/components/shared/motion-primitives";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon: LucideIcon;
  featured?: boolean;
  className?: string;
}

export function StatCard({
  label,
  value,
  helper,
  icon: Icon,
  featured = false,
  className,
}: StatCardProps) {
  return (
    <Card featured={featured} className={cn("card-lift-glow overflow-hidden", className)}>
      <CardContent className="flex items-start justify-between gap-4 p-5 sm:p-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className="text-3xl font-bold tracking-[-0.05em] text-foreground">
            <AnimatedCounter value={value} />
          </p>
          {helper && (
            <p className="text-xs text-muted-foreground">{helper}</p>
          )}
        </div>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-accent-foreground">
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}
