import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSheet, pocketLoads } from '../src/sheet.ts'

function simulate(upper, lower, rigid = false) {
  const panels = []
  const sheet = createSheet((left, width, clip) => {
    const panel = {left, width, clip}
    panels.push(panel)
    return (transform, normal) => {
      panel.transform = transform
      panel.normal = normal
    }
  }, 240, 570, rigid, upper, lower)
  return { ...sheet, panels }
}

test('both faces stiffen the same pocket in either direction', () => {
  const a = {slots:['a', null]}
  const b = {slots:['b', 'c']}
  assert.deepEqual(pocketLoads(a,b), {upper:2,lower:1,single:false})
  assert.deepEqual(pocketLoads(a,b), pocketLoads(b,a))
  assert.deepEqual(pocketLoads(), {upper:0,lower:0,single:false})
})

test('rigid card span stays flat, empty opposite corners curl in opposite directions', () => {
  const upper = simulate(1,0)
  const lower = simulate(0,1)
  const full = simulate(1,1)
  const empty = simulate(0,0)
  const cover = simulate(2,2,true)
  for (const sheet of [upper,lower,full,empty,cover]) sheet.draw(.55)
  const tip = sheet => sheet.panels.at(-1).transform
  assert.match(tip(upper), /rotate3d\(0\./)
  assert.match(tip(lower), /rotate3d\(-0\./)
  assert.ok(full.panels.some(p => p.left < 24 && p.width > 192 && !p.clip))
  assert.ok(empty.panels.every(p => p.width < 24))
  assert.ok(cover.panels.length === 1)
  assert.ok(empty.duration < upper.duration && upper.duration < full.duration)
})

test('all loads start and land flat and stay finite throughout a turn', () => {
  for (const upper of [0,1,2]) for (const lower of [0,1,2]) {
    const {panels, draw} = simulate(upper,lower)
    for (let i = 0; i <= 100; i++) {
      const reach = draw(i/100)
      assert.ok(Math.abs(reach) <= 1.000001)
      for (const p of panels) {
        assert.doesNotMatch(p.transform,/NaN|Infinity/)
        assert.ok(Math.abs(p.normal) <= 1.000001)
        if (i === 0 || i === 100) assert.ok(Math.abs(p.normal-reach) < 1e-6)
      }
    }
  }
})
