import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Política de Privacidade (LGPD)",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <BrandLogo href="/" />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard">Voltar</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
        <div className="space-y-2">
          <span className="tag-cosmic">
            <ShieldCheck className="h-3.5 w-3.5" />
            LGPD • Transparência
          </span>
          <h1 className="text-3xl font-bold tracking-[-0.05em] text-foreground">
            Política de Privacidade
          </h1>
          <p className="text-sm text-muted-foreground">
            Última atualização: dezembro de 2026
          </p>
        </div>

        <Card>
          <CardContent className="space-y-5 p-6 text-sm leading-relaxed text-muted-foreground sm:p-8">
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">
                1. Quais dados coletamos
              </h2>
              <p>
                Coletamos apenas os dados necessários para operar sua conta na
                Vendpago Academy: nome completo, e-mail de acesso, kits
                vinculados, progresso nas aulas, resultados de avaliações e
                feedbacks opcionais enviados por você.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">
                2. Como utilizamos seus dados
              </h2>
              <p>
                Seus dados são usados exclusivamente para autenticar seu acesso,
                liberar as trilhas dos kits adquiridos, salvar seu progresso,
                emitir certificados com código de validação e melhorar os
                treinamentos com base nas avaliações das aulas.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">
                3. Vídeos e privacidade
              </h2>
              <p>
                As aulas em vídeo são incorporadas via{" "}
                <code className="font-mono text-foreground">
                  youtube-nocookie.com
                </code>{" "}
                (modo de privacidade aprimorada). O acesso aos identificadores
                das aulas é restrito apenas a contas que possuem o kit
                correspondente.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">
                4. Seus direitos (LGPD) e exclusão de conta
              </h2>
              <p>
                Em conformidade com a Lei Geral de Proteção de Dados (Lei nº
                13.709/2018), você pode atualizar seus dados ou{" "}
                <strong className="text-foreground">
                  excluir permanentemente sua conta e histórico
                </strong>{" "}
                a qualquer momento diretamente em{" "}
                <Link href="/conta" className="text-accent-foreground underline">
                  Minha conta
                </Link>
                .
              </p>
            </section>
          </CardContent>
        </Card>

        <Button asChild variant="ghost">
          <Link href="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Voltar para a plataforma
          </Link>
        </Button>
      </main>
    </div>
  );
}
