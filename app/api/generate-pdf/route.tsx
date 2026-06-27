import { NextRequest, NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { ResumePDF } from "@/lib/pdf-template";
import type { CVData, TemplateId } from "@/lib/types";
import { TEMPLATES, DEFAULT_TEMPLATE } from "@/lib/types";

export const runtime = "nodejs";

const VALID_TEMPLATES = new Set(TEMPLATES.map((t) => t.id));

export async function POST(req: NextRequest) {
  try {
    const { template, ...data } = (await req.json()) as CVData & { template?: TemplateId };

    if (!data?.fullName?.trim()) {
      return NextResponse.json({ error: "Falta el nombre." }, { status: 400 });
    }

    // Valida el template; fallback al default si llega algo inválido o nada.
    const tpl: TemplateId =
      template && VALID_TEMPLATES.has(template) ? template : DEFAULT_TEMPLATE;

    // Normaliza arrays para que la plantilla no rompa con campos faltantes.
    const safe: CVData = {
      ...data,
      experience: data.experience ?? [],
      education: data.education ?? [],
      skills: data.skills ?? [],
      certifications: data.certifications ?? [],
      languages: data.languages ?? [],
    };

    const buffer = await renderToBuffer(<ResumePDF data={safe} template={tpl} />);

    const filename = `CV_${safe.fullName.replace(/\s+/g, "_")}.pdf`;

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error("generate-pdf error:", err);
    return NextResponse.json({ error: "No se pudo generar el PDF." }, { status: 500 });
  }
}
