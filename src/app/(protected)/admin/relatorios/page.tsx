import type { Metadata } from "next";
import {
  AdminReportsClient,
  type LessonQualityRow,
  type StudentReportRow,
} from "@/components/admin/reports-client";
import { MotionFade } from "@/components/shared/motion-fade";
import { requireAdmin } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { formatDatePtBr } from "@/lib/utils";
import type {
  KitTrail,
  Lesson,
  LessonFeedback,
  LessonProgress,
  Module,
  Profile,
  Trail,
  UserKit,
} from "@/types/database";

export const metadata: Metadata = {
  title: "Admin — Relatórios",
};

export default async function AdminReportsPage() {
  await requireAdmin();
  const supabase = await createClient();
  const adminClient = createAdminClient();

  const [
    profilesRes,
    authUsersRes,
    userKitsRes,
    kitTrailsRes,
    trailsRes,
    modulesRes,
    lessonsRes,
    progressRes,
    feedbackRes,
  ] = await Promise.all([
    supabase.from("profiles").select("*").order("full_name").returns<Profile[]>(),
    adminClient.auth.admin.listUsers({ page: 1, perPage: 200 }),
    supabase.from("user_kits").select("user_id, kit_id").returns<Pick<UserKit, "user_id" | "kit_id">[]>(),
    supabase.from("kit_trails").select("*").returns<KitTrail[]>(),
    supabase.from("trails").select("id, title").returns<Pick<Trail, "id" | "title">[]>(),
    supabase.from("modules").select("id, trail_id").returns<Pick<Module, "id" | "trail_id">[]>(),
    supabase.from("lessons").select("id, module_id, title").returns<Pick<Lesson, "id" | "module_id" | "title">[]>(),
    supabase.from("lesson_progress").select("user_id, lesson_id, completed, updated_at").returns<Pick<LessonProgress, "user_id" | "lesson_id" | "completed" | "updated_at">[]>(),
    supabase.from("lesson_feedback").select("lesson_id, helpful").returns<Pick<LessonFeedback, "lesson_id" | "helpful">[]>(),
  ]);

  const emailById = new Map<string, string>();
  for (const u of authUsersRes.data?.users || []) {
    if (u.email) emailById.set(u.id, u.email);
  }

  const trailsById = new Map((trailsRes.data || []).map((t) => [t.id, t.title]));
  const moduleToTrail = new Map((modulesRes.data || []).map((m) => [m.id, m.trail_id]));
  const kitTrails = kitTrailsRes.data || [];
  const lessons = lessonsRes.data || [];
  const progress = progressRes.data || [];
  const userKits = userKitsRes.data || [];
  const feedback = feedbackRes.error ? [] : feedbackRes.data || [];

  // Mapa de aulas por trilha
  const lessonsByTrail = new Map<string, string[]>();
  for (const l of lessons) {
    const tid = moduleToTrail.get(l.module_id);
    if (!tid) continue;
    const list = lessonsByTrail.get(tid) || [];
    list.push(l.id);
    lessonsByTrail.set(tid, list);
  }

  const students: StudentReportRow[] = (profilesRes.data || []).map((p) => {
    const myKitIds = userKits.filter((uk) => uk.user_id === p.id).map((uk) => uk.kit_id);
    const myTrailIds = new Set(
      kitTrails.filter((kt) => myKitIds.includes(kt.kit_id)).map((kt) => kt.trail_id)
    );
    const availableLessonIds = new Set<string>();
    for (const tid of myTrailIds) {
      for (const lid of lessonsByTrail.get(tid) || []) {
        availableLessonIds.add(lid);
      }
    }

    const myProgress = progress.filter((pr) => pr.user_id === p.id);
    const completedLessons = myProgress.filter(
      (pr) => pr.completed && availableLessonIds.has(pr.lesson_id)
    ).length;
    const lastDates = myProgress.map((pr) => pr.updated_at).sort();
    const lastActivity = lastDates.length
      ? formatDatePtBr(lastDates[lastDates.length - 1])
      : "Sem atividade";

    return {
      userId: p.id,
      fullName: p.full_name || "Aluno",
      email: emailById.get(p.id) || "",
      kitsCount: myKitIds.length,
      completedLessons,
      totalAvailableLessons: availableLessonIds.size,
      progressPct:
        availableLessonIds.size > 0
          ? Math.round((completedLessons / availableLessonIds.size) * 100)
          : 0,
      lastActivity,
    };
  });

  const lessonQuality: LessonQualityRow[] = lessons
    .map((l) => {
      const tid = moduleToTrail.get(l.module_id) || "";
      const completionsCount = progress.filter(
        (pr) => pr.lesson_id === l.id && pr.completed
      ).length;
      const fb = feedback.filter((f) => f.lesson_id === l.id);
      const helpfulYes = fb.filter((f) => f.helpful).length;
      const helpfulNo = fb.filter((f) => !f.helpful).length;
      return {
        lessonId: l.id,
        lessonTitle: l.title,
        trailTitle: trailsById.get(tid) || "Trilha",
        completionsCount,
        helpfulYes,
        helpfulNo,
        abandonScore: helpfulNo * 10 - completionsCount,
      };
    })
    .sort((a, b) => b.abandonScore - a.abandonScore);

  return (
    <MotionFade>
      <AdminReportsClient students={students} lessonQuality={lessonQuality} />
    </MotionFade>
  );
}
