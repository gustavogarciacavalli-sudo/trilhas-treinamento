import type { Metadata } from "next";
import { UsersManager, type AdminUserRow } from "@/components/admin/users-manager";
import { MotionFade } from "@/components/shared/motion-fade";
import { requireAdmin } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Kit, Profile, UserKit } from "@/types/database";

export const metadata: Metadata = {
  title: "Admin — Usuários",
};

export default async function AdminUsersPage() {
  const admin = await requireAdmin();
  const supabase = await createClient();
  const adminClient = createAdminClient();

  const [profilesRes, kitsRes, userKitsRes, authUsersRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false })
      .returns<Profile[]>(),
    supabase
      .from("kits")
      .select("*")
      .order("name", { ascending: true })
      .returns<Kit[]>(),
    supabase.from("user_kits").select("user_id, kit_id").returns<Pick<UserKit, "user_id" | "kit_id">[]>(),
    adminClient.auth.admin.listUsers({ page: 1, perPage: 200 }),
  ]);

  const emailById = new Map<string, string>();
  for (const authUser of authUsersRes.data?.users || []) {
    if (authUser.email) {
      emailById.set(authUser.id, authUser.email);
    }
  }

  const kitIdsByUser = new Map<string, string[]>();
  for (const uk of userKitsRes.data || []) {
    const list = kitIdsByUser.get(uk.user_id) || [];
    list.push(uk.kit_id);
    kitIdsByUser.set(uk.user_id, list);
  }

  const rows: AdminUserRow[] = (profilesRes.data || []).map((p) => ({
    id: p.id,
    full_name: p.full_name || "Aluno",
    email: emailById.get(p.id) || "",
    role: p.role,
    created_at: p.created_at,
    kit_ids: kitIdsByUser.get(p.id) || [],
  }));

  return (
    <MotionFade>
      <UsersManager
        users={rows}
        kits={kitsRes.data || []}
        currentAdminId={admin.userId}
      />
    </MotionFade>
  );
}
