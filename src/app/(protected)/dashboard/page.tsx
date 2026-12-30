import type { Metadata } from "next";
import {
  CheckCircle2,
  Lock,
  PackageCheck,
  ShieldCheck,
  Sparkles,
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
    supabase
      .from("lessons")
      .select("id, module_id, title, duration_seconds, order_index")
      .order("order_index", { ascending: true })
      .returns<
        Omit<
          Lesson,
          | "youtube_id"
          | "description"
          | "is_published"
          | "created_at"
          | "updated_at"
        >[]
      >(),
  ]);

  const profile = profileRes.data;
  const activeKits = (userKitsRes.data || [])
    .map((uk) => uk.kits)
    .filter((k): k is Kit => Boolean(k));
  const trails = trailsRes.data || [];
  const accessibleLessons = lessonsRes.data || [];
  const isAdmin = profile?.role === "admin";
  const firstName = (profile?.full_name || "Aluno").split(" ")[0];

  return (
    <MotionFade className="space-y-9">
      <PageHeader
        eyebrow="Área do Aluno • Acesso por Kit"
        title={`Bem-vindo, ${firstName}.`}
        highlight="Seu painel está ativo."
        description="Acesso autenticado via Supabase SSR com Row Level Security validando em tempo real quais kits e aulas sua conta pode visualizar."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          featured
          label="Meus Kits ativos"
          value={isAdmin ? "Todos" : activeKits.length}
          helper="Liberação cumulativa automática"
          icon={PackageCheck}
        />
        <StatCard
          label="Aulas liberadas (RLS)"
          value={accessibleLessons.length}
          helper="Autorizadas direto pelo Postgres"
          icon={Video}
        />
        <StatCard
          label="Nível da conta"
          value={isAdmin ? "Admin" : "Aluno"}
          helper="Protegido contra alteração"
          icon={ShieldCheck}
        />
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold tracking-[-0.04em] text-foreground">
            Kits vinculados à sua conta
          </h2>
        </div>

        {isAdmin ? (
          <Card featured>
            <CardHeader>
              <span className="tag-cosmic">
                <Sparkles className="h-3.5 w-3.5" />
                Supervisão Administrativa
              </span>
              <CardTitle className="mt-2 text-xl">
                Acesso irrestrito a todas as trilhas e kits
              </CardTitle>
              <CardDescription>
                Sua conta possui perfil <strong>admin</strong>. Na Fase 3 você
                também terá acesso ao painel completo de CRUD de Kits, Trilhas,
                Códigos e Usuários.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : activeKits.length === 0 ? (
          <EmptyState
            icon={Lock}
            title="Nenhum kit ativado na sua conta"
            description="Resgate o código de ativação que acompanha seu kit (Fase 3) para desbloquear suas trilhas de treinamento."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {activeKits.map((kit, idx) => (
              <Card key={kit.id} featured={idx === 0}>
                <CardHeader className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Badge variant="success">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {kit.badge_label} Liberado
                    </Badge>
                  </div>
                  <CardTitle className="text-xl">{kit.name}</CardTitle>
                  <CardDescription>{kit.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4 border-t border-border pt-8">
        <h2 className="text-xl font-bold tracking-[-0.04em] text-foreground">
          Trilhas da plataforma ({trails.length})
        </h2>

        {trails.length === 0 ? (
          <EmptyState
            title="Nenhuma trilha cadastrada"
            description="Execute npm run db:seed para popular os kits e trilhas iniciais."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {trails.map((trail) => (
              <Card key={trail.id}>
                <CardHeader>
                  <CardTitle className="text-lg">{trail.title}</CardTitle>
                  <CardDescription>{trail.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    Próxima etapa (Fase 2): progresso por trilha, vitrine com
                    cadeado para kits não adquiridos e player{" "}
                    <code className="font-mono text-accent-foreground">
                      youtube-nocookie.com
                    </code>
                    .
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
