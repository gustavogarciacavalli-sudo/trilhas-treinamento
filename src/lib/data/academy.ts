import { createClient } from "@/lib/supabase/server";
import type {
  Kit,
  KitTrail,
  Lesson,
  LessonProgress,
  Module,
  Profile,
  Trail,
} from "@/types/database";

export type CourseStatus = "nao_iniciado" | "em_andamento" | "concluido";

export interface EnrichedLesson extends Lesson {
  completed: boolean;
  completed_at: string | null;
}

export interface EnrichedCourse extends Module {
  lessons: EnrichedLesson[];
  lessonCount: number;
  completedCount: number;
  totalDurationSeconds: number;
  progressPct: number;
  status: CourseStatus;
}

export interface EnrichedTrail extends Trail {
  hasAccess: boolean;
  requiredKits: Pick<Kit, "id" | "name" | "badge_label">[];
  courses: EnrichedCourse[];
  courseCount: number;
  lessonCount: number;
  completedLessonCount: number;
  totalDurationSeconds: number;
  progressPct: number;
  isCompleted: boolean;
  completedAt: string | null;
  lastActivityAt: string | null;
}

export interface ContinueLearningTarget {
  trailSlug: string;
  trailTitle: string;
  courseId: string;
  courseTitle: string;
  lessonId: string;
  lessonTitle: string;
  durationSeconds: number;
  trailProgressPct: number;
  isReview: boolean;
}

export interface StudentAcademyData {
  userId: string;
  userEmail: string;
  fullName: string;
  firstName: string;
  role: "aluno" | "admin";
  isAdmin: boolean;
  activeKits: Kit[];
  trails: EnrichedTrail[];
  unlockedTrails: EnrichedTrail[];
  lockedTrails: EnrichedTrail[];
  completedTrails: EnrichedTrail[];
  stats: {
    overallProgressPct: number;
    completedLessonsCount: number;
    totalAccessibleLessons: number;
    activeKitsCount: number;
  };
  continueLearning: ContinueLearningTarget | null;
}

interface UserKitJoin {
  kit_id: string;
  kits: Kit | null;
}

