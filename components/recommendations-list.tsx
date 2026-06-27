import { CheckCircle, Lightbulb, ListChecks } from "@phosphor-icons/react";
import type { ScoreResult } from "@/lib/types";

const IMPACT_STYLE: Record<string, { dot: string; label: string; labelColor: string }> = {
  high: { dot: "oklch(0.66 0.2 22)", label: "Alto", labelColor: "text-[oklch(0.78_0.18_22)]" },
  medium: { dot: "oklch(0.8 0.15 85)", label: "Medio", labelColor: "text-[oklch(0.84_0.14_85)]" },
  low: { dot: "oklch(0.66 0.012 265)", label: "Bajo", labelColor: "text-muted-foreground" },
};

export function RecommendationsList({ result }: { result: ScoreResult }) {
  const aiRecs = result.ai?.recommendations ?? [];
  const ruleNotes = result.rules.notes;

  return (
    <div className="animate-rise space-y-5">
      {result.ai?.strengths?.length ? (
        <div className="rounded-2xl border border-[oklch(0.74_0.16_162_/_22%)] bg-[oklch(0.74_0.16_162_/_7%)] p-6">
          <h3 className="mb-3 flex items-center gap-2 font-display font-semibold text-[oklch(0.8_0.15_162)]">
            <CheckCircle weight="fill" className="size-[1.1rem]" /> Fortalezas
          </h3>
          <ul className="space-y-1.5 text-sm text-foreground/90">
            {result.ai.strengths.map((s, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[oklch(0.8_0.15_162)]" />
                {s}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {aiRecs.length ? (
        <div className="rounded-2xl border border-border bg-card p-6">
          <h3 className="mb-4 flex items-center gap-2 font-display font-semibold text-foreground">
            <Lightbulb weight="fill" className="size-[1.1rem] text-brand" /> Recomendaciones
          </h3>
          <ul className="space-y-4">
            {aiRecs.map((r, i) => {
              const style = IMPACT_STYLE[r.impact] ?? IMPACT_STYLE.medium;
              return (
                <li key={i} className="flex gap-3.5">
                  <span
                    className="mt-1.5 size-2 shrink-0 rounded-full"
                    style={{ background: style.dot, boxShadow: `0 0 8px ${style.dot}` }}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-medium text-foreground">{r.issue}</span>
                      <span className={`text-[0.7rem] font-semibold uppercase tracking-wider ${style.labelColor}`}>
                        {style.label}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{r.fix}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {ruleNotes.length ? (
        <div className="rounded-2xl border border-border bg-card/50 p-6">
          <h3 className="mb-3 flex items-center gap-2 font-display font-semibold text-muted-foreground">
            <ListChecks weight="bold" className="size-[1.1rem]" /> Chequeos automáticos
          </h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {ruleNotes.map((n, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-muted-foreground/40" />
                {n}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
