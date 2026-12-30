import type { Metadata } from "next";
import {
  CheckCircle2,
  Lock,
  PackageCheck,
  ShieldCheck,
  Video,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { MotionFade } from "@/components/shared/motion-fade";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import type { Kit, Lesson, Profile, Trail } from "@/types/database";

export const metadata: Metadata = {
  title: "Painel do Aluno",
};

interface UserKitJoin {
  kit_id: string;
  granted_at: string;
  source: string;
  kits: Kit | null;
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [profileRes, userKitsRes, trailsRes, lessonsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .eq("id", user!.id)
      .maybeSingle<Profile>(),
    supabase
      .from("user_kits")
      .select("kit_id, granted_at, source, kits(*)")
      .eq("user_id", user!.id)
      .returns<UserKitJoin[]>(),
    supabase
      .from("trails")
      .select("*")
      .order("order_index", { ascending: true })
      .returns<Trail[]>(),
    // Esta query respeita o RLS do banco: retorna APENAS aulas liberadas pelos kits do usuário (ou todas se admin)
    supabase
      .from("lessons")
      .select("id, module_id, title, duration_seconds, order_index")
      .order("order_index", { ascending: true })
      .returns<Omit<Lesson, "youtube_id" | "description" | "is_published" | "created_at" | "updated_at">[]>(),
  ]);

  const profile = profileRes.data;
  const activeKits = (userKitsRes.data || [])
    .map((uk) => uk.kits)
    .filter((k): k is Kit => Boolean(k));
  const trails = trailsRes.data || [];
  const accessibleLessons = lessonsRes.data || [];
  const isAdmin = profile?.role === "admin";

  return (
    <MotionFade className="space-y-8">
      <PageHeader
        eyebrow="Ambiente Autenticado • Fase 1"
        title={`Olá, ${profile?.full_name || "Aluno"}!`}
        description="Sua sessão, perfil e políticas de Row Level Security (RLS) no Supabase estão ativos. Confira abaixo os kits vinculados à sua conta e o retorno real autorizado pelo banco."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Perfil de acesso"
          value={isAdmin ? "Administrador" : "Aluno"}
          helper="Protegido por RLS + Trigger no Postgres"
          icon={ShieldCheck}
        />
        <StatCard
          label="Meus Kits ativos"
          value={isAdmin ? "Todos (Admin)" : activeKits.length}
          helper="Acesso cumulativo por kit"
          icon={PackageCheck}
        />
        <StatCard
          label="Aulas visíveis via RLS"
          value={accessibleLessons.length}
          helper="Filtradas diretamente no banco"
          icon={Video}
        />
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">
          Kits vinculados à sua conta
        </h2>

        {isAdmin ? (
          <Card className="border-primary/30 bg-accent/25">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Badge variant="default">Acesso Total Admin</Badge>
              </div>
              <CardTitle className="mt-1">
                Conta administrativa validada
              </CardTitle>
              <CardDescription>
                Administradores visualizam todas as trilhas, módulos e aulas e
                poderão gerenciar Kits, Códigos e Usuários no painel Admin (Fase
                3).
              </CardDescription>
            </CardHeader>
          </Card>
        ) : activeKits.length === 0 ? (
          <EmptyState
            icon={Lock}
            title="Nenhum kit ativado ainda"
            description="Sua conta ainda não possui kits vinculados. Na Fase 3 adicionaremos o formulário de resgate de código diretamente aqui no painel."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {activeKits.map((kit) => (
              <Card key={kit.id}>
                <CardHeader className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="success">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {kit.badge_label} Ativo
                    </Badge>
                  </div>
                  <CardTitle>{kit.name}</CardTitle>
                  <CardDescription>{kit.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">
          Catálogo de Trilhas ({trails.length})
        </h2>

        {trails.length === 0 ? (
          <EmptyState
            title="Nenhuma trilha cadastrada"
            description="Execute o seed do banco (supabase/seed.sql ou npm run db:seed) para carregar os 2 kits, 2 trilhas e 4 usuários de demonstração."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {trails.map((trail) => (
              <Card key={trail.id}>
                <CardHeader>
                  <CardTitle>{trail.title}</CardTitle>
                  <CardDescription>{trail.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    Na Fase 2 habilitaremos a vitrine completa com barra de
                    progresso, cadeado nas trilhas não adquiridas e player{" "}
                    <code className="font-mono">youtube-nocookie.com</code>.
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </MotionFade>
  );
}
