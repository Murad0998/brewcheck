import test from 'node:test';
import assert from 'node:assert/strict';
import { manualAnswer, replacePhoto } from '../src/answers.mjs';
import { inspect } from '../src/domain.mjs';

test('a conflicting choice clears the scanned answer, keeps the manual note and requires review', () => {
  for (const ok of [true, false]) {
    const answer = {ok, expiresOn:ok ? '2027-01-20' : '2026-12-21', note:'Первый пакет', file:'photo'};
    assert.deepEqual(manualAnswer(answer,ok),answer);
    const changed = manualAnswer(answer,!ok);
    assert.equal(changed.note,answer.note);
    assert.equal(changed.file,answer.file);
    assert.equal(changed.ok,undefined);
    assert.equal(changed.expiresOn,undefined);
    assert.equal(changed.recheck,true);
    assert.equal(manualAnswer(changed,true).ok,undefined);
    assert.throws(() => inspect({title:'Срок',items:[{q:'Годен?',points:1}]},'Бар',[changed]), /Ответьте/);
    const manual = manualAnswer({...changed,recheck:false},!ok);
    assert.equal(manual.ok,!ok);
    assert.equal(manual.expiresOn,undefined);
  }
});

test('photo replacement clears only the date verdict, never a manual comment', () => {
  const answer = {ok:false,expiresOn:'2026-12-21',note:'Убрать пакет',file:'old'};
  for (const file of ['new','']) {
    const changed = replacePhoto(answer,file);
    assert.equal(changed.ok,undefined);
    assert.equal(changed.expiresOn,undefined);
    assert.equal(changed.note,answer.note);
    assert.equal(changed.file,file);
    assert.equal(replacePhoto({ok:true},file).ok,true);
  }
});
