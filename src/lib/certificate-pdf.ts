"use client";

import { jsPDF } from "jspdf";
import { siteTheme } from "@/config/theme";
import { formatDatePtBr, formatDuration } from "@/lib/utils";

export interface ValidatedCertificatePdfPayload {
  studentName: string;
  trailTitle: string;
  totalDurationSeconds: number;
  lessonCount: number;
  issuedAt: string;
  validationCode: string;
  verifyBaseUrl?: string;
}

export function downloadValidatedCertificatePdf(
  payload: ValidatedCertificatePdfPayload
) {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();

  // Fundo escuro institucional Vendpago (#060B14)
  doc.setFillColor(6, 11, 20);
  doc.rect(0, 0, width, height, "F");

  // Faixa lateral azul marinho + ciano
  doc.setFillColor(22, 84, 138);
  doc.rect(0, 0, 14, height, "F");
  doc.setFillColor(28, 172, 228);
  doc.rect(14, 0, 3, height, "F");

  // Moldura dupla
  doc.setDrawColor(28, 172, 228);
  doc.setLineWidth(0.6);
  doc.roundedRect(24, 14, width - 38, height - 28, 4, 4, "S");

  doc.setDrawColor(22, 84, 138);
  doc.setLineWidth(0.3);
  doc.roundedRect(27, 17, width - 44, height - 34, 3, 3, "S");

  // Cabeçalho
  doc.setTextColor(28, 172, 228);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(siteTheme.brand.name.toUpperCase(), width / 2 + 5, 34, {
    align: "center",
  });

  doc.setTextColor(155, 179, 204);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("CERTIFICADO DE CONCLUSÃO", width / 2 + 5, 42, {
    align: "center",
  });

  doc.setDrawColor(28, 172, 228);
  doc.setLineWidth(0.5);
  doc.line(width / 2 - 35, 48, width / 2 + 45, 48);

  // Texto principal
  doc.setTextColor(210, 228, 245);
  doc.setFontSize(12);
  doc.text("Certificamos que", width / 2 + 5, 65, { align: "center" });

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.text(payload.studentName, width / 2 + 5, 81, {
    align: "center",
    maxWidth: width - 80,
  });

  doc.setTextColor(210, 228, 245);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.text("concluiu com êxito 100% da trilha de treinamento", width / 2 + 5, 96, {
    align: "center",
  });

  doc.setTextColor(83, 200, 245);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text(payload.trailTitle, width / 2 + 5, 111, {
    align: "center",
    maxWidth: width - 76,
  });

  const durationLabel = formatDuration(payload.totalDurationSeconds);
  const dateLabel = formatDatePtBr(payload.issuedAt);

  doc.setTextColor(155, 179, 204);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(
    `${payload.lessonCount} aulas concluídas  •  Carga horária estimada: ${durationLabel}  •  Emitido em ${dateLabel}`,
    width / 2 + 5,
    127,
    { align: "center" }
  );

  // Selo do código de validação
  doc.setFillColor(12, 22, 38);
  doc.setDrawColor(28, 172, 228);
  doc.setLineWidth(0.4);
  doc.roundedRect(width / 2 - 62, 138, 134, 18, 3, 3, "FD");

  doc.setTextColor(155, 179, 204);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text("CÓDIGO DE VALIDAÇÃO", width / 2 + 5, 144, { align: "center" });

  doc.setTextColor(83, 200, 245);
  doc.setFont("courier", "bold");
  doc.setFontSize(12);
  doc.text(payload.validationCode, width / 2 + 5, 151.5, { align: "center" });

  // Assinatura e link de verificação
  doc.setDrawColor(148, 197, 238);
  doc.setLineWidth(0.35);
  doc.line(68, 171, 140, 171);
  doc.line(170, 171, 242, 171);

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(siteTheme.brand.name, 104, 177, { align: "center" });
  doc.text(dateLabel, 206, 177, { align: "center" });

  doc.setTextColor(155, 179, 204);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text("Equipe Técnica Oficial", 104, 182, { align: "center" });
  doc.text("Data de Emissão", 206, 182, { align: "center" });

  if (payload.verifyBaseUrl) {
    doc.setFontSize(7.5);
    doc.setTextColor(120, 150, 180);
    doc.text(
      `Verifique a autenticidade em: ${payload.verifyBaseUrl.replace(/\/$/, "")}/validar-certificado?codigo=${payload.validationCode}`,
      width / 2 + 5,
      190,
      { align: "center" }
    );
  }

  const safeSlug = payload.trailTitle
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

  doc.save(`certificado-${safeSlug || "vendpago"}-${payload.validationCode}.pdf`);
}
