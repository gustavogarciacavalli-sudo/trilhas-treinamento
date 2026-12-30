import Link from "next/link";
import { siteTheme } from "@/config/theme";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  href?: string;
  showBadge?: boolean;
  compact?: boolean;
  className?: string;
}

export function BrandLogo({
  href = "/dashboard",
  showBadge = false,
  compact = false,
  className,
}: BrandLogoProps) {
  const hasCustomImage = Boolean(siteTheme.logo.imageUrl);

  const content = (
    <div className={cn("inline-flex items-center gap-2.5 group", className)}>
      <div
        className={cn(
          "brand-glow-breathe flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3",
          hasCustomImage
            ? "border border-primary/30 bg-card/90 shadow-[0_0_20px_var(--primary-glow)]"
            : "btn-cosmic text-primary-foreground"
        )}
      >
        {siteTheme.logo.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={siteTheme.logo.imageUrl}
            alt={siteTheme.logo.imageAlt}
            className="h-6 w-6 object-contain"
          />
        ) : (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-[18px] w-[18px]"
            aria-hidden="true"
          >
            {siteTheme.logo.svgPaths.map((d, idx) => (
              <path key={idx} d={d} />
            ))}
          </svg>
        )}
      </div>

      {!compact && (
        <div className="flex flex-col">
          <span className="text-[19px] font-bold tracking-[-0.045em] text-foreground leading-none">
            {siteTheme.brand.wordmarkPrefix}
            <b className="font-bold text-cosmic-gradient">
              {siteTheme.brand.wordmarkAccent}
            </b>
          </span>
          {showBadge && (
            <span className="mt-1 text-[11px] font-medium tracking-normal text-muted-foreground leading-none">
              {siteTheme.brand.badge}
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {content}
    </Link>
  );
}
