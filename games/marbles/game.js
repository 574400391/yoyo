const $ = (s) => document.querySelector(s)
const play = $('#play'),
  board = play.getContext('2d'),
  N = 84,
  W = N * 9,
  H = N * 7,
  pi = Math.PI
const names = {
  rail: '直轨',
  turn: '弯轨',
  slope: '斜坡',
  funnel: '漏斗',
  fan: '风车',
  spring: '弹簧',
  belt: '传送带',
  boost: '加速带',
  portal: '传送门',
  key: '琴键',
  start: '发球器',
  goal: '奖杯',
}
const colors = ['#ff445e', '#ff812b', '#ffbd18', '#70c833', '#14c69f', '#2097ff', '#855af7', '#ee5eb7']
const notes = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do⁺']
const directions = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]
const x = (i) => (i % 9) * N + 42,
  y = (i) => Math.floor(i / 9) * N + 42
const cell = (a, b) => (a >= 0 && b >= 0 && a < W && b < H ? Math.floor(a / N) + 9 * Math.floor(b / N) : -1)
const piece = (kind, r = 0, n = 0) => ({ kind, r, n })
// Paths enter from the left unless vertical. Each endpoint meets the next tile exactly.
function point(k, t) {
  if (k === 'turn') return [-42 * Math.cos((pi * t) / 2) + 42, -42 + 42 * Math.sin((pi * t) / 2)]
  if (k === 'slope') return [-42 + 42 * t, 42 * t]
  if (k === 'funnel') return [-42 * (1 - t) * Math.cos(6 * pi * t), -17 + 59 * t + 6 * Math.sin(6 * pi * t)]
  if (k === 'fan') return [0, -42 + 84 * t]
  return [-42 + 84 * t, 0]
}
function rotate([a, b], r) {
  return [
    [a, b],
    [-b, a],
    [-a, -b],
    [b, -a],
  ][r]
}
function demo() {
  const d = Array(63).fill(null)
  const put = (i, ...args) => (d[i] = piece(...args))
  put(0, 'start')
  put(9, 'turn')
  put(10, 'key')
  put(11, 'key', 0, 2)
  put(12, 'key', 0, 4)
  put(13, 'boost')
  put(14, 'slope')
  put(23, 'turn')
  put(24, 'key', 0, 7)
  put(25, 'belt')
  put(26, 'funnel')
  put(35, 'fan')
  put(44, 'turn', 3)
  put(43, 'key', 0, 6)
  put(42, 'key', 0, 5)
  put(41, 'key', 0, 4)
  put(40, 'boost', 2)
  put(39, 'key', 0, 3)
  put(38, 'rail')
  put(37, 'key', 0, 1)
  put(36, 'funnel', 0, 1)
  put(54, 'spring')
  put(56, 'rail')
  put(57, 'key', 0, 0)
  put(58, 'key', 0, 4)
  put(59, 'portal')
  put(61, 'portal')
  put(62, 'goal')
  return d
}
let grid = demo(),
  balls = [],
  effects = [],
  waiting = 0,
  time = 0,
  next = 0,
  auto = false,
  slow = false,
  sound = true,
  count = 0,
  selected = '',
  drag = null,
  hintTimer
const undo = []
try {
  const saved = JSON.parse(localStorage.getItem('yoyo-marbles-1'))
  if (Array.isArray(saved) && saved.length === 63) grid = saved
} catch {}
function tip(s) {
  clearTimeout(hintTimer)
  $('#tip').textContent = s
  if (s) hintTimer = setTimeout(() => tip(''), 3500)
  else $('#tip').textContent = '拖一拖，点一下还能转向哦！'
}
function update() {
  $('#undo').disabled = !undo.length
  try {
    localStorage.setItem(
      'yoyo-marbles-1',
      JSON.stringify(grid.map((p) => (p ? piece(p.kind, p.r, p.n) : null))),
    )
  } catch {}
}
function record() {
  undo.push(JSON.stringify(grid))
  if (undo.length > 80) undo.shift()
}
function clearBalls() {
  balls = []
  effects = []
  waiting = 0
  auto = false
}
let audio,
  last = -1
