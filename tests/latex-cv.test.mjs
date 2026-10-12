import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
const modulePath = new URL('../lib/latex-cv.ts', import.meta.url);
const { parseLatexCV = () => ({ data: {}, errors: [] }) } = existsSync(modulePath) ? await import(modulePath) : {};

test('converts a simple document into CV data for the existing PDF renderer', () => {
  const result = parseLatexCV(String.raw`% Ejemplo
\name{Ana Pérez}
\title{Desarrolladora}
\email{ana@example.com}
\section{Perfil}
Construyo aplicaciones accesibles.
\section{Experiencia}
\experience{Ingeniera}{Acme}{Quito}{2022}{Presente}
\item{Reduje la latencia un 30\%.}
\section{Educación}
\education{Ingeniería}{Universidad}{Quito}{2021}
\item{Graduada con honores.}
\skills{TypeScript, React}
\language{Español — nativo}`);
  assert.equal(result.data.fullName, 'Ana Pérez');
  assert.equal(result.data.summary, 'Construyo aplicaciones accesibles.');
  assert.deepEqual(result.data.experience[0].bullets, ['Reduje la latencia un 30%.']);
  assert.equal(result.data.education[0].details[0], 'Graduada con honores.');
  assert.deepEqual(result.data.skills, ['TypeScript', 'React']);
  assert.deepEqual(result.errors, []);
});

test('accepts nested inline emphasis and links as readable PDF text', () => {
  const result = parseLatexCV(String.raw`\name{Ana}
\summary{Diseño \textbf{productos \emph{accesibles}}.
Portafolio: \href{https://example.com}{Mi trabajo}.}`);
  assert.deepEqual(result.errors, []);
  assert.equal(result.data.summary, 'Diseño productos accesibles. Portafolio: Mi trabajo (https://example.com).');
});

test('rejects unsupported inline commands instead of printing raw TeX', () => {
  const result = parseLatexCV(String.raw`\name{Ana}
\summary{Texto \input{secret}}`);
  assert.ok(result.errors.some(e => e.line === 2 && e.message.includes('input')));
});

test('rejects commands inherited from Object.prototype', () => {
  for (const command of ['constructor', 'toString', 'valueOf']) {
    const result = parseLatexCV(`\\name{Ana}\n\\${command}{x}`);
    assert.ok(result.errors.some(e => e.message.includes(command)), command);
  }
});

test('reports unbalanced braces, missing names and misplaced bullets', () => {
  assert.ok(parseLatexCV(String.raw`\name{Ana`).errors.some(e => e.message.includes('llave')));
  assert.ok(parseLatexCV('').errors.some(e => e.message.includes('name')));
  assert.ok(parseLatexCV(String.raw`\name{Ana}\item{Huérfano}`).errors.some(e => e.message.includes('item')));
  assert.ok(parseLatexCV(String.raw`\name{Ana}\section{Inventada}`).errors.some(e => e.message.includes('Sección')));
});

test('supports escaped braces, comments and balanced list environments', () => {
  const result = parseLatexCV(String.raw`\begin{document}
\name{Ana} % comentario
\summary{Trabajo con \{objetos\} y C\# al 100\%.}
\section{Idiomas}\begin{itemize}\item{Español}\end{itemize}
\end{document}`);
  assert.deepEqual(result.errors, []);
  assert.equal(result.data.summary, 'Trabajo con {objetos} y C# al 100%.');
  assert.deepEqual(result.data.languages, ['Español']);
  assert.ok(parseLatexCV(String.raw`\name{Ana}\begin{itemize}`).errors.length);
});

test('bounds oversized documents and deeply nested inline formatting', () => {
  assert.ok(parseLatexCV('x'.repeat(50_001)).errors.some(e => e.message.includes('50.000')));
  const source = String.raw`\name{Ana}\summary{` + String.raw`\textbf{`.repeat(24) + 'texto' + '}'.repeat(25);
  assert.ok(parseLatexCV(source).errors.some(e => e.message.includes('niveles')));
});
