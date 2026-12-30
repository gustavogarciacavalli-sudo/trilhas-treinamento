import "server-only";
import "./node-ws-polyfill";
import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";

function clean(value: string | undefined): string {
  return (value || "").trim().replace(/^['"]|['"]$/g, "").trim();
}

/**
 * Cliente administrativo EXCLUSIVO DO SERVIDOR.
 * Protegido por `import "server-only"` — falha em tempo de build se importado em Client Component.
 */
export function createAdminClient() {
  const url = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const serviceRoleKey = clean(process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (!url || !serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY ausente nas variáveis de ambiente do servidor."
    );
  }

  return createSupabaseAdminClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
