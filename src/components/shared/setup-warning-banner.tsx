import { AlertCircle } from "lucide-react";
import { getMissingSupabasePublicVars } from "@/lib/supabase/env";

export function SetupWarningBanner() {
  const missing = getMissingSupabasePublicVars();
  const isVercel = Boolean(process.env.VERCEL);

  return (
    <div className="rounded-2xl border border-warning/40 bg-warning/10 p-4 text-left backdrop-blur-md">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
        <div className="space-y-1.5 text-xs sm:text-sm">
          <p className="font-semibold text-foreground">
            {isVercel
              ? "Variáveis do Supabase ausentes no painel da Vercel"
              : "Configuração do Supabase pendente (.env.local)"}
          </p>
          <p className="text-muted-foreground leading-relaxed">
            {isVercel ? (
              <>
                Adicione{" "}
                <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">
                  {missing.join(", ")}
                </code>{" "}
                em <strong>Vercel → Settings → Environment Variables</strong>{" "}
                (marcando Production, Preview e Development) e depois clique em{" "}
                <strong>Deployments → Redeploy</strong>.
              </>
            ) : (
              <>
                Preencha{" "}
                <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">
                  {missing.join(", ")}
                </code>{" "}
                no arquivo <code className="font-mono text-xs">.env.local</code>{" "}
                e reinicie o <code className="font-mono text-xs">npm run dev</code>.
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
