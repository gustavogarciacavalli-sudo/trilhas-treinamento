import type { Metadata } from "next";
import { TrailsManager } from "@/components/admin/trails-manager";
import { MotionFade } from "@/components/shared/motion-fade";
import { createClient } from "@/lib/supabase/server";
import type { Lesson, Module, Trail } from "@/types/database";

export const metadata: Metadata = {
  title: "Admin — Trilhas, Cursos e Aulas",
};

export default async function AdminTrailsPage() {
  const supabase = await createClient();

  const [trailsRes, coursesRes, lessonsRes] = await Promise.all([
    supabase.from("trails").select("*").order("order_index", { ascending: true }).returns<Trail[]>(),
    supabase.from("modules").select("*").order("order_index", { ascending: true }).returns<Module[]>(),
    supabase.from("lessons").select("*").order("order_index", { ascending: true }).returns<Lesson[]>(),
  ]);

  return (
    <MotionFade>
      <TrailsManager
        trails={trailsRes.data || []}
        courses={coursesRes.data || []}
        lessons={lessonsRes.data || []}
      />
    </MotionFade>
  );
}
