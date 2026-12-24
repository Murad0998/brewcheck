import { build } from 'esbuild';
import { mkdirSync, writeFileSync, readFileSync, copyFileSync } from 'node:fs';
for (const dir of ['build', 'dist/server', 'dist/.openai']) mkdirSync(dir, {
  recursive: true
});
const client = await build({
  entryPoints: ['src/ui.jsx'],
  bundle: true,
  minify: true,
  write: false,
  jsx: 'automatic',
  define: {
    'process.env.NODE_ENV': '"production"'
  }
});
const html = '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#145943"><title>BrewCheck · Проверки кофеен</title><style>' + readFileSync('src/style.css', 'utf8') + '</style></head><body><div id="root"></div><script>' + client.outputFiles[0].text.replaceAll(/<\/script/gi, '<\\/script') + '</script></body></html>';
writeFileSync('build/BrewCheck.html', html);
await build({
  entryPoints: ['src/worker.mjs'],
  bundle: true,
  format: 'esm',
  loader: {
    '.html': 'text'
  },
  outfile: 'dist/server/index.js'
});
copyFileSync('.openai/hosting.json', 'dist/.openai/hosting.json');
