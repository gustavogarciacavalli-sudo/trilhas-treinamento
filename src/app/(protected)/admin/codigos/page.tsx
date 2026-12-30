import type { Metadata } from "next";
import { headers } from "next/headers";
import { CodesManager, type EnrichedCode } from "@/components/admin/codes-manager";
import { MotionFade } from "@/components/shared/motion-fade";
import { createClient } from "@/lib/supabase/server";
import type { ActivationCode, Kit, Profile } from "@/types/database";

export const metadata: Metadata = {
  title: "Admin — Códigos de Ativação",
};

export default async function AdminCodesPage() {
  const supabase = await createClient();
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
  const siteUrl = `${proto}://${host}`;

  const [codesRes, kitsRes, profilesRes] = await Promise.all([
    supabase
      .from("activation_codes")
      .select("*")
      .order("created_at", { ascending: false })
      .returns<ActivationCode[]>(),
    supabase
      .from("kits")
      .select("*")
      .order("name", { ascending: true })
      .returns<Kit[]>(),
    supabase
      .from("profiles")
      .select("id, full_name")
      .returns<Pick<Profile, "id" | "full_name">[]>(),
  ]);

  const kits = kitsRes.data || [];
  const kitsById = new Map(kits.map((k) => [k.id, k]));
  const profilesById = new Map(
    (profilesRes.data || []).map((p) => [p.id, p.full_name || "Aluno"])
  );

  const enrichedCodes: EnrichedCode[] = (codesRes.data || []).map((c) => {
    const kit = kitsById.get(c.kit_id);
    return {
      ...c,
      kit_name: kit?.name || "Kit removido",
      kit_badge: kit?.badge_label || "Kit",
      redeemed_by_name: c.redeemed_by
        ? profilesById.get(c.redeemed_by) || "Aluno"
        : null,
    };
  });

  return (
    <MotionFade>
      <CodesManager codes={enrichedCodes} kits={kits} siteUrl={siteUrl} />
    </MotionFade>
  );
}
