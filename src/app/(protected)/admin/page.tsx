import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  KeyRound,
  Package,
  PlayCircle,
  Users,
} from "lucide-react";
import { MotionFade } from "@/components/shared/motion-fade";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Painel Admin",
};

export default async function AdminOverviewPage() {
  const supabase = await createClient();

  const [
    profilesRes,
    kitsRes,
    trailsRes,
    lessonsRes,
    codesTotalRes,
    codesAvailableRes,
  ] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("kits").select("id", { count: "exact", head: true }),
    supabase.from("trails").select("id", { count: "exact", head: true }),
    supabase.from("lessons").select("id", { count: "exact", head: true }),
    supabase.from("activation_codes").select("id", { count: "exact", head: true }),
    supabase
      .from("activation_codes")
      .select("id", { count: "exact", head: true })
      .is("redeemed_by", null)
      .eq("is_active", true),
  ]);

  const usersCount = profilesRes.count ?? 0;
  const kitsCount = kitsRes.count ?? 0;
  const trailsCount = trailsRes.count ?? 0;
  const lessonsCount = lessonsRes.count ?? 0;
  const totalCodes = codesTotalRes.count ?? 0;
  const availableCodes = codesAvailableRes.count ?? 0;
  const usedCodes = Math.max(0, totalCodes - availableCodes);

  const shortcuts = [
    {
      href: "/admin/kits",
      title: "Gerenciar Kits",
      desc: "Crie kits e escolha quais trilhas cada kit libera cumulativamente.",
      icon: Package,
      cta: "Abrir Kits",
    },
    {
      href: "/admin/trilhas",
      title: "Trilhas, Cursos e Aulas",
      desc: "Cadastre trilhas, envie capas, organize cursos e adicione vídeos do YouTube.",
      icon: BookOpen,
      cta: "Gerenciar Conteúdo",
    },
    {
      href: "/admin/codigos",
      title: "Códigos de Ativação",
      desc: "Gere códigos únicos em lote e copie mensagens prontas para enviar no WhatsApp.",
      icon: KeyRound,
      cta: "Gerar Códigos",
    },
    {
      href: "/admin/usuarios",
      title: "Usuários e Acessos",
      desc: "Conceda ou revogue kits manualmente e gerencie perfis da equipe.",
      icon: Users,
      cta: "Ver Usuários",
    },
  ];

  return (
    <MotionFade className="space-y-8">
      <PageHeader
        eyebrow="Administração • Vendpago Academy"
        title="Painel"
        highlight="Admin"
        description="Gerencie todo o catálogo de treinamentos, liberação por kits, códigos de uso único e alunos."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          featured
          label="Usuários"
          value={usersCount}
          helper="Contas cadastradas"
          icon={Users}
        />
        <StatCard
          label="Kits"
          value={kitsCount}
          helper={`${trailsCount} trilhas no catálogo`}
          icon={Package}
        />
        <StatCard
          label="Aulas"
          value={lessonsCount}
          helper="Publicadas nas trilhas"
          icon={PlayCircle}
        />
        <StatCard
          label="Códigos livres"
          value={availableCodes}
          helper={`${usedCodes} já utilizados/inativos`}
          icon={KeyRound}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {shortcuts.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.href} className="flex flex-col justify-between">
              <CardHeader className="space-y-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-accent-foreground">
                  <Icon className="h-5 w-5" />
                </div>
                <CardTitle className="text-lg">{item.title}</CardTitle>
                <CardDescription>{item.desc}</CardDescription>
              </CardHeader>
              <CardFooter>
                <Button asChild variant="outline" className="w-full sm:w-auto">
                  <Link href={item.href}>
                    {item.cta}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </MotionFade>
  );
}
