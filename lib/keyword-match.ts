import type { JobMatch } from "./types";

// Stopwords (ES + EN) para no contar palabras vacías como "keywords".
const STOPWORDS = new Set([
  "de","la","el","en","y","a","los","las","un","una","por","con","para","del","al","que",
  "se","su","sus","como","más","o","es","lo","le","ya","the","and","or","to","of","in","for",
  "with","on","at","an","as","by","is","be","are","we","our","you","your","this","that","will",
  "experience","experiencia","trabajo","work","role","puesto","empresa","company","años","year",
  "years","plus","etc","using","usando","strong","fuerte","good","buen","able","capacidad",
  "buscamos","conocimiento","conocimientos","requisitos","requerimos","ofrecemos","deseable",
  "responsabilidades","funciones","perfil","candidato","equipo","proyecto","desarrollo","gestion",
  "looking","seeking","required","knowledge","skills","team","ability","including","such",
]);

// Tokeniza conservando símbolos técnicos comunes (c++, c#, node.js, ci/cd).
function tokenize(text: string): string[] {
  return (
    text
      .toLowerCase()
      .match(/[a-záéíóúñ0-9][a-záéíóúñ0-9+#./-]*[a-záéíóúñ0-9+#]|[a-záéíóúñ0-9]/g) ?? []
  );
}

/**
 * Extrae las keywords candidatas de una job description: tokens significativos
 * (>2 chars, no stopwords) ordenados por frecuencia. Devuelve hasta `limit`.
 */
export function extractKeywords(jobDescription: string, limit = 25): string[] {
  const freq = new Map<string, number>();
  for (const tok of tokenize(jobDescription)) {
    if (tok.length <= 2 || STOPWORDS.has(tok)) continue;
    freq.set(tok, (freq.get(tok) ?? 0) + 1);
  }
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([k]) => k);
}

/**
 * Compara las keywords del puesto contra el texto del CV.
 * El match es por substring sobre el texto normalizado para tolerar plurales/variantes.
 */
export function matchKeywords(cvText: string, jobDescription: string): JobMatch {
  const keywords = extractKeywords(jobDescription);
  const haystack = cvText.toLowerCase();

  const matched: string[] = [];
  const missing: string[] = [];

  for (const kw of keywords) {
    if (haystack.includes(kw)) matched.push(kw);
    else missing.push(kw);
  }

  const coverage = keywords.length
    ? Math.round((matched.length / keywords.length) * 100)
    : 0;

  return { matched, missing, coverage };
}
