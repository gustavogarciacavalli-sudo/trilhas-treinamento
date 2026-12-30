import { BookOpen, Lock, PlayCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface MediaCoverProps {
  src?: string | null;
  alt: string;
  locked?: boolean;
  variant?: "trail" | "course";
  className?: string;
}

export function MediaCover({
  src,
  alt,
  locked = false,
  variant = "trail",
  className,
}: MediaCoverProps) {
  return (
    <div
      className={cn(
        "relative aspect-[16/9] w-full overflow-hidden rounded-t-[21px] bg-gradient-to-br from-[#16548a]/35 via-[#0c1626] to-[#1cace4]/20",
        className
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          className={cn(
            "h-full w-full object-cover transition-transform duration-500",
            locked ? "scale-105 opacity-35 grayscale-[55%] blur-[1.5px]" : "group-hover:scale-105"
          )}
        />
      ) : (
        <div
          className={cn(
            "relative flex h-full w-full items-center justify-center overflow-hidden",
            locked && "opacity-45 grayscale-[40%]"
          )}
        >
          {/* Padrão geométrico sutil da Vendpago */}
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                "radial-gradient(circle at 20% 25%, rgba(28, 172, 228, 0.45), transparent 55%), radial-gradient(circle at 80% 80%, rgba(22, 84, 138, 0.65), transparent 55%)",
            }}
          />
          <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/35 bg-card/80 text-accent-foreground shadow-[0_0_24px_var(--primary-glow)]">
            {variant === "course" ? (
              <BookOpen className="h-7 w-7" />
            ) : (
              <PlayCircle className="h-7 w-7" />
            )}
          </div>
        </div>
      )}

      {/* Vinheta inferior para leitura nítida de badges sobre a capa */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/65 to-transparent" />

      {locked && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/40 backdrop-blur-[1px]">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-card/90 text-muted-foreground shadow-lg">
            <Lock className="h-5 w-5" />
          </div>
        </div>
      )}
    </div>
  );
}
