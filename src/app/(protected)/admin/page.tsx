import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  KeyRound,
  Package,
  PlayCircle,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { MotionFade } from "@/components/shared/motion-fade";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { formatDatePtBr } from "@/lib/utils";
import type {
  AccessAuditLog,
  ActivationCode,
  Kit,
  Profile,
} from "@/types/database";

export const metadata: Metadata = {
  title: "Painel Admin",
};

const AUDIT_LABELS: Record<AccessAuditLog["action"], string> = {
  grant_kit: "Concedeu kit",
  revoke_kit: "Revogou kit",
  code_redeem: "Ativou código",
  role_change: "Alterou perfil",
};

export default async function AdminOverviewPage() {
  const supabase = await createClient();

  const [
    profilesCountRes,
    kitsRes,
    trailsCountRes,
    lessonsCountRes,
    codesAvailableRes,
    recentProfilesRes,
    recentCodesRes,
    recentAuditRes,
    allProfilesRes,
  ] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("kits").select("id, name, badge_label").returns<Pick<Kit, "id" | "name" | "badge_label">[]>(),
    supabase.from("trails").select("id", { count: "exact", head: true }),
    supabase.from("lessons").select("id", { count: "exact", head: true }),
    supabase
      .from("activation_codes")
      .select("id", { count: "exact", head: true })
      .is("redeemed_by", null)
      .eq("is_active", true),
    supabase
      .from("profiles")
      .select("id, full_name, role, created_at")
      .order("created_at", { ascending: false })
      .limit(6)
      .returns<Pick<Profile, "id" | "full_name" | "role" | "created_at">[]>(),
    supabase
      .from("activation_codes")
      .select("id, code, kit_id, redeemed_by, redeemed_at")
      .not("redeemed_by", "is", null)
      .order("redeemed_at", { ascending: false })
      .limit(6)
      .returns<Pick<ActivationCode, "id" | "code" | "kit_id" | "redeemed_by" | "redeemed_at">[]>(),
    supabase
      .from("access_audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(8)
      .returns<AccessAuditLog[]>(),
    supabase
      .from("profiles")
      .select("id, full_name")
      .returns<Pick<Profile, "id" | "full_name">[]>(),
  ]);

  const kits = kitsRes.data || [];
  const kitsById = new Map(kits.map((k) => [k.id, k]));
  const namesById = new Map(
    (allProfilesRes.data || []).map((p) => [p.id, p.full_name || "Aluno"])
  );

  const recentProfiles = recentProfilesRes.data || [];
  const recentCodes = recentCodesRes.data || [];
  const auditLogs = recentAuditRes.error ? [] : recentAuditRes.data || [];

  return (
    <MotionFade className="space-y-8">
      <PageHeader
        eyebrow="Administração • Vendpago Academy"
        title="Painel"
        highlight="Admin"
        description="Acompanhe métricas essenciais e a atividade recente de cadastros, ativações e permissões."
      />

      {/* Métricas enxutas */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          featured
          label="Usuários"
          value={profilesCountRes.count ?? 0}
          helper="Contas cadastradas"
          icon={Users}
        />
        <StatCard
          label="Kits"
          value={kits.length}
          helper={`${trailsCountRes.count ?? 0} trilhas no catálogo`}
          icon={Package}
        />
        <StatCard
          label="Aulas"
          value={lessonsCountRes.count ?? 0}
          helper="Publicadas nas trilhas"
          icon={PlayCircle}
        />
        <StatCard
          label="Códigos livres"
          value={codesAvailableRes.count ?? 0}
          helper="Prontos para envio"
          icon={KeyRound}
        />
      </div>

      {/* Atividade recente (no lugar dos cards que repetiam as abas) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <UserPlus className="h-4 w-4 text-primary" />
                Últimos cadastros
              </CardTitle>
              <CardDescription>Contas criadas recentemente.</CardDescription>
            </div>
            <Button asChild size="sm" variant="ghost">
              <Link href="/admin/usuarios">
                Ver todos
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {recentProfiles.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum cadastro registrado ainda.
              </p>
            ) : (
              recentProfiles.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-secondary/30 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {p.full_name || "Aluno"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDatePtBr(p.created_at)}
                    </p>
                  </div>
                  <Badge variant={p.role === "admin" ? "accent" : "secondary"}>
                    {p.role === "admin" ? "Admin" : "Aluno"}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <KeyRound className="h-4 w-4 text-primary" />
                Últimos códigos ativados
              </CardTitle>
              <CardDescription>Resgates mais recentes dos kits.</CardDescription>
            </div>
            <Button asChild size="sm" variant="ghost">
              <Link href="/admin/codigos">
                Gerenciar
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {recentCodes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum código foi ativado ainda.
              </p>
            ) : (
              recentCodes.map((c) => {
                const kit = kitsById.get(c.kit_id);
                const buyerName = c.redeemed_by
                  ? namesById.get(c.redeemed_by) || "Aluno"
                  : "Aluno";
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-secondary/30 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {buyerName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        <span className="font-mono">{c.code}</span> •{" "}
                        {formatDatePtBr(c.redeemed_at)}
                      </p>
                    </div>
                    <Badge variant="success">{kit?.badge_label || "Kit"}</Badge>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Auditoria de concessões/revogações de acesso */}
      {auditLogs.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Registro de auditoria de acessos
            </CardTitle>
            <CardDescription>
              Histórico de quem concedeu, revogou ou alterou permissões na plataforma.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {auditLogs.map((log) => {
              const actor = log.actor_id ? namesById.get(log.actor_id) || "Sistema" : "Sistema";
              const target = log.target_user_id ? namesById.get(log.target_user_id) || "Usuário" : "—";
              const kit = log.kit_id ? kitsById.get(log.kit_id)?.badge_label : null;
              return (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 bg-secondary/20 px-3.5 py-2 text-xs"
                >
                  <p className="text-foreground">
                    <strong>{actor}</strong> •{" "}
                    <span className="text-accent-foreground">
                      {AUDIT_LABELS[log.action]}
                    </span>
                    {kit && ` (${kit})`} → <strong>{target}</strong>
                  </p>
                  <span className="text-muted-foreground">
                    {formatDatePtBr(log.created_at)}
                  </span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </MotionFade>
  );
}
