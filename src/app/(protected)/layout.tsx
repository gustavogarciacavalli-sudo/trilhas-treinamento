import { redirect } from "next/navigation";
import { AppSidebarShell } from "@/components/shared/app-sidebar";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    redirect("/login");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<Profile>();

  const userName =
    profile?.full_name?.trim() ||
    (user.user_metadata?.full_name as string | undefined)?.trim() ||
    user.email?.split("@")[0] ||
    "Aluno";

  const userRole = profile?.role ?? "aluno";

  return (
    <AppSidebarShell
      userName={userName}
      userEmail={user.email || ""}
      userRole={userRole}
    >
      {children}
    </AppSidebarShell>
  );
}
