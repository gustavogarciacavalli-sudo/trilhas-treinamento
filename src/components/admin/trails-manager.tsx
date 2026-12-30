"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Clock,
  Loader2,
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
  saveCourseAction,
  saveLessonAction,
  saveTrailAction,
} from "@/actions/admin";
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
import type { Lesson, Module, Trail } from "@/types/database";

interface TrailsManagerProps {
  trails: Trail[];
  courses: Module[];
  lessons: Lesson[];
}

export function TrailsManager({ trails, courses, lessons }: TrailsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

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
    const count = courses.filter((c) => c.trail_id === trailId).length;
    setEditingCourse(null);
    setCourseTrailId(trailId);
    setCourseTitle("");
    setCourseDesc("");
    setCourseThumb(null);
    setCourseOrder(String(count + 1));
    setCourseOpen(true);
  }

  function openEditCourse(c: Module) {
    setEditingCourse(c);
    setCourseTrailId(c.trail_id);
    setCourseTitle(c.title);
    setCourseDesc(c.description);
    setCourseThumb(c.thumbnail_url || null);
    setCourseOrder(String(c.order_index));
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
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message || "Curso salvo!");
      setCourseOpen(false);
      router.refresh();
    });
  }

  function handleDeleteCourse(c: Module) {
    if (!window.confirm(`Excluir o curso "${c.title}" e todas as suas aulas?`)) return;
    startTransition(async () => {
      const res = await deleteCourseAction(c.id);
      if (res.error) toast.error(res.error);
      else {
        toast.success("Curso excluído.");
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.045em] text-foreground">
            Trilhas, Cursos e Aulas
          </h1>
          <p className="text-sm text-muted-foreground">
            Organize a hierarquia completa, envie fotos de capa e cole links ou IDs do YouTube não listados.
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
          description="Crie sua primeira trilha para adicionar cursos e aulas em vídeo."
          action={
            <Button onClick={openNewTrail}>
              <Plus className="h-4 w-4" />
              Criar trilha
            </Button>
          }
        />
      ) : (
        <Accordion type="multiple" defaultValue={trails.map((t) => t.id)} className="space-y-4">
          {trails.map((trail) => {
            const trailCourses = courses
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
                        {trailCourses.length === 1 ? "curso" : "cursos"} • {totalLessons}{" "}
                        {totalLessons === 1 ? "aula" : "aulas"}
                      </p>
                    </div>
                  </div>
                </AccordionTrigger>

                <AccordionContent className="space-y-4 bg-background/40 p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" onClick={() => openNewCourse(trail.id)}>
                      <Plus className="h-3.5 w-3.5" />
                      Novo Curso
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
                      Nenhum curso nesta trilha ainda. Clique em &quot;Novo Curso&quot;.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {trailCourses.map((course) => {
                        const courseLessons = lessons
                          .filter((l) => l.module_id === course.id)
                          .sort((a, b) => a.order_index - b.order_index);

                        return (
                          <div
                            key={course.id}
                            className="rounded-2xl border border-border bg-card/85 p-4 space-y-3"
                          >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                              <div className="flex items-center gap-3">
                                {course.thumbnail_url ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={course.thumbnail_url}
                                    alt={course.title}
                                    className="h-10 w-14 rounded-lg border border-border object-cover"
                                  />
                                ) : (
                                  <div className="flex h-10 w-14 items-center justify-center rounded-lg border border-border bg-secondary/50 text-accent-foreground">
                                    <PlayCircle className="h-4 w-4" />
                                  </div>
                                )}
                                <div>
                                  <p className="font-semibold text-foreground">{course.title}</p>
                                  <p className="text-xs text-muted-foreground">
                                    Ordem #{course.order_index} • {courseLessons.length}{" "}
                                    {courseLessons.length === 1 ? "aula" : "aulas"}
                                  </p>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openNewLesson(course.id)}
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                  Nova Aula
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => openEditCourse(course)}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleDeleteCourse(course)}
                                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>

                            {courseLessons.length === 0 ? (
                              <p className="pl-1 text-xs text-muted-foreground">
                                Nenhuma aula adicionada neste curso.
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
                                        <span className="text-xs font-mono text-muted-foreground">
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
                                        <span className="font-mono">
                                          YouTube: {lesson.youtube_id}
                                        </span>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-1">
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => openEditLesson(lesson)}
                                      >
                                        <Pencil className="h-3.5 w-3.5" />
                                        Editar
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => handleDeleteLesson(lesson)}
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
                      })}
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      )}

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

      {/* Modal Curso */}
      <Dialog open={courseOpen} onOpenChange={setCourseOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingCourse ? "Editar Curso" : "Novo Curso"}</DialogTitle>
            <DialogDescription>
              Cursos agrupam aulas dentro de uma trilha.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveCourse} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[1fr_110px]">
              <div className="space-y-2">
                <Label htmlFor="course-title">Nome do curso</Label>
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
              label="Miniatura do curso"
            />

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setCourseOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Salvar curso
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
              Você pode colar tanto o ID do vídeo quanto o link completo do YouTube (ex.: youtu.be/...).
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
