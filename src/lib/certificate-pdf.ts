"use client";

import { jsPDF } from "jspdf";
import { siteTheme } from "@/config/theme";
import { formatDatePtBr, formatDuration } from "@/lib/utils";

export interface CertificatePdfPayload {
  studentName: string;
  trailTitle: string;
  totalDurationSeconds: number;
  lessonCount: number;
  completedAt: string | null;
}

/**
 * Gera e baixa o Certificado Oficial da Vendpago Academy em formato PDF (paisagem A4).
 */
export function downloadTrailCertificatePdf(payload: CertificatePdfPayload) {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const width = doc.internal.pageSize.getWidth(); // 297mm
  const height = doc.internal.pageSize.getHeight(); // 210mm

  // Fundo escuro institucional Vendpago (#060B14)
  doc.setFillColor(6, 11, 20);
  doc.rect(0, 0, width, height, "F");

  // Faixa lateral esquerda em azul ciano (#1CACE4) + azul marinho (#16548A)
  doc.setFillColor(22, 84, 138);
  doc.rect(0, 0, 14, height, "F");
  doc.setFillColor(28, 172, 228);
  doc.rect(14, 0, 3, height, "F");

  // Moldura interna elegante
  doc.setDrawColor(28, 172, 228);
  doc.setLineWidth(0.6);
  doc.roundedRect(24, 14, width - 38, height - 28, 4, 4, "S");

  doc.setDrawColor(22, 84, 138);
  doc.setLineWidth(0.3);
  doc.roundedRect(27, 17, width - 44, height - 34, 3, 3, "S");

  // Marca no topo
  doc.setTextColor(28, 172, 228);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(siteTheme.brand.name.toUpperCase(), width / 2 + 5, 36, {
    align: "center",
  });

  doc.setTextColor(155, 179, 204);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("CERTIFICADO DE CONCLUSÃO", width / 2 + 5, 45, {
    align: "center",
  });

  // Linha divisória
  doc.setDrawColor(28, 172, 228);
  doc.setLineWidth(0.5);
  doc.line(width / 2 - 35, 51, width / 2 + 45, 51);

  // Corpo principal
  doc.setTextColor(210, 228, 245);
  doc.setFontSize(12);
  doc.text("Certificamos que", width / 2 + 5, 68, { align: "center" });

  // Nome do aluno
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.text(payload.studentName, width / 2 + 5, 84, {
    align: "center",
    maxWidth: width - 80,
  });

  doc.setTextColor(210, 228, 245);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.text(
    "concluiu com êxito 100% das aulas da trilha de treinamento",
    width / 2 + 5,
    100,
    { align: "center" }
  );

  // Nome da trilha
  doc.setTextColor(83, 200, 245);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text(payload.trailTitle, width / 2 + 5, 115, {
    align: "center",
    maxWidth: width - 76,
  });

  // Detalhes de carga horária e aulas
  const durationLabel = formatDuration(payload.totalDurationSeconds);
  const dateLabel = formatDatePtBr(payload.completedAt || new Date().toISOString());

  doc.setTextColor(155, 179, 204);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(
    `${payload.lessonCount} aulas concluídas  •  Carga horária estimada: ${durationLabel}  •  Concluído em ${dateLabel}`,
    width / 2 + 5,
    134,
    { align: "center" }
  );

  // Rodapé de assinatura
  doc.setDrawColor(148, 197, 238);
  doc.setLineWidth(0.35);
  doc.line(68, 166, 140, 166);
  doc.line(170, 166, 242, 166);

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(siteTheme.brand.name, 104, 172, { align: "center" });
  doc.text(dateLabel, 206, 172, { align: "center" });

  doc.setTextColor(155, 179, 204);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text("Diretoria de Treinamento", 104, 177, { align: "center" });
  doc.text("Data de Emissão", 206, 177, { align: "center" });

  const safeFileName = payload.trailTitle
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

  doc.save(`certificado-${safeFileName || "vendpago-academy"}.pdf`);
}
