import { siteTheme } from "@/config/theme";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { SetupWarningBanner } from "@/components/shared/setup-warning-banner";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const configured = isSupabaseConfigured();

  return (
    <div className="relative flex min-h-dvh flex-col justify-between bg-background">
      {/* Gradiente sutil superior para aparência SaaS */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-72 bg-gradient-to-b from-accent/60 via-accent/15 to-transparent"
      />

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <BrandLogo href="/login" showBadge />
        <ThemeToggle />
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 px-4 py-8 sm:px-6">
        {!configured && <SetupWarningBanner />}
        {children}
      </main>

      <footer className="mx-auto w-full max-w-6xl px-4 py-6 text-center text-xs text-muted-foreground sm:px-6">
        <p>
          © {siteTheme.brand.copyrightYear} {siteTheme.brand.name}.{" "}
          {siteTheme.brand.footerNote}
        </p>
      </footer>
    </div>
  );
}
