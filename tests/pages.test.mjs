import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { open } from '../src/sqlite.mjs';

test('Pages package serves the site and persists an audit in the bound database', {
  skip: !existsSync('build/pages/_worker.js')
}, async () => {
  const {default:worker} = await import('../build/pages/_worker.js');
  const db = open();
  const env = { DB:db, ASSETS:{ fetch:()=>new Response('index.html') } };
  const url = 'https://test.pages.dev/';
  const post = (body,key='',bindings=env) => worker.fetch(new Request(url+'api',{
    method:'POST', headers:{'content-type':'application/json', authorization:'Bearer '+key},
    body:JSON.stringify(body)
  }),bindings);
  try {
    assert.equal(await (await worker.fetch(new Request(url),env)).text(),'index.html');
    assert.equal((await post({type:'register'},'',{})).status,503);
    const {token,state}=await (await post({type:'register',name:'Тест'})).json();
    const tpl=state.templates[0];
    const answers=tpl.items.map((_,k)=>({ok:k!==0,owner:'Юля',due:'2099-12-30'}));
    assert.equal((await post({type:'audit',place:'Тест',id:tpl.id,answers,version:0},token)).status,200);
    const saved=await (await post({type:'load'},token)).json();
    assert.equal(saved.state.audits.length,1);
    assert.equal(saved.state.tasks.length,1);
  } finally {db.close()}
});
