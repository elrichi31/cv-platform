import type { RulesBreakdown, RulesResult } from "./types";

// Pesos por categoría (suman 100). Determinan el aporte máximo de cada chequeo.
const WEIGHTS: RulesBreakdown = {
  structure: 22,
  contact: 12,
  formatting: 20,
  length: 12,
  actionVerbs: 12,
  metrics: 10,
  keywords: 12,
};

// Encabezados de sección reconocibles por un ATS (ES + EN).
const SECTION_PATTERNS: Record<string, RegExp> = {
  experiencia: /\b(experiencia|experience|trayectoria)\b/i,
  educacion: /\b(educaci[oó]n|education|formaci[oó]n|estudios)\b/i,
  habilidades: /\b(habilidades|skills|competenc|tecnolog[ií]as|aptitudes)\b/i,
};

// Verbos de acción frecuentes al inicio de bullets (ES + EN).
const ACTION_VERBS =
  /\b(desarroll|implement|dise|optimiz|gestion|cre|automatiz|lider|construy|mejor|integr|reduj|aument|coordin|analiz|configur|despleg|migr|built|develop|implement|design|optimiz|manage|creat|automat|led|lead|improv|integrat|reduc|increas|deliver|architect|deploy)\w*/gi;

const TECH_KEYWORDS = [
  "javascript","typescript","python","java","react","next.js","node","angular","vue",
  "spring","express","nestjs","sql","postgresql","mysql","mongodb","docker","kubernetes",
  "aws","azure","gcp","git","ci/cd","rest","graphql","api","tailwind","redis","linux",
];

function scoreStructure(text: string, notes: string[]): number {
  let found = 0;
  for (const [name, re] of Object.entries(SECTION_PATTERNS)) {
    if (re.test(text)) found++;
    else notes.push(`Falta una sección clara de "${name}".`);
  }
  return (found / Object.keys(SECTION_PATTERNS).length) * WEIGHTS.structure;
}

function scoreContact(text: string, notes: string[]): number {
  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text);
  const hasPhone = /(\+?\d[\d\s().-]{7,}\d)/.test(text);
  let pts = 0;
  if (hasEmail) pts += WEIGHTS.contact / 2;
  else notes.push("No se detectó un email parseable.");
  if (hasPhone) pts += WEIGHTS.contact / 2;
  else notes.push("No se detectó un teléfono parseable.");
  return pts;
}

function scoreFormatting(text: string, parseWarning: boolean, notes: string[]): number {
  if (parseWarning) {
    notes.push(
      "El texto extraído es casi vacío: el PDF probablemente usa columnas o es una imagen. Los ATS no podrán leerlo."
    );
    return 0;
  }
  // Proporción de caracteres "raros" (no alfanuméricos/puntuación común) — señal de glifos/iconos.
  const weird = (text.match(/[^\w\sáéíóúñü.,;:()/@+%#&'"-]/gi) ?? []).length;
  const ratio = weird / Math.max(text.length, 1);
  if (ratio > 0.05) {
    notes.push("Se detectaron muchos caracteres no estándar (posibles iconos o símbolos).");
    return WEIGHTS.formatting * 0.5;
  }
  return WEIGHTS.formatting;
}

function scoreLength(text: string, notes: string[]): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  if (words < 150) {
    notes.push(`El CV es muy corto (${words} palabras). Apunta a 400-800.`);
    return WEIGHTS.length * 0.3;
  }
  if (words > 1200) {
    notes.push(`El CV es muy largo (${words} palabras). Resúmelo a 1-2 páginas.`);
    return WEIGHTS.length * 0.6;
  }
  return WEIGHTS.length;
}

function scoreActionVerbs(text: string, notes: string[]): number {
  const count = (text.match(ACTION_VERBS) ?? []).length;
  if (count < 5) {
    notes.push("Pocos verbos de acción. Empieza tus logros con verbos (Desarrollé, Optimicé...).");
    return WEIGHTS.actionVerbs * (count / 5);
  }
  return WEIGHTS.actionVerbs;
}

function scoreMetrics(text: string, notes: string[]): number {
  const numbers = (text.match(/\b\d+([.,]\d+)?\s?%?/g) ?? []).length;
  if (numbers < 3) {
    notes.push("Faltan métricas. Cuantifica tu impacto (reduje 30%, atendí 10k usuarios...).");
    return WEIGHTS.metrics * (numbers / 3);
  }
  return WEIGHTS.metrics;
}

function scoreKeywords(text: string, notes: string[]): number {
  const lower = text.toLowerCase();
  const hits = TECH_KEYWORDS.filter((k) => lower.includes(k)).length;
  if (hits < 4) {
    notes.push("Pocas tecnologías reconocibles. Incluye una sección de habilidades técnicas.");
  }
  return Math.min(WEIGHTS.keywords, (hits / 8) * WEIGHTS.keywords);
}

/** Aplica todas las reglas determinísticas y devuelve el score base 0-100. */
export function runAtsRules(text: string, parseWarning: boolean): RulesResult {
  const notes: string[] = [];

  const breakdown: RulesBreakdown = {
    structure: scoreStructure(text, notes),
    contact: scoreContact(text, notes),
    formatting: scoreFormatting(text, parseWarning, notes),
    length: scoreLength(text, notes),
    actionVerbs: scoreActionVerbs(text, notes),
    metrics: scoreMetrics(text, notes),
    keywords: scoreKeywords(text, notes),
  };

  const score = Math.round(
    Object.values(breakdown).reduce((a, b) => a + b, 0)
  );

  return { score, breakdown, notes, parseWarning };
}
