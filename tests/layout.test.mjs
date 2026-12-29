import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultMeta, layout, reflow } from '../src/storage.ts'
import { createSheet, pocketLoads } from '../src/sheet.ts'

test('layout changes preserve all IDs and empty slots in order', () => {
  const original = defaultMeta()
  original.pages[0].slots[0] = 'a'
  original.pages[5].slots[1] = 'b'
  const single = reflow(original,1)
  const result = reflow(single,2)
  assert.equal(layout(single),1)
  assert.equal(single.pages.length,12)
  assert.equal(layout(result),2)
  assert.deepEqual(result.pages.map(p=>p.slots),original.pages.map(p=>p.slots))
})

test('a single full-height card keeps its entire surface flat', () => {
  const {upper,lower,single} = pocketLoads(undefined,{id:'p',slots:['photo']})
  const panels = []
  createSheet((x,w,clip) => { panels.push({x,w,clip}); return () => {} }, 240,356,false,upper,lower,single)
  assert.ok(panels.some(p=>p.w>190))
  assert.ok(panels.every(p=>!p.clip))
})
