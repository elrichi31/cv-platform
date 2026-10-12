"use client";

import { useState } from "react";
import { Code2, FileText, ScanText, ChevronRight, Moon, PanelLeft } from "lucide-react";
import { Analyzer } from "@/components/analyzer";
import { CVEditor } from "@/components/cv-editor";
import { LatexEditor } from "@/components/latex-editor";
import { cn } from "@/lib/utils";

type Tab = "code" | "generate" | "analyze";
const tabs = [
  { id: "code" as Tab, label: "Editor de código", icon: Code2 },
  { id: "generate" as Tab, label: "Editor por campos", icon: FileText },
  { id: "analyze" as Tab, label: "Analizar CV", icon: ScanText },
];

export default function Home() {
  const [tab, setTab] = useState<Tab>("code");
  const [visited, setVisited] = useState<Tab[]>(["code"]);
  function navigate(id: Tab) { setTab(id); setVisited(v => v.includes(id) ? v : [...v, id]); }
  return <div className="app-shell">
    <aside className="app-sidebar" aria-label="Navegación principal">
      <div className="workspace-brand"><FileText className="size-5 text-primary" /><span>CV Platform</span></div>
      <nav className="workspace-nav">{tabs.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => navigate(id)} aria-current={tab === id ? "page" : undefined} className={cn("workspace-nav-item", tab === id && "is-active")}><Icon className="size-4" /><span>{label}</span></button>)}</nav>
      <div className="sidebar-document"><p className="mb-3 text-xs text-muted-foreground">Documento actual</p><div className="flex items-center gap-2 text-sm"><FileText className="size-4 text-muted-foreground" />Mi currículum</div></div>
      <div className="sidebar-footer"><span className="flex items-center gap-2 text-xs"><Moon className="size-3.5" />Modo oscuro</span><p className="mt-3 text-xs leading-relaxed text-muted-foreground">Sin guardado automático. Descarga el .tex para conservar tus cambios.</p></div>
    </aside>
    <div className="app-workspace">
      <header className="workspace-topbar"><div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground"><PanelLeft className="size-4 shrink-0" /><span className="hidden sm:inline">Mi currículum</span><ChevronRight className="hidden size-3 sm:block" /><span className="truncate text-foreground">{tabs.find(t => t.id === tab)?.label}</span></div><span className="shrink-0 text-xs text-muted-foreground">Edición local</span></header>
      <div hidden={tab !== "code"}><LatexEditor /></div>
      {visited.includes("generate") && <div hidden={tab !== "generate"}><CVEditor /></div>}
      {visited.includes("analyze") && <main hidden={tab !== "analyze"} className="mx-auto max-w-3xl px-5 py-8 sm:px-8 sm:py-12"><h1 className="text-2xl font-semibold tracking-tight">Analiza tu currículum</h1><p className="mb-8 mt-2 text-sm text-muted-foreground">Revisa su estructura, legibilidad y coincidencia con una oferta.</p><Analyzer /></main>}
    </div>
  </div>;
}
