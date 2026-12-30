import Link from "next/link";
import {
  Layers,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Terminal,
} from "lucide-react";
import { siteTheme } from "@/config/theme";
import { BrandLogo } from "@/components/shared/brand-logo";
import { MotionStagger, MotionStaggerItem } from "@/components/shared/motion-primitives";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { SetupWarningBanner } from "@/components/shared/setup-warning-banner";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

const SUPPORTED_KITS = [
  "Vending Machine",
  "Micromarket",
  "Lavanderias",
  "App Payblu",
  "Payblu EV",
  "Vendpix",
];

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const configured = isSupabaseConfigured();
  const rawPhone = process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT_NUMBER || "";
  const cleanPhone = rawPhone.replace(/\D/g, "");
  const helpMsg = encodeURIComponent(
    "Olá! Preciso de ajuda para acessar minha conta na Vendpago Academy."
  );
  const whatsappUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${helpMsg}`
    : `https://wa.me/?text=${helpMsg}`;

  return (
    <div className="relative flex min-h-dvh flex-col justify-between">
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <BrandLogo href="/login" />
          <div className="flex items-center gap-2">
            <Link
              href="/validar-certificado"
              className="hidden items-center gap-1.5 rounded-lg border border-border bg-secondary/50 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground sm:inline-flex"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Validar certificado
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main
        id="conteudo-principal"
        tabIndex={-1}
        className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-8 px-4 py-8 focus:outline-none sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14 lg:py-12"
      >
        {/* Coluna editorial (desktop) + topo compacto (mobile) com entrada escalonada */}
        <section className="relative flex flex-col items-center text-center lg:items-start lg:text-left">
          {/* Animação Login #1: Aurora orbital azul deslizando suavemente atrás do título */}
          <div
            aria-hidden="true"
            className="auth-aurora-orb pointer-events-none absolute -left-16 -top-12 -z-10 h-80 w-80 rounded-full blur-3xl"
            style={{
              background:
                "radial-gradient(circle, rgba(28,172,228,0.28) 0%, rgba(22,84,138,0.16) 50%, transparent 75%)",
            }}
          />

          <MotionStagger className="flex flex-col items-center lg:items-start">
            <MotionStaggerItem>
              <span className="tag-cosmic">
                <Terminal className="h-3.5 w-3.5" />
                {siteTheme.brand.badge}
              </span>
            </MotionStaggerItem>

            <MotionStaggerItem>
              <h1 className="mt-5 text-4xl font-bold leading-[1.02] tracking-[-0.068em] text-foreground sm:text-6xl lg:text-[68px]">
                {siteTheme.brand.heroTitleLine1}
                <br />
                <b className="font-bold text-cosmic-gradient">
                  {siteTheme.brand.heroTitleHighlight}
                </b>
              </h1>
            </MotionStaggerItem>

            <MotionStaggerItem>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
                {siteTheme.brand.tagline}
              </p>
            </MotionStaggerItem>

            {/* Kits atendidos na plataforma */}
            <MotionStaggerItem>
              <div className="mt-6 hidden max-w-md flex-wrap gap-2 lg:flex">
                {SUPPORTED_KITS.map((kit) => (
                  <span
                    key={kit}
                    className="rounded-full border border-primary/25 bg-primary/8 px-3 py-1 text-xs font-medium text-accent-foreground transition-transform duration-200 hover:-translate-y-0.5 hover:border-primary/50"
                  >
                    {kit}
                  </span>
                ))}
              </div>
            </MotionStaggerItem>

            {/* 3 pilares de valor */}
            <MotionStaggerItem className="w-full max-w-md">
              <div className="card-lift-glow relative mt-8 hidden w-full items-start gap-4 rounded-2xl border border-border bg-card/55 p-4 backdrop-blur-md lg:grid lg:grid-cols-3">
                <div className="flex flex-col gap-1.5 pr-2">
                  <Layers className="h-5 w-5 text-accent-foreground" />
                  <span className="text-xs font-semibold text-foreground">
                    Kits Cumulativos
                  </span>
                  <span className="text-[11px] leading-snug text-muted-foreground">
                    Some novas trilhas ativando seu código em segundos.
                  </span>
                </div>
                <div className="flex flex-col gap-1.5 border-l border-border pl-4 pr-2">
                  <Smartphone className="h-5 w-5 text-accent-foreground" />
                  <span className="text-xs font-semibold text-foreground">
                    Feito para Campo
                  </span>
                  <span className="text-[11px] leading-snug text-muted-foreground">
                    Assista pelo celular, busque dúvidas e baixe diagramas.
                  </span>
                </div>
                <div className="flex flex-col gap-1.5 border-l border-border pl-4">
                  <MessageCircle className="h-5 w-5 text-success" />
                  <span className="text-xs font-semibold text-foreground">
                    Suporte Direto
                  </span>
                  <span className="text-[11px] leading-snug text-muted-foreground">
                    Botão de WhatsApp em cada aula com contexto pronto.
                  </span>
                </div>
              </div>
            </MotionStaggerItem>
          </MotionStagger>
        </section>

        {/* Cartão de acesso + links úteis abaixo */}
        <section className="mx-auto w-full max-w-[445px] space-y-4">
          {!configured && <SetupWarningBanner />}
          {children}

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <MessageCircle className="h-3.5 w-3.5 text-success" />
              Preciso de ajuda para entrar
            </a>
            <span aria-hidden="true">•</span>
            <Link
              href="/validar-certificado"
              className="transition-colors hover:text-foreground sm:hidden"
            >
              Validar certificado
            </Link>
            <Link
              href="/privacidade"
              className="transition-colors hover:text-foreground"
            >
              Privacidade (LGPD)
            </Link>
          </div>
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
