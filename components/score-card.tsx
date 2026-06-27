import type { ScoreResult } from "@/lib/types";

// Acentos por rango, en oklch coherente con la paleta.
function tierFor(score: number) {
  if (score >= 80)
    return { c: "oklch(0.74 0.16 162)", label: "Excelente", desc: "Tu CV pasa filtros ATS sin problemas." };
  if (score >= 60)
    return { c: "oklch(0.8 0.15 85)", label: "Mejorable", desc: "Pasa, pero hay puntos que reforzar." };
  return { c: "oklch(0.66 0.2 22)", label: "Necesita trabajo", desc: "Riesgo de ser descartado por un ATS." };
}

const CATEGORY_LABELS: Record<string, string> = {
  structure: "Estructura",
  contact: "Contacto",
  formatting: "Formato ATS",
  length: "Longitud",
  actionVerbs: "Verbos de acción",
  metrics: "Métricas",
  keywords: "Keywords técnicas",
};

const CATEGORY_MAX: Record<string, number> = {
  structure: 22, contact: 12, formatting: 20, length: 12,
  actionVerbs: 12, metrics: 10, keywords: 12,
};

function barColor(pct: number) {
  if (pct >= 70) return "oklch(0.74 0.16 162)";
  if (pct >= 40) return "oklch(0.8 0.15 85)";
  return "oklch(0.66 0.2 22)";
}

export function ScoreCard({ result }: { result: ScoreResult }) {
  const t = tierFor(result.finalScore);
  const deg = (result.finalScore / 100) * 360;

  return (
    <div className="animate-rise overflow-hidden rounded-2xl border border-border bg-card">
      {/* Hero: anillo animado + número display gigante */}
      <div className="flex flex-col items-center gap-8 p-8 sm:flex-row sm:p-10">
        <div
          className="ring-animate relative grid size-44 shrink-0 place-items-center rounded-full"
          style={{
            background: `conic-gradient(${t.c} var(--ring-deg, ${deg}deg), oklch(1 0 0 / 6%) 0deg)`,
            // sombra tintada del color del tier (skill: colored shadows)
            boxShadow: `0 0 60px -12px ${t.c}`,
            // @ts-expect-error custom property para la animación
            "--ring-deg": `${deg}deg`,
          }}
        >
          <div className="grid size-[9.5rem] place-items-center rounded-full bg-card">
            <div className="text-center">
              <span
                className="font-display text-7xl font-bold leading-none tracking-tight"
                style={{ color: t.c }}
              >
                {result.finalScore}
              </span>
              <span className="mt-1 block text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
                / 100
              </span>
            </div>
          </div>
        </div>

        <div className="text-center sm:text-left">
          <span
            className="inline-block rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider"
            style={{ background: `${t.c.replace(")", " / 14%)")}`, color: t.c }}
          >
            {t.label}
          </span>
          <h2 className="font-display mt-3 text-2xl font-semibold text-foreground">
            Puntuación ATS
          </h2>
          <p className="mt-1 max-w-xs text-sm text-muted-foreground">{t.desc}</p>
          <p className="mt-3 text-xs text-muted-foreground/70">
            {result.aiAvailable
              ? "Híbrido · reglas locales 60% + IA 40%"
              : "Reglas locales · configura OPENAI_API_KEY para IA"}
          </p>
        </div>
      </div>

      {/* Desglose */}
      <div className="border-t border-border bg-background/40 p-6 sm:px-10">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Desglose
        </p>
        <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {Object.entries(result.rules.breakdown).map(([key, val]) => {
            const max = CATEGORY_MAX[key] ?? 100;
            const pct = Math.round((val / max) * 100);
            return (
              <div key={key} className="flex items-center gap-3 text-sm">
                <span className="w-28 shrink-0 text-muted-foreground">
                  {CATEGORY_LABELS[key] ?? key}
                </span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full transition-[width] duration-700 ease-out"
                    style={{ width: `${pct}%`, background: barColor(pct) }}
                  />
                </div>
                <span className="w-9 text-right font-mono text-xs text-muted-foreground">
                  {pct}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
