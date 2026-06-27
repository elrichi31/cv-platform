"use client";

import { useState } from "react";
import { UploadSimple, CircleNotch, Warning, FileArrowUp } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import type { ScoreResult } from "@/lib/types";
import { ScoreCard } from "./score-card";
import { RecommendationsList } from "./recommendations-list";

const MAX_BYTES = 4.5 * 1024 * 1024;

export function Analyzer() {
  const [fileName, setFileName] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [dragOver, setDragOver] = useState(false);

  async function handleFile(file: File) {
    setError("");
    setResult(null);
    if (file.size > MAX_BYTES) {
      setError("El archivo supera 4.5MB.");
      return;
    }
    setFileName(file.name);
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const parseRes = await fetch("/api/parse", { method: "POST", body: fd });
      const parseData = await parseRes.json();
      if (!parseRes.ok) throw new Error(parseData.error ?? "Error al leer el archivo.");

      const scoreRes = await fetch("/api/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: parseData.text,
          parseWarning: parseData.parseWarning,
          jobDescription: jobDescription.trim() || undefined,
        }),
      });
      const scoreData = await scoreRes.json();
      if (!scoreRes.ok) throw new Error(scoreData.error ?? "Error al puntuar.");
      setResult(scoreData);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Algo salió mal.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-[1fr_1.1fr]">
        {/* Dropzone */}
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files[0];
            if (f) handleFile(f);
          }}
          className={cn(
            "group relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-8 text-center transition-all duration-200",
            dragOver
              ? "border-brand bg-brand-dim"
              : "border-border bg-card/40 hover:border-brand/50 hover:bg-card/70"
          )}
        >
          <span className="grid size-12 place-items-center rounded-xl bg-brand-dim text-brand transition-transform duration-200 group-hover:scale-110">
            <FileArrowUp weight="bold" className="size-6" />
          </span>
          <div>
            <p className="font-medium text-foreground">Arrastra tu CV</p>
            <p className="mt-0.5 text-xs text-muted-foreground">PDF o DOCX · máx 4.5MB</p>
          </div>
          {fileName && (
            <span className="mt-1 max-w-full truncate rounded-md bg-muted px-2.5 py-1 font-mono text-xs text-muted-foreground">
              {fileName}
            </span>
          )}
          <input
            type="file"
            accept=".pdf,.docx"
            className="absolute inset-0 cursor-pointer opacity-0"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
        </label>

        {/* Job description */}
        <div className="flex flex-col">
          <label className="mb-1.5 flex items-center justify-between text-sm font-medium text-foreground">
            Descripción del puesto
            <span className="font-normal text-xs text-muted-foreground">opcional</span>
          </label>
          <textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Pega la oferta para detectar qué keywords te faltan…"
            className="min-h-[9rem] flex-1 resize-none rounded-2xl border border-input bg-card/40 p-3.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/70 transition-colors focus:border-ring focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20"
          />
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
          <CircleNotch className="size-4 animate-spin text-brand" />
          Analizando tu CV…
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-[oklch(0.78_0.18_22)]">
          <Warning weight="fill" className="size-4 shrink-0" />
          {error}
        </div>
      )}

      {!loading && !error && !result && (
        <div className="rounded-2xl border border-border bg-card/30 px-5 py-4 text-center text-sm text-muted-foreground/70">
          <UploadSimple className="mx-auto mb-1.5 size-5 opacity-50" />
          Sube tu CV para ver tu puntuación y recomendaciones.
        </div>
      )}

      {result && (
        <div className="space-y-5">
          <ScoreCard result={result} />

          {result.jobMatch && (
            <div className="animate-rise rounded-2xl border border-border bg-card p-6">
              <div className="mb-4 flex items-baseline justify-between">
                <h3 className="font-display font-semibold text-foreground">Match con el puesto</h3>
                <span className="font-display text-2xl font-bold text-brand">
                  {result.jobMatch.coverage}
                  <span className="text-sm text-muted-foreground">%</span>
                </span>
              </div>
              {result.jobMatch.missing.length > 0 && (
                <div className="mb-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[oklch(0.78_0.18_22)]">
                    Faltan
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.jobMatch.missing.map((k) => (
                      <span
                        key={k}
                        className="rounded-md border border-destructive/20 bg-destructive/10 px-2 py-0.5 font-mono text-xs text-[oklch(0.78_0.18_22)]"
                      >
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {result.jobMatch.matched.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[oklch(0.78_0.15_162)]">
                    Presentes
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.jobMatch.matched.map((k) => (
                      <span
                        key={k}
                        className="rounded-md border border-[oklch(0.74_0.16_162_/_25%)] bg-[oklch(0.74_0.16_162_/_10%)] px-2 py-0.5 font-mono text-xs text-[oklch(0.78_0.15_162)]"
                      >
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <RecommendationsList result={result} />
        </div>
      )}
    </div>
  );
}
