import test from 'node:test'
import assert from 'node:assert/strict'
import { newRun, tick, DT } from '../games/jump/level.js'

function runTo(p, condition, input, emit) {
  const seconds = 10 + p.level.finish / 5
  for (let i = 0; i < seconds / DT; i++) {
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

import { stages } from '../games/jump/stages.js'

// Move using the same inputs as the player. No teleporting or relying on a fixed lift position.
function followStage(p, lead = 0.9, delay = 0.31) {
  const f = p.floors[p.ground]
  const spring = f && p.level.springs.some((s) => s.x >= f.l && s.x <= f.r)
  const dash =
    !f && p.level.dashes.some((d) => p.x > d.x && p.x < d.x + 3) && p.vy <= 10.75 - 24 * delay && !p.usedDash
  return { axis: 1, jump: f && !spring && f.r - p.x < lead, dash }
}
for (const level of stages.slice(1)) {
  test(level.name + ' can be cleared with all stars from different starting times', () => {
    for (const [start, lead, delay] of [
      [0, 0.9, 0.31],
      [1, 0.6, 0.22],
      [2.3, 1.1, 0.46],
    ]) {
      const p = newRun(level)
      for (let i = 0; i < start / DT; i++) tick(p, { axis: 0 })
      const events = []
      runTo(
        p,
        () => p.won,
        () => followStage(p, lead, delay),
        (e) => events.push(e),
      )
      assert.ok(!events.includes('fall'))
      assert.equal(events.filter((e) => e === 'dash').length, level.dashes.length)
      assert.equal(p.flags, level.checkpoints.length)
      assert.equal(p.taken.size, level.stars.length)
    }
  })
}
test('lift carries a resting player through a full cycle', () => {
  const p = newRun(stages[3])
  runTo(
    p,
    () => p.ground === 1,
    () => followStage(p),
  )
  const start = p.y
  let travel = 0
  for (let i = 0; i < 5 / DT; i++) {
    tick(p, { axis: 0 })
    assert.equal(p.ground, 1)
    assert.equal(p.y, p.floors[1].y)
    travel = Math.max(travel, Math.abs(start - p.y))
  }
  assert.ok(travel > 0.8)
})
test('waiting on a cookie drops the player and respawn restores the bridge', () => {
  const p = newRun(stages[4])
  runTo(
    p,
    () => p.ground === 1,
    () => followStage(p),
  )
  runTo(
    p,
    () => p.floors[1].gone > 0,
    () => ({ axis: 0 }),
  )
  assert.equal(p.ground, -1)
  runTo(
    p,
    () => p.ground === 0,
    () => ({ axis: 0 }),
  )
  assert.equal(p.floors[1].gone, 0)
  assert.equal(p.floors[1].timer, 0)
})
test('missing a canyon returns to the runway with another dash available', () => {
  const p = newRun(stages[5])
  runTo(
    p,
    () => p.flags === 1,
    () => followStage(p),
  )
  runTo(
    p,
    () => p.respawn > 0,
    () => ({ ...followStage(p), dash: false }),
  )
  runTo(
    p,
    () => p.respawn <= 0,
    () => ({ axis: 0 }),
  )
  assert.equal(p.x, p.level.checkpoints[0].x)
  runTo(
    p,
    () => p.won,
    () => followStage(p),
  )
})
