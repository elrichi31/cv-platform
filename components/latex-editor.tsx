"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Code2, Download, FileText, Upload, BookOpen, LoaderCircle, Check, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { parseLatexCV, MAX_SOURCE_LENGTH } from "@/lib/latex-cv";
import { isLatexDocument } from "@/lib/latex-format";
import { SAMPLE_SOURCE, SYNTAX_GUIDE } from "@/lib/latex-example";
import { TEMPLATES, type CVData, type TemplateId } from "@/lib/types";
import { cn } from "@/lib/utils";

function ReadingPreview({ data, template }: { data: CVData; template: TemplateId }) {
  const contact = [data.email, data.phone, data.location, data.linkedin, data.github].filter(Boolean);
  return <article className={cn("resume-paper", template === "serif" && "resume-serif", template === "compact" && "resume-compact")} aria-label="Vista de lectura del CV">
    <header className={template === "serif" ? "text-center" : undefined}>
      <h2>{data.fullName || "Tu nombre"}</h2>
      {data.title && <p className="resume-title">{data.title}</p>}
      {contact.length > 0 && <p className="resume-contact">{contact.join(" · ")}</p>}
    </header>
    {data.summary && <section><h3>Perfil profesional</h3><p>{data.summary}</p></section>}
    {data.experience.length > 0 && <section><h3>Experiencia profesional</h3>{data.experience.map((entry, i) => <div className="resume-entry" key={i}>
      <div className="resume-entry-heading"><h4>{entry.role}</h4><span>{[entry.startDate, entry.endDate].filter(Boolean).join(" — ")}</span></div>
      <p className="resume-meta">{[entry.company, entry.location].filter(Boolean).join(" · ")}</p>
      {entry.bullets.length > 0 && <ul>{entry.bullets.map((item, j) => <li key={j}>{item}</li>)}</ul>}
    </div>)}</section>}
    {data.education.length > 0 && <section><h3>Educación</h3>{data.education.map((entry, i) => <div className="resume-entry" key={i}>
      <div className="resume-entry-heading"><h4>{entry.degree}</h4><span>{entry.year}</span></div>
      <p className="resume-meta">{[entry.institution, entry.location].filter(Boolean).join(" · ")}</p>
      {entry.details.length > 0 && <ul>{entry.details.map((item, j) => <li key={j}>{item}</li>)}</ul>}
    </div>)}</section>}
    {data.skills.length > 0 && <section><h3>Habilidades</h3><p>{data.skills.join(", ")}</p></section>}
    {data.certifications.length > 0 && <section><h3>Certificaciones</h3><ul>{data.certifications.map((v, i) => <li key={i}>{v}</li>)}</ul></section>}
    {data.languages.length > 0 && <section><h3>Idiomas</h3><p>{data.languages.join(" · ")}</p></section>}
  </article>;
}

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = name;
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function LatexEditor({ initialSource = SAMPLE_SOURCE }: { initialSource?: string }) {
  const [source, setSource] = useState(initialSource);
  const [template, setTemplate] = useState<TemplateId>("serif");
  const [mobileView, setMobileView] = useState<"code" | "preview">("code");
  const [busy, setBusy] = useState<"preview" | "export" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const controller = useRef<AbortController | null>(null);
  const version = useRef(0);
  const result = useMemo(() => parseLatexCV(source), [source]);
  const nativeLatex = isLatexDocument(source);
  const valid = nativeLatex || result.errors.length === 0;
  const filename = nativeLatex ? "CV_documento" : `CV_${result.data.fullName.replace(/[^\p{L}\p{N}-]/gu, "_") || "documento"}`;

  useEffect(() => () => { controller.current?.abort(); version.current++; }, []);
  useEffect(() => () => { if (pdfUrl) URL.revokeObjectURL(pdfUrl); }, [pdfUrl]);

  function invalidate() {
    version.current++; controller.current?.abort(); setBusy(null); setPdfUrl(null); setError(""); setNotice("");
  }
  function updateSource(value: string) { invalidate(); setSource(value); }

  async function importSource(file?: File) {
    if (!file) return;
    const current = version.current;
    setError("");
    if (!/\.(tex|txt)$/i.test(file.name)) { setError("Selecciona un archivo .tex o .txt."); return; }
    if (file.size > MAX_SOURCE_LENGTH * 4) { setError("El archivo es demasiado grande. El límite es 50.000 caracteres."); return; }
    try {
      const value = await file.text();
      if (current !== version.current) { setError("El código cambió durante la importación. Vuelve a seleccionar el archivo."); return; }
      if (value.length > MAX_SOURCE_LENGTH) { setError("El documento supera los 50.000 caracteres."); return; }
      if (source !== initialSource && !window.confirm("¿Reemplazar el código actual por el archivo? Descarga el .tex primero si quieres conservarlo.")) return;
      updateSource(value); setNotice(isLatexDocument(value) ? "LaTeX importado. Usa Compilar PDF para ver el resultado." : "Archivo importado. Revisa los errores antes de exportar.");
    } catch { setError("No se pudo leer el archivo. Intenta seleccionarlo de nuevo."); }
  }

  async function createPDF(action: "preview" | "export") {
    if (!valid || busy) return;
    const current = ++version.current;
    controller.current?.abort(); controller.current = new AbortController();
    setBusy(action); setError(""); setNotice("");
    try {
      const response = await fetch("/api/latex-pdf", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, template }), signal: controller.current.signal,
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.errors?.[0]?.message || body?.error || "No se pudo generar el PDF. Vuelve a intentarlo.");
      }
      const blob = await response.blob();
      if ((await blob.slice(0, 5).text()) !== "%PDF-") throw new Error("La respuesta no contiene un PDF válido. Vuelve a intentarlo.");
      if (current !== version.current) return;
      if (action === "export") { downloadBlob(blob, `${filename}.pdf`); setNotice("PDF generado. Se inició la descarga."); }
      else { setPdfUrl(URL.createObjectURL(blob)); setMobileView("preview"); }
    } catch (err) {
      if (current === version.current && !(err instanceof Error && err.name === "AbortError")) setError(err instanceof Error ? err.message : "Error de conexión. Vuelve a intentarlo.");
    } finally { if (current === version.current) setBusy(null); }
  }

  return <main className="min-w-0">
    <div className="editor-heading">
      <div><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Tu próximo capítulo.</h1><p className="mt-2 text-sm text-muted-foreground">Escribe tu CV con comandos. Dale forma en PDF.</p></div>
      <div className="flex flex-wrap items-center gap-2">
        <input ref={inputRef} type="file" accept=".tex,.txt" className="sr-only" tabIndex={-1} aria-label="Archivo de código del CV" onChange={e => { void importSource(e.target.files?.[0]); e.target.value = ""; }} />
        <Button variant="ghost" onClick={() => inputRef.current?.click()}><Upload />Importar .tex</Button>
        <Button variant="outline" onClick={() => { downloadBlob(new Blob([source], { type: "text/plain;charset=utf-8" }), `${filename}.tex`); setNotice("Se inició la descarga del código .tex."); }}><Code2 />Guardar .tex</Button>
        <Button disabled={!valid || !!busy} onClick={() => void createPDF("export")}>{busy === "export" ? <LoaderCircle className="animate-spin" /> : <Download />}Exportar PDF</Button>
      </div>
    </div>
    {(error || notice) && <p className={cn("mx-5 mb-4 whitespace-pre-line text-sm sm:mx-8", error ? "text-destructive" : "text-muted-foreground")} role={error ? "alert" : "status"}>{error || notice}</p>}
    <div className="flex gap-1 border-b border-border px-5 pb-3 lg:hidden" role="tablist" aria-label="Área de trabajo">
      {([['code', 'Código'], ['preview', 'Vista previa']] as const).map(([view, label]) => <Button key={view} variant="ghost" role="tab" aria-selected={mobileView === view} aria-controls={`cv-${view}`} className={mobileView === view ? "bg-accent text-foreground" : ""} onClick={() => setMobileView(view)}>{view === "code" ? <Code2 /> : <FileText />}{label}</Button>)}
    </div>
    <div className="editor-grid">
      <section id="cv-code" className={cn("source-panel", mobileView !== "code" && "hidden lg:flex")} aria-label="Editor de código">
        <div className="panel-toolbar"><label htmlFor="cv-source" className="flex items-center gap-2 text-sm font-medium"><Code2 className="size-4 text-muted-foreground" />Código del CV</label><span className="text-xs text-muted-foreground">{nativeLatex ? "LaTeX real · Tectonic" : "Sintaxis simplificada"}</span></div>
        <textarea id="cv-source" value={source} onChange={e => updateSource(e.target.value)} maxLength={MAX_SOURCE_LENGTH} spellCheck={false} autoCapitalize="off" autoCorrect="off" aria-invalid={!valid} aria-describedby="syntax-status" className="source-input" />
        <div id="syntax-status" className="syntax-status" aria-live="polite">
          {valid ? <span className="flex items-center gap-2 text-success"><Check className="size-3.5" />{nativeLatex ? "Documento LaTeX · pendiente de compilar" : "Sintaxis válida"}</span> : <span className="flex items-center gap-2 text-destructive"><AlertCircle className="size-3.5" />{result.errors.length} {result.errors.length === 1 ? "error" : "errores"}</span>}
          <span>{source.length.toLocaleString("es")} / 50.000</span>
        </div>
        {!valid && <ul className="syntax-errors" role="alert">{result.errors.map((item, i) => <li key={i}>Línea {item.line}: {item.message}</li>)}</ul>}
        <details className="syntax-guide"><summary><BookOpen className="size-4" />Guía de sintaxis</summary><p>Los documentos con {"\\documentclass"} se compilan con Tectonic y conservan su diseño. Importa un .tex autónomo: todavía no se pueden adjuntar imágenes, clases personalizadas ni otros archivos de un proyecto. Sin {"\\documentclass"}, se usa el formato simplificado y la plantilla elegida.</p><a href="/ejemplo-latex.tex" download className="text-sm text-primary underline">Descargar ejemplo .tex</a>{!nativeLatex && <dl>{SYNTAX_GUIDE.map(([command, description]) => <div key={command}><dt><code>{command}</code></dt><dd>{description}</dd></div>)}</dl>}</details>
      </section>
      <section id="cv-preview" className={cn("preview-panel", mobileView !== "preview" && "hidden lg:flex")} aria-label="Vista previa">
        <div className="panel-toolbar flex-wrap">{nativeLatex ? <span className="text-xs text-muted-foreground">El diseño lo define tu archivo .tex</span> : <label className="flex items-center gap-2 text-sm" htmlFor="cv-template">Plantilla<select id="cv-template" value={template} onChange={e => { invalidate(); setTemplate(e.target.value as TemplateId); }} className="template-select">{TEMPLATES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}<Button variant="ghost" disabled={!valid || !!busy} onClick={() => void createPDF("preview")}>{busy === "preview" ? <LoaderCircle className="animate-spin" /> : <FileText />}{nativeLatex ? "Compilar PDF" : "Ver PDF"}</Button></div>
        <div className="preview-content">
          {pdfUrl ? <><p className="preview-note">PDF exacto. Si tu navegador no lo muestra, usa Exportar PDF.</p><iframe src={pdfUrl} title="Vista previa del PDF generado" className="pdf-frame" /></> : nativeLatex ? <div className="preview-empty"><FileText className="size-7 text-muted-foreground" /><h2 className="mt-4 font-medium">Compila tu documento LaTeX</h2><p className="mt-2 max-w-xs text-sm text-muted-foreground">Usa Compilar PDF para ver el diseño original. La primera compilación puede tardar mientras se descargan los paquetes.</p></div> : <><p className="preview-note">Vista de lectura en vivo · Usa Ver PDF para revisar la paginación y el diseño final.</p>{valid ? <ReadingPreview data={result.data} template={template} /> : <div className="preview-empty"><FileText className="size-7 text-muted-foreground" /><h2 className="mt-4 font-medium">Tu CV aparecerá aquí</h2><p className="mt-2 max-w-xs text-sm text-muted-foreground">Corrige los errores del código para recuperar la vista previa y exportar.</p></div>}</>}
        </div>
      </section>
    </div>
  </main>;
}
