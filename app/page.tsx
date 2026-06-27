"use client";

import { useState } from "react";
import { MagnifyingGlass, FileText, Scan } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { Analyzer } from "@/components/analyzer";
import { CVEditor } from "@/components/cv-editor";

type Tab = "analyze" | "generate";

export default function Home() {
  const [tab, setTab] = useState<Tab>("analyze");

  const tabs = [
    { id: "analyze" as Tab, label: "Analizar", icon: MagnifyingGlass },
    { id: "generate" as Tab, label: "Generar", icon: FileText },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-brand text-brand-foreground">
              <Scan weight="bold" className="size-[1.1rem]" />
            </span>
            <span className="font-display text-[0.95rem] font-semibold tracking-tight">
              ATS<span className="text-brand">.</span>scorer
            </span>
          </div>
          <nav className="flex items-center gap-1 rounded-full border border-border bg-card/60 p-1">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all duration-200 active:scale-95",
                  tab === id
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon weight={tab === id ? "fill" : "regular"} className="size-4" />
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {tab === "generate" ? (
        <CVEditor />
      ) : (
        <main className="mx-auto w-full max-w-3xl px-5 py-14 sm:px-6">
          {/* Hero con jerarquía fuerte y contraste de peso */}
          <div className="mb-12 max-w-2xl">
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.25em] text-brand">
              Applicant Tracking Systems
            </p>
            <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-foreground sm:text-5xl">
              El 75% de los CVs se descartan{" "}
              <span className="text-muted-foreground">antes de que un humano los lea.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground">
              Mide qué tan legible es tu currículum para los filtros automáticos, descubre las
              keywords que te faltan frente a una oferta y genera una versión que sí pasa.
            </p>
          </div>

          <Analyzer />

          <footer className="mt-20 border-t border-border pt-6 text-xs text-muted-foreground/60">
            Construido con Next.js · unpdf · OpenAI · @react-pdf/renderer
          </footer>
        </main>
      )}
    </>
  );
}