function unlock() {
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio || !sound) return
  if (!audio) audio = new Audio()
  if (audio.state === 'suspended') audio.resume()
}
function tone(n, force = false) {
  if (!audio || !sound || (!force && audio.currentTime - last < 0.045)) return
  last = audio.currentTime
  const osc = audio.createOscillator(),
    g = audio.createGain()
  osc.frequency.value = [392, 440, 494, 523, 587, 659, 740, 784][n]
  g.gain.setValueAtTime(0, last)
  g.gain.linearRampToValueAtTime(0.13, last + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, last + 0.54)
  osc.connect(g).connect(audio.destination)
  osc.start()
  osc.stop(last + 0.55)
}
function burst(i, text, color) {
  if (effects.length < 55) effects.push({ i, text, color, t: time })
}
function fire() {
  const ports = grid.flatMap((p, i) => (p?.kind === 'start' ? [i] : []))
  const i = ports[Math.floor(Math.random() * ports.length)]
  if (i === undefined) {
    clearBalls()
    tip('先放一个发球器吧！')
    return
  }
  const p = grid[i],
    dir = (1 + p.r) % 4
  balls.push({
    a: x(i),
    b: y(i),
    v: 250,
    color: colors[Math.floor(Math.random() * 8)],
    born: time,
    cell: i,
    dir,
    t: 0.5,
    kind: 'rail',
    r: dir,
  })
  p.hit = time
}
function finish(ball, i) {
  ball.done = true
  grid[i].hit = time
  $('output').value = ++count
  burst(i, '★', '#ffb113')
  tone(7)
}
function enter(ball, i, dir) {
  const p = grid[i]
  const [dx, dy] = directions[dir]
  // Airborne marbles continue with their exit velocity until they meet a track.
  const fly = () => {
    ball.cell = -1
    ball.vx = dx * ball.v
    ball.vy = dy * ball.v
    ball.a += dx * 0.1
    ball.b += dy * 0.1
  }
  if (!p) {
    fly()
    return
  }
  const k = p.kind
  let r = p.r,
    rev = false
  const from = (dir + 2) % 4
  if (k === 'goal') {
    finish(ball, i)
    return
  }
  if (k === 'portal') {
    const portals = grid.flatMap((q, j) => (q?.kind === 'portal' ? [j] : []))
    if (portals.length < 2) {
      tip('再放一个传送门吧')
      fly()
      return
    }
    p.hit = time
    const j = portals[(portals.indexOf(i) + 1) % portals.length]
    grid[j].hit = time
    tone(6)
    burst(j, '✦', '#9656ff')
    Object.assign(ball, {
      cell: j,
      kind: 'rail',
      r: grid[j].r,
      dir: grid[j].r,
      t: 0.5,
      rev: false,
      a: x(j),
      b: y(j),
    })
    return
  }
  if (k === 'spring') {
    p.hit = time
    tone(5)
    const sign = r === 2 ? -1 : 1
    // Launch two cells over in 0.55 s, factoring in gravity.
    Object.assign(ball, { cell: -1, a: x(i), b: y(i), vx: (sign * 168) / 0.55, vy: -275, skip: i })
    return
  }
  if (k === 'start') {
    fly()
    return
  }
  if (k === 'funnel') {
    ball.funnelSign = dir === 2 ? -1 : 1
    dir = 1
  } else if (k === 'fan') {
    dir = 1
  } else {
    const left = (r + 2) % 4,
      right = (r + (k === 'slope' ? 1 : 0)) % 4
    const start = k === 'turn' ? (r + 3) % 4 : left
    if (from === start) dir = right
    else if (from === right) {
      rev = true
      dir = start
    } else if (k === 'belt' || k === 'boost' || k === 'rail' || k === 'key') dir = r
    else {
      fly()
      return
    }
  }
  if (k === 'key') {
    tone(p.n)
    burst(i, '♪', colors[p.n])
  }
  if (k === 'fan') tone(2)
  p.hit = time
  if (k === 'boost') {
    ball.v = 520
    dir = r
    rev = false
  }
  if (k === 'belt') {
    ball.v = 310
    dir = r
    rev = false
  }
  Object.assign(ball, { cell: i, kind: k, dir, rev, r, t: 0 })
}
function step(dt) {
  time += dt
  if ((waiting > 0 || auto) && time >= next && balls.length < 170) {
    fire()
    if (waiting) waiting--
    next = time + (waiting ? 0.072 : 0.52)
  }
  for (const b of balls) {
    if (time - b.born > 22) {
      b.done = true
      continue
    }
    if (b.cell === -1) {
      b.vy += 1000 * dt
      b.b += b.vy * dt
      b.a += b.vx * dt
      if (b.b > H + 12 || b.a < -12 || b.a > W + 12) {
        b.done = true
        continue
      }
      const i = cell(b.a, b.b)
      if (i !== b.skip) b.skip = -1
      if (i >= 0 && i !== b.skip && grid[i] && b.vy > 0 && b.b >= y(i) - 5) {
        b.skip = i
        b.v = Math.max(220, Math.min(400, Math.hypot(b.vx, b.vy)))
        enter(b, i, 1)
        if (b.cell === i && ['rail', 'key', 'boost', 'belt', 'fan'].includes(grid[i].kind)) b.t = 0.5
      }
      continue
    }
    const k = b.kind
    b.v += (245 - b.v) * dt * 1.8
    b.t += dt * (k === 'funnel' ? 1.33 : k === 'fan' ? 3 : b.v / (k === 'turn' ? 66 : k === 'slope' ? 59 : 84))
    const t = Math.min(1, b.t)
    const [a, c] = rotate(point(k, b.rev ? 1 - t : t), b.r)
    b.a = x(b.cell) + (k === 'funnel' ? b.funnelSign : 1) * a
    b.b = y(b.cell) + c
    if (b.t >= 1) {
      const [dx, dy] = directions[b.dir]
      enter(b, cell(b.a + dx, b.b + dy), b.dir)
    }
  }
  balls = balls.filter((b) => !b.done)
  effects = effects.filter((e) => time - e.t < 0.54)
}

