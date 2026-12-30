"use client";

import * as React from "react";
import { Award, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { issueCertificateAction } from "@/actions/extras";
import { Button } from "@/components/ui/button";
import { downloadValidatedCertificatePdf } from "@/lib/certificate-pdf";

interface CertificateDownloadButtonProps {
  trailId: string;
  trailTitle: string;
  studentName: string;
  lessonCount: number;
  totalDurationSeconds: number;
  existingCode?: string | null;
  label?: string;
  className?: string;
}

export function CertificateDownloadButton({
  trailId,
  trailTitle,
  studentName,
  lessonCount,
  totalDurationSeconds,
  existingCode,
  label = "Emitir certificado (PDF)",
  className,
}: CertificateDownloadButtonProps) {
  const [loading, setLoading] = React.useState(false);

  async function handleDownload() {
    setLoading(true);
    try {
      const res = await issueCertificateAction({
        trail_id: trailId,
        trail_title: trailTitle,
        student_name: studentName,
        lesson_count: lessonCount,
        total_duration_seconds: totalDurationSeconds,
      });

      if (res.error || !res.certificate) {
        toast.error(res.error || "Não foi possível emitir o certificado.");
        return;
      }

      downloadValidatedCertificatePdf({
        studentName: res.certificate.student_name,
        trailTitle: res.certificate.trail_title,
        lessonCount: res.certificate.lesson_count,
        totalDurationSeconds: res.certificate.total_duration_seconds,
        issuedAt: res.certificate.issued_at,
        validationCode: res.certificate.validation_code,
        verifyBaseUrl:
          typeof window !== "undefined" ? window.location.origin : undefined,
      });

      toast.success(
        `Certificado emitido! Código: ${res.certificate.validation_code}`
      );
    } catch {
      toast.error("Erro ao gerar o PDF do certificado.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button onClick={handleDownload} disabled={loading} className={className}>
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Award className="h-4 w-4" />
      )}
      <span>{existingCode ? "Baixar PDF novamente" : label}</span>
      <Download className="h-3.5 w-3.5 opacity-80" />
    </Button>
  );
}
