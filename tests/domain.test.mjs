import test from 'node:test';
import assert from 'node:assert/strict';
import { inspect, score, closeTask, status, parseDate, expiry } from '../src/domain.mjs';
const t = {
  title: 'Бар',
  items: [{
    q: 'Чисто?',
    points: 3
  }, {
    q: 'Маркировка есть?',
    points: 1,
    photo: true
  }]
};
const now = '2026-12-24';
const run = a => inspect(t, 'Арбат', [{
  ok: true
}, {
  ok: false,
  owner: 'Юля',
  due: now,
  ...a
}], now);
test('weighted score, unanswered and photos', () => {
  assert.equal(run({
    file: 'a'
  }).audit.score, 75);
  assert.throws(() => score([{
    points: 2
  }]));
  assert.throws(() => run({}), /фото/);
  assert.throws(() => run({
    file: 'a',
    due: '2026-12-22'
  }));
  assert.throws(() => run({
    file: 'a',
    owner: ' '
  }));
});
test('one task per failure, requires evidence and closes once', () => {
  const {
    tasks,
    audit
  } = run({
    file: 'a'
  });
  assert.equal(tasks.length, 1);
  assert.equal(tasks[0].audit, audit.id);
  assert.equal(status(tasks[0], now), 'Открыта');
  assert.equal(status(tasks[0], '2026-12-25'), 'Просрочена');
  assert.throws(() => closeTask(tasks[0], ''));
  const done = closeTask(tasks[0], 'b', now);
  assert.equal(status(done), 'Закрыта');
  assert.throws(() => closeTask(done, 'c'));
});
test('expiry boundaries and ambiguous OCR', () => {
  assert.equal(expiry(now, now).ok, true);
  assert.equal(expiry('2026-12-23', now).ok, false);
  assert.equal(parseDate('До 31.12.26'), '2026-12-31');
  for (const bad of ['29.02.2025', '10.11.26 15.11.26', 'нет даты']) assert.equal(parseDate(bad), '');
});
test('do not propose dates labeled as production', () => {
  for (const t of ['Изготовлено 01.01.2026', 'MFG 21.12.26', 'Произведено 13/03/26']) assert.equal(parseDate(t), '');
});

test('expiry is validated on the audit day and kept apart from the employee comment', () => {
  const data = { file:'a', expiresOn:'2026-12-23', note:'Заменить пакет' };
  const {audit,tasks} = run(data);
  assert.equal(audit.rows[1].expiresOn, data.expiresOn);
  assert.equal(audit.rows[1].note, data.note);
  assert.equal(tasks[0].title, data.note);
  assert.throws(() => run({...data,ok:true}), /срок годности/);
  assert.throws(() => run({...data,expiresOn:now}), /срок годности/);
  assert.throws(() => run({...data,expiresOn:'2026-02-31'}), /дату/);
  assert.equal(run({...data,expiresOn:now,ok:true}).audit.score,100);
  assert.throws(() => run({file:'a',ok:true,note:'Годен до 21.12.2026. Срок истёк 2026-12-21'}), /срок годности/);
});
