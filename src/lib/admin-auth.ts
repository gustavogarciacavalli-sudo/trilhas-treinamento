import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export interface AdminContext {
  userId: string;
  email: string;
  profile: Profile;
}

/**
 * Valida no servidor se o usuário atual está autenticado e possui role === 'admin'.
 * Retorna null caso contrário (usado por layouts e Server Actions).
 */
export async function getAdminContext(): Promise<AdminContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<Profile>();

  if (!profile || profile.role !== "admin") {
    return null;
  }

  return {
    userId: user.id,
    email: user.email || "",
    profile,
  };
}

export async function requireAdmin(): Promise<AdminContext> {
  const ctx = await getAdminContext();
  if (!ctx) {
    throw new Error("Acesso negado: apenas administradores podem executar esta ação.");
  }
  return ctx;
}
