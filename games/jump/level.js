// Distances use world units, y increases upwards. [left, right, top, type]
export const island = {
  platforms: [
    [-6, 6, 0],
    [7.6, 13.2, 0.5],
    [15, 18.9, 1.35],
    [20.7, 29, 1],
    [23.2, 25.8, 3.12, 'cloud'],
    [30.8, 37.1, 3.55],
    [39, 43.1, 3.1, 'ferry'],
    [45.2, 52.3, 2.5],
    [54.7, 59.8, 1.55],
    [62.4, 67, 1.9],
    [69, 79, 1],
  ],
  springs: [{ x: 27.5, y: 1 }],
  checkpoints: [
    { x: 22, y: 1 },
    { x: 48, y: 2.5 },
  ],
  finish: 74,
  stars: [
    [2.4, 1],
    [3.7, 1],
    [5.1, 1.35],
    [6.7, 2.5],
    [8.7, 1.55],
    [10.6, 1.55],
    [12.7, 2],
    [14.2, 3],
    [16.2, 2.4],
    [18, 2.4],
    [19.9, 3.5],
    [23.6, 4.1],
    [25.2, 4.1],
    [27.55, 2.7],
    [28.9, 4.4],
    [30.5, 5.65],
    [32.3, 4.8],
    [35.2, 4.6],
    [38, 5.4],
    [41.1, 4.25],
    [44, 5.25],
    [46.8, 3.55],
    [50.4, 3.55],
    [53.5, 5],
    [56, 2.6],
    [58.2, 2.6],
    [61, 3.85],
    [64.3, 3],
    [68.1, 3.85],
    [71, 2.05],
  ],
}
export const DT = 1 / 120
export const clamp = (n, a, b) => Math.max(a, Math.min(n, b))

export function newRun(level = island) {
  return {
    level,
    time: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    face: 1,
    ground: 0,
    lastFloor: 0,
    grace: 0.13,
    buffered: 0,
    dash: 0,
    cool: 0,
    usedDash: false,
    respawn: 0,
    flags: 0,
    taken: new Set(),
    won: false,
    floors: level.platforms.map(([l, r, y, type]) => ({
      l,
      r,
      y,
      type,
      offset: 0,
      previousY: y,
      timer: 0,
      gone: 0,
    })),
  }
}
export function tick(p, input, emit = () => {}) {
  if (p.won) return
  p.time += DT
  for (const [i, f] of p.floors.entries()) {
    f.previousY = f.y
    if (f.type === 'cookie') {
      if (f.gone > 0) f.gone = Math.max(0, f.gone - DT)
      else if (f.timer > 0) {
        f.timer = Math.max(0, f.timer - DT)
        if (!f.timer) {
          f.gone = 2
          if (p.ground === i) p.ground = -1
          emit('crumble', i)
        }
      }
    }
    if (f.type !== 'ferry' && f.type !== 'lift') continue
    const vertical = f.type === 'lift'
    const shift = vertical
      ? Math.sin(p.time * 1.65 + i * 1.1) * 0.82
      : Math.sin(p.time * 1.6) * (p.level.travel ?? 0.68)
    const dx = shift - f.offset
    f.offset = shift
    if (vertical) {
      f.y = p.level.platforms[i][2] + shift
      if (p.ground === i) p.y = p.lastFloor = f.y
      continue
    }
    f.l += dx
    f.r += dx
    if (p.ground === i) p.x += dx
  }
  if (p.respawn > 0) {
    p.respawn -= DT
    if (p.respawn <= 0) {
      const flag = p.level.checkpoints[p.flags - 1]
      p.x = flag?.x ?? 0
      p.y = flag?.y ?? 0
      p.vx = 0
      p.vy = 0
      p.face = 1
      p.ground = p.floors.findIndex((f) => p.x >= f.l && p.x <= f.r && p.y === f.y)
      p.lastFloor = p.y
      p.cool = 0
      p.usedDash = false
      p.buffered = 0
      p.grace = 0.13
      for (const f of p.floors) f.gone = f.timer = 0
      emit('back')
    }
    return
  }
  p.cool = Math.max(0, p.cool - DT)
  p.grace = p.ground >= 0 ? 0.13 : Math.max(0, p.grace - DT)
  p.buffered = input.jump ? 0.16 : Math.max(0, p.buffered - DT)
  if (p.buffered > 0 && p.grace > 0) {
    p.vy = 10.75
    p.grace = p.buffered = 0
    p.ground = -1
    emit('jump')
  }
  if (input.axis && p.dash <= 0) p.face = Math.sign(input.axis)
  if (input.dash && p.cool <= 0 && !p.usedDash) {
    p.dash = 0.165
    p.cool = 0.62
    p.usedDash = true
    emit('dash')
    p.vy = Math.max(0, p.vy)
  }
  if (p.dash > 0) {
    p.vx = 13.8 * p.face
    p.dash -= DT
  } else {
    const accel = (p.ground >= 0 ? 53 : 34) * DT
    p.vx += clamp(input.axis * 5.7 - p.vx, -accel, accel)
  }
  if (p.dash <= 0 || p.vy > 0) p.vy -= 24 * DT
  const prevX = p.x
  p.x = clamp(p.x + p.vx * DT, -3, p.level.finish + 0.4)
  const before = p.y,
    old = p.ground
  p.y += p.vy * DT
  p.ground = -1
  // Slide down missed ledges. Clouds can be entered from below.
  for (const f of p.floors) {
    if (f.type || p.y >= f.y - 0.001 || before >= f.y) continue
    if (prevX <= f.l - 0.18 && p.x > f.l - 0.18) {
      p.x = f.l - 0.18
      p.vx = 0
    }
    if (prevX >= f.r + 0.18 && p.x < f.r + 0.18) {
      p.x = f.r + 0.18
      p.vx = 0
    }
  }
  if (p.vy <= 0)
    for (const [i, f] of p.floors.entries()) {
      if (
        f.gone ||
        p.x < f.l - 0.16 ||
        p.x > f.r + 0.16 ||
        before < (old === i ? f.y : f.previousY) - 0.001 ||
        p.y > f.y
      )
        continue
      if (f.type === 'cookie' && !f.timer) f.timer = p.level.crumble
      if (old < 0 && p.vy < -3) emit('land')
      p.ground = i
      p.vy = 0
      p.lastFloor = p.y = f.y
      p.usedDash = false
      break
    }
  for (const s of p.level.springs) {
    if (p.ground >= 0 && p.y === s.y && Math.abs(p.x - s.x) < 0.94) {
      p.vy = 14.6
      p.ground = -1
      p.grace = p.buffered = 0
      emit('spring')
    }
  }
  p.level.stars.forEach((_, i) => {
    const [x, y] = starPosition(p, i)
    if (!p.taken.has(i) && Math.hypot(p.x - x, (p.y + 0.86 - y) * 0.77) < 0.86) {
      p.taken.add(i)
      emit('star', i)
    }
  })
  const flag = p.level.checkpoints[p.flags]
  if (flag && p.x >= flag.x && p.y >= flag.y - 0.2) {
    p.flags++
    emit('flag')
  }
  if (p.y < p.lastFloor - 4.3) {
    p.respawn = 0.45
    p.dash = 0
    emit('fall')
  }
  if (p.x >= p.level.finish && p.ground === p.floors.length - 1) {
    p.vx = p.dash = 0
    p.won = true
    emit('win')
  }
}

export function starPosition(p, index) {
  const [x, y, anchor] = p.level.stars[index]
  const f = p.floors[anchor]
  if (!f) return [x, y]
  return f.type === 'lift' ? [x, y + f.offset] : [x + f.offset, y]
}
