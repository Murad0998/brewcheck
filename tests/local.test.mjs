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