// Draw the same toy parts on the board, in the parts tray and under the finger.
let c = board
function dot(a, b, r, col, ry = r) {
  c.fillStyle = col
  c.beginPath()
  c.ellipse(a, b, r, ry, 0, 0, 2 * pi)
  c.fill()
}
function box(a, b, w, h, r, col) {
  c.fillStyle = col
  c.beginPath()
  c.roundRect(a, b, w, h, r)
  c.fill()
}
function path(d, col, width = 0) {
  const p = new Path2D(d)
  if (width) {
    c.strokeStyle = col
    c.lineWidth = width
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.stroke(p)
  } else {
    c.fillStyle = col
    c.fill(p)
  }
}
function label(s, a, b, size, col = 'white') {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = 'bold ' + size + 'px "Trebuchet MS","Microsoft YaHei",sans-serif'
  c.fillStyle = col
  c.fillText(s, a, b)
}
function toy(a, b, r, col) {
  dot(a, b + 2, r, '#18377840')
  dot(a, b, r, col)
  dot(a - 1, b - 1, r * 0.83, '#ffffff24')
  dot(a - r * 0.3, b - r * 0.35, r * 0.26, 'white')
  dot(a + r * 0.27, b - r * 0.56, r * 0.11, '#ffffffdf')
}
function eyes(a, b) {
  dot(a - 9, b, 2.7, '#362f53', 4)
  dot(a + 9, b, 2.7, '#362f53', 4)
  c.save()
  c.translate(a, b)
  path('M-4 4Q0 10 4 4', '#362f53', 2.5)
  c.restore()
}
function tube(d, base, light) {
  c.save()
  c.translate(0, 4)
  path(d, '#305a9237', 30)
  c.restore()
  path(d, base, 31)
  path(d, light, 24)
  path(d, base, 15)
  path(d, '#ffffff51', 12)
}
function drawPart(p, a, b, icon = false) {
  c.save()
  c.translate(a, b)
  const k = p.kind
  const age = time - (p.hit ?? -8)
  const hit = icon ? 0 : Math.max(0, 1 - age * 4)
  if (hit) dot(0, 0, 41, '#fff9')
  if (['turn', 'slope', 'rail', 'boost', 'portal', 'belt', 'start'].includes(k)) c.rotate((pi * p.r) / 2)
  if (k === 'turn') tube('M0 -42 A42 42 0 0 0 42 0', '#087ac0', '#6dedff')
  if (k === 'slope') tube('M-42 0L0 42', '#087ac0', '#6dedff')
  if (k === 'rail') tube('M-42 0H42', '#087ac0', '#6dedff')
  if (k === 'key') {
    c.save()
    c.rotate((pi * p.r) / 2)
    tube('M-42 0H42', '#087ac0', '#6dedff')
    c.restore()
    c.translate(0, hit * 6)
    box(-34, -25, 68, 64, 14, '#22497844')
    box(-34, -30, 68, 64, 14, colors[p.n])
    box(-34, -30, 68, 64, 14, '#481e5939')
    box(-34, -33, 68, 60, 14, colors[p.n])
    box(-26, -29, 52, 7, 4, '#ffffff71')
    dot(-24, 16, 3, '#fff7')
    dot(24, 16, 3, '#fff7')
    label(notes[p.n], 0, 1, 22, '#5e274654')
    label(notes[p.n], 0, -1, 22)
  }
  if (k === 'belt' || k === 'boost') {
    const belt = k === 'belt'
    tube('M-42 0H42', belt ? '#3d5ca4' : '#ef680f', belt ? '#9da8ef' : '#ffde50')
    box(-37, -20, 74, 42, 14, belt ? '#304983' : '#fc8e16')
    if (belt) {
      box(-34, -17, 68, 34, 14, '#627ac2')
      for (let j = 0; j < 5; j++) box(-32 + ((13 * j + (icon ? 0 : time * 31)) % 65), -14, 4, 28, 2, '#334a8c')
    }
    for (let j = -1; j <= 1; j++) {
      c.save()
      c.translate(j * 19, 0)
      c.globalAlpha = icon ? 1 : 0.72 + 0.28 * Math.sin(9 * time - j * 2)
      path('M-5 -10L5 0L-5 10', 'white', 6)
      c.restore()
    }
  }
  if (k === 'funnel') {
    if (p.n) c.scale(-1, 1)
    tube('M0 6V42', '#a64ca7', '#ffd8fc')
    path('M-41 -20L-13 21Q0 33 13 21L41 -20Z', '#b944ad')
    path('M-37 -20L-11 16Q3 27 15 10L34 -20Z', '#f57cd8')
    dot(0, -20, 41, '#b944ad', 18)
    dot(0, -22, 39, '#ffd1fc', 16)
    dot(0, -21, 35, '#de5ebf', 12)
    dot(0, -17, 22, '#af329e', 7)
    dot(0, -15, 11, '#722576', 4)
    box(-4, 3, 8, 13, 4, '#ffffff80')
  }
  if (k === 'fan') {
    tube('M0 -42V42', '#087ac0', '#6dedff')
    c.rotate(icon ? 0.25 : time * 1.7 - 4 * hit)
    for (let j = 0; j < 4; j++) {
      c.rotate(pi / 2)
      path('M0 0Q-32 -8 -14 -33Q-9 -40 5 -36L6 -5Z', colors[j * 2])
      path('M0 0Q-14 -13 -3 -34L6 -35Z', '#ffffff80')
    }
    toy(0, 0, 12, '#ffbf28')
  }
  if (k === 'spring') {
    if (p.r) c.scale(-1, 1)
    box(-32, 19, 64, 16, 7, '#13579c')
    box(-30, 19, 60, 9, 4, '#349bf0')
    c.save()
    c.translate(0, 20)
    c.scale(1, 1 + hit * 0.42)
    path('M-17 0L20 -7L-20 -16L20 -24L-16 -32', '#4761a4', 6)
    path('M-17 0L20 -7L-20 -16L20 -24L-16 -32', '#acddff', 2)
    box(-35, -43, 70, 18, 8, '#ef6425')
    box(-35, -44, 70, 12, 5, '#ffbf20')
    c.restore()
    path('M-5 10L11 -6M11 6V-6H-2', '#ef4711', 8)
    path('M-5 10L11 -6M11 6V-6H-2', 'white', 4)
  }
  if (k === 'portal') {
    dot(0, 0, 35, '#6935bd')
    dot(0, 0, 30, '#ac78fc')
    dot(0, 0, 24, '#452286')
    c.save()
    c.rotate(icon ? 0 : time * 2)
    for (let j = 0; j < 3; j++) {
      path('M-4 -17Q17 -16 14 6', '#e7c7ff', 4)
      dot(0, -30, 3, 'white')
      c.rotate((2 * pi) / 3)
    }
    c.restore()
    path('M25 -9L37 0L25 9', 'white', 5)
  }
  if (k === 'start') {
    tube('M0 0V42', '#e82d51', '#ffcdbf')
    box(-33, -31, 66, 53, 19, '#b82955')
    box(-33, -36, 66, 51, 19, '#fa4d5f')
    box(-27, -31, 54, 31, 15, '#882552')
    toy(-13, -15, 11, '#ffbc21')
    toy(10, -15, 11, '#59bbff')
    toy(0, -15, 13, '#ff3d48')
    if (auto && !icon) {
      label('Ⅱ', 0, 10, 18)
    } else path('M-8 6L0 14L8 6', 'white', 4)
  }
  if (k === 'goal') {
    c.translate(0, -8 * hit)
    path('M-20 -20H-36Q-33 4 -12 3M20 -20H36Q33 4 12 3M0 5V23', '#ed8514', 8)
    box(-24, 21, 48, 14, 5, '#83431b')
    box(-14, 24, 28, 7, 3, '#ffbe21')
    path('M-26 -27H26Q25 19 0 19Q-25 19 -26 -27', '#eb8712')
    path('M-23 -27H23Q22 14 0 14Q-22 14 -23 -27', '#ffd239')
    box(-30, -31, 60, 10, 5, '#ffac12')
    box(-25, -30, 50, 3, 2, '#fff7a9')
    eyes(0, -8)
  }
  c.restore()
}
function size() {
  const ratio = Math.min(2.5, window.devicePixelRatio || 1)
  play.width = Math.floor(W * ratio)
  play.height = Math.floor(H * ratio)
  board.setTransform(ratio, 0, 0, ratio, 0, 0)
}
function paint() {
  c = board
  const sky = c.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, '#91ddfc')
  sky.addColorStop(1, '#dcf8ff')
  box(0, 0, W, H, 0, sky)
  for (const [a, b] of [
    [194, 53],
    [560, 118],
    [289, 250],
    [635, 447],
    [122, 451],
  ]) {
    dot(a, b, 65, '#ffffff77', 16)
    dot(a - 23, b - 12, 29, '#ffffff77')
    dot(a + 18, b - 5, 22, '#ffffff77')
  }
  for (let i = 0; i < 63; i++) {
    dot(x(i), y(i) + 1, 5, '#62a9dc74')
    dot(x(i), y(i), 4, '#ffffffc0')
    if (selected || drag?.moved)
      box(x(i) - 40, y(i) - 40, 80, 80, 9, drag?.over === i ? '#fff699cf' : '#ffffff47')
  }
  grid.forEach((p, i) => {
    if (p && !(drag?.moved && drag.from === i)) drawPart(p, x(i), y(i))
  })
  for (const b of balls) {
    toy(b.a, b.b, 12, b.color)
  }
  for (const e of effects) {
    const t = (time - e.t) / 0.54
    c.globalAlpha = 1 - t * t
    label(e.text, x(e.i) + 10 * Math.sin(pi * t), y(e.i) - 27 - t * 47, 36, 'white')
    label(e.text, x(e.i) + 10 * Math.sin(pi * t), y(e.i) - 27 - t * 47, 31, e.color)
  }
  c.globalAlpha = 1
}
let previous = 0
function animate(now) {
  let dt = Math.min(0.08, (now - previous) * 0.001) * (slow ? 0.24 : 1)
  previous = now
  while (dt > 0) {
    const d = Math.min(dt, 0.008)
    step(d)
    dt -= d
  }
  paint()
  requestAnimationFrame(animate)
}

