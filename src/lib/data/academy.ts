import { createClient } from "@/lib/supabase/server";
import type {
  CourseQuiz,
  Kit,
  KitTrail,
  Lesson,
  LessonAttachment,
  LessonFeedback,
  LessonProgress,
  Module,
  Profile,
  QuizAttempt,
  Trail,
} from "@/types/database";

export type CourseStatus = "nao_iniciado" | "em_andamento" | "concluido" | "bloqueado";

export interface EnrichedLesson extends Lesson {
  completed: boolean;
  completed_at: string | null;
  attachments: LessonAttachment[];
  feedbackHelpful: boolean | null;
  feedbackComment: string;
}

export interface EnrichedCourse extends Module {
  lessons: EnrichedLesson[];
  lessonCount: number;
  completedCount: number;
  totalDurationSeconds: number;
  progressPct: number;
  status: CourseStatus;
  hasActiveQuiz: boolean;
  quizLockNext: boolean;
  quizPassed: boolean;
  isLockedByQuiz: boolean;
  blockingCourse: { id: string; title: string } | null;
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
  isNew: boolean;
}

export interface NewLessonUpdate {
  trailSlug: string;
  trailTitle: string;
  courseId: string;
  lessonId: string;
  lessonTitle: string;
  createdAt: string;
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
  newLessons: NewLessonUpdate[];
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
    quizzesRes,
    attemptsRes,
    attachmentsRes,
    feedbackRes,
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
    // Resiliente: retorna vazio se migration 0005 ainda não foi aplicada
    supabase
      .from("course_quizzes")
      .select("*")
      .returns<CourseQuiz[]>(),
    supabase
      .from("quiz_attempts")
      .select("quiz_id, passed, score_pct")
      .eq("user_id", user.id)
      .returns<Pick<QuizAttempt, "quiz_id" | "passed" | "score_pct">[]>(),
    // Resiliente: retorna vazio se migration 0006 ainda não foi aplicada
    supabase
      .from("lesson_attachments")
      .select("*")
      .order("created_at", { ascending: true })
      .returns<LessonAttachment[]>(),
    supabase
      .from("lesson_feedback")
      .select("*")
      .eq("user_id", user.id)
      .returns<LessonFeedback[]>(),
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
  const rawModules = (modulesRes.data || []).filter(
    (m) => isAdmin || m.is_published !== false
  );
  const rawLessons = lessonsRes.data || [];
  const progressRows = progressRes.data || [];
  const quizByModuleId = new Map<string, CourseQuiz>(
    (quizzesRes.error ? [] : quizzesRes.data || []).map((q) => [q.module_id, q])
  );
  const passedQuizIds = new Set<string>(
    (attemptsRes.error ? [] : attemptsRes.data || [])
      .filter((a) => a.passed)
      .map((a) => a.quiz_id)
  );
  const attachmentsByLessonId = new Map<string, LessonAttachment[]>();
  for (const att of attachmentsRes.error ? [] : attachmentsRes.data || []) {
    const list = attachmentsByLessonId.get(att.lesson_id) || [];
    list.push(att);
    attachmentsByLessonId.set(att.lesson_id, list);
  }
  const feedbackByLessonId = new Map<string, LessonFeedback>(
    (feedbackRes.error ? [] : feedbackRes.data || []).map((f) => [f.lesson_id, f])
  );

  const progressByLessonId = new Map<string, LessonProgress>(
    progressRows.map((p) => [p.lesson_id, p])
  );

  // Agrupa aulas por curso (module_id)
  const lessonsByModule = new Map<string, EnrichedLesson[]>();
  for (const lesson of rawLessons) {
    const prog = progressByLessonId.get(lesson.id);
    const fb = feedbackByLessonId.get(lesson.id);
    const enriched: EnrichedLesson = {
      ...lesson,
      completed: Boolean(prog?.completed),
      completed_at: prog?.completed ? prog.completed_at : null,
      attachments: attachmentsByLessonId.get(lesson.id) || [],
      feedbackHelpful: fb ? fb.helpful : null,
      feedbackComment: fb?.comment || "",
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

    const quiz = quizByModuleId.get(mod.id);
    const hasActiveQuiz = Boolean(quiz && quiz.is_active);
    const quizLockNext = Boolean(hasActiveQuiz && quiz?.lock_next_course);
    const quizPassed = Boolean(quiz && passedQuizIds.has(quiz.id));

    const enrichedCourse: EnrichedCourse = {
      ...mod,
      lessons,
      lessonCount,
      completedCount,
      totalDurationSeconds,
      progressPct,
      status,
      hasActiveQuiz,
      quizLockNext,
      quizPassed,
      isLockedByQuiz: false,
      blockingCourse: null,
    };

    const list = coursesByTrail.get(mod.trail_id) || [];
    list.push(enrichedCourse);
    coursesByTrail.set(mod.trail_id, list);
  }

  // Aplica regra de trava sequencial por prova aprovada dentro de cada trilha
  for (const [trailId, list] of coursesByTrail.entries()) {
    const sorted = list.sort((a, b) => a.order_index - b.order_index);
    let activeBlocker: { id: string; title: string } | null = null;

    for (const course of sorted) {
      if (!isAdmin && activeBlocker) {
        course.isLockedByQuiz = true;
        course.blockingCourse = activeBlocker;
        course.status = "bloqueado";
      }
      if (!activeBlocker && course.hasActiveQuiz && course.quizLockNext && !course.quizPassed) {
        activeBlocker = { id: course.id, title: course.title };
      }
    }

    coursesByTrail.set(trailId, sorted);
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

    const sevenDaysAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const isNew =
      new Date(trail.created_at).getTime() >= sevenDaysAgoMs ||
      allTrailLessons.some(
        (l) => new Date(l.created_at).getTime() >= sevenDaysAgoMs
      );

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
      isNew,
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
      if (course.isLockedByQuiz) continue;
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

  // Aulas adicionadas nos últimos 7 dias em kits que o aluno possui
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const newLessons: NewLessonUpdate[] = flatUnlockedLessons
    .filter((item) => new Date(item.lesson.created_at).getTime() >= sevenDaysAgo && !item.lesson.completed)
    .sort((a, b) => new Date(b.lesson.created_at).getTime() - new Date(a.lesson.created_at).getTime())
    .slice(0, 5)
    .map((item) => ({
      trailSlug: item.trail.slug,
      trailTitle: item.trail.title,
      courseId: item.course.id,
      lessonId: item.lesson.id,
      lessonTitle: item.lesson.title,
      createdAt: item.lesson.created_at,
    }));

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
    newLessons,
  };
}
