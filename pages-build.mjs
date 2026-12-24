import './build.mjs';
import { build } from 'esbuild';
import { mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const out = 'build/pages';
mkdirSync(out, { recursive:true });
copyFileSync('build/BrewCheck.html', out + '/index.html');
await build({
  entryPoints: ['src/pages.mjs'],
  bundle: true,
  minify: true,
  format: 'esm',
  loader: {'.html':'text'},
  outfile: out + '/_worker.js'
});
writeFileSync(out + '/_routes.json', JSON.stringify({version:1,include:['/api'],exclude:[]}));
writeFileSync(out + '/_headers', '/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  X-Robots-Tag: noindex, nofollow\n');
const files = ['index.html','_worker.js','_routes.json','_headers'];
const archive = execFileSync('zip', ['-q','-X','-', ...files], {cwd:out, maxBuffer:8*1024*1024});
writeFileSync('build/BrewCheck-pages.zip', archive);
