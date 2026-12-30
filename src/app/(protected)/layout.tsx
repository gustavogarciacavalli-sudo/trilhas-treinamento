import { redirect } from "next/navigation";
import { AppNavbar } from "@/components/shared/app-navbar";
import { siteTheme } from "@/config/theme";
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
    profile?.full_name ||
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split("@")[0] ||
    "Aluno";

  const userRole = profile?.role ?? "aluno";

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <AppNavbar
        userName={userName}
        userEmail={user.email || ""}
        userRole={userRole}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      <footer className="border-t border-border bg-card/40 py-5 text-center text-xs text-muted-foreground">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          © {siteTheme.brand.copyrightYear} {siteTheme.brand.name}.{" "}
          {siteTheme.brand.footerNote}
        </div>
      </footer>
    </div>
  );
}
