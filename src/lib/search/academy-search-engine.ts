export interface SearchAttachment {
  id: string;
  title: string;
  file_url: string;
}

export interface SearchableLesson {
  lessonId: string;
  lessonTitle: string;
  lessonDescription: string;
  durationSeconds: number;
  courseId: string;
  courseTitle: string;
  trailSlug: string;
  trailTitle: string;
  completed: boolean;
  attachments: SearchAttachment[];
  orderRank: number;
}

export interface SearchableLockedTrail {
  id: string;
  slug: string;
  title: string;
  description: string;
  requiredKitNames: string[];
}

export type SearchMatchKind = "exact" | "smart" | "partial";

export interface ScoredLessonResult {
  item: SearchableLesson;
  score: number;
  matchKind: SearchMatchKind;
  matchedTerms: string[];
  matchedAttachments: SearchAttachment[];
}

export interface ScoredLockedTrailResult {
  trail: SearchableLockedTrail;
  score: number;
  matchedTerms: string[];
}

export interface HighlightSegment {
  text: string;
  matched: boolean;
}

/**
 * Palavras muito comuns em português ignoradas quando há outros termos relevantes.
 */
const STOP_WORDS = new Set([
  "a",
  "ao",
  "as",
  "com",
  "como",
  "da",
  "das",
  "de",
  "do",
  "dos",
  "e",
  "em",
  "esta",
  "esse",
  "isso",
  "meu",
  "minha",
  "na",
  "nas",
  "no",
  "nos",
  "o",
  "os",
  "ou",
  "para",
  "pela",
  "pelo",
  "por",
  "pra",
  "qual",
  "que",
  "se",
  "sem",
  "seu",
  "sua",
  "um",
  "uma",
]);

/**
 * Grupos de sinônimos e termos equivalentes usados em campo pelos técnicos Vendpago.
 */
const SYNONYM_GROUPS: string[][] = [
  ["payblu", "modulo", "placa", "hardware", "controlador", "pay blue", "payblo"],
  ["maquininha", "cartao", "pinpad", "terminal", "tef", "credito", "debito", "nfc", "aproximacao", "pos"],
  ["pix", "vendpix", "qr", "qrcode", "chave", "instantaneo"],
  ["trava", "fechadura", "porta", "solenoide", "abre", "abrir", "travou", "bloqueou", "emperrou"],
  ["erp", "painel", "sistema", "relatorio", "venda", "vendas", "estoque", "dashboard", "portal", "gestao"],
  ["rede", "wifi", "internet", "sinal", "chip", "4g", "offline", "conexao", "conectar", "desconectado", "caiu", "ip"],
  ["led", "luz", "pisca", "piscando", "cor", "vermelho", "azul", "verde", "apagado", "sinalizacao"],
  ["instalar", "instalacao", "montar", "montagem", "ligar", "ligacao", "chicote", "cabo", "fiacao", "fio", "energia", "fonte", "tensao", "eletrica"],
  ["configurar", "configuracao", "ajuste", "ajustar", "parametro", "setup", "calibrar", "cadastro", "cadastrar"],
  ["ev", "carregador", "veicular", "eletrico", "recarga", "carro", "estacao"],
  ["lavanderia", "lavadora", "secadora", "ciclo", "om", "sabao"],
  ["micromarket", "mercado", "geladeira", "freezer", "autoatendimento", "loja"],
  ["vending", "mola", "espiral", "dispensa", "produto", "maquina"],
  ["app", "aplicativo", "celular", "mobile", "android", "ios", "smartphone"],
  ["erro", "falha", "problema", "defeito", "parou", "reset", "reiniciar", "nao liga", "funciona"],
  ["pagamento", "cobrar", "cobranca", "recusa", "recusado", "estorno", "transacao"],
  ["diagrama", "manual", "pdf", "esquema", "documento", "anexo", "guia"],
];

const SYNONYM_MAP = new Map<string, Set<string>>();
for (const group of SYNONYM_GROUPS) {
  for (const term of group) {
    const normalized = normalizeText(term);
    if (!SYNONYM_MAP.has(normalized)) {
      SYNONYM_MAP.set(normalized, new Set());
    }
    for (const peer of group) {
      SYNONYM_MAP.get(normalized)!.add(normalizeText(peer));
    }
  }
}

export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenizeQuery(query: string): string[] {
  const normalized = normalizeText(query);
  if (!normalized) return [];

  const raw = normalized.split(" ").filter((t) => t.length >= 2);
  const withoutStopWords = raw.filter((t) => !STOP_WORDS.has(t));
  const chosen = withoutStopWords.length > 0 ? withoutStopWords : raw;
  return Array.from(new Set(chosen));
}

function getSynonyms(term: string): string[] {
  const set = SYNONYM_MAP.get(term);
  if (!set) return [];
  return Array.from(set).filter((s) => s !== term);
}

