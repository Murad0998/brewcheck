import { test } from 'node:test'
import assert from 'node:assert/strict'
import { call,today } from '../src/client.mjs'
test('no-storage demo keeps task IDs stable within a session',async()=>{
  const send=body=>call(body,'demo')
  const {state:s}=await send({type:'load'})
  const t=s.tasks.find(t=>!t.after)
  const {state:r}=await send({type:'close',id:t.id,after:'demoPhoto',version:s.version})
  assert.equal(r.tasks.find(task=>task.id===t.id).closed,today())
  assert.equal((await send({type:'load'})).state.version,1)
})

test('landing visits skip workspace restores, retry failed posts and survive reload in one tab', async t => {
  const local = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>local.get(key),setItem:(key,value)=>local.set(key,value)
  }});
  t.after(() => {
    if (previous) Object.defineProperty(globalThis,'localStorage',previous);
    else delete globalThis.localStorage;
  });
  const values = new Map();
  globalThis.sessionStorage = {
    getItem: key => values.get(key),
    setItem: (key,value) => values.set(key,value)
  };
  t.after(() => { delete globalThis.sessionStorage; });
  let visits=0;
  const send = async body => { assert.equal(body.type,'visit'); visits++; };
  const landing=await import('../src/client.mjs?landing');
  landing.save('brew-token','demo');
  await landing.recordVisit(send);
  assert.equal(visits,0);
  landing.save('brew-token','');
  await landing.recordVisit(async()=>{throw Error('offline')});
  assert.equal(values.size,0);
  await Promise.all([landing.recordVisit(send),landing.recordVisit(send)]);
  const reloaded=await import('../src/client.mjs?reload');
  await reloaded.recordVisit(send);
  assert.equal(visits,1);
});
