"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ClipboardCheck,
  Clock,
  GripVertical,
  Loader2,
  Lock,
  Paperclip,
  Pencil,
  PlayCircle,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteCourseAction,
  deleteLessonAction,
  deleteTrailAction,
  reorderCoursesAction,
  saveCourseAction,
  saveLessonAction,
  saveTrailAction,
  toggleCoursePublishedAction,
} from "@/actions/admin";
import { LessonAttachmentsDialog } from "@/components/admin/lesson-attachments-dialog";
import { QuizEditorDialog } from "@/components/admin/quiz-editor-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatDuration, formatSecondsToClock } from "@/lib/utils";
import type {
  CourseQuiz,
  Lesson,
  LessonAttachment,
  Module,
  QuizQuestion,
  Trail,
} from "@/types/database";

interface TrailsManagerProps {
  trails: Trail[];
  courses: Module[];
  lessons: Lesson[];
  quizzes: CourseQuiz[];
  quizQuestions: QuizQuestion[];
  attachments: LessonAttachment[];
}

function SortableCourseItem({
  course,
  index,
  total,
  courseLessons,
  quiz,
  questionCount,
  isPending,
  onMove,
  onTogglePublished,
  onOpenQuiz,
  onOpenNewLesson,
  onOpenEditCourse,
  onDeleteCourse,
  onOpenAttachments,
  onOpenEditLesson,
  onDeleteLesson,
}: {
  course: Module;
  index: number;
  total: number;
  courseLessons: Lesson[];
  quiz: CourseQuiz | null;
  questionCount: number;
  isPending: boolean;
  onMove: (delta: -1 | 1) => void;
  onTogglePublished: (next: boolean) => void;
  onOpenQuiz: () => void;
  onOpenNewLesson: () => void;
  onOpenEditCourse: () => void;
  onDeleteCourse: () => void;
  onOpenAttachments: (l: Lesson) => void;
  onOpenEditLesson: (l: Lesson) => void;
  onDeleteLesson: (l: Lesson) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: course.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.65 : 1,
    zIndex: isDragging ? 20 : undefined,
  };

  const isPublished = course.is_published !== false;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-2xl border bg-card/85 p-4 space-y-3 transition-colors ${
        isPublished ? "border-border" : "border-dashed border-border/80 opacity-80"
      } ${isDragging ? "shadow-xl border-primary" : ""}`}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2.5">
          {/* Alça de arrastar e soltar */}
          <button
            type="button"
            {...attributes}
            {...listeners}
            title="Arraste para reorganizar"
            aria-label={`Arrastar ${course.title}`}
            className="flex h-8 w-6 shrink-0 cursor-grab items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" />
          </button>

          {course.thumbnail_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={course.thumbnail_url}
              alt={course.title}
              className="h-10 w-14 shrink-0 rounded-lg border border-border object-cover"
            />
          ) : (
            <div className="flex h-10 w-14 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary/50 text-accent-foreground">
              <PlayCircle className="h-4 w-4" />
            </div>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="font-semibold text-foreground">{course.title}</p>
              {!isPublished && <Badge variant="secondary">Desativado</Badge>}
              {quiz && quiz.is_active && (
                <Badge variant={quiz.lock_next_course ? "warning" : "accent"}>
                  {quiz.lock_next_course ? (
                    <Lock className="h-3 w-3" />
                  ) : (
                    <ClipboardCheck className="h-3 w-3" />
                  )}
                  Prova ({questionCount} {questionCount === 1 ? "questão" : "questões"})
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Ordem #{index + 1} • {courseLessons.length}{" "}
              {courseLessons.length === 1 ? "aula" : "aulas"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Setas rápidas de reordenação (ótimo no celular) */}
          <div className="flex items-center rounded-lg border border-border bg-secondary/35 p-0.5">
            <Button
              size="icon"
              variant="ghost"
              disabled={isPending || index === 0}
              onClick={() => onMove(-1)}
              title="Subir módulo"
              className="h-7 w-7"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              disabled={isPending || index === total - 1}
              onClick={() => onMove(1)}
              title="Descer módulo"
              className="h-7 w-7"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </Button>
          </div>

          {/* Toggle Ativo / Desativado */}
          <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary/25 px-2.5 py-1">
            <span className="text-xs text-muted-foreground">
              {isPublished ? "Ativo" : "Oculto"}
            </span>
            <Switch
              checked={isPublished}
              onCheckedChange={onTogglePublished}
              disabled={isPending}
            />
          </div>

          <Button size="sm" variant="secondary" onClick={onOpenQuiz}>
            <ClipboardCheck className="h-3.5 w-3.5 text-primary" />
            Prova
          </Button>

          <Button size="sm" variant="outline" onClick={onOpenNewLesson}>
            <Plus className="h-3.5 w-3.5" />
            Aula
          </Button>

          <Button size="sm" variant="ghost" onClick={onOpenEditCourse} title="Editar módulo">
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onDeleteCourse}
            title="Excluir módulo"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {courseLessons.length === 0 ? (
        <p className="pl-1 text-xs text-muted-foreground">
          Nenhuma aula adicionada neste módulo.
        </p>
      ) : (
        <div className="space-y-2 border-t border-border/70 pt-3">
          {courseLessons.map((lesson) => (
            <div
              key={lesson.id}
              className="flex flex-col gap-2 rounded-xl border border-border/70 bg-secondary/30 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    #{lesson.order_index}
                  </span>
                  <span className="truncate text-sm font-medium text-foreground">
                    {lesson.title}
                  </span>
                  {!lesson.is_published && (
                    <Badge variant="secondary">Rascunho</Badge>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3 text-primary" />
                    {formatDuration(lesson.duration_seconds)}
                  </span>
                  <span className="font-mono">YouTube: {lesson.youtube_id}</span>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onOpenAttachments(lesson)}
                  title="Anexar PDFs e diagramas"
                >
                  <Paperclip className="h-3.5 w-3.5 text-primary" />
                  PDF
                </Button>
                <Button size="sm" variant="ghost" onClick={() => onOpenEditLesson(lesson)}>
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onDeleteLesson(lesson)}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TrailsManager({
  trails,
  courses,
  lessons,
  quizzes,
  quizQuestions,
  attachments,
}: TrailsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  // Estado local dos cursos para reordenação instantânea (otimista)
  const [localCourses, setLocalCourses] = React.useState<Module[]>(courses);
  React.useEffect(() => {
    setLocalCourses(courses);
  }, [courses]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Modal de Prova
  const [quizDialogCourse, setQuizDialogCourse] = React.useState<Module | null>(null);
  // Modal de Anexos da Aula
  const [attDialogLesson, setAttDialogLesson] = React.useState<Lesson | null>(null);

  // Modal de Trilha
  const [trailOpen, setTrailOpen] = React.useState(false);
  const [editingTrail, setEditingTrail] = React.useState<Trail | null>(null);
  const [trailTitle, setTrailTitle] = React.useState("");
  const [trailSlug, setTrailSlug] = React.useState("");
  const [trailDesc, setTrailDesc] = React.useState("");
  const [trailThumb, setTrailThumb] = React.useState<string | null>(null);
  const [trailOrder, setTrailOrder] = React.useState("1");
  const [trailPublished, setTrailPublished] = React.useState(true);

  // Modal de Curso (module)
  const [courseOpen, setCourseOpen] = React.useState(false);
  const [editingCourse, setEditingCourse] = React.useState<Module | null>(null);
  const [courseTrailId, setCourseTrailId] = React.useState("");
  const [courseTitle, setCourseTitle] = React.useState("");
  const [courseDesc, setCourseDesc] = React.useState("");
  const [courseThumb, setCourseThumb] = React.useState<string | null>(null);
  const [courseOrder, setCourseOrder] = React.useState("1");
  const [coursePublished, setCoursePublished] = React.useState(true);

  // Modal de Aula
  const [lessonOpen, setLessonOpen] = React.useState(false);
  const [editingLesson, setEditingLesson] = React.useState<Lesson | null>(null);
  const [lessonCourseId, setLessonCourseId] = React.useState("");
  const [lessonTitle, setLessonTitle] = React.useState("");
  const [lessonDesc, setLessonDesc] = React.useState("");
  const [lessonYoutube, setLessonYoutube] = React.useState("");
  const [lessonDuration, setLessonDuration] = React.useState("5:00");
  const [lessonOrder, setLessonOrder] = React.useState("1");
  const [lessonPublished, setLessonPublished] = React.useState(true);

  function persistCourseOrder(trailId: string, reorderedTrailCourses: Module[]) {
    // Atualiza estado local imediatamente
    setLocalCourses((prev) => {
      const others = prev.filter((c) => c.trail_id !== trailId);
      const updated = reorderedTrailCourses.map((c, idx) => ({
        ...c,
        order_index: idx + 1,
      }));
      return [...others, ...updated];
    });

    startTransition(async () => {
      const res = await reorderCoursesAction(
        trailId,
        reorderedTrailCourses.map((c) => c.id)
      );
      if (res.error) {
        toast.error(res.error);
        setLocalCourses(courses);
        return;
      }
      toast.success("Ordem dos módulos salva!");
      router.refresh();
    });
  }

  function handleDragEnd(trailId: string, event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const list = localCourses
      .filter((c) => c.trail_id === trailId)
      .sort((a, b) => a.order_index - b.order_index);

    const oldIndex = list.findIndex((c) => c.id === active.id);
    const newIndex = list.findIndex((c) => c.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    persistCourseOrder(trailId, arrayMove(list, oldIndex, newIndex));
  }

  function handleMoveCourse(trailId: string, courseId: string, delta: -1 | 1) {
    const list = localCourses
      .filter((c) => c.trail_id === trailId)
      .sort((a, b) => a.order_index - b.order_index);

    const oldIndex = list.findIndex((c) => c.id === courseId);
    const newIndex = oldIndex + delta;
    if (oldIndex < 0 || newIndex < 0 || newIndex >= list.length) return;

    persistCourseOrder(trailId, arrayMove(list, oldIndex, newIndex));
  }

  function handleToggleCoursePublished(courseId: string, nextPublished: boolean) {
    setLocalCourses((prev) =>
      prev.map((c) => (c.id === courseId ? { ...c, is_published: nextPublished } : c))
    );

    startTransition(async () => {
      const res = await toggleCoursePublishedAction(courseId, nextPublished);
      if (res.error) {
        toast.error(res.error);
        setLocalCourses(courses);
        return;
      }
      toast.success(res.message || "Visibilidade atualizada.");
      router.refresh();
    });
  }

  function openNewTrail() {
    setEditingTrail(null);
    setTrailTitle("");
    setTrailSlug("");
    setTrailDesc("");
    setTrailThumb(null);
    setTrailOrder(String(trails.length + 1));
    setTrailPublished(true);
    setTrailOpen(true);
  }

  function openEditTrail(t: Trail) {
    setEditingTrail(t);
    setTrailTitle(t.title);
    setTrailSlug(t.slug);
    setTrailDesc(t.description);
    setTrailThumb(t.thumbnail_url || null);
    setTrailOrder(String(t.order_index));
    setTrailPublished(t.is_published);
    setTrailOpen(true);
  }

  function openNewCourse(trailId: string) {
    const count = localCourses.filter((c) => c.trail_id === trailId).length;
    setEditingCourse(null);
    setCourseTrailId(trailId);
    setCourseTitle("");
    setCourseDesc("");
    setCourseThumb(null);
    setCourseOrder(String(count + 1));
    setCoursePublished(true);
    setCourseOpen(true);
  }

  function openEditCourse(c: Module) {
    setEditingCourse(c);
    setCourseTrailId(c.trail_id);
    setCourseTitle(c.title);
    setCourseDesc(c.description);
    setCourseThumb(c.thumbnail_url || null);
    setCourseOrder(String(c.order_index));
    setCoursePublished(c.is_published !== false);
    setCourseOpen(true);
  }

  function openNewLesson(courseId: string) {
    const count = lessons.filter((l) => l.module_id === courseId).length;
    setEditingLesson(null);
    setLessonCourseId(courseId);
    setLessonTitle("");
    setLessonDesc("");
    setLessonYoutube("");
    setLessonDuration("5:00");
    setLessonOrder(String(count + 1));
    setLessonPublished(true);
    setLessonOpen(true);
  }

  function openEditLesson(l: Lesson) {
    setEditingLesson(l);
    setLessonCourseId(l.module_id);
    setLessonTitle(l.title);
    setLessonDesc(l.description);
    setLessonYoutube(l.youtube_id);
    setLessonDuration(formatSecondsToClock(l.duration_seconds));
    setLessonOrder(String(l.order_index));
    setLessonPublished(l.is_published);
    setLessonOpen(true);
  }

  function handleSaveTrail(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveTrailAction({
        id: editingTrail?.id,
        title: trailTitle,
        slug: trailSlug,
        description: trailDesc,
        thumbnail_url: trailThumb,
        order_index: Number(trailOrder) || 0,
        is_published: trailPublished,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message || "Trilha salva!");
      setTrailOpen(false);
      router.refresh();
    });
  }

  function handleDeleteTrail(t: Trail) {
    if (!window.confirm(`Excluir a trilha "${t.title}" e todos os seus cursos/aulas?`)) return;
    startTransition(async () => {
      const res = await deleteTrailAction(t.id);
      if (res.error) toast.error(res.error);
      else {
        toast.success("Trilha excluída.");
        router.refresh();
      }
    });
  }

  function handleSaveCourse(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveCourseAction({
        id: editingCourse?.id,
        trail_id: courseTrailId,
        title: courseTitle,
        description: courseDesc,
        thumbnail_url: courseThumb,
        order_index: Number(courseOrder) || 0,
        is_published: coursePublished,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message || "Módulo salvo!");
      setCourseOpen(false);
      router.refresh();
    });
  }

  function handleDeleteCourse(c: Module) {
    if (!window.confirm(`Excluir o módulo "${c.title}" e todas as suas aulas?`)) return;
    startTransition(async () => {
      const res = await deleteCourseAction(c.id);
      if (res.error) toast.error(res.error);
      else {
        toast.success("Módulo excluído.");
        router.refresh();
      }
    });
  }

  function handleSaveLesson(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveLessonAction({
        id: editingLesson?.id,
        module_id: lessonCourseId,
        title: lessonTitle,
        description: lessonDesc,
        youtube_input: lessonYoutube,
        duration_input: lessonDuration,
        order_index: Number(lessonOrder) || 0,
        is_published: lessonPublished,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message || "Aula salva!");
      setLessonOpen(false);
      router.refresh();
    });
  }

  function handleDeleteLesson(l: Lesson) {
    if (!window.confirm(`Excluir a aula "${l.title}"?`)) return;
    startTransition(async () => {
      const res = await deleteLessonAction(l.id);
      if (res.error) toast.error(res.error);
      else {
        toast.success("Aula excluída.");
        router.refresh();
      }
    });
  }

  const activeQuiz = quizDialogCourse
    ? quizzes.find((q) => q.module_id === quizDialogCourse.id) || null
    : null;
  const activeQuestions = activeQuiz
    ? quizQuestions.filter((qq) => qq.quiz_id === activeQuiz.id)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.045em] text-foreground">
            Trilhas, Módulos e Aulas
          </h1>
          <p className="text-sm text-muted-foreground">
            Arraste os módulos para reorganizar, ative/desative quando quiser e
            crie provas com trava para liberar as próximas partes.
          </p>
        </div>

        <Button onClick={openNewTrail}>
          <Plus className="h-4 w-4" />
          Nova Trilha
        </Button>
      </div>

      {trails.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Nenhuma trilha cadastrada"
          description="Crie sua primeira trilha para adicionar módulos e aulas em vídeo."
          action={
            <Button onClick={openNewTrail}>
              <Plus className="h-4 w-4" />
              Criar trilha
            </Button>
          }
        />
      ) : (
        <Accordion type="multiple" defaultValue={trails.slice(0, 1).map((t) => t.id)} className="space-y-4">
          {trails.map((trail) => {
            const trailCourses = localCourses
              .filter((c) => c.trail_id === trail.id)
              .sort((a, b) => a.order_index - b.order_index);
            const totalLessons = trailCourses.reduce(
              (acc, c) => acc + lessons.filter((l) => l.module_id === c.id).length,
              0
            );

            return (
              <AccordionItem key={trail.id} value={trail.id} className="surface-cosmic">
                <AccordionTrigger className="px-5 py-4 hover:bg-secondary/30">
                  <div className="flex flex-1 flex-wrap items-center gap-3 pr-2 text-left">
                    {trail.thumbnail_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={trail.thumbnail_url}
                        alt={trail.title}
                        className="h-11 w-16 rounded-lg border border-border object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-16 items-center justify-center rounded-lg border border-border bg-secondary/60 text-primary">
                        <BookOpen className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-foreground">
                          {trail.title}
                        </span>
                        <Badge variant={trail.is_published ? "success" : "secondary"}>
                          {trail.is_published ? "Publicada" : "Rascunho"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Ordem #{trail.order_index} • {trailCourses.length}{" "}
                        {trailCourses.length === 1 ? "módulo" : "módulos"} • {totalLessons}{" "}
                        {totalLessons === 1 ? "aula" : "aulas"}
                      </p>
                    </div>
                  </div>
                </AccordionTrigger>

                <AccordionContent className="space-y-4 bg-background/40 p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" onClick={() => openNewCourse(trail.id)}>
                      <Plus className="h-3.5 w-3.5" />
                      Novo Módulo
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openEditTrail(trail)}>
                      <Pencil className="h-3.5 w-3.5" />
                      Editar Trilha
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteTrail(trail)}
                      disabled={isPending}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Excluir Trilha
                    </Button>
                  </div>

                  {trailCourses.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
                      Nenhum módulo nesta trilha ainda. Clique em &quot;Novo Módulo&quot;.
                    </p>
                  ) : (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={(event) => handleDragEnd(trail.id, event)}
                    >
                      <SortableContext
                        items={trailCourses.map((c) => c.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        <div className="space-y-3">
                          {trailCourses.map((course, idx) => {
                            const courseLessons = lessons
                              .filter((l) => l.module_id === course.id)
                              .sort((a, b) => a.order_index - b.order_index);
                            const quiz =
                              quizzes.find((q) => q.module_id === course.id) || null;
                            const qCount = quiz
                              ? quizQuestions.filter((qq) => qq.quiz_id === quiz.id).length
                              : 0;

                            return (
                              <SortableCourseItem
                                key={course.id}
                                course={course}
                                index={idx}
                                total={trailCourses.length}
                                courseLessons={courseLessons}
                                quiz={quiz}
                                questionCount={qCount}
                                isPending={isPending}
                                onMove={(delta) => handleMoveCourse(trail.id, course.id, delta)}
                                onTogglePublished={(next) =>
                                  handleToggleCoursePublished(course.id, next)
                                }
                                onOpenQuiz={() => setQuizDialogCourse(course)}
                                onOpenNewLesson={() => openNewLesson(course.id)}
                                onOpenEditCourse={() => openEditCourse(course)}
                                onDeleteCourse={() => handleDeleteCourse(course)}
                                onOpenAttachments={(l) => setAttDialogLesson(l)}
                                onOpenEditLesson={openEditLesson}
                                onDeleteLesson={handleDeleteLesson}
                              />
                            );
                          })}
                        </div>
                      </SortableContext>
                    </DndContext>
                  )}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      )}

      {/* Editor de Prova com trava */}
      <QuizEditorDialog
        open={Boolean(quizDialogCourse)}
        onOpenChange={(open) => !open && setQuizDialogCourse(null)}
        course={quizDialogCourse}
        existingQuiz={activeQuiz}
        existingQuestions={activeQuestions}
      />

      {/* Gerenciador de PDFs e Diagramas da Aula */}
      <LessonAttachmentsDialog
        open={Boolean(attDialogLesson)}
        onOpenChange={(open) => !open && setAttDialogLesson(null)}
        lesson={attDialogLesson}
        attachments={
          attDialogLesson
            ? attachments.filter((a) => a.lesson_id === attDialogLesson.id)
            : []
        }
      />

      {/* Modal Trilha */}
      <Dialog open={trailOpen} onOpenChange={setTrailOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingTrail ? "Editar Trilha" : "Nova Trilha"}</DialogTitle>
            <DialogDescription>
              Configure o título, descrição, ordem e imagem de capa da trilha.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveTrail} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="trail-title">Título</Label>
              <Input
                id="trail-title"
                value={trailTitle}
                onChange={(e) => setTrailTitle(e.target.value)}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="trail-slug">Slug (opcional)</Label>
                <Input
                  id="trail-slug"
                  value={trailSlug}
                  onChange={(e) => setTrailSlug(e.target.value)}
                  placeholder="automatico"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="trail-order">Ordem</Label>
                <Input
                  id="trail-order"
                  type="number"
                  min={0}
                  value={trailOrder}
                  onChange={(e) => setTrailOrder(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="trail-desc">Descrição</Label>
              <Textarea
                id="trail-desc"
                value={trailDesc}
                onChange={(e) => setTrailDesc(e.target.value)}
              />
            </div>

            <ImageUploadField
              folder="trails"
              currentUrl={trailThumb}
              onUploaded={setTrailThumb}
              label="Foto de capa da trilha"
            />

            <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/25 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">Trilha publicada</p>
                <p className="text-xs text-muted-foreground">
                  Trilhas publicadas aparecem na vitrine dos alunos.
                </p>
              </div>
              <Switch checked={trailPublished} onCheckedChange={setTrailPublished} />
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setTrailOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Salvar trilha
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Curso / Módulo */}
      <Dialog open={courseOpen} onOpenChange={setCourseOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingCourse ? "Editar Módulo" : "Novo Módulo"}</DialogTitle>
            <DialogDescription>
              Módulos agrupam aulas dentro de uma trilha e podem ter provas com trava.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveCourse} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[1fr_110px]">
              <div className="space-y-2">
                <Label htmlFor="course-title">Nome do módulo</Label>
                <Input
                  id="course-title"
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="course-order">Ordem</Label>
                <Input
                  id="course-order"
                  type="number"
                  min={0}
                  value={courseOrder}
                  onChange={(e) => setCourseOrder(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="course-desc">Descrição</Label>
              <Textarea
                id="course-desc"
                value={courseDesc}
                onChange={(e) => setCourseDesc(e.target.value)}
              />
            </div>

            <ImageUploadField
              folder="courses"
              currentUrl={courseThumb}
              onUploaded={setCourseThumb}
              label="Miniatura do módulo"
            />

            <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/25 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">Módulo ativo</p>
                <p className="text-xs text-muted-foreground">
                  Módulos desativados ficam ocultos para alunos.
                </p>
              </div>
              <Switch checked={coursePublished} onCheckedChange={setCoursePublished} />
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setCourseOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Salvar módulo
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Aula */}
      <Dialog open={lessonOpen} onOpenChange={setLessonOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingLesson ? "Editar Aula" : "Nova Aula"}</DialogTitle>
            <DialogDescription>
              Cole o ID do vídeo ou o link completo do YouTube (ex.: youtu.be/...).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveLesson} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="lesson-title">Título da aula</Label>
              <Input
                id="lesson-title"
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lesson-youtube">Link ou ID do vídeo no YouTube</Label>
              <Input
                id="lesson-youtube"
                value={lessonYoutube}
                onChange={(e) => setLessonYoutube(e.target.value)}
                placeholder="Ex.: https://youtu.be/M7lc1UVf-VE ou M7lc1UVf-VE"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="lesson-duration">Duração (mm:ss ou segundos)</Label>
                <Input
                  id="lesson-duration"
                  value={lessonDuration}
                  onChange={(e) => setLessonDuration(e.target.value)}
                  placeholder="Ex.: 08:30"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lesson-order">Ordem</Label>
                <Input
                  id="lesson-order"
                  type="number"
                  min={0}
                  value={lessonOrder}
                  onChange={(e) => setLessonOrder(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="lesson-desc">Descrição</Label>
              <Textarea
                id="lesson-desc"
                value={lessonDesc}
                onChange={(e) => setLessonDesc(e.target.value)}
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/25 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">Aula publicada</p>
                <p className="text-xs text-muted-foreground">
                  Aulas em rascunho ficam ocultas para alunos.
                </p>
              </div>
              <Switch checked={lessonPublished} onCheckedChange={setLessonPublished} />
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setLessonOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Salvar aula
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
