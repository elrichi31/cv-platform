import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Home from '../app/page.tsx';
test('opens the code editor and retains access to the existing form and analyzer', () => {
  const html = renderToStaticMarkup(React.createElement(Home));
  assert.ok(html.includes('CV Platform'));
  assert.ok(html.includes('Editor de código'));
  assert.ok(html.includes('Editor por campos'));
  assert.ok(html.includes('Analizar CV'));
  assert.ok(html.includes('Código del CV'));
  assert.ok(html.includes('Sin guardado automático'));
});