function choose(k) {
  selected = selected === k ? '' : k
  document
    .querySelectorAll('[data-kind]')
    .forEach((el) => el.setAttribute('aria-pressed', el.dataset.kind === selected))
  $('#erase').setAttribute('aria-pressed', selected === 'erase')
  tip(!selected ? '' : selected === 'erase' ? '点一下不要的零件就能擦掉' : '点格子放入' + names[k])
}
function place(i, p, from = -1) {
  record()
  if (from >= 0) grid[from] = grid[i]
  if (p?.kind === 'start' && from < 0) {
    grid = grid.map((q) => (q?.kind === 'start' ? null : q))
  }
  grid[i] = p
  if (p?.kind === 'key') tone(p.n, true)
  choose('')
  update()
  if (p?.kind === 'portal' && grid.filter((q) => q?.kind === 'portal').length === 1) tip('再放一个传送门吧！')
}
function tap(i) {
  if (selected) {
    place(i, selected === 'erase' ? null : piece(selected))
    return
  }
  const p = grid[i]
  if (!p) {
    tip('选个零件，放到这里吧！')
    return
  }
  if (p.kind === 'start') {
    auto = !auto
    next = time
    tip(auto ? '自动发球啦！再点一下暂停' : '自动发球已暂停')
    return
  }
  if (p.kind === 'goal' || p.kind === 'fan' || p.kind === 'funnel') {
    p.hit = time
    tone(4, true)
    tip('拖着零件换个位置吧！')
    return
  }
  record()
  if (p.kind === 'key') {
    p.n = (p.n + 1) % 8
    p.hit = time
    tone(p.n, true)
    burst(i, '♪', colors[p.n])
  } else if (p.kind === 'spring') p.r = 2 - p.r
  else p.r = (p.r + 1) % 4
  update()
}
function icon(p) {
  const canvas = document.createElement('canvas')
  canvas.width = 216
  canvas.height = 180
  c = canvas.getContext('2d')
  c.scale(1.8, 1.8)
  drawPart(p, 60, 50, true)
  c = board
  return canvas
}
function at(e) {
  const r = play.getBoundingClientRect()
  return cell(((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height)
}
function down(e, k) {
  if (drag) return
  unlock()
  const i = k ? -1 : at(e)
  const p = k ? piece(k) : grid[i]
  drag = { id: e.pointerId, p, k, from: i, x: e.clientX, y: e.clientY }
  e.currentTarget.setPointerCapture(e.pointerId)
}
function release() {
  $('#ghost')?.remove()
  drag = null
}
document.addEventListener('pointermove', (e) => {
  if (drag?.id !== e.pointerId) return
  const d = drag
  if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7) {
    d.moved = true
    if (d.p) {
      const ghost = icon(d.p)
      ghost.id = 'ghost'
      document.body.append(ghost)
    }
  }
  if (d.moved) {
    d.over = at(e)
    const ghost = $('#ghost')
    if (ghost) {
      ghost.style.left = e.clientX + 'px'
      ghost.style.top = e.clientY + 'px'
    }
  }
})
document.addEventListener('pointercancel', release)
document.addEventListener('pointerup', (e) => {
  if (e.pointerId !== drag?.id) return
  const i = at(e),
    d = drag
  release()
  if (d.moved) {
    if (i >= 0 && i !== d.from && d.p) place(i, d.p, d.from)
  } else if (d.k) choose(d.k)
  else if (i >= 0) tap(i)
})
for (const [k, name] of Object.entries(names)) {
  const btn = document.createElement('button')
  btn.dataset.kind = k
  btn.append(icon(piece(k)), name)
  btn.onpointerdown = (e) => down(e, k)
  btn.onclick = (e) => {
    if (e.detail === 0) choose(k)
  }
  $('#parts').append(btn)
}
play.onpointerdown = (e) => down(e)
$('#erase').onclick = () => choose('erase')
$('#undo').onclick = () => {
  if (undo.length) {
    grid = JSON.parse(undo.pop())
    clearBalls()
    choose('')
    update()
  }
}
$('#reset').onclick = () => {
  record()
  grid = demo()
  clearBalls()
  choose('')
  update()
  tip('示范轨道回来啦！可撤销')
}
$('#blank').onclick = () => {
  record()
  grid = Array(63).fill(null)
  grid[0] = piece('start')
  grid[62] = piece('goal')
  clearBalls()
  choose('')
  update()
  tip('从头搭一条吧！点撤销可找回')
}
$('#help').onclick = () => $('dialog').showModal()
$('#music').onclick = () => {
  sound = !sound
  unlock()
  tone(2, true)
  $('#music').setAttribute('aria-pressed', sound)
}
if (!(window.AudioContext || window.webkitAudioContext)) $('#music').remove()
$('#slow').onclick = () => {
  slow = !slow
  $('#slow').setAttribute('aria-pressed', slow)
}
$('#one').onclick = () => {
  unlock()
  fire()
}
$('#many').onclick = () => {
  unlock()
  waiting += 100
  next = time
}
$('#stop').onclick = () => {
  clearBalls()
  tip('弹珠都收好啦！')
}
size()
choose('')
update()
requestAnimationFrame(animate)
