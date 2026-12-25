import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
const root='build/ocr/';
const require=createRequire(new URL('../build/ocr/package.json',import.meta.url));
const {createWorker}=require('tesseract.js');
const {langPath}=require('@tesseract.js-data/eng');
const samples=JSON.parse(readFileSync(root+'samples.json'));
const start=performance.now();
const worker=await createWorker('eng',1,{langPath:langPath+'_best_int',cacheMethod:'none'});
const result={init:Math.round(performance.now()-start),rows:[]};
try {
  for(const {name} of samples){
    const jpeg=readFileSync(root+name);
    const t=performance.now();
    const {data}=await worker.recognize(jpeg);
    result.rows.push({name,ms:Math.round(performance.now()-t),raw:data.text});
    writeFileSync(root+'tesseract.json',JSON.stringify(result));
  }
} finally {await worker.terminate()}
