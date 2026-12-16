import test from 'node:test'
import assert from 'node:assert/strict'
import { newRun, tick, DT } from '../games/jump/level.js'

function runTo(p, condition, input, emit) {
  for (let i = 0; i < 25 / DT; i++) {
    if (condition()) return
    tick(p, input(), emit)
  }
  assert.fail(`Timed out at (${p.x}, ${p.y})`)
}

function followRoute(p, lead = 0.9, collect = false) {
  const i = p.ground
  if (i === 3) return { axis: 1, jump: collect && p.x > 22 && p.x < 24 }
  const distance = collect && i === 2 ? 1.4 : lead
  return { axis: 1, jump: i >= 0 && i !== 4 && p.floors[i].r - p.x < distance }
}

test('ordinary jumps work at different timings without dashing', () => {
  for (const lead of [0.2, 0.9, 1.5, 1.9]) {
    const p = newRun()
    const events = []
    runTo(
      p,
      () => p.won,
      () => followRoute(p, lead),
      (e) => events.push(e),
    )
    assert.equal(p.flags, 2)
    assert.ok(events.includes('spring'))
    assert.ok(!events.includes('fall'))
  }
})

test('all stars can be collected in a single run', () => {
  const p = newRun()
  runTo(
    p,
    () => p.won,
    () => followRoute(p, 0.9, true),
  )
  assert.equal(p.taken.size, p.level.stars.length)
})

test('respawn at both flags preserves stars', () => {
  for (const n of [1, 2]) {
    const p = newRun()
    runTo(
      p,
      () => p.flags === n && p.ground >= 0,
      () => followRoute(p),
    )
    runTo(
      p,
      () => p.respawn > 0,
      () => ({ axis: n === 1 ? -1 : 1 }),
    )
    const stars = p.taken.size
    runTo(
      p,
      () => p.respawn <= 0,
      () => ({ axis: 0 }),
    )
    assert.equal(p.x, p.level.checkpoints[n - 1].x)
    assert.equal(p.taken.size, stars)
    assert.ok(p.ground >= 0)
  }
})

test('jump after leaving an edge, dash only once in air, buffer a landing jump', () => {
  const p = newRun()
  runTo(
    p,
    () => p.ground < 0,
    () => ({ axis: 1 }),
  )
  for (let i = 0; i < 8; i++) tick(p, { axis: 1 })
  tick(p, { axis: 1, jump: true })
  assert.ok(p.vy > 0)
  tick(p, { axis: 0, dash: true })
  assert.ok(p.dash > 0)
  runTo(
    p,
    () => p.cool === 0,
    () => ({ axis: 0 }),
  )
  tick(p, { axis: 0, dash: true })
  assert.ok(p.ground < 0 && p.dash <= 0)
  runTo(
    p,
    () => p.y < 0.95,
    () => ({ axis: 0 }),
  )
  tick(p, { axis: 0, jump: true })
  runTo(
    p,
    () => p.ground >= 0,
    () => ({ axis: 0 }),
  )
  tick(p, { axis: 0 })
  assert.ok(p.vy > 0 && !p.usedDash)
})
