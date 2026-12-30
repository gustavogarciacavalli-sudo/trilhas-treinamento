import { Layers, ShieldCheck, Smartphone, Terminal } from "lucide-react";
import { siteTheme } from "@/config/theme";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { SetupWarningBanner } from "@/components/shared/setup-warning-banner";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const configured = isSupabaseConfigured();

  return (
    <div className="relative flex min-h-dvh flex-col justify-between">
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <BrandLogo href="/login" />
          <div className="flex items-center gap-2">
            <span className="hidden rounded-lg border border-border bg-secondary/50 px-3 py-1 text-xs font-medium text-muted-foreground sm:inline-flex">
              {siteTheme.brand.badge}
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main
        id="conteudo-principal"
        tabIndex={-1}
        className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-4 py-8 focus:outline-none sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14 lg:py-12"
      >
        {/* Coluna editorial (estilo recorrente.cv) no desktop, compacta no topo mobile */}
        <section className="flex flex-col items-center text-center lg:items-start lg:text-left">
          <span className="tag-cosmic">
            <Terminal className="h-3.5 w-3.5" />
            {siteTheme.brand.badge}
          </span>

          <h1 className="mt-5 text-4xl font-bold leading-[1.02] tracking-[-0.068em] text-foreground sm:text-6xl lg:text-[68px]">
            {siteTheme.brand.heroTitleLine1}
            <br />
            <b className="font-bold text-cosmic-gradient">
              {siteTheme.brand.heroTitleHighlight}
            </b>
          </h1>

          <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            {siteTheme.brand.tagline}
          </p>

          {/* Emblema luminoso com reflexo no piso (inspirado no palco 3D do recorrente.cv) */}
          <div className="relative mt-8 hidden w-full max-w-md items-center gap-4 rounded-2xl border border-border bg-card/55 p-4 backdrop-blur-md lg:grid lg:grid-cols-3">
            <div className="flex flex-col gap-1.5 pr-2">
              <Layers className="h-5 w-5 text-accent-foreground" />
              <span className="text-xs font-semibold text-foreground">
                Kits Cumulativos
              </span>
              <span className="text-[11px] leading-snug text-muted-foreground">
                Some trilhas conforme seus kits ativos.
              </span>
            </div>
            <div className="flex flex-col gap-1.5 border-l border-border pl-4 pr-2">
              <Smartphone className="h-5 w-5 text-accent-foreground" />
              <span className="text-xs font-semibold text-foreground">
                Mobile & Desktop
              </span>
              <span className="text-[11px] leading-snug text-muted-foreground">
                Abra direto do WhatsApp e continue de onde parou.
              </span>
            </div>
            <div className="flex flex-col gap-1.5 border-l border-border pl-4">
              <ShieldCheck className="h-5 w-5 text-accent-foreground" />
              <span className="text-xs font-semibold text-foreground">
                Acesso Exclusivo
              </span>
              <span className="text-[11px] leading-snug text-muted-foreground">
                Conteúdo oficial vinculado diretamente à sua conta.
              </span>
            </div>
          </div>
        </section>

        {/* Cartão de autenticação com anéis orbitais (estilo .account do recorrente.cv) */}
        <section className="mx-auto w-full max-w-[445px] space-y-4">
          {!configured && <SetupWarningBanner />}
          {children}
        </section>
      </main>

      <footer className="border-t border-border/70 py-5 text-center text-xs text-muted-foreground">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          © {siteTheme.brand.copyrightYear} {siteTheme.brand.name}.{" "}
          {siteTheme.brand.footerNote}
        </div>
      </footer>
    </div>
  );
}
