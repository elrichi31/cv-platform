import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import type { CVData } from "@/lib/types";

export const runtime = "nodejs";

const SYSTEM_PROMPT = `Eres un extractor de datos de currículums. Tu única tarea es leer el texto de un CV y devolver un JSON con la estructura exacta que se te pide. Sé fiel al texto original: no inventes datos, no cambies nombres ni fechas. Si un campo no está en el texto, usa string vacío o array vacío según corresponda. Responde SOLO con el JSON, sin explicaciones.`;

function buildPrompt(text: string): string {
  return `Extrae los datos del siguiente CV y devuelve EXACTAMENTE este JSON (sin campos extra):

{
  "fullName": "nombre completo",
  "title": "título o cargo profesional actual",
  "email": "email",
  "phone": "teléfono",
  "location": "ciudad, país",
  "linkedin": "solo el username de LinkedIn (sin URL)",
  "github": "solo el username de GitHub (sin URL)",
  "summary": "párrafo de perfil/resumen profesional",
  "experience": [
    {
      "role": "cargo",
      "company": "empresa",
      "location": "ciudad, país",
      "startDate": "mes año o solo año",
      "endDate": "mes año, solo año, o Presente",
      "bullets": ["logro o responsabilidad 1", "logro o responsabilidad 2"]
    }
  ],
  "education": [
    {
      "degree": "título o carrera",
      "institution": "institución",
      "location": "ciudad, país",
      "year": "año o rango de años",
      "details": ["detalle 1"]
    }
  ],
  "skills": ["skill1", "skill2"],
  "certifications": ["certificación 1"],
  "languages": ["Idioma (Nivel)"]
}

=== CV ===
${text}`;
}

export async function POST(req: NextRequest) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY no configurada. Agrega la key en .env.local para usar esta función." },
      { status: 503 }
    );
  }

  let text: string;
  try {
    const body = await req.json();
    text = typeof body.text === "string" ? body.text.trim() : "";
  } catch {
    return NextResponse.json({ error: "Body inválido." }, { status: 400 });
  }

  if (!text || text.length < 30) {
    return NextResponse.json({ error: "El texto es demasiado corto." }, { status: 400 });
  }
  if (text.length > 20000) {
    return NextResponse.json({ error: "El texto supera el límite de 20 000 caracteres." }, { status: 400 });
  }

  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildPrompt(text) },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(raw) as Partial<CVData>;

    // Garantizar que todos los campos requeridos existen con tipos correctos
    const cv: CVData = {
      fullName:       typeof parsed.fullName === "string"  ? parsed.fullName  : "",
      title:          typeof parsed.title === "string"     ? parsed.title     : "",
      email:          typeof parsed.email === "string"     ? parsed.email     : "",
      phone:          typeof parsed.phone === "string"     ? parsed.phone     : "",
      location:       typeof parsed.location === "string"  ? parsed.location  : "",
      linkedin:       typeof parsed.linkedin === "string"  ? parsed.linkedin  : "",
      github:         typeof parsed.github === "string"    ? parsed.github    : "",
      summary:        typeof parsed.summary === "string"   ? parsed.summary   : "",
      experience:     Array.isArray(parsed.experience)     ? parsed.experience.map((e) => ({
        role:      typeof e.role === "string"      ? e.role      : "",
        company:   typeof e.company === "string"   ? e.company   : "",
        location:  typeof e.location === "string"  ? e.location  : "",
        startDate: typeof e.startDate === "string" ? e.startDate : "",
        endDate:   typeof e.endDate === "string"   ? e.endDate   : "",
        bullets:   Array.isArray(e.bullets)        ? e.bullets.map(String) : [],
      })) : [],
      education:      Array.isArray(parsed.education)      ? parsed.education.map((e) => ({
        degree:      typeof e.degree === "string"      ? e.degree      : "",
        institution: typeof e.institution === "string" ? e.institution : "",
        location:    typeof e.location === "string"    ? e.location    : "",
        year:        typeof e.year === "string"        ? e.year        : "",
        details:     Array.isArray(e.details)          ? e.details.map(String) : [],
      })) : [],
      skills:         Array.isArray(parsed.skills)         ? parsed.skills.map(String)         : [],
      certifications: Array.isArray(parsed.certifications) ? parsed.certifications.map(String) : [],
      languages:      Array.isArray(parsed.languages)      ? parsed.languages.map(String)      : [],
    };

    return NextResponse.json({ cv });
  } catch (err) {
    console.error("[parse-cv]", err);
    return NextResponse.json({ error: "Error al procesar el texto con IA." }, { status: 500 });
  }
}
