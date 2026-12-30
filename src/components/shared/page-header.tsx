import * as React from "react";
import { Terminal } from "lucide-react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  highlight?: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  eyebrow,
  title,
  highlight,
  description,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className="space-y-3">
        {eyebrow && (
          <span className="tag-cosmic">
            <Terminal className="h-3.5 w-3.5" />
            {eyebrow}
          </span>
        )}
        <h1 className="text-3xl font-bold tracking-[-0.055em] text-foreground sm:text-4xl">
          {title}{" "}
          {highlight && (
            <span className="text-cosmic-gradient">{highlight}</span>
          )}
        </h1>
        {description && (
          <p className="max-w-2xl text-sm text-muted-foreground leading-relaxed sm:text-[15px]">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 items-center gap-2.5">{actions}</div>
      )}
    </div>
  );
}
