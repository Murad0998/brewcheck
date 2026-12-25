import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {labelDates,validDay} from '../src/label-dates.mjs';

const load = name => JSON.parse(readFileSync('build/ocr/'+name+'.json'));
const samples = load('samples');
assert.equal(new Set(samples.map(s=>s.name)).size,40);
const csv = [['файл','эталон','надпись','другая дата в разметке','метод','варианты','эталон найден','предзаполнение','результат','мс','API руб']];
const summary = [];
const engines = {tesseract:'Tesseract.js',rapid:'RapidOCR',vision:'Apple Vision'};
for (const [file,method] of Object.entries(engines)) {
  const {rows,init} = load(file);
  assert.deepEqual(rows.map(x=>x.name),samples.map(s=>s.name));
  let hits=0, empty=0, right=0, wrong=0, multi=0, multiHit=0, falseExpired=0;
  for (const [i,{raw,ms,name}] of rows.entries()) {
    const {expected,stamp,multiple}=samples[i];
    assert.ok(validDay(expected) && ms>=0);
    const {date,dates}=labelDates(raw);
    const hit=dates.includes(expected);
    hits+=Number(hit);
    empty+=Number(!dates.length);
    multi+=Number(multiple);
    multiHit+=Number(multiple && hit);
    if(date===expected) right++;
    else if(date) wrong++;
    if(date && date<'2021-06-01' && expected>='2021-06-01') falseExpired++;
    csv.push([name,expected,stamp,multiple?1:0,method,dates.join(' | '),hit?1:0,date,
      !date?'без предзаполнения':date===expected?'верно':'ошибка',ms,0]);
    if(dates.length && !hit)console.log(method,name,expected,dates);
  }
  const times=rows.map(x=>x.ms).sort((a,b)=>a-b);
  summary.push({method,hits,empty,miss:40-empty-hits,right,wrong,abstain:40-right-wrong,
    multi,multiHit,falseExpired,init,first:rows[0].ms,median:(times[19]+times[20])/2,p90:times[35]});
}
console.table(summary);
writeFileSync('docs/ocr.csv',csv.map(r=>r.join(',')).join('\n')+'\n');
writeFileSync('build/ocr/stats.json',JSON.stringify(summary,null,2));
const chart = summary.map(({method,hits,median},i)=>`
  <g transform="translate(24 ${96+64*i})">
    <text y="6" font-weight="600">${method}</text>
    <rect x="162" y="-10" width="216" height="20" rx="4" fill="#e1ebe5"/>
    <rect x="162" y="-10" width="${216*hits/40}" height="20" rx="4" fill="#15644c"/>
    <text x="390" y="6">${String(hits*2.5).replace('.',',')}%</text>
    <rect x="506" y="-10" width="190" height="20" rx="4" fill="#e1ebe5"/>
    <rect x="506" y="-10" width="${190*median/800}" height="20" rx="4" fill="#336496"/>
    <text x="708" y="6">${String(median).replace('.',',')} мс</text>
  </g>`).join('');
writeFileSync('docs/ocr.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="860" height="304" viewBox="0 0 860 304">
  <title>Поиск даты годности на 40 фотографиях ExpDate</title>
  <rect width="860" height="304" rx="14" fill="#f7faf7"/>
  <g font-family="Arial, sans-serif" font-size="17" fill="#152e27">
  <text x="24" y="38" font-weight="bold">Движок</text>
  <text x="186" y="38" font-weight="bold">Срок среди вариантов ↑</text>
  <text x="530" y="38" font-weight="bold">Медиана времени ↓</text>
  <path d="M24 58H836 M24 255H836" stroke="#cfddd6"/>
${chart}
  <text x="24" y="282" font-size="15">ExpDate · 40 полных кадров · Mac · первый кадр Apple Vision занял ${(summary[2].first/1000).toFixed(1).replace('.',',')} с</text>
  </g>
</svg>\n`);
