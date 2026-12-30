"use client";

import { Award, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  downloadTrailCertificatePdf,
  type CertificatePdfPayload,
} from "@/lib/certificate-pdf";

interface CertificateDownloadButtonProps extends CertificatePdfPayload {
  label?: string;
  variant?: "default" | "outline" | "success";
  className?: string;
}

export function CertificateDownloadButton({
  label = "Baixar certificado (PDF)",
  variant = "default",
  className,
  ...payload
}: CertificateDownloadButtonProps) {
  function handleDownload() {
    try {
      downloadTrailCertificatePdf(payload);
      toast.success("Certificado gerado em PDF!");
    } catch {
      toast.error("Não foi possível gerar o PDF agora. Tente novamente.");
    }
  }

  return (
    <Button onClick={handleDownload} variant={variant} className={className}>
      <Award className="h-4 w-4" />
      <span>{label}</span>
      <Download className="h-3.5 w-3.5 opacity-80" />
    </Button>
  );
}
