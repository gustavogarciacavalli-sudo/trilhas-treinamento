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
  const content = (
    <div className={cn("inline-flex items-center gap-2.5 group", className)}>
      <div className="btn-cosmic flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-primary-foreground transition-transform duration-200 group-hover:scale-105">
        {siteTheme.logo.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={siteTheme.logo.imageUrl}
            alt={siteTheme.logo.imageAlt}
            className="h-5 w-5 object-contain"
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
          <span className="text-[20px] font-bold tracking-[-0.055em] text-foreground leading-none">
            {siteTheme.brand.wordmarkPrefix}
            <b className="font-bold text-accent-foreground">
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
