import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { AdminSubnav } from "@/components/admin/admin-subnav";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { getAdminContext } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getAdminContext();

  if (!admin) {
    // Se não for admin, exibe bloqueio seguro (ou redireciona para login se deslogado)
    const { createClient } = await import("@/lib/supabase/server");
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

  return (
    <div className="space-y-6">
      <AdminSubnav />
      {children}
    </div>
  );
}