/**
 * Distância de Levenshtein limitada (retorna > maxDist rapidamente se estourar).
 */
function boundedLevenshtein(a: string, b: string, maxDist: number): number {
  if (Math.abs(a.length - b.length) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  let prev = new Array<number>(b.length + 1);
  let curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[b.length];
}

function fuzzyWordMatch(term: string, words: string[]): boolean {
  if (term.length < 4) return false;
  const maxDist = term.length >= 7 ? 2 : 1;

  for (const w of words) {
    if (w.length < 3) continue;
    if (w.startsWith(term) || (term.length >= 5 && term.startsWith(w) && w.length >= 4)) {
      return true;
    }
    if (boundedLevenshtein(term, w, maxDist) <= maxDist) {
      return true;
    }
  }
  return false;
}

function fieldHasTerm(
  fieldText: string,
  fieldWords: string[],
  term: string
): "exact" | "synonym" | "fuzzy" | null {
  if (!fieldText) return null;
  if (fieldText.includes(term)) return "exact";

  const synonyms = getSynonyms(term);
  for (const syn of synonyms) {
    if (fieldText.includes(syn)) return "synonym";
  }

  if (fuzzyWordMatch(term, fieldWords)) return "fuzzy";
  return null;
}

export function searchLessons(
  items: SearchableLesson[],
  query: string
): {
  results: ScoredLessonResult[];
  tokens: string[];
  usedFallback: boolean;
} {
  const normalizedQuery = normalizeText(query);
  const tokens = tokenizeQuery(query);

  if (tokens.length === 0) {
    return {
      results: items.map((item) => ({
        item,
        score: 0,
        matchKind: "exact" as const,
        matchedTerms: [],
        matchedAttachments: [],
      })),
      tokens: [],
      usedFallback: false,
    };
  }

  const scored: ScoredLessonResult[] = [];

  for (const item of items) {
    const titleNorm = normalizeText(item.lessonTitle);
    const descNorm = normalizeText(item.lessonDescription || "");
    const courseNorm = normalizeText(item.courseTitle);
    const trailNorm = normalizeText(item.trailTitle);
    const attachNorms = item.attachments.map((att) => ({
      att,
      norm: normalizeText(att.title),
      words: normalizeText(att.title).split(" ").filter(Boolean),
    }));

    const titleWords = titleNorm.split(" ").filter(Boolean);
    const descWords = descNorm.split(" ").filter(Boolean);
    const courseWords = courseNorm.split(" ").filter(Boolean);
    const trailWords = trailNorm.split(" ").filter(Boolean);

    let score = 0;
    let exactTokenHits = 0;
    let smartTokenHits = 0;
    const matchedTerms = new Set<string>();
    const matchedAttachmentIds = new Set<string>();

    // Bônus alto para frase exata
    if (normalizedQuery.length >= 3) {
      if (titleNorm.includes(normalizedQuery)) score += 65;
      else if (courseNorm.includes(normalizedQuery)) score += 35;
      else if (descNorm.includes(normalizedQuery)) score += 25;
      else if (trailNorm.includes(normalizedQuery)) score += 20;
    }

    for (const term of tokens) {
      let tokenBest: "exact" | "synonym" | "fuzzy" | null = null;

      const tHit = fieldHasTerm(titleNorm, titleWords, term);
      if (tHit === "exact") {
        score += 28;
        tokenBest = "exact";
        matchedTerms.add(term);
      } else if (tHit === "synonym") {
        score += 14;
        tokenBest = tokenBest || "synonym";
        for (const syn of getSynonyms(term)) {
          if (titleNorm.includes(syn)) matchedTerms.add(syn);
        }
      } else if (tHit === "fuzzy") {
        score += 12;
        tokenBest = tokenBest || "fuzzy";
      }

      const cHit = fieldHasTerm(courseNorm, courseWords, term);
      if (cHit === "exact") {
        score += 16;
        tokenBest = "exact";
        matchedTerms.add(term);
      } else if (cHit === "synonym") {
        score += 8;
        tokenBest = tokenBest || "synonym";
      } else if (cHit === "fuzzy") {
        score += 7;
        tokenBest = tokenBest || "fuzzy";
      }

      const trHit = fieldHasTerm(trailNorm, trailWords, term);
      if (trHit === "exact") {
        score += 12;
        tokenBest = "exact";
        matchedTerms.add(term);
      } else if (trHit === "synonym") {
        score += 6;
        tokenBest = tokenBest || "synonym";
      } else if (trHit === "fuzzy") {
        score += 5;
        tokenBest = tokenBest || "fuzzy";
      }

      const dHit = fieldHasTerm(descNorm, descWords, term);
      if (dHit === "exact") {
        score += 10;
        tokenBest = "exact";
        matchedTerms.add(term);
      } else if (dHit === "synonym") {
        score += 5;
        tokenBest = tokenBest || "synonym";
        for (const syn of getSynonyms(term)) {
          if (descNorm.includes(syn)) matchedTerms.add(syn);
        }
      } else if (dHit === "fuzzy") {
        score += 4;
        tokenBest = tokenBest || "fuzzy";
      }

      for (const a of attachNorms) {
        const aHit = fieldHasTerm(a.norm, a.words, term);
        if (aHit) {
          score += aHit === "exact" ? 20 : 10;
          matchedAttachmentIds.add(a.att.id);
          if (aHit === "exact") {
            tokenBest = "exact";
            matchedTerms.add(term);
          } else {
            tokenBest = tokenBest || aHit;
          }
        }
      }

      if (tokenBest === "exact") {
        exactTokenHits++;
        smartTokenHits++;
      } else if (tokenBest === "synonym" || tokenBest === "fuzzy") {
        smartTokenHits++;
      }
    }

    if (smartTokenHits === 0) continue;

    // Bônus quando todos os termos da busca batem
    let matchKind: SearchMatchKind = "partial";
    if (exactTokenHits === tokens.length) {
      score += 40;
      matchKind = "exact";
    } else if (smartTokenHits === tokens.length) {
      score += 20;
      matchKind = "smart";
    }

    scored.push({
      item,
      score,
      matchKind,
      matchedTerms: Array.from(matchedTerms),
      matchedAttachments: item.attachments.filter((att) =>
        matchedAttachmentIds.has(att.id)
      ),
    });
  }

  scored.sort((a, b) => b.score - a.score || a.item.orderRank - b.item.orderRank);

  const exactOrSmart = scored.filter(
    (r) => r.matchKind === "exact" || r.matchKind === "smart"
  );

  if (exactOrSmart.length > 0) {
    return {
      results: exactOrSmart,
      tokens,
      usedFallback: exactOrSmart.every((r) => r.matchKind === "smart"),
    };
  }

  return {
    results: scored,
    tokens,
    usedFallback: scored.length > 0,
  };
}

/**
 * Busca apenas nos metadados públicos de trilhas bloqueadas (título, descrição e nome do kit).
 * Nunca expõe aulas ou IDs de vídeo.
 */
export function searchLockedTrails(
  lockedTrails: SearchableLockedTrail[],
  query: string
): ScoredLockedTrailResult[] {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) return [];

  const scored: ScoredLockedTrailResult[] = [];
  for (const trail of lockedTrails) {
    const haystack = normalizeText(
      `${trail.title} ${trail.description} ${trail.requiredKitNames.join(" ")}`
    );
    const words = haystack.split(" ").filter(Boolean);

    let score = 0;
    const matchedTerms: string[] = [];

    for (const term of tokens) {
      const hit = fieldHasTerm(haystack, words, term);
      if (hit === "exact") {
        score += 20;
        matchedTerms.push(term);
      } else if (hit === "synonym") {
        score += 10;
      } else if (hit === "fuzzy") {
        score += 8;
      }
    }

    if (score > 0) {
      scored.push({ trail, score, matchedTerms });
    }
  }

  return scored.sort((a, b) => b.score - a.score);
}

