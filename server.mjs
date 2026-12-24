import http from 'node:http';
import { existsSync, mkdirSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { open } from './src/sqlite.mjs';
if (existsSync('.env')) process.loadEnvFile('.env');
if (!existsSync('dist/server/index.js')) await import('./build.mjs');
const {
  handler
} = await import('./dist/server/index.js');
mkdirSync('.data', {
  recursive: true
});
const DB = open('.data/brew.sqlite');
function vision(image) {
  return new Promise((resolve, reject) => {
    const child = execFile('swift', ['src/vision.swift'], {
      timeout: 26000
    }, (error, text) => error ? reject(error) : resolve(text));
    child.stdin.on('error', reject);
    child.stdin.end(Buffer.from(image.split(',')[1], 'base64'));
  });
}
const native = process.platform === 'darwin' && process.env.APPLE_VISION === '1' ? vision : null;
const host = process.env.HOST || '127.0.0.1',
  port = Number(process.env.PORT || 3000);
export async function serve(req, res) {
  try {
    let size = 0;
    const parts = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 12000000) {
        res.writeHead(413, {
          'Content-Type': 'application/json'
        });
        res.end(JSON.stringify({
          error: 'Слишком много фото для одной проверки'
        }));
        return;
      }
      parts.push(chunk);
    }
    const input = new Request('http://localhost' + req.url, {
      method: req.method,
      headers: req.headers,
      body: parts.length ? Buffer.concat(parts) : undefined
    });
    const result = await handler(input, {
      DB,
      OPENAI_API_KEY: process.env.OPENAI_API_KEY,
      OPENAI_MODEL: process.env.OPENAI_MODEL
    }, native);
    res.writeHead(result.status, Object.fromEntries(result.headers));
    res.end(Buffer.from(await result.arrayBuffer()));
  } catch {
    res.writeHead(400);
    res.end('Bad request');
  }
}
http.createServer(serve).listen(port, host, () => console.log('BrewCheck http://' + host + ':' + port));
