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

// Both requests must see exactly the same revision, independently of timing.
async function raceWrites(db, token, actions) {
  let release;
  const ready = new Promise(resolve => { release = resolve; });
  let arrivals = 0;
  const barrier = {
    prepare: db.prepare,
    async batch(statements) {
      if (++arrivals === actions.length) release();
      await ready;
      return db.batch(statements);
    }
  };
  const results = await Promise.allSettled(actions.map(body => api(barrier, {}, body, token)));
  const errors = results.filter(r => r.status === 'rejected');
  assert.equal(errors.length, 1);
  assert.match(errors[0].reason.message, /Данные изменились/);
  const loaded = await api(db, {}, { type:'load' }, token);
  return loaded.state;
}

test('racing audits and closures persist only photos referenced by the winner', async t => {
  const db = open();
  t.after(() => db.close());
  const {token,state} = await api(db, {}, {type:'register', name:'Бар'});
  const jpeg = n => 'data:image/jpeg;base64,/9j/AAA' + n;
  const count = () => db.prepare('SELECT count(*) AS n FROM photos').bind().first().n;
  const photo = async id => (await api(db, {}, {type:'photo',id}, token)).image;
  const saved = await raceWrites(db, token, [1,2].map(n => ({
    type:'audit',place:'Бар',id:'open',version:0,
    answers:state.templates[0].items.map((_,k)=>({
      ok:k!==0, owner:'Тест',due:'2099-12-30',file:k<2 ? jpeg(2*n+k) : '',note:String(n)
    }))
  })));
  assert.equal(saved.audits.length,1);
  assert.equal(saved.tasks.length,1);
  assert.equal(count(),2);
  const rows=saved.audits[0].rows;
  for (const k of [0,1]) assert.equal(await photo(rows[k].file), jpeg(2*Number(rows[k].note)+k));
  const closed = await raceWrites(db,token,[7,8].map(n=>({
    type:'close',id:saved.tasks[0].id,version:1,after:jpeg(n)
  })));
  assert.equal(count(),3);
  assert.ok([jpeg(7),jpeg(8)].includes(await photo(closed.tasks[0].after)));
  assert.equal(closed.version,2);
});

test('reject inconsistent expiry and store neither the audit nor the picture', async t => {
  const db = open();
  t.after(() => db.close());
  const {token,state} = await api(db, {}, {type:'register', name:'Бар'});
  const answers=state.templates[0].items.map(()=>({ok:true}));
  answers[0]={ok:true,expiresOn:'2000-01-01',file:'data:image/jpeg;base64,/9j/AAAA',note:'Пакет'};
  const body={type:'audit',place:'Бар',id:'open',version:0,answers};
  await assert.rejects(api(db, {}, body, token), /срок годности/);
  assert.equal(db.prepare('SELECT count(*) AS n FROM photos').bind().first().n,0);
  assert.equal((await api(db, {}, {type:'load'},token)).state.version,0);
  Object.assign(answers[0],{ok:false,owner:'Тест',due:'2099-12-30'});
  const {state:stored}=await api(db, {}, body,token);
  assert.equal(stored.audits[0].score,70);
  assert.equal(stored.audits[0].rows[0].expiresOn,'2000-01-01');
  assert.equal(stored.tasks[0].title,'Пакет');
  assert.equal(db.prepare('SELECT count(*) AS n FROM photos').bind().first().n,1);
});
