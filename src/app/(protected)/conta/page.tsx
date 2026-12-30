import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, PackageCheck, ShieldCheck } from "lucide-react";
import { AccountProfileForm } from "@/components/account/account-profile-form";
import { DeleteAccountCard } from "@/components/account/delete-account-card";
import { SecurityMfaCard } from "@/components/account/security-mfa-card";
import { RedeemCodeDialog } from "@/components/kits/redeem-code-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { MotionFade } from "@/components/shared/motion-fade";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getStudentAcademyData } from "@/lib/data/academy";

export const metadata: Metadata = {
  title: "Minha conta",
};

export default async function AccountPage() {
  const data = await getStudentAcademyData();
  if (!data) redirect("/login");

  return (
    <MotionFade className="space-y-8">
      <PageHeader
        eyebrow="Configurações"
        title="Minha"
        highlight="conta"
        description="Atualize seus dados pessoais, acompanhe seus kits, configure 2FA e gerencie sua privacidade."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Dados pessoais</CardTitle>
            <CardDescription>
              Mantenha seu nome completo atualizado.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AccountProfileForm
              initialName={data.fullName}
              email={data.userEmail}
            />
          </CardContent>
        </Card>

        <Card featured>
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle>Meus kits ativos</CardTitle>
              <CardDescription>
                Kits vinculados à sua conta Vendpago Academy.
              </CardDescription>
            </div>
            <RedeemCodeDialog
              triggerLabel="Ativar código"
              triggerVariant="outline"
            />
          </CardHeader>

          <CardContent className="space-y-3">
            {data.activeKits.length === 0 ? (
              <EmptyState
                icon={PackageCheck}
                title="Nenhum kit ativo"
                description="Use um código de ativação para liberar suas trilhas."
                className="py-8"
              />
            ) : (
              data.activeKits.map((kit) => (
                <div
                  key={kit.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border bg-secondary/35 p-4"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                      {kit.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {kit.description}
                    </p>
                  </div>
                  <Badge variant="success" className="shrink-0">
                    <CheckCircle2 className="h-3 w-3" />
                    Ativo
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <SecurityMfaCard isAdmin={data.isAdmin} />
      <DeleteAccountCard />

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
        Consulte nossa{" "}
        <Link href="/privacidade" className="text-accent-foreground underline">
          Política de Privacidade (LGPD)
        </Link>
        .
      </p>
    </MotionFade>
  );
}
