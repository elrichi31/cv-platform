/** Detecta documentos completos; ignora líneas de comentario de LaTeX. */
export function isLatexDocument(source: string): boolean {
  return source.split(/\r?\n/).some(line => !line.trimStart().startsWith("%") && /\\documentclass\s*(?:\[[^\]]*\]\s*)?\{/.test(line.split(/(?<!\\)%/)[0]));
}