/**
 * Divide um texto em trechos destacados sem usar dangerouslySetInnerHTML.
 */
export function getHighlightParts(
  text: string,
  terms: string[]
): HighlightSegment[] {
  if (!text || terms.length === 0) {
    return [{ text, matched: false }];
  }

  const normalizedTerms = Array.from(
    new Set(terms.map((t) => normalizeText(t)).filter((t) => t.length >= 2))
  ).sort((a, b) => b.length - a.length);

  if (normalizedTerms.length === 0) {
    return [{ text, matched: false }];
  }

  // Constrói mapa de índice original <-> texto normalizado (mantendo comprimento por caractere base)
  const chars = Array.from(text);
  const normChars: string[] = [];
  const charToOrigIndex: number[] = [];

  for (let i = 0; i < chars.length; i++) {
    const base = chars[i]
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    for (const ch of base) {
      normChars.push(ch);
      charToOrigIndex.push(i);
    }
  }

  const normString = normChars.join("");
  const mask = new Array<boolean>(chars.length).fill(false);

  for (const term of normalizedTerms) {
    let startIdx = 0;
    while (startIdx <= normString.length - term.length) {
      const found = normString.indexOf(term, startIdx);
      if (found === -1) break;
      const end = found + term.length;
      for (let k = found; k < end; k++) {
        mask[charToOrigIndex[k]] = true;
      }
      startIdx = end;
    }
  }

  const segments: HighlightSegment[] = [];
  let buf = "";
  let current = mask[0] ?? false;

  for (let i = 0; i < chars.length; i++) {
    if (mask[i] !== current) {
      if (buf) segments.push({ text: buf, matched: current });
      buf = chars[i];
      current = mask[i];
    } else {
      buf += chars[i];
    }
  }
  if (buf) segments.push({ text: buf, matched: current });

  return segments;
}
