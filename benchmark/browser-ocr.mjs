import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import {readLabel} from '../src/scanner.mjs';
import {labelDates} from '../src/label-dates.mjs';
const root='build/ocr/';
const require=createRequire(new URL('../build/ocr/package.json',import.meta.url));
const {createWorker}=require('tesseract.js');
const {langPath}=require('@tesseract.js-data/eng');
const load = name => JSON.parse(readFileSync(root+name+'.json'));
const samples=[...load('samples'),...load('validation')];
const regions=load('regions');
const rows=[];
for(const {name,expected} of samples){
  const jpeg=readFileSync(root+name);
  const worker=await createWorker('eng',1,{langPath:langPath+'_best_int',cacheMethod:'none'});
  try {
    let first;
    const wrapped={
      setParameters:options=>worker.setParameters(options),
      async recognize(...args){
        const result=await worker.recognize(...args);
        if (!first) first={dates:labelDates(result.data.text).dates,ms:Math.round(performance.now()-start)};
        return result;
      }
    };
    let start=performance.now();
    const full=await readLabel(wrapped,jpeg);
    const autoMs=Math.round(performance.now()-start);
    start=performance.now();
    const line=await readLabel(worker,jpeg,regions[name]);
    rows.push({name,expected,first,auto:full.dates,autoMs,line:line.dates,lineMs:Math.round(performance.now()-start)});
    writeFileSync(root+'comparison.json',JSON.stringify(rows));
  } finally {await worker.terminate()}
}
const csv=['файл,эталон,исходный,новый,по_разметке,исходный_мс,новый_мс,по_разметке_мс'];
for (const r of rows) csv.push([r.name,r.expected,r.first.dates.join(' | '),r.auto.join(' | '),r.line.join(' | '),r.first.ms,r.autoMs,r.lineMs].join(','));
writeFileSync('docs/ocr-browser.csv',csv.join('\n')+'\n');