export async function getStudentAcademyData(): Promise<StudentAcademyData | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [
    profileRes,
    userKitsRes,
    kitsRes,
    kitTrailsRes,
    trailsRes,
    modulesRes,
    lessonsRes,
    progressRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle<Profile>(),
    supabase
      .from("user_kits")
      .select("kit_id, kits(*)")
      .eq("user_id", user.id)
      .returns<UserKitJoin[]>(),
    supabase
      .from("kits")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true })
      .returns<Kit[]>(),
    supabase.from("kit_trails").select("*").returns<KitTrail[]>(),
    supabase
      .from("trails")
      .select("*")
      .order("order_index", { ascending: true })
      .returns<Trail[]>(),
    // RLS garante que modules e lessons retornam apenas conteúdo dos kits autorizados
    supabase
      .from("modules")
      .select("*")
      .order("order_index", { ascending: true })
      .returns<Module[]>(),
    supabase
      .from("lessons")
      .select("*")
      .order("order_index", { ascending: true })
      .returns<Lesson[]>(),
    supabase
      .from("lesson_progress")
      .select("*")
      .eq("user_id", user.id)
      .returns<LessonProgress[]>(),
  ]);

  const profile = profileRes.data;
  const fullName =
    profile?.full_name?.trim() ||
    (user.user_metadata?.full_name as string | undefined)?.trim() ||
    user.email?.split("@")[0] ||
    "Aluno";
  const firstName = fullName.split(/\s+/)[0] || "Aluno";
  const role = profile?.role ?? "aluno";
  const isAdmin = role === "admin";

  const activeKits = (userKitsRes.data || [])
    .map((uk) => uk.kits)
    .filter((k): k is Kit => Boolean(k));
  const ownedKitIds = new Set(activeKits.map((k) => k.id));

  const allKitsById = new Map((kitsRes.data || []).map((k) => [k.id, k]));
  const kitTrails = kitTrailsRes.data || [];
  const rawTrails = trailsRes.data || [];
  const rawModules = modulesRes.data || [];
  const rawLessons = lessonsRes.data || [];
  const progressRows = progressRes.data || [];

  const progressByLessonId = new Map<string, LessonProgress>(
    progressRows.map((p) => [p.lesson_id, p])
  );

  // Agrupa aulas por curso (module_id)
  const lessonsByModule = new Map<string, EnrichedLesson[]>();
  for (const lesson of rawLessons) {
    const prog = progressByLessonId.get(lesson.id);
    const enriched: EnrichedLesson = {
      ...lesson,
      completed: Boolean(prog?.completed),
      completed_at: prog?.completed ? prog.completed_at : null,
    };
    const list = lessonsByModule.get(lesson.module_id) || [];
    list.push(enriched);
    lessonsByModule.set(lesson.module_id, list);
  }

  // Agrupa cursos por trilha (trail_id)
  const coursesByTrail = new Map<string, EnrichedCourse[]>();
  for (const mod of rawModules) {
    const lessons = (lessonsByModule.get(mod.id) || []).sort(
      (a, b) => a.order_index - b.order_index
    );
    const lessonCount = lessons.length;
    const completedCount = lessons.filter((l) => l.completed).length;
    const totalDurationSeconds = lessons.reduce(
      (acc, l) => acc + (l.duration_seconds || 0),
      0
    );
    const progressPct =
      lessonCount > 0 ? Math.round((completedCount / lessonCount) * 100) : 0;

    let status: CourseStatus = "nao_iniciado";
    if (lessonCount > 0 && completedCount === lessonCount) {
      status = "concluido";
    } else if (completedCount > 0) {
      status = "em_andamento";
    }

    const enrichedCourse: EnrichedCourse = {
      ...mod,
      lessons,
      lessonCount,
      completedCount,
      totalDurationSeconds,
      progressPct,
      status,
    };

    const list = coursesByTrail.get(mod.trail_id) || [];
    list.push(enrichedCourse);
    coursesByTrail.set(mod.trail_id, list);
  }

  // Enriquece cada trilha
  const trails: EnrichedTrail[] = rawTrails.map((trail) => {
    const linkedKitIds = kitTrails
      .filter((kt) => kt.trail_id === trail.id)
      .map((kt) => kt.kit_id);

    const requiredKits = linkedKitIds
      .map((id) => allKitsById.get(id))
      .filter((k): k is Kit => Boolean(k))
      .map((k) => ({ id: k.id, name: k.name, badge_label: k.badge_label }));

    const hasAccess =
      isAdmin || linkedKitIds.some((kitId) => ownedKitIds.has(kitId));

    const courses = hasAccess
      ? (coursesByTrail.get(trail.id) || []).sort(
          (a, b) => a.order_index - b.order_index
        )
      : [];

    const allTrailLessons = courses.flatMap((c) => c.lessons);
    const lessonCount = allTrailLessons.length;
    const completedLessonCount = allTrailLessons.filter((l) => l.completed).length;
    const totalDurationSeconds = courses.reduce(
      (acc, c) => acc + c.totalDurationSeconds,
      0
    );
    const progressPct =
      lessonCount > 0
        ? Math.round((completedLessonCount / lessonCount) * 100)
        : 0;
    const isCompleted = lessonCount > 0 && completedLessonCount === lessonCount;

    let completedAt: string | null = null;
    if (isCompleted) {
      const dates = allTrailLessons
        .map((l) => l.completed_at)
        .filter((d): d is string => Boolean(d))
        .sort();
      completedAt = dates[dates.length - 1] || new Date().toISOString();
    }

    const trailActivityDates = allTrailLessons
      .map((l) => progressByLessonId.get(l.id)?.updated_at || l.completed_at)
      .filter((d): d is string => Boolean(d))
      .sort();
    const lastActivityAt =
      trailActivityDates[trailActivityDates.length - 1] || null;

    return {
      ...trail,
      hasAccess,
      requiredKits,
      courses,
      courseCount: courses.length,
      lessonCount,
      completedLessonCount,
      totalDurationSeconds,
      progressPct,
      isCompleted,
      completedAt,
      lastActivityAt,
    };
  });

  const unlockedTrails = trails.filter((t) => t.hasAccess);
  const lockedTrails = trails.filter((t) => !t.hasAccess);
  const completedTrails = unlockedTrails.filter((t) => t.isCompleted);

  const totalAccessibleLessons = unlockedTrails.reduce(
    (acc, t) => acc + t.lessonCount,
    0
  );
  const completedLessonsCount = unlockedTrails.reduce(
    (acc, t) => acc + t.completedLessonCount,
    0
  );
  const overallProgressPct =
    totalAccessibleLessons > 0
      ? Math.round((completedLessonsCount / totalAccessibleLessons) * 100)
      : 0;

  // Calcula "Continue de onde parou"
  let continueLearning: ContinueLearningTarget | null = null;
  const flatUnlockedLessons: Array<{
    trail: EnrichedTrail;
    course: EnrichedCourse;
    lesson: EnrichedLesson;
  }> = [];

  for (const trail of unlockedTrails) {
    for (const course of trail.courses) {
      for (const lesson of course.lessons) {
        flatUnlockedLessons.push({ trail, course, lesson });
      }
    }
  }

  if (flatUnlockedLessons.length > 0) {
    // 1. Procura a aula alterada mais recentemente no progresso
    const sortedProgress = [...progressRows].sort(
      (a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );

    const lastProgressEntry = sortedProgress.find((p) =>
      flatUnlockedLessons.some((item) => item.lesson.id === p.lesson_id)
    );

    let chosen: (typeof flatUnlockedLessons)[number] | undefined;
    let isReview = false;

    if (lastProgressEntry) {
      const idx = flatUnlockedLessons.findIndex(
        (item) => item.lesson.id === lastProgressEntry.lesson_id
      );
      if (idx >= 0) {
        if (!flatUnlockedLessons[idx].lesson.completed) {
          chosen = flatUnlockedLessons[idx];
        } else {
          // Próxima aula não concluída a partir da última concluída
          chosen =
            flatUnlockedLessons
              .slice(idx + 1)
              .find((item) => !item.lesson.completed) ||
            flatUnlockedLessons.find((item) => !item.lesson.completed);
        }
      }
    }

    if (!chosen) {
      chosen = flatUnlockedLessons.find((item) => !item.lesson.completed);
    }

    if (!chosen) {
      // Todas concluídas: sugere revisar a última aula
      chosen = flatUnlockedLessons[flatUnlockedLessons.length - 1];
      isReview = true;
    }

    continueLearning = {
      trailSlug: chosen.trail.slug,
      trailTitle: chosen.trail.title,
      courseId: chosen.course.id,
      courseTitle: chosen.course.title,
      lessonId: chosen.lesson.id,
      lessonTitle: chosen.lesson.title,
      durationSeconds: chosen.lesson.duration_seconds,
      trailProgressPct: chosen.trail.progressPct,
      isReview,
    };
  }

  return {
    userId: user.id,
    userEmail: user.email || "",
    fullName,
    firstName,
    role,
    isAdmin,
    activeKits,
    trails,
    unlockedTrails,
    lockedTrails,
    completedTrails,
    stats: {
      overallProgressPct,
      completedLessonsCount,
      totalAccessibleLessons,
      activeKitsCount: activeKits.length,
    },
    continueLearning,
  };
}
