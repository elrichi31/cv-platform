"use client";

import { Check } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { TEMPLATES, type TemplateId } from "@/lib/types";

// Config visual de cada mini-mockup (aproximación del layout real del PDF).
const PREVIEW: Record<
  TemplateId,
  { accent: string; align: "left" | "center"; section: "underline" | "bar" | "plain" | "filled"; serif?: boolean; dense?: boolean }
> = {
  classic: { accent: "#3f3f46", align: "left", section: "underline" },
  modern: { accent: "#0e7490", align: "left", section: "bar" },
  compact: { accent: "#374151", align: "left", section: "underline", dense: true },
  serif: { accent: "#3f3f46", align: "center", section: "underline", serif: true },
  navy: { accent: "#1e3a5f", align: "left", section: "filled" },
  minimal: { accent: "#1a1a1a", align: "left", section: "plain" },
};

// Mini representación del CV en blanco (no es el PDF real, solo una guía visual).
function Thumbnail({ id }: { id: TemplateId }) {
  const p = PREVIEW[id];
  const lines = p.dense ? 4 : 3;

  function SectionBlock() {
    return (
      <div className="space-y-[3px]">
        <div
          className={cn(
            "h-[3px] w-1/3",
            p.section === "bar" && "border-l-2 pl-1",
            p.section === "underline" && "border-b pb-[2px] w-2/5",
            p.section === "filled" && "w-2/5 rounded-sm"
          )}
          style={{
            background: p.section === "filled" ? p.accent : p.section === "bar" ? p.accent : "#52525b",
            borderColor: p.accent,
          }}
        />
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className="h-[2px] rounded-full bg-zinc-300"
            style={{ width: `${92 - i * 9}%` }}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="aspect-[1/1.3] w-full overflow-hidden rounded-md bg-white p-3 shadow-inner">
      {/* header */}
      <div className={cn("mb-2", p.align === "center" && "flex flex-col items-center")}>
        <div
          className={cn("h-[6px] rounded-sm", p.serif && "italic")}
          style={{ width: p.align === "center" ? "55%" : "70%", background: p.accent }}
        />
        <div
          className="mt-[3px] h-[2px] rounded-full bg-zinc-400"
          style={{ width: p.align === "center" ? "35%" : "45%" }}
        />
        <div
          className="mt-[3px] h-[2px] rounded-full bg-zinc-300"
          style={{ width: p.align === "center" ? "60%" : "85%" }}
        />
        {p.align === "center" && <div className="mt-2 h-[1px] w-4/5 bg-zinc-300" />}
      </div>
      <div className={cn(p.dense ? "space-y-2" : "space-y-3")}>
        <SectionBlock />
        <SectionBlock />
        {!p.dense && <SectionBlock />}
      </div>
    </div>
  );
}

export function TemplateGallery({
  value,
  onChange,
}: {
  value: TemplateId;
  onChange: (id: TemplateId) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {TEMPLATES.map((tpl) => {
        const selected = tpl.id === value;
        return (
          <button
            key={tpl.id}
            onClick={() => onChange(tpl.id)}
            title={tpl.description}
            className={cn(
              "group relative rounded-xl border p-2 text-left transition-all duration-200 active:scale-[0.98]",
              selected
                ? "border-brand bg-brand-dim ring-2 ring-brand/30"
                : "border-border bg-background/40 hover:border-brand/40 hover:bg-card"
            )}
          >
            {selected && (
              <span className="absolute right-2.5 top-2.5 z-10 grid size-5 place-items-center rounded-full bg-brand text-brand-foreground">
                <Check weight="bold" className="size-3" />
              </span>
            )}
            <Thumbnail id={tpl.id} />
            <div className="mt-2 px-0.5">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-medium text-foreground">{tpl.name}</span>
                {tpl.accent && (
                  <span className="rounded bg-brand-dim px-1 py-px font-mono text-[0.6rem] text-brand">
                    color
                  </span>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
