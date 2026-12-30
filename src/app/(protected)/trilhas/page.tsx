import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Compass } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { MotionFade } from "@/components/shared/motion-fade";
import { PageHeader } from "@/components/shared/page-header";
import { RedeemCodeDialog } from "@/components/kits/redeem-code-dialog";
import { TrailCard } from "@/components/trails/trail-card";
import { getStudentAcademyData } from "@/lib/data/academy";

export const metadata: Metadata = {
  title: "Minhas trilhas",
};

export default async function TrailsPage() {
  const data = await getStudentAcademyData();
  if (!data) redirect("/login");

  const { unlockedTrails, lockedTrails } = data;

  return (
    <MotionFade className="space-y-8">
      <PageHeader
        eyebrow="Catálogo de Treinamentos"
        title="Minhas"
        highlight="trilhas"
        description="Acesse os cursos dos seus kits ativos ou desbloqueie novas trilhas inserindo um código de ativação."
        actions={
          <RedeemCodeDialog
            triggerLabel="Tenho um código"
            triggerVariant="default"
          />
        }
      />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">
          Liberadas para você ({unlockedTrails.length})
        </h2>

        {unlockedTrails.length === 0 ? (
          <EmptyState
            icon={Compass}
            title="Nenhuma trilha liberada ainda"
            description="Ative o código do seu kit para acessar as aulas em vídeo."
            action={
              <RedeemCodeDialog
                triggerLabel="Ativar meu primeiro kit"
                triggerVariant="default"
              />
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {unlockedTrails.map((trail) => (
              <TrailCard key={trail.id} trail={trail} />
            ))}
          </div>
        )}
      </section>

      {lockedTrails.length > 0 && (
        <section className="space-y-4 border-t border-border pt-7">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-foreground">
              Trilhas bloqueadas ({lockedTrails.length})
            </h2>
            <p className="text-sm text-muted-foreground">
              Libere estas trilhas ativando o kit correspondente.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {lockedTrails.map((trail) => (
              <TrailCard key={trail.id} trail={trail} />
            ))}
          </div>
        </section>
      )}
    </MotionFade>
  );
}
