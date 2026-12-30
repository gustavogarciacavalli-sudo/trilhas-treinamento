import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AcademySearchClient } from "@/components/search/academy-search";
import { MotionFade } from "@/components/shared/motion-fade";
import { PageHeader } from "@/components/shared/page-header";
import { getStudentAcademyData } from "@/lib/data/academy";
import type {
  SearchableLesson,
  SearchableLockedTrail,
} from "@/lib/search/academy-search-engine";

export const metadata: Metadata = {
  title: "Buscar aulas e soluções",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    trilha?: string;
    status?: string;
    ordem?: string;
  }>;
}) {
  const { q, trilha, status, ordem } = await searchParams;
  const data = await getStudentAcademyData();
  if (!data) redirect("/login");

  // Busca somente dentro das trilhas/aulas que o usuário tem acesso via RLS
  const items: SearchableLesson[] = [];
  let orderRank = 0;

  for (const trail of data.unlockedTrails) {
    for (const course of trail.courses) {
      if (course.isLockedByQuiz) continue;
      for (const lesson of course.lessons) {
        items.push({
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          lessonDescription: lesson.description,
          durationSeconds: lesson.duration_seconds,
          courseId: course.id,
          courseTitle: course.title,
          trailSlug: trail.slug,
          trailTitle: trail.title,
          completed: lesson.completed,
          attachments: (lesson.attachments || []).map((att) => ({
            id: att.id,
            title: att.title,
            file_url: att.file_url,
          })),
          orderRank: orderRank++,
        });
      }
    }
  }

  // Apenas metadados públicos de trilhas bloqueadas (nunca expõe aulas ou vídeos)
  const lockedTrails: SearchableLockedTrail[] = data.lockedTrails.map((t) => ({
    id: t.id,
    slug: t.slug,
    title: t.title,
    description: t.description,
    requiredKitNames: t.requiredKits.map((k) => k.name),
  }));

  const whatsappSupportNumber =
    process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT_NUMBER || "";

  const safeStatus =
    status === "pendentes" || status === "concluidas" || status === "anexos"
      ? status
      : "todas";

  const safeSort =
    ordem === "rapidas" || ordem === "ordem" ? ordem : "relevancia";

  return (
    <MotionFade className="space-y-6">
      <PageHeader
        eyebrow="Ajuda rápida em campo"
        title="Buscar"
        highlight="problema ou equipamento"
        description="Pesquise por sintoma, equipamento, módulo ou PDF anexo dentro dos seus kits liberados — com tolerância a erros de digitação e sinônimos."
      />
      <AcademySearchClient
        items={items}
        lockedTrails={lockedTrails}
        initialQuery={q || ""}
        initialTrail={trilha || "todas"}
        initialStatus={safeStatus}
        initialSort={safeSort}
        whatsappSupportNumber={whatsappSupportNumber}
        studentName={data.firstName || data.fullName}
      />
    </MotionFade>
  );
}
