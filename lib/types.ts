// Tipos compartidos de toda la app.

export type Impact = "high" | "medium" | "low";

export interface Recommendation {
  issue: string; // Qué está mal
  fix: string; // Cómo arreglarlo
  impact: Impact;
}

/** Desglose del score de reglas locales, cada categoría sobre su máximo. */
export interface RulesBreakdown {
  structure: number; // secciones reconocibles
  contact: number; // email + teléfono detectables
  formatting: number; // texto limpio y lineal (ATS-safe)
  length: number; // cantidad de palabras razonable
  actionVerbs: number; // bullets con verbos de acción
  metrics: number; // bullets con números/%
  keywords: number; // densidad de skills técnicas
}

export interface RulesResult {
  score: number; // 0-100, ponderado de las categorías
  breakdown: RulesBreakdown;
  notes: string[]; // observaciones determinísticas
  /** true cuando el texto extraído viene vacío/corrupto (señal de PDF imagen/columnas). */
  parseWarning: boolean;
}

export interface JobMatch {
  matched: string[]; // keywords del puesto presentes en el CV
  missing: string[]; // keywords del puesto ausentes
  coverage: number; // 0-100, % de keywords cubiertas
}

/** Respuesta de la capa de IA (OpenAI), parseada de JSON. */
export interface AIResult {
  aiScore: number; // 0-100
  strengths: string[];
  recommendations: Recommendation[];
  missingKeywords: string[]; // solo si hubo job description
}

/** Resultado final combinado que consume la UI. */
export interface ScoreResult {
  finalScore: number; // mezcla reglas (60%) + IA (40%)
  rules: RulesResult;
  ai: AIResult | null; // null si no hay OPENAI_API_KEY (degradación elegante)
  jobMatch: JobMatch | null; // null si no se pegó job description
  aiAvailable: boolean;
}

// ---- Editor / generador de CV ----

export interface CVExperience {
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string; // "Presente" permitido
  bullets: string[];
}

export interface CVEducation {
  degree: string;
  institution: string;
  location: string;
  year: string;
  details: string[];
}

export interface CVData {
  fullName: string;
  title: string; // ej. "Desarrollador Full Stack"
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  summary: string;
  experience: CVExperience[];
  education: CVEducation[];
  skills: string[]; // lista plana, se renderiza separada por comas
  certifications: string[];
  languages: string[];
}

// ---- Templates del generador de PDF ----

export type TemplateId = "classic" | "modern" | "compact" | "serif" | "navy" | "minimal";

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  description: string;
  accent: boolean; // lleva acento de color (sigue siendo ATS-safe)
}

export const TEMPLATES: TemplateMeta[] = [
  {
    id: "classic",
    name: "Clásico",
    description: "Sobrio y limpio. Sin color. Ideal para banca, finanzas y consultoría.",
    accent: false,
  },
  {
    id: "modern",
    name: "Moderno",
    description: "Acento teal. Barras de sección. Perfecto para startups y tech.",
    accent: true,
  },
  {
    id: "compact",
    name: "Compacto",
    description: "Texto más denso. Para candidatos senior con mucha experiencia.",
    accent: false,
  },
  {
    id: "serif",
    name: "Editorial",
    description: "Tipografía serif y header centrado. Look académico y formal.",
    accent: false,
  },
  {
    id: "navy",
    name: "Ejecutivo",
    description: "Bands de color navy en secciones. Estilo corporativo y bancario.",
    accent: true,
  },
  {
    id: "minimal",
    name: "Minimalista",
    description: "Sin líneas. Solo espacio en blanco. El más moderno y limpio.",
    accent: false,
  },
];

export const DEFAULT_TEMPLATE: TemplateId = "classic";
