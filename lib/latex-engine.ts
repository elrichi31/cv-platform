import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const execute = promisify(execFile);
export class LatexCompileError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function compileLatex(source: string): Promise<Buffer> {
  const directory = await mkdtemp(join(tmpdir(), "cv-latex-"));
  try {
    await writeFile(join(directory, "document.tex"), source, "utf8");
    try {
      await execute(process.env.TECTONIC_PATH || "tectonic", [
        "--untrusted", "--keep-logs", "--color", "never", "--outdir", directory, "document.tex",
      ], {
        cwd: directory, timeout: 90_000, maxBuffer: 2 * 1024 * 1024,
        env: { NODE_ENV: process.env.NODE_ENV, ...Object.fromEntries(Object.entries(process.env).filter(([key]) =>
          ["PATH", "HOME", "XDG_CACHE_HOME", "TMPDIR", "FONTCONFIG_PATH", "LANG", "SSL_CERT_FILE", "SSL_CERT_DIR"].includes(key))) },
      });
    } catch (error) {
      const failure = error as Error & { code?: string; killed?: boolean; stderr?: string };
      if (failure.code === "ENOENT") throw new LatexCompileError("El motor Tectonic no está instalado. Usa la imagen Docker o configura TECTONIC_PATH.", 503);
      if (failure.killed) throw new LatexCompileError("La compilación superó los 90 segundos. Vuelve a intentarlo o simplifica el documento.", 504);
      const detail = (failure.stderr || "").split("\n").filter(line => /^(error:|.*document\.tex:\d+:)/.test(line)).slice(0, 6).join("\n").replaceAll(directory, "");
      throw new LatexCompileError(`No se pudo compilar el documento LaTeX.${detail ? `\n${detail.slice(0, 1500)}` : " Revisa la sintaxis, los paquetes y los archivos requeridos."}`, 422);
    }
    const pdf = await readFile(join(directory, "document.pdf"));
    if (pdf.subarray(0, 5).toString() !== "%PDF-") throw new LatexCompileError("El motor no generó un PDF válido.", 500);
    return pdf;
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
