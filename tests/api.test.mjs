import { open } from '../src/sqlite.mjs';
import { api } from '../src/api.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
test('register, inspect, resolve, reopen, isolate photos, reject stale writes', async () => {
  const db = open(),
    send = (type, p = {}, token) => api(db, {}, {
      type,
      ...p
    }, token);
  const {
    token,
    state
  } = await send('register', {
    name: 'Арбат'
  });
  const other = await send('register', {
    name: 'ВДНХ'
  });
  const file = 'data:image/jpeg;base64,/9j/AAAA';
  const answers = state.templates[0].items.map((_, k) => ({
    ok: k !== 0,
    due: '2099-12-30',
    owner: 'Аня',
    file
  }));
  const {
    state: s
  } = await send('audit', {
    place: 'Арбат',
    id: 'open',
    answers,
    version: 0
  }, token);
  assert.equal(s.audits[0].score, 70);
  assert.equal(s.tasks.length, 1);
  const id = s.audits[0].rows[0].file;
  assert.equal((await send('photo', {
    id
  }, token)).image, file);
  assert.equal((await send('photo', {
    id
  }, other.token)).image, undefined);
  await assert.rejects(send('place', {
    version: 0,
    name: 'a'
  }, token));
  await send('close', {
    version: 1,
    id: s.tasks[0].id,
    after: file
  }, token);
  assert.ok((await send('load', {}, token)).state.tasks[0].after);
  assert.equal((await send('load', {}, other.token)).state.tasks.length, 0);
  db.close();
});
