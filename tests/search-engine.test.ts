import { describe, expect, it } from "vitest";
import {
  getHighlightParts,
  searchLessons,
  searchLockedTrails,
  type SearchableLesson,
  type SearchableLockedTrail,
} from "@/lib/search/academy-search-engine";

const SAMPLE_LESSONS: SearchableLesson[] = [
  {
    lessonId: "l1",
    lessonTitle: "Como instalar seu Payblu",
    lessonDescription: "Passo a passo da ligação elétrica e chicote principal.",
    durationSeconds: 420,
    courseId: "c1",
    courseTitle: "Instalação",
    trailSlug: "vending",
    trailTitle: "Kit para Vending Machine",
    completed: false,
    attachments: [
      {
        id: "a1",
        title: "Diagrama elétrico Payblu v2.pdf",
        file_url: "https://example.com/diagrama.pdf",
      },
    ],
    orderRank: 0,
  },
  {
    lessonId: "l2",
    lessonTitle: "Configurar maquininha e Pix",
    lessonDescription: "Ativação de crédito, débito e pagamento instantâneo.",
    durationSeconds: 300,
    courseId: "c2",
    courseTitle: "Pagamentos",
    trailSlug: "vending",
    trailTitle: "Kit para Vending Machine",
    completed: true,
    attachments: [],
    orderRank: 1,
  },
  {
    lessonId: "l3",
    lessonTitle: "Diagnóstico de trava da porta",
    lessonDescription: "Quando o solenoide não abre após a compra no ERP.",
    durationSeconds: 180,
    courseId: "c3",
    courseTitle: "Manutenção",
    trailSlug: "micromarket",
    trailTitle: "Kit para Micromarket",
    completed: false,
    attachments: [],
    orderRank: 2,
  },
  {
    lessonId: "l4",
    lessonTitle: "Solução de problemas de rede offline",
    lessonDescription: "Verifique o sinal 4G, chip e conexão com o painel.",
    durationSeconds: 240,
    courseId: "c3",
    courseTitle: "Manutenção",
    trailSlug: "micromarket",
    trailTitle: "Kit para Micromarket",
    completed: false,
    attachments: [],
    orderRank: 3,
  },
];

const SAMPLE_LOCKED: SearchableLockedTrail[] = [
  {
    id: "t-ev",
    slug: "payblu-ev",
    title: "Payblu EV",
    description: "Carregamento veicular elétrico com pagamento integrado.",
    requiredKitNames: ["Kit Payblu EV"],
  },
];

describe("academy-search-engine", () => {
  it("ranqueia match exato no título acima de match na descrição", () => {
    const out = searchLessons(SAMPLE_LESSONS, "Payblu");
    expect(out.results[0]?.item.lessonId).toBe("l1");
    expect(out.results[0]?.matchKind).toBe("exact");
  });

  it("tolera erros de digitação comuns (fuzzy match)", () => {
    const out1 = searchLessons(SAMPLE_LESSONS, "paiblu");
    expect(out1.results.some((r) => r.item.lessonId === "l1")).toBe(true);

    const out2 = searchLessons(SAMPLE_LESSONS, "maquiniha");
    expect(out2.results.some((r) => r.item.lessonId === "l2")).toBe(true);
  });

  it("expande sinônimos de campo (fechadura -> trava, wifi -> rede, qrcode -> Pix)", () => {
    expect(
      searchLessons(SAMPLE_LESSONS, "fechadura").results.some(
        (r) => r.item.lessonId === "l3"
      )
    ).toBe(true);

    expect(
      searchLessons(SAMPLE_LESSONS, "wifi").results.some(
        (r) => r.item.lessonId === "l4"
      )
    ).toBe(true);

    expect(
      searchLessons(SAMPLE_LESSONS, "qrcode").results.some(
        (r) => r.item.lessonId === "l2"
      )
    ).toBe(true);
  });

  it("encontra aulas por título de anexo PDF", () => {
    const out = searchLessons(SAMPLE_LESSONS, "diagrama");
    expect(out.results[0]?.item.lessonId).toBe("l1");
    expect(out.results[0]?.matchedAttachments[0]?.id).toBe("a1");
  });

  it("ignora stopwords em português e encontra resultados relevantes", () => {
    const out = searchLessons(SAMPLE_LESSONS, "como ligar o Payblu");
    expect(out.results[0]?.item.lessonId).toBe("l1");
  });

  it("retorna trilhas bloqueadas apenas com metadados públicos", () => {
    const locked = searchLockedTrails(SAMPLE_LOCKED, "carregador elétrico");
    expect(locked).toHaveLength(1);
    expect(locked[0].trail.slug).toBe("payblu-ev");
    expect("lessons" in locked[0].trail).toBe(false);
  });

  it("destaca termos ignorando acentuação e preservando maiúsculas/minúsculas", () => {
    const parts = getHighlightParts("Instalação do Payblu", ["instalacao", "payblu"]);
    const highlighted = parts.filter((p) => p.matched).map((p) => p.text);
    expect(highlighted).toEqual(["Instalação", "Payblu"]);
  });
});
