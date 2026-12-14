import { test } from 'node:test'
import assert from 'node:assert/strict'
import { LINES, pickLine, REACTION_FOR, stageOf, type Stage } from '../src/components/piko/pikoCompanion.ts'

const STAGES = Object.keys(LINES) as Stage[]

test('stage follows the real step count', () => {
  const at = (done: number, total: number, allDone = false) => stageOf({ done, total, allDone })
  assert.equal(at(0, 6), 'notStarted')
  assert.equal(at(1, 6), 'early')
  assert.equal(at(2, 6), 'early')
  assert.equal(at(3, 6), 'mid')
  assert.equal(at(5, 6), 'near')
  assert.equal(at(3, 4), 'near')
  assert.equal(at(1, 2), 'near')
  assert.equal(at(6, 6, true), 'complete')
})

test('each stage has its own reaction', () => {
  assert.deepEqual(REACTION_FOR, { notStarted: 'curious', early: 'encourage', mid: 'nod', near: 'hop', complete: 'celebrate' })
})

test('every stage has 5 to 8 short lines, at least 3 that need no step name', () => {
  const p = { done: 2, total: 5, left: 3, allDone: false, step: 'Get a barangay clearance' }
  for (const stage of STAGES) {
    const lines = LINES[stage]
    assert.ok(lines.length >= 5 && lines.length <= 8, stage)
    assert.ok(lines.filter((l) => !l.needsStep).length >= 3, stage)
    const said = lines.map((l) => l.say(p))
    assert.equal(new Set(said).size, said.length, `${stage} lines are distinct`)
    for (const s of said) {
      assert.ok(s.replace(p.step, '').length <= 60, `${stage}: "${s}" fits two bubble lines`)
      assert.doesNotMatch(s, /\{|undefined|NaN/, s)
    }
  }
})

test('lines use the real count and next step, and count words agree', () => {
  const p = { done: 1, total: 4, left: 3, allDone: false, step: 'Register business name' }
  const said = LINES.early.map((l) => l.say(p)).join(' ')
  assert.match(said, /1 down, 3 to go/)
  assert.match(said, /Register business name is next/)
  assert.match(said, /1 step done already/)
  assert.match(LINES.near.map((l) => l.say({ ...p, done: 3, left: 1 })).join(' '), /Only 1 step left/)
})

test('no line claims an official approval or registration', () => {
  const p = { done: 4, total: 4, left: 0, allDone: true, step: 'x' }
  for (const stage of STAGES) {
    for (const l of LINES[stage]) assert.doesNotMatch(l.say(p), /approv|officially|registered|licensed|legal now|guarantee/i, l.say(p))
  }
})

test('the pick never repeats the last line shown for that stage', () => {
  for (const stage of STAGES) {
    for (let last = 0; last < LINES[stage].length; last++) {
      for (const r of [0, 0.5, 0.999]) assert.notEqual(pickLine(stage, true, last, () => r), last)
    }
  }
})

test('without a step name, only lines that need none are picked', () => {
  for (const stage of STAGES) {
    for (const r of [0, 0.3, 0.6, 0.999]) assert.ok(!LINES[stage][pickLine(stage, false, undefined, () => r)].needsStep, stage)
  }
})
