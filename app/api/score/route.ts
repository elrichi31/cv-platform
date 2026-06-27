import { NextRequest, NextResponse } from "next/server";
import { runAtsRules } from "@/lib/ats-rules";
import { matchKeywords } from "@/lib/keyword-match";
import { analyzeWithAI, isAIAvailable } from "@/lib/openai";
import type { ScoreResult } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text: string = (body.text ?? "").toString();
    const jobDescription: string | undefined = body.jobDescription?.toString();
    const parseWarning: boolean = Boolean(body.parseWarning);

    if (text.replace(/\s+/g, " ").trim().length < 20) {
      return NextResponse.json(
        { error: "El texto del CV está vacío o es demasiado corto." },
        { status: 400 }
      );
    }

    // Capa 1: reglas locales (siempre corre).
    const rules = runAtsRules(text, parseWarning);

    // Match de keywords vs job description (determinístico, sin IA).
    const jobMatch = jobDescription?.trim()
      ? matchKeywords(text, jobDescription)
      : null;

    // Capa 2: IA opcional.
    const aiAvailable = isAIAvailable();
    let ai = null;
    if (aiAvailable) {
      try {
        ai = await analyzeWithAI(text, jobDescription);
      } catch (e) {
        console.error("AI analysis failed, falling back to rules:", e);
        ai = null;
      }
    }

    // Score final: si hay IA, mezcla 60/40; si no, solo reglas.
    const finalScore = ai
      ? Math.round(rules.score * 0.6 + ai.aiScore * 0.4)
      : rules.score;

    const result: ScoreResult = {
      finalScore,
      rules,
      ai,
      jobMatch,
      aiAvailable,
    };

    return NextResponse.json(result);
  } catch (err) {
    console.error("score error:", err);
    return NextResponse.json({ error: "Error al puntuar el CV." }, { status: 500 });
  }
}
