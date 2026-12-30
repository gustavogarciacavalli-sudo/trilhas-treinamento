import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Award, CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { MotionFade } from "@/components/shared/motion-fade";
import { PageHeader } from "@/components/shared/page-header";
import { CertificateDownloadButton } from "@/components/trails/certificate-download-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getStudentAcademyData } from "@/lib/data/academy";
import { createClient } from "@/lib/supabase/server";
import { formatDatePtBr, formatDuration } from "@/lib/utils";
import type { CertificateRecord } from "@/types/database";

export const metadata: Metadata = {
  title: "Certificados",
};

export default async function CertificatesPage() {
  const data = await getStudentAcademyData();
  if (!data) redirect("/login");

  const supabase = await createClient();
  const { data: certsRaw, error: certsErr } = await supabase
    .from("certificates")
    .select("*")
    .eq("user_id", data.userId)
    .returns<CertificateRecord[]>();

  const certsByTrail = new Map<string, CertificateRecord>(
    (certsErr ? [] : certsRaw || []).map((c) => [c.trail_id, c])
  );

  const { completedTrails, unlockedTrails } = data;
  const inProgressTrails = unlockedTrails.filter((t) => !t.isCompleted);

  return (
    <MotionFade className="space-y-8">
      <PageHeader
        eyebrow="Validação oficial"
        title="Seus"
        highlight="certificados"
        description="Conclua 100% de uma trilha para emitir seu certificado em PDF com código único verificável."
        actions={
          <Button asChild variant="outline">
            <Link href="/validar-certificado">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Validar código
            </Link>
          </Button>
        }
      />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">
          Disponíveis ({completedTrails.length})
        </h2>

        {completedTrails.length === 0 ? (
          <EmptyState
            icon={Award}
            title="Nenhum certificado disponível ainda"
            description="Complete todas as aulas de uma trilha para emitir seu certificado com código de validação."
            action={
              <Button asChild>
                <Link href="/trilhas">
                  Ir para minhas trilhas
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {completedTrails.map((trail) => {
              const issued = certsByTrail.get(trail.id);
              return (
                <Card key={trail.id} featured>
                  <CardHeader className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="success">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Concluída
                      </Badge>
                      {issued && (
                        <code className="rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs text-accent-foreground">
                          {issued.validation_code}
                        </code>
                      )}
                    </div>
                    <CardTitle className="text-xl">{trail.title}</CardTitle>
                    <CardDescription>
                      {trail.lessonCount} aulas • {formatDuration(trail.totalDurationSeconds)}
                      {issued && ` • Emitido em ${formatDatePtBr(issued.issued_at)}`}
                    </CardDescription>
                  </CardHeader>
                  <CardFooter>
                    <CertificateDownloadButton
                      trailId={trail.id}
                      trailTitle={trail.title}
                      studentName={data.fullName}
                      lessonCount={trail.lessonCount}
                      totalDurationSeconds={trail.totalDurationSeconds}
                      existingCode={issued?.validation_code}
                      className="w-full"
                    />
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {inProgressTrails.length > 0 && (
        <section className="space-y-4 border-t border-border pt-7">
          <h2 className="text-lg font-semibold text-foreground">
            Em andamento ({inProgressTrails.length})
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {inProgressTrails.map((trail) => {
              const remaining = trail.lessonCount - trail.completedLessonCount;
              return (
                <Card key={trail.id}>
                  <CardHeader className="space-y-2 pb-3">
                    <CardTitle className="text-base">{trail.title}</CardTitle>
                    <CardDescription className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-primary" />
                      Faltam {remaining} {remaining === 1 ? "aula" : "aulas"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Progress value={trail.progressPct} />
                    <p className="text-right text-xs font-semibold text-foreground">
                      {trail.progressPct}%
                    </p>
                  </CardContent>
                  <CardFooter>
                    <Button asChild variant="outline" className="w-full">
                      <Link href={`/trilhas/${trail.slug}`}>
                        Continuar trilha
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        </section>
      )}
    </MotionFade>
  );
}
