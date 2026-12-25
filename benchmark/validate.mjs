import {labelDates} from '../src/label-dates.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

// Only propose a candidate. Never prefill an answer based on repaired text.
function candidates(raw) {
  const pattern = /\b(20\d\d[./-]\d{2}[./-]\d{2})(?=(?:[01]\d|2[0-3]):[0-5]\d\b|[A-Za-z])/g;
  return labelDates(raw.replace(pattern,'$1 ')).dates;
}
assert.deepEqual(candidates('2021.03.2814:39'),['2021-03-28']);
assert.deepEqual(candidates('2021.03.28A9'),['2021-03-28']);
for(const text of ['2021.03.2825:01','2021.03.2800','2021.02.29ABC','12021.02.12F']) assert.deepEqual(candidates(text),[]);
const load = name => JSON.parse(readFileSync('build/ocr/'+name+'.json'));
const discovery=load('samples');
const improved=load('rapid').rows.filter(({raw},i)=>candidates(raw).includes(discovery[i].expected));
console.log('Exploratory hits on original 40:',improved.length);
const samples=load('validation');
const {rows}=load('extra');
assert.equal(new Set([...samples,...load('samples')].map(s=>s.name)).size,60);
assert.deepEqual(rows.map(x=>x.name),samples.map(s=>s.name));
const csv=['файл,эталон,до,после,найден_до,найден_после,добавлено_ошибочных'];
let before=0,after=0,wrong=0;
for(const [i,{name,raw}] of rows.entries()){
  const {expected}=samples[i];
  const a=labelDates(raw).dates, b=candidates(raw);
  const added=b.filter(x=>x!==expected && !a.includes(x)).length;
  before+=Number(a.includes(expected));
  after+=Number(b.includes(expected));
  wrong+=added;
  csv.push([name,expected,a.join(' | '),b.join(' | '),+a.includes(expected),+b.includes(expected),added].join(','));
}
console.log({before,after,wrong});
writeFileSync('docs/ocr-validation.csv',csv.join('\n')+'\n');
