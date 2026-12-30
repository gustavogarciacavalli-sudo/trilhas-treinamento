import type { Metadata } from "next";
import { KitsManager } from "@/components/admin/kits-manager";
import { MotionFade } from "@/components/shared/motion-fade";
import { createClient } from "@/lib/supabase/server";
import type { Kit, KitTrail, Trail } from "@/types/database";

export const metadata: Metadata = {
  title: "Admin — Kits",
};

export default async function AdminKitsPage() {
  const supabase = await createClient();

  const [kitsRes, trailsRes, kitTrailsRes] = await Promise.all([
    supabase.from("kits").select("*").order("created_at", { ascending: true }).returns<Kit[]>(),
    supabase.from("trails").select("*").order("order_index", { ascending: true }).returns<Trail[]>(),
    supabase.from("kit_trails").select("*").returns<KitTrail[]>(),
  ]);

  return (
    <MotionFade>
      <KitsManager
        kits={kitsRes.data || []}
        trails={trailsRes.data || []}
        kitTrails={kitTrailsRes.data || []}
      />
    </MotionFade>
  );
}
