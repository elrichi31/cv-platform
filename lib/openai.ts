import OpenAI from "openai";
import type { AIResult } from "./types";

/** Disponible solo si hay API key configurada (degradación elegante sin ella). */
export function isAIAvailable(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

const SYSTEM_PROMPT = `Eres un experto en sistemas ATS (Applicant Tracking Systems) y reclutamiento técnico.
Analizas currículums y devuelves feedback accionable y específico, en español.
Eres exigente pero justo. Priorizas cambios de alto impacto sobre detalles menores.`;

function buildUserPrompt(cvText: string, jobDescription?: string): string {
  let p = `Analiza el siguiente CV desde la perspectiva de un filtro ATS y un reclutador técnico.\n\n=== CV ===\n${cvText}\n`;
  if (jobDescription?.trim()) {
    p += `\n=== DESCRIPCIÓN DEL PUESTO ===\n${jobDescription}\n\nEvalúa también qué tan bien encaja el CV con este puesto e identifica keywords importantes del puesto que faltan en el CV.`;
  }
  p += `\n\nDevuelve TU RESPUESTA SOLO como JSON con esta forma exacta:
{
  "aiScore": <número 0-100>,
  "strengths": [<2-4 fortalezas concretas>],
  "recommendations": [
    { "issue": "<problema específico>", "fix": "<cómo arreglarlo, accionable>", "impact": "high|medium|low" }
  ],
  "missingKeywords": [<keywords del puesto ausentes; [] si no hay descripción de puesto>]
}
Incluye 3-6 recomendaciones ordenadas por impacto (high primero).`;
  return p;
}

function clamp(n: unknown): number {
  const x = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(x)) return 0;
  return Math.max(0, Math.min(100, Math.round(x)));
}

/**
 * Pide a OpenAI un análisis cualitativo del CV en JSON estricto.
 * Lanza si no hay API key — el caller decide la degradación.
 */
export async function analyzeWithAI(
  cvText: string,
  jobDescription?: string
): Promise<AIResult> {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.3,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: buildUserPrompt(cvText, jobDescription) },
    ],
  });

  const raw = completion.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(raw);

  return {
    aiScore: clamp(parsed.aiScore),
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 4) : [],
    recommendations: Array.isArray(parsed.recommendations)
      ? parsed.recommendations
          .filter((r: unknown): r is Record<string, unknown> => typeof r === "object" && r !== null)
          .map((r: Record<string, unknown>) => ({
            issue: String(r.issue ?? ""),
            fix: String(r.fix ?? ""),
            impact: (["high", "medium", "low"].includes(r.impact as string)
              ? r.impact
              : "medium") as AIResult["recommendations"][number]["impact"],
          }))
      : [],
    missingKeywords: Array.isArray(parsed.missingKeywords)
      ? parsed.missingKeywords.map(String)
      : [],
  };
}
