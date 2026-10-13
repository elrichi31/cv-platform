import test from 'node:test';
import assert from 'node:assert/strict';
import { extractText, getDocumentProxy } from 'unpdf';
import { POST } from '../app/api/latex-pdf/route.tsx';

const source = String.raw`\documentclass{article}
\usepackage[margin=2cm]{geometry}
\usepackage{hyperref}
\begin{document}
\section*{Ana Pérez}
Desarrolladora de productos web. \textbf{Experiencia real.}
\href{https://example.com}{Portafolio}
\end{document}`;
const request = value => new Request('http://localhost/api/latex-pdf', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ source: value }),
});

test('compiles a complete tex document with packages into a readable PDF', async () => {
  const response = await POST(request(source));
  assert.equal(response.status, 200, await response.clone().text());
  assert.equal(response.headers.get('content-type'), 'application/pdf');
  const bytes = new Uint8Array(await response.arrayBuffer());
  assert.equal(Buffer.from(bytes.subarray(0, 5)).toString(), '%PDF-');
  const doc = await getDocumentProxy(bytes);
  const { text } = await extractText(doc, { mergePages: true });
  assert.ok(text.includes('Ana Pérez'));
  assert.ok(text.includes('Experiencia real.'));
  await doc.destroy();
});

test('reports compilation errors without returning a broken PDF', async () => {
  const response = await POST(request(source.replace('Desarrolladora', String.raw`\comandoInexistente Desarrolladora`)));
  assert.equal(response.status, 422);
  const body = await response.json();
  assert.match(body.error, /compilar/);
  assert.match(body.error, /Undefined control sequence/);
});

test('explains when the engine is missing', async () => {
  const previous = process.env.TECTONIC_PATH;
  process.env.TECTONIC_PATH = '/nonexistent/tectonic';
  try {
    const response = await POST(request(source));
    assert.equal(response.status, 503);
    assert.match((await response.json()).error, /Tectonic no está instalado/);
  } finally {
    if (previous === undefined) delete process.env.TECTONIC_PATH;
    else process.env.TECTONIC_PATH = previous;
  }
});

