import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Search, ShieldCheck, XCircle } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { formatDatePtBr, formatDuration } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Validar Certificado",
};

interface ValidationResult {
  valid: boolean;
  validation_code: string;
  student_name: string;
  trail_title: string;
  lesson_count: number;
  total_duration_seconds: number;
  issued_at: string;
}

export default async function ValidateCertificatePage({
  searchParams,
}: {
  searchParams: Promise<{ codigo?: string }>;
}) {
  const { codigo } = await searchParams;
  const queryCode = (codigo || "").trim().toUpperCase();

  let result: ValidationResult | null = null;
  let checked = false;

  if (queryCode && isSupabaseConfigured()) {
    checked = true;
    const supabase = await createClient();
    const { data } = await supabase.rpc("validate_certificate", {
      p_code: queryCode,
    });
    if (data && (data as ValidationResult).valid) {
      result = data as ValidationResult;
    }
  }

  return (
    <div className="min-h-dvh">
      <header className="border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <BrandLogo href="/" />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="outline" size="sm">
              <Link href="/login">Entrar</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-6 px-4 py-12 sm:px-6">
        <Card featured>
          <CardHeader className="space-y-2">
            <span className="tag-cosmic">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verificação pública
            </span>
            <CardTitle className="text-2xl">Validar certificado</CardTitle>
            <CardDescription>
              Informe o código impresso no certificado PDF para confirmar sua autenticidade.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form method="GET" action="/validar-certificado" className="flex flex-col gap-2 sm:flex-row">
              <Input
                name="codigo"
                defaultValue={queryCode}
                placeholder="Ex.: VP-ABCD-EFGH-JKLM"
                className="font-mono uppercase tracking-wider"
                required
              />
              <Button type="submit" className="shrink-0">
                <Search className="h-4 w-4" />
                Verificar
              </Button>
            </form>

            {checked && result && (
              <div className="rounded-2xl border border-success/40 bg-success/10 p-5 space-y-2">
                <div className="flex items-center gap-2 text-success font-semibold">
                  <CheckCircle2 className="h-5 w-5" />
                  Certificado autêntico!
                </div>
                <p className="text-sm text-foreground">
                  <strong>Aluno:</strong> {result.student_name}
                </p>
                <p className="text-sm text-foreground">
                  <strong>Trilha:</strong> {result.trail_title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {result.lesson_count} aulas • {formatDuration(result.total_duration_seconds)} • Emitido em{" "}
                  {formatDatePtBr(result.issued_at)} • Código{" "}
                  <span className="font-mono">{result.validation_code}</span>
                </p>
              </div>
            )}

            {checked && !result && (
              <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-5 flex items-start gap-3 text-destructive">
                <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
                <div className="text-sm">
                  <p className="font-semibold">Código não encontrado</p>
                  <p className="opacity-90">
                    Nenhum certificado oficial foi encontrado para{" "}
                    <span className="font-mono">{queryCode}</span>. Confira se foi digitado corretamente.
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
