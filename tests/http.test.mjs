import test from 'node:test';
import assert from 'node:assert/strict';
import { open } from '../src/sqlite.mjs';
import { existsSync } from 'node:fs';
test('worker routes real requests with SQLite', {
  skip: !existsSync('dist/server/index.js')
}, async () => {
  const {
    handler
  } = await import('../dist/server/index.js');
  const DB = open();
  const get = path => handler(new Request('https://brew.local' + path), {
    DB
  });
  const post = (body, code = '') => handler(new Request('https://brew.local/api', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + code
    },
    body: JSON.stringify(body)
  }), {
    DB
  }).then(r => r.json());
  assert.match(await (await get('/')).text(), /<title>BrewCheck/);
  assert.equal((await get('/api')).status, 404);
  const r = await post({
    type: 'register',
    name: 'Кафе'
  });
  assert.ok(r.token);
  assert.ok((await post({
    type: 'load'
  })).error);
  assert.ok((await post({
    type: 'lead',
    contact: 'example@example.org'
  })).saved);
  const t = await post({
    type: 'suggest',
    prompt: 'Чистота и витрина'
  }, r.token);
  assert.equal(t.template.items.length, 5);
  const s = await post({
    type: 'template',
    value: t.template,
    version: 0
  }, r.token);
  assert.equal(s.state.templates.length, 2);
  DB.close();
});
