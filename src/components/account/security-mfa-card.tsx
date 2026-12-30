"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface FactorInfo {
  id: string;
  friendly_name?: string;
  status: string;
}

/**
 * Gerenciamento de 2FA (TOTP) nativo via Supabase Auth MFA.
 */
export function SecurityMfaCard({ isAdmin }: { isAdmin: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(true);
  const [factors, setFactors] = React.useState<FactorInfo[]>([]);
  const [enrollData, setEnrollData] = React.useState<{
    factorId: string;
    qrCode: string;
    secret: string;
  } | null>(null);
  const [code, setCode] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const loadFactors = React.useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (!error && data) {
        const verified = (data.totp || []).filter((f) => f.status === "verified");
        setFactors(verified);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadFactors();
  }, [loadFactors]);

  async function handleStartEnroll() {
    setBusy(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Vendpago Academy Authenticator",
      });
      if (error || !data) {
        const msg = (error?.message || "").toLowerCase();
        if (msg.includes("disabled") || msg.includes("totp")) {
          toast.error(
            "O 2FA (TOTP) ainda está desativado nas configurações de autenticação do Supabase. Ative em Authentication → Multi-Factor."
          );
        } else {
          toast.error(error?.message || "Não foi possível iniciar o 2FA.");
        }
        return;
      }
      setEnrollData({
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      });
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyEnroll(e: React.FormEvent) {
    e.preventDefault();
    if (!enrollData) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { data: challenge, error: chErr } =
        await supabase.auth.mfa.challenge({ factorId: enrollData.factorId });
      if (chErr || !challenge) {
        toast.error("Erro ao validar desafio 2FA.");
        return;
      }

      const { error: verErr } = await supabase.auth.mfa.verify({
        factorId: enrollData.factorId,
        challengeId: challenge.id,
        code: code.trim(),
      });
      if (verErr) {
        toast.error("Código inválido. Confira no seu aplicativo autenticador.");
        return;
      }

      toast.success("Autenticação em 2 fatores (2FA) ativada!");
      setEnrollData(null);
      setCode("");
      await loadFactors();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleUnenroll(factorId: string) {
    if (!window.confirm("Desativar a autenticação em 2 fatores desta conta?")) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.mfa.unenroll({ factorId });
      if (error) {
        toast.error(error.message || "Não foi possível remover o 2FA.");
        return;
      }
      toast.success("2FA desativado.");
      await loadFactors();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Autenticação em 2 fatores (2FA)
          </CardTitle>
          {factors.length > 0 ? (
            <Badge variant="success">
              <CheckCircle2 className="h-3 w-3" />
              Ativo
            </Badge>
          ) : (
            <Badge variant={isAdmin ? "warning" : "secondary"}>
              {isAdmin ? "Recomendado para Admin" : "Inativo"}
            </Badge>
          )}
        </div>
        <CardDescription>
          Proteja sua conta com um aplicativo autenticador (Google Authenticator,
          Authy ou Microsoft Authenticator).
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {loading ? (
          <p className="text-xs text-muted-foreground">Verificando status...</p>
        ) : factors.length > 0 ? (
          <div className="space-y-2">
            {factors.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary/35 px-4 py-3"
              >
                <span className="text-sm font-medium text-foreground">
                  {f.friendly_name || "Aplicativo autenticador"}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void handleUnenroll(f.id)}
                  disabled={busy}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remover
                </Button>
              </div>
            ))}
          </div>
        ) : enrollData ? (
          <form onSubmit={handleVerifyEnroll} className="space-y-4">
            <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-white p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={enrollData.qrCode}
                alt="QR Code para configurar 2FA"
                className="h-44 w-44"
              />
              <p className="text-center text-xs text-slate-600">
                Ou digite a chave manualmente:{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-900">
                  {enrollData.secret}
                </code>
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="mfa-code">Código de 6 dígitos do aplicativo</Label>
              <Input
                id="mfa-code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                inputMode="numeric"
                className="font-mono text-center text-lg tracking-widest"
                required
              />
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEnrollData(null)}
                disabled={busy}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={busy || code.length !== 6}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirmar e ativar 2FA
              </Button>
            </div>
          </form>
        ) : (
          <Button onClick={handleStartEnroll} disabled={busy} variant="outline">
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            Configurar 2FA agora
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
