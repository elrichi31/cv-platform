"use client";

import { useState } from "react";
import { DownloadSimple, Plus, Trash, CircleNotch, Eye, PencilSimple, CaretDown, CaretUp, Sparkle, Play } from "@phosphor-icons/react";
import type { CVData, CVExperience, CVEducation, TemplateId } from "@/lib/types";
import { DEFAULT_TEMPLATE } from "@/lib/types";
import { SAMPLE_CV, EMPTY_CV } from "@/lib/sample-cv";
import { TemplateGallery } from "./template-gallery";
import { PDFPreview } from "./pdf-preview";

const input =
  "w-full rounded-lg border border-input bg-background/40 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors focus:border-ring focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20";
const label = "mb-1.5 block text-xs font-medium text-muted-foreground";

// Encabezado de sección con número, para dar ritmo editorial.
function SectionTitle({ n, children, action }: { n: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h3 className="flex items-center gap-2.5 font-display font-semibold text-foreground">
        <span className="font-mono text-xs text-brand">{n}</span>
        {children}
      </h3>
      {action}
    </div>
  );
}

export function CVEditor() {
  const [cv, setCv] = useState<CVData>(SAMPLE_CV);
  const [compiled, setCompiled] = useState<CVData>(SAMPLE_CV); // lo que muestra el preview
  const [template, setTemplate] = useState<TemplateId>(DEFAULT_TEMPLATE);
  const [downloading, setDownloading] = useState(false);
  const [mobileView, setMobileView] = useState<"editor" | "preview">("editor");
  const [dirty, setDirty] = useState(false); // hay cambios sin compilar

  function updateCv<K extends keyof CVData>(key: K, value: CVData[K]) {
    setCv((c) => ({ ...c, [key]: value }));
    setDirty(true);
  }

  function compile() {
    setCompiled(cv);
    setDirty(false);
  }

  // Panel de importación por texto
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState(false);

  async function handleImport() {
    setImporting(true);
    setImportError(null);
    setImportSuccess(false);
    try {
      const res = await fetch("/api/parse-cv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: importText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setImportError(data.error ?? "Error desconocido.");
        return;
      }
      const parsed: CVData = data.cv;
      // Merge: agrega a lo existente; solo pisa campos de texto si estaban vacíos
      setCv((prev) => ({
        fullName:       prev.fullName       || parsed.fullName,
        title:          prev.title          || parsed.title,
        email:          prev.email          || parsed.email,
        phone:          prev.phone          || parsed.phone,
        location:       prev.location       || parsed.location,
        linkedin:       prev.linkedin       || parsed.linkedin,
        github:         prev.github         || parsed.github,
        summary:        prev.summary        || parsed.summary,
        experience:     [...prev.experience, ...parsed.experience],
        education:      [...prev.education,  ...parsed.education],
        skills:         [...new Set([...prev.skills,         ...parsed.skills])],
        certifications: [...new Set([...prev.certifications, ...parsed.certifications])],
        languages:      [...new Set([...prev.languages,      ...parsed.languages])],
      }));
      setDirty(true);
      setImportSuccess(true);
      setImportText("");
      setTimeout(() => {
        setImportOpen(false);
        setImportSuccess(false);
      }, 1200);
    } catch {
      setImportError("No se pudo conectar con el servidor.");
    } finally {
      setImporting(false);
    }
  }

  const textareaList = (value: string[]): string => value.join("\n");
  const parseList = (value: string): string[] =>
    value.split("\n").map((s) => s.trim()).filter(Boolean);

  function addExperience() {
    updateCv("experience", [
      ...cv.experience,
      { role: "", company: "", location: "", startDate: "", endDate: "", bullets: [""] },
    ]);
  }
  function updateExp(i: number, patch: Partial<CVExperience>) {
    const next = [...cv.experience];
    next[i] = { ...next[i], ...patch };
    updateCv("experience", next);
  }
  function removeExp(i: number) {
    updateCv("experience", cv.experience.filter((_, idx) => idx !== i));
  }

  function addEducation() {
    updateCv("education", [
      ...cv.education,
      { degree: "", institution: "", location: "", year: "", details: [""] },
    ]);
  }
  function updateEdu(i: number, patch: Partial<CVEducation>) {
    const next = [...cv.education];
    next[i] = { ...next[i], ...patch };
    updateCv("education", next);
  }
  function removeEdu(i: number) {
    updateCv("education", cv.education.filter((_, idx) => idx !== i));
  }

  async function download() {
    setDownloading(true);
    try {
      const res = await fetch("/api/generate-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...cv, template }),
      });
      if (!res.ok) throw new Error("No se pudo generar el PDF.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `CV_${cv.fullName.replace(/\s+/g, "_") || "curriculum"}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setDownloading(false);
    } finally {
      setDownloading(false);
    }
  }

  const ghostBtn =
    "rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-all hover:text-foreground active:scale-95";
  const addBtn =
    "flex items-center gap-1 text-sm font-medium text-brand transition-opacity hover:opacity-70 active:scale-95";

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      {/* Barra de acciones sticky */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-background/80 px-5 py-3 backdrop-blur-xl">
        <div className="flex gap-2">
          <button onClick={() => { setCv(SAMPLE_CV); setCompiled(SAMPLE_CV); setDirty(false); }} className={ghostBtn}>
            Ejemplo
          </button>
          <button onClick={() => { setCv(EMPTY_CV); setCompiled(EMPTY_CV); setDirty(false); }} className={ghostBtn}>
            Vaciar
          </button>
          {/* Toggle editor/preview en móvil */}
          <div className="flex rounded-lg border border-border bg-card p-0.5 lg:hidden">
            <button
              onClick={() => setMobileView("editor")}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
                mobileView === "editor"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <PencilSimple className="size-3" /> Editar
            </button>
            <button
              onClick={() => setMobileView("preview")}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
                mobileView === "preview"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Eye className="size-3" /> Preview
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={compile}
            disabled={!dirty}
            className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground transition-all hover:bg-card/80 active:scale-95 disabled:opacity-30"
            title="Actualizar preview"
          >
            <Play weight="fill" className={`size-3.5 ${dirty ? "text-brand" : ""}`} />
            Compilar
          </button>
          <button
            onClick={download}
            disabled={downloading || !cv.fullName.trim()}
            className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground shadow-[0_0_24px_-6px_var(--brand)] transition-all hover:opacity-90 active:scale-95 disabled:opacity-40 disabled:shadow-none"
          >
            {downloading ? (
              <CircleNotch className="size-4 animate-spin" />
            ) : (
              <DownloadSimple weight="bold" className="size-4" />
            )}
            Descargar PDF
          </button>
        </div>
      </div>

      {/* Layout split: editor izquierda + preview derecha */}
      <div className="flex min-h-0 flex-1">
        {/* Panel editor */}
        <div
          className={`overflow-y-auto px-5 py-5 lg:block lg:w-1/2 lg:border-r lg:border-border ${
            mobileView === "editor" ? "block w-full" : "hidden"
          }`}
        >
        <div className="space-y-5">

      {/* Panel de importación por texto */}
      <section className="rounded-2xl border border-border bg-card p-6">
        <button
          onClick={() => { setImportOpen((o) => !o); setImportError(null); }}
          className="flex w-full items-center justify-between text-left"
        >
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs text-brand">AI</span>
            <h3 className="font-display font-semibold text-foreground">
              Rellenar desde texto
            </h3>
            <span className="rounded bg-brand-dim px-1.5 py-px font-mono text-[0.6rem] text-brand">
              GPT
            </span>
          </div>
          {importOpen
            ? <CaretUp className="size-4 text-muted-foreground" />
            : <CaretDown className="size-4 text-muted-foreground" />}
        </button>

        {importOpen && (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-muted-foreground/80">
              Pega el texto de tu CV, perfil de LinkedIn o cualquier documento. La IA extraerá los datos y rellenará el formulario.
            </p>
            <textarea
              className={`${input} h-44 resize-none font-mono text-xs leading-relaxed`}
              placeholder="Pega aquí el texto de tu CV o perfil de LinkedIn…"
              value={importText}
              onChange={(e) => { setImportText(e.target.value); setImportError(null); }}
              disabled={importing}
            />
            {importError && (
              <p className="rounded-lg border border-[oklch(0.78_0.18_22)]/30 bg-[oklch(0.78_0.18_22)]/10 px-3 py-2 text-xs text-[oklch(0.78_0.18_22)]">
                {importError}
              </p>
            )}
            {importSuccess && (
              <p className="rounded-lg border border-green-500/30 bg-green-500/10 px-3 py-2 text-xs text-green-400">
                ¡Formulario rellenado correctamente!
              </p>
            )}
            <button
              onClick={handleImport}
              disabled={importing || importText.trim().length < 30}
              className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition-all hover:opacity-90 active:scale-95 disabled:opacity-40"
            >
              {importing ? (
                <CircleNotch className="size-4 animate-spin" />
              ) : (
                <Sparkle weight="fill" className="size-4" />
              )}
              {importing ? "Analizando…" : "Rellenar formulario"}
            </button>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <SectionTitle n="00">Plantilla</SectionTitle>
        <TemplateGallery value={template} onChange={setTemplate} />
        <p className="mt-3 text-xs text-muted-foreground/70">
          Todas las plantillas son legibles por filtros ATS: una columna, texto seleccionable y
          sin tablas.
        </p>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <SectionTitle n="01">Datos personales</SectionTitle>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className={label}>Nombre completo</label>
            <input className={input} value={cv.fullName} onChange={(e) => updateCv("fullName", e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className={label}>Título profesional</label>
            <input className={input} value={cv.title} onChange={(e) => updateCv("title", e.target.value)} />
          </div>
          <div><label className={label}>Email</label><input className={input} value={cv.email} onChange={(e) => updateCv("email", e.target.value)} /></div>
          <div><label className={label}>Teléfono</label><input className={input} value={cv.phone} onChange={(e) => updateCv("phone", e.target.value)} /></div>
          <div><label className={label}>Ubicación</label><input className={input} value={cv.location} onChange={(e) => updateCv("location", e.target.value)} /></div>
          <div><label className={label}>LinkedIn</label><input className={input} value={cv.linkedin} onChange={(e) => updateCv("linkedin", e.target.value)} /></div>
          <div className="col-span-2"><label className={label}>GitHub</label><input className={input} value={cv.github} onChange={(e) => updateCv("github", e.target.value)} /></div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <SectionTitle n="02">Perfil profesional</SectionTitle>
        <textarea className={`${input} h-24 resize-none leading-relaxed`} value={cv.summary} onChange={(e) => updateCv("summary", e.target.value)} />
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <SectionTitle n="03" action={<button onClick={addExperience} className={addBtn}><Plus weight="bold" className="size-3.5" /> Añadir</button>}>
          Experiencia
        </SectionTitle>
        <div className="space-y-3">
          {cv.experience.map((exp, i) => (
            <div key={i} className="rounded-xl border border-border bg-background/40 p-4">
              <div className="mb-3 grid grid-cols-2 gap-2.5">
                <input className={input} placeholder="Cargo" value={exp.role} onChange={(e) => updateExp(i, { role: e.target.value })} />
                <input className={input} placeholder="Empresa" value={exp.company} onChange={(e) => updateExp(i, { company: e.target.value })} />
                <input className={input} placeholder="Ubicación" value={exp.location} onChange={(e) => updateExp(i, { location: e.target.value })} />
                <div className="grid grid-cols-2 gap-2.5">
                  <input className={input} placeholder="Inicio" value={exp.startDate} onChange={(e) => updateExp(i, { startDate: e.target.value })} />
                  <input className={input} placeholder="Fin" value={exp.endDate} onChange={(e) => updateExp(i, { endDate: e.target.value })} />
                </div>
              </div>
              <label className={label}>Logros (uno por línea)</label>
              <textarea
                className={`${input} h-24 resize-none leading-relaxed`}
                value={textareaList(exp.bullets)}
                onChange={(e) => updateExp(i, { bullets: parseList(e.target.value) })}
              />
              <button onClick={() => removeExp(i)} className="mt-2.5 flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-[oklch(0.78_0.18_22)]">
                <Trash className="size-3.5" /> Eliminar
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <SectionTitle n="04" action={<button onClick={addEducation} className={addBtn}><Plus weight="bold" className="size-3.5" /> Añadir</button>}>
          Educación
        </SectionTitle>
        <div className="space-y-3">
          {cv.education.map((ed, i) => (
            <div key={i} className="rounded-xl border border-border bg-background/40 p-4">
              <div className="mb-3 grid grid-cols-2 gap-2.5">
                <input className={input} placeholder="Título" value={ed.degree} onChange={(e) => updateEdu(i, { degree: e.target.value })} />
                <input className={input} placeholder="Institución" value={ed.institution} onChange={(e) => updateEdu(i, { institution: e.target.value })} />
                <input className={input} placeholder="Ubicación" value={ed.location} onChange={(e) => updateEdu(i, { location: e.target.value })} />
                <input className={input} placeholder="Año" value={ed.year} onChange={(e) => updateEdu(i, { year: e.target.value })} />
              </div>
              <label className={label}>Detalles (uno por línea)</label>
              <textarea
                className={`${input} h-20 resize-none leading-relaxed`}
                value={textareaList(ed.details)}
                onChange={(e) => updateEdu(i, { details: parseList(e.target.value) })}
              />
              <button onClick={() => removeEdu(i)} className="mt-2.5 flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-[oklch(0.78_0.18_22)]">
                <Trash className="size-3.5" /> Eliminar
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <SectionTitle n="05">Skills, certificaciones e idiomas</SectionTitle>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className={label}>Habilidades</label>
            <textarea className={`${input} h-40 resize-none`} value={textareaList(cv.skills)} onChange={(e) => updateCv("skills", parseList(e.target.value))} />
          </div>
          <div>
            <label className={label}>Certificaciones</label>
            <textarea className={`${input} h-40 resize-none`} value={textareaList(cv.certifications)} onChange={(e) => updateCv("certifications", parseList(e.target.value))} />
          </div>
          <div>
            <label className={label}>Idiomas</label>
            <textarea className={`${input} h-40 resize-none`} value={textareaList(cv.languages)} onChange={(e) => updateCv("languages", parseList(e.target.value))} />
          </div>
        </div>
      </section>
        </div>{/* fin space-y-5 */}
        </div>{/* fin panel editor */}

        {/* Panel preview */}
        <div
          className={`bg-zinc-950 lg:block lg:w-1/2 ${
            mobileView === "preview" ? "block w-full" : "hidden"
          }`}
        >
          <PDFPreview data={compiled} template={template} />
        </div>
      </div>{/* fin flex split */}
    </div>
  );
}
