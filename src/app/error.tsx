"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/shared/error-state";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl items-center justify-center px-4 py-12">
      <ErrorState
        title="Algo deu errado por aqui"
        description="Ocorreu uma falha inesperada ao processar sua solicitação. Tente recarregar a página."
        onRetry={reset}
      />
    </div>
  );
}
