import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
const path = new URL('../components/latex-editor.tsx', import.meta.url);
const { LatexEditor = () => null } = existsSync(path) ? await import(path) : {};

test('renders a labeled source editor, import, syntax help and PDF actions', () => {
  const html = renderToStaticMarkup(React.createElement(LatexEditor, { initialSource: String.raw`\name{Ana}` }));
  assert.ok(html.includes('Código del CV'));
  assert.ok(html.includes('textarea'));
  assert.ok(html.includes('Importar .tex'));
  assert.ok(html.includes('Exportar PDF'));
  assert.ok(html.includes('Guía de sintaxis'));
  assert.ok(html.includes('Ana'));
});

test('shows line errors and disables PDF export for invalid source', () => {
  const html = renderToStaticMarkup(React.createElement(LatexEditor, { initialSource: String.raw`\name{Ana}\input{secret}` }));
  assert.ok(html.includes('no está soportado'));
  assert.match(html, /<button[^>]*disabled=""[^>]*>[^]*?Exportar PDF/);
  assert.ok(html.includes('role="alert"'));
});

test('accepts native tex in the editor without simplified-parser errors', () => {
  const source = String.raw`\documentclass{article}\begin{document}Ana\end{document}`;
  const html = renderToStaticMarkup(React.createElement(LatexEditor, { initialSource: source }));
  assert.ok(html.includes('LaTeX real · Tectonic'));
  assert.ok(!html.includes('no está soportado'));
  assert.ok(html.includes('Compilar PDF'));
  assert.ok(html.includes('El diseño lo define tu archivo .tex'));
  const exportButton = html.match(/<button[^>]*>[^<]*(?:<[^]*?)?Exportar PDF<\/button>/g)?.find(s => s.includes('Exportar PDF'));
  assert.ok(exportButton && !exportButton.includes('disabled=""'));
});
