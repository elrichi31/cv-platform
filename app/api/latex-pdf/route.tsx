import { renderToBuffer } from "@react-pdf/renderer";
import { isLatexDocument } from "@/lib/latex-format";
import { compileLatex, LatexCompileError } from "@/lib/latex-engine";
import { parseLatexCV, MAX_SOURCE_LENGTH } from "@/lib/latex-cv";
import { ResumePDF } from "@/lib/pdf-template";
import { DEFAULT_TEMPLATE, TEMPLATES, type TemplateId } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > 300_000) {
    return Response.json({ error: "La solicitud es demasiado grande." }, { status: 413 });
  }
  let payload: unknown;
  try {
    const reader = request.body?.getReader();
    if (!reader) return Response.json({ error: "Falta el documento." }, { status: 400 });
    const decoder = new TextDecoder();
    let raw = "";
    let bytes = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 300_000) {
        await reader.cancel();
        return Response.json({ error: "La solicitud es demasiado grande." }, { status: 413 });
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
    payload = JSON.parse(raw);
  }
  catch { return Response.json({ error: "El documento enviado no es JSON válido." }, { status: 400 }); }
  if (!payload || typeof payload !== "object" || !("source" in payload) || typeof payload.source !== "string") {
    return Response.json({ error: "Envía el código del CV en el campo source." }, { status: 400 });
  }
  if (payload.source.length > MAX_SOURCE_LENGTH) {
    return Response.json({ error: "El documento supera los 50.000 caracteres." }, { status: 413 });
  }
  if (isLatexDocument(payload.source)) {
    try {
      const buffer = await compileLatex(payload.source);
      return new Response(new Uint8Array(buffer), { headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "attachment; filename=\"CV.pdf\"",
        "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
      } });
    } catch (error) {
      return Response.json({ error: error instanceof LatexCompileError ? error.message : "Error al generar el PDF con Tectonic." }, { status: error instanceof LatexCompileError ? error.status : 500 });
    }
  }
  const template = "template" in payload ? payload.template : DEFAULT_TEMPLATE;
  if (!TEMPLATES.some(t => t.id === template)) {
    return Response.json({ error: "Selecciona una plantilla válida." }, { status: 400 });
  }
  const { data, errors } = parseLatexCV(payload.source);
  if (errors.length) return Response.json({ error: "Corrige la sintaxis antes de exportar.", errors }, { status: 400 });
  const document = <ResumePDF data={data} template={template as TemplateId} />;
  try {
    const buffer = await renderToBuffer(document);
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "attachment; filename=\"CV.pdf\"",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return Response.json({ error: "No se pudo generar el PDF. Intenta exportarlo de nuevo." }, { status: 500 });
  }
}
