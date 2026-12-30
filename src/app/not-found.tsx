import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg items-center justify-center px-4 py-12">
      <EmptyState
        icon={Compass}
        title="Página não encontrada (404)"
        description="O endereço acessado não existe ou foi movido. Volte ao painel principal para continuar seu treinamento."
        action={
          <Button asChild>
            <Link href="/dashboard">Ir para o painel</Link>
          </Button>
        }
      />
    </div>
  );
}
