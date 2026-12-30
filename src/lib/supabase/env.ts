function cleanEnv(value: string | undefined): string {
  if (!value) return "";
  return value.trim().replace(/^['"]|['"]$/g, "").trim();
}

export function getMissingSupabasePublicVars(): string[] {
  const url = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const missing: string[] = [];

  if (!url || !url.startsWith("http") || url.includes("seu-projeto.supabase.co")) {
    missing.push("NEXT_PUBLIC_SUPABASE_URL");
  }
  if (!anonKey || anonKey === "sua-chave-anon-publica") {
    missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }

  return missing;
}

export function isSupabaseConfigured(): boolean {
  return getMissingSupabasePublicVars().length === 0;
}

export function getSupabasePublicEnv() {
  const url = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  if (!url || !anonKey) {
    throw new Error(
      "Variáveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY não configuradas."
    );
  }

  return { url, anonKey };
}
