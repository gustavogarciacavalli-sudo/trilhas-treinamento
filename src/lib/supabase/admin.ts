import "server-only";
import "./node-ws-polyfill";
import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";

/**
 * Cliente administrativo EXCLUSIVO DO SERVIDOR.
 * Protegido por `import "server-only"` — falha em tempo de build se importado em Client Component.
 * Utilize apenas para listagem administrativa de e-mails do Auth quando o usuário atual já foi validado como admin.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY ausente no ambiente do servidor."
    );
  }

  return createSupabaseAdminClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
