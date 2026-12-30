import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import { AdminSubnav } from "@/components/admin/admin-subnav";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { getAdminContext } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getAdminContext();

  if (!admin) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) redirect("/login?next=/admin");

    return (
      <div className="py-10">
        <EmptyState
          icon={ShieldAlert}
          title="Área restrita a administradores"
          description="Sua conta não possui permissão para acessar o painel administrativo da Vendpago Academy."
          action={
            <Button asChild>
              <Link href="/dashboard">Voltar para o início</Link>
            </Button>
          }
        />
      </div>
    );
  }

  // Verifica status de 2FA (MFA TOTP) para administradores
  const supabase = await createClient();
  const [aalRes, factorsRes] = await Promise.all([
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
  ]);

  const hasVerifiedTotp = (factorsRes.data?.totp || []).some(
    (f) => f.status === "verified"
  );
  const needsMfaChallenge =
    hasVerifiedTotp && aalRes.data?.currentLevel !== "aal2";

  if (needsMfaChallenge) {
    return (
      <div className="py-10">
        <EmptyState
          icon={Lock}
          title="Verificação em 2 fatores (2FA) necessária"
          description="Sua conta administrativa possui 2FA ativo. Conclua a verificação com seu aplicativo autenticador em Minha Conta para acessar o painel."
          action={
            <Button asChild>
              <Link href="/conta">Ir para Minha Conta</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!hasVerifiedTotp && (
        <div className="flex flex-col gap-3 rounded-2xl border border-warning/40 bg-warning/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <p className="text-xs sm:text-sm text-foreground">
              <strong>Segurança Admin:</strong> ative a autenticação em 2 fatores (2FA)
              para proteger ainda mais o painel administrativo.
            </p>
          </div>
          <Button asChild size="sm" variant="outline" className="shrink-0">
            <Link href="/conta">Ativar 2FA</Link>
          </Button>
        </div>
      )}

      <AdminSubnav />
      {children}
    </div>
  );
}
