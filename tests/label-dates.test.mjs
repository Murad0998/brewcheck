import test from 'node:test';
import assert from 'node:assert/strict';
import { expiry, parseDate } from '../src/domain.mjs';
import { labelDates } from '../src/label-dates.mjs';
import { scanResult } from '../src/scanner.mjs';
import { ai } from '../src/ai.mjs';
import { call } from '../src/client.mjs';

const sample = 'Fs : tH J IE : 5 : H HET : / . 21.12.26 4 fi 20.01 27 | Taig Nh I REN';
const dates = ['2026-12-21', '2027-01-20'];

test('a missing dot cannot turn the first date into a verdict', () => {
  assert.deepEqual(labelDates(sample), { dates, date: '' });
  assert.deepEqual(labelDates('EXP 21.12.26 20.01.27'), { dates, date: '' });
  assert.deepEqual(labelDates('Годен до 20 01.27 / 21.12.26'), { dates: [...dates].reverse(), date: '' });
  assert.equal(scanResult(sample, 'OpenAI Vision', dates[1]).date, '');
});

test('one missing separator, ISO, repeated dates and leap days', () => {
  for (const raw of ['20.01 27', '20 01.27', '20.01.2027', '2027-01-20', '20/01/27', '12 20.01.27', '20.01\u00a027']) {
    assert.deepEqual(labelDates(raw), { dates: [dates[1]], date: '' });
  }
  assert.deepEqual(labelDates('29.02.28 29/02/2028 2028-02-29').dates, ['2028-02-29']);
  for (const raw of ['29.02.27', '31 04.27', '01.13 27', '2027-00-01', '20 01 27', '20.01\n27', '123.01.27', '20.01.270']) {
    assert.deepEqual(labelDates(raw).dates, [], raw);
  }
});

test('prefill requires an adjacent expiry label and no conflicting signals', () => {
  for (const prefix of ['Годен до:', 'ГОДНА ДО', 'Употребить до', 'EXP.', 'Best before', 'Use by']) {
    assert.equal(parseDate(prefix + ' 20.01 27'), dates[1]);
  }
  for (const prefix of ['', 'Изготовлено', 'MFG', 'Доставить до', 'EXP\nBatch', 'Годен до: см. крышку. Партия', 'PROD / EXP']) {
    assert.equal(parseDate(prefix + ' 20.01 27'), '');
  }
  assert.equal(scanResult('EXP 20.01.27', 'OpenAI Vision', dates[0]).date, '');
});

test('browser and native OCR process the full label before truncation', async t => {
  const raw = 'EXP 21.12.26 ' + 'x'.repeat(200) + ' 20.01 27';
  let terminated = false;
  globalThis.window = { Tesseract: { createWorker: async () => ({
    recognize: async () => ({ data: { text: raw } }),
    terminate: async () => { terminated = true; }
  }) } };
  t.after(() => { delete globalThis.window; });
  const action = { type: 'ocr', image: 'test' };
  for (const result of [await call(action, 'demo'), await ai({}, action, async () => raw)]) {
    assert.equal(result.raw.length, 180);
    assert.deepEqual(result.dates, dates);
    assert.equal(result.date, '');
  }
  assert.ok(terminated);
});

test('selected expiry on 25 December 2026, including the last valid day', () => {
  const today = '2026-12-25';
  assert.deepEqual(expiry(dates[1], today), { ok: true, label: 'До окончания срока 26 дн.' });
  assert.equal(expiry(dates[0], today).ok, false);
  assert.deepEqual(expiry(today, today), { ok: true, label: 'Последний день срока' });
});
