import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { initial } from '../src/catalog.mjs';
import { mkdirSync } from 'node:fs';
test('server-render all main React screens using actual seed data', async () => {
  mkdirSync('build', {
    recursive: true
  });
  await build({
    entryPoints: ['src/ui.jsx'],
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    jsx: 'automatic',
    outfile: 'build/screens.mjs'
  });
  const ui = await import('../build/screens.mjs');
  const s = initial('Кофейни', true);
  const props = {
    s,
    id: s.audits[0].id,
    t: s.tasks[0],
    initial: s.templates[0],
    token: 'demo'
  };
  for (const [name, text] of Object.entries({
    App: 'Открыть демо',
    Summary: 'Покровка',
    Inspection: 'Молоко и сливки',
    Report: 'Печать / PDF',
    Editor: 'Баллы',
    Task: 'Закрыть задачу',
    Account: 'Сретенка',
    History: 'История проверок'
  })) {
    assert.ok(renderToStaticMarkup(createElement(ui[name], props)).includes(text), name);
  }
});
