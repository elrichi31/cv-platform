import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { extractText, getDocumentProxy } from 'unpdf';
const path = new URL('../app/api/latex-pdf/route.tsx', import.meta.url);
const { POST = async () => new Response(null, { status: 404 }) } = existsSync(path) ? await import(path) : {};
const request = body => new Request('http://localhost/api/latex-pdf', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });

test('exports source as a real PDF with selectable CV text', async () => {
  const response = await POST(request({ source: String.raw`\name{Ana Pérez}\title{Ingeniera}\summary{Construyo productos accesibles.}\skills{React, TypeScript}`, template: 'serif' }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/pdf');
  const bytes = new Uint8Array(await response.arrayBuffer());
  assert.equal(Buffer.from(bytes.subarray(0, 5)).toString(), '%PDF-');
  const doc = await getDocumentProxy(bytes);
  const { text } = await extractText(doc, { mergePages: true });
  assert.ok(text.includes('Ana Pérez'));
  assert.ok(text.includes('Construyo productos accesibles.'));
  await doc.destroy();
});

test('rejects malformed requests and invalid source before rendering', async () => {
  for (const [body, status] of [[{}, 400], [{ source: 42 }, 400], [{ source: String.raw`\name{Ana}\input{secret}` }, 400], [{ source: 'x'.repeat(50_001) }, 413], [{ source: String.raw`\name{Ana}`, template: 'bad' }, 400]]) {
    assert.equal((await POST(request(body))).status, status);
  }
  assert.equal((await POST(new Request('http://localhost', { method: 'POST', body: '{' }))).status, 400);
});

test('bounds the request body before parsing oversized JSON', async () => {
  const req = request({ source: String.raw`\name{Ana}` });
  req.headers.set('content-length', '900000');
  assert.equal((await POST(req)).status, 413);
});

test('paginates long sections without placing CV text outside the page', async () => {
  const source = String.raw`\name{Ana}\experience{Ingeniera}{Acme}{Quito}{2020}{Presente}` + Array.from({ length: 120 }, (_, i) => `\\item{Logro ${i}: construí herramientas accesibles para equipos.}`).join('\n');
  const response = await POST(request({ source }));
  assert.equal(response.status, 200);
  const doc = await getDocumentProxy(new Uint8Array(await response.arrayBuffer()));
  assert.ok(doc.numPages >= 3, `Expected pagination, got ${doc.numPages} pages`);
  const { text } = await extractText(doc, { mergePages: true });
  assert.ok(text.includes('Logro 119'));
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    assert.ok(content.items.filter(item => item.str?.trim()).every(item => item.transform[5] > 15), 'Text must stay inside page bounds');
  }
  await doc.destroy();
});

test('accepts full profile URLs without duplicating their hostnames', async () => {
  const response = await POST(request({ source: String.raw`\name{Ana}\linkedin{https://linkedin.com/in/ana}\github{github.com/ana}` }));
  const doc = await getDocumentProxy(new Uint8Array(await response.arrayBuffer()));
  const { text } = await extractText(doc, { mergePages: true });
  assert.ok(!text.includes('linkedin.com/in/https'));
  assert.ok(!text.includes('github.com/github.com'));
  assert.ok(text.includes('https://linkedin.com/in/ana'));
  await doc.destroy();
});
