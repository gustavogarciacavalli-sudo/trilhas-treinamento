import { AlertCircle } from "lucide-react";

export function SetupWarningBanner() {
  return (
    <div className="rounded-xl border border-warning/40 bg-warning/10 p-4 text-left">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
        <div className="space-y-1 text-xs sm:text-sm">
          <p className="font-semibold text-foreground">
            Configuração do Supabase pendente (.env.local)
          </p>
          <p className="text-muted-foreground leading-relaxed">
            Copie o arquivo <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs">.env.example</code> para{" "}
            <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs">.env.local</code>, preencha as chaves do seu projeto Supabase e aplique as migrations de{" "}
            <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs">supabase/migrations/</code>.
          </p>
        </div>
      </div>
    </div>
  );
}
