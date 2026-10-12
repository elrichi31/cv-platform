import type { CVData } from "./types";

export const MAX_SOURCE_LENGTH = 50_000;
export interface LatexIssue { line: number; message: string }
export interface LatexResult { data: CVData; errors: LatexIssue[] }

const fields: Record<string, keyof Pick<CVData, "fullName" | "title" | "email" | "phone" | "location" | "linkedin" | "github" | "summary">> = {
  name: "fullName", title: "title", email: "email", phone: "phone", location: "location", linkedin: "linkedin", github: "github", summary: "summary",
};
const arity: Record<string, number> = { ...Object.fromEntries(Object.keys(fields).map(k => [k, 1])), section: 1, experience: 5, education: 4, item: 1, skills: 1, certification: 1, language: 1, begin: 1, end: 1 };

/** This is a bounded text parser, never a TeX compiler or command executor. */
export function parseLatexCV(source: string): LatexResult {
  const data: CVData = { fullName: "", title: "", email: "", phone: "", location: "", linkedin: "", github: "", summary: "", experience: [], education: [], skills: [], certifications: [], languages: [] };
  const errors: LatexIssue[] = [];
  let pos = 0;
  let section = "";
  let target: string[] | null = null;
  const environments: string[] = [];
  const lineAt = (at: number) => source.slice(0, at).split("\n").length;
  const issue = (message: string, at = pos) => errors.push({ line: lineAt(at), message });
  if (source.length > MAX_SOURCE_LENGTH) return { data, errors: [{ line: 1, message: "El documento supera los 50.000 caracteres." }] };
  function skip() {
    while (pos < source.length) {
      if (/\s/.test(source[pos])) pos++;
      else if (source[pos] === "%") { while (pos < source.length && source[pos] !== "\n") pos++; }
      else break;
    }
  }
  function group(): string | null {
    skip();
    if (source[pos] !== "{") { issue("Falta un argumento entre llaves {…}."); return null; }
    const start = pos++;
    let depth = 1;
    let value = "";
    while (pos < source.length) {
      const c = source[pos++];
      if (c === "\\" && /[{}%_&#$\\]/.test(source[pos] ?? "")) { value += c + source[pos++]; continue; }
      if (c === "%") { while (pos < source.length && source[pos] !== "\n") pos++; value += " "; continue; }
      if (c === "{") depth++;
      if (c === "}" && --depth === 0) return value;
      if (c !== "}") { if (c !== "{") value += c; else value += c; }
      else value += c;
    }
    issue("Hay una llave sin cerrar.", start);
    return null;
  }
  function text(value: string, at = pos, depth = 0): string {
    if (depth > 20) { issue("Demasiados niveles de formato anidado.", at); return ""; }
    let output = "";
    let index = 0;
    function argument(): string {
      while (/\s/.test(value[index] ?? "") && index < value.length) index++;
      if (value[index] !== "{") { issue("El formato necesita un argumento entre llaves.", at); return ""; }
      const begin = ++index;
      let nesting = 1;
      while (index < value.length) {
        if (value[index] === "\\" && /[{}%_&#$\\]/.test(value[index + 1] ?? "")) { index += 2; continue; }
        if (value[index] === "{") nesting++;
        if (value[index] === "}" && --nesting === 0) {
          const result = value.slice(begin, index++);
          return text(result, at, depth + 1);
        }
        index++;
      }
      issue("Hay una llave de formato sin cerrar.", at);
      return "";
    }
    while (index < value.length) {
      if (value[index] !== "\\") { output += value[index++]; continue; }
      index++;
      if (/[{}%_&#$\\]/.test(value[index] ?? "")) { output += value[index++]; continue; }
      const command = /^[a-zA-Z]+/.exec(value.slice(index))?.[0] ?? "";
      index += command.length;
      if (["textbf", "textit", "emph", "url"].includes(command)) output += argument();
      else if (command === "href") { const url = argument(); const label = argument(); output += `${label} (${url})`; }
      else { issue(`El comando \\${command || "?"} no está soportado dentro del texto.`, at); break; }
    }
    return output.replace(/\s+/g, " ").trim();
  }
  while (pos < source.length && errors.length < 20) {
    skip();
    if (pos >= source.length) break;
    const start = pos;
    if (source[pos] !== "\\") {
      while (pos < source.length && source[pos] !== "\\" && source[pos] !== "%") pos++;
      const paragraph = text(source.slice(start, pos));
      if (paragraph) {
        if (section === "perfil" || section === "resumen") data.summary = [data.summary, paragraph].filter(Boolean).join(" ");
        else issue("Usa un comando para este texto, o escríbelo bajo \\section{Perfil}.", start);
      }
      continue;
    }
    pos++;
    const match = /^[a-zA-Z]+/.exec(source.slice(pos));
    if (!match) { issue("Se esperaba un comando después de \\\\.", start); pos++; continue; }
    const command = match[0]; pos += command.length;
    if (!Object.hasOwn(arity, command)) { issue(`El comando \\${command} no está soportado.`, start); break; }
    const args: string[] = [];
    for (let i = 0; i < arity[command]; i++) {
      const value = group();
      if (value === null) break;
      args.push(text(value, start));
    }
    if (args.length !== arity[command]) break;
    if (command in fields) data[fields[command]] = args[0];
    else if (command === "section") {
      section = args[0].normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); target = null;
      if (!["perfil", "resumen", "experiencia", "educacion", "habilidades", "certificaciones", "idiomas"].includes(section)) issue("Sección no soportada: usa Perfil, Experiencia, Educación, Habilidades, Certificaciones o Idiomas.", start);
    } else if (command === "experience") {
      const [role, company, location, startDate, endDate] = args;
      const entry = { role, company, location, startDate, endDate, bullets: [] as string[] };
      data.experience.push(entry); target = entry.bullets;
    } else if (command === "education") {
      const [degree, institution, location, year] = args;
      const entry = { degree, institution, location, year, details: [] as string[] };
      data.education.push(entry); target = entry.details;
    } else if (command === "item") {
      const list = target ?? ({ habilidades: data.skills, certificaciones: data.certifications, idiomas: data.languages }[section]);
      if (!list) issue("\\item necesita una experiencia, educación o sección de lista.", start);
      else if (args[0]) list.push(args[0]);
    } else if (command === "skills") data.skills.push(...args[0].split(",").map(v => v.trim()).filter(Boolean));
    else if (command === "certification") data.certifications.push(args[0]);
    else if (command === "language") data.languages.push(args[0]);
    else if (command === "begin") {
      if (!["document", "itemize"].includes(args[0])) issue("Solo se soportan los entornos document e itemize.", start);
      else environments.push(args[0]);
    } else if (command === "end" && environments.pop() !== args[0]) issue("El cierre del entorno no coincide.", start);
  }
  if (environments.length) issue("Falta cerrar un entorno con \\end{…}.");
  if (!data.fullName) errors.push({ line: 1, message: "Añade \\name{Tu nombre} para exportar el CV." });
  return { data, errors };
}
