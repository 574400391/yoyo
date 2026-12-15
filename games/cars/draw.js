const ink = '#173763',
  white = '#fff',
  yellow = '#ffca22',
  red = '#ff5143',
  blue = '#3093ff',
  steel = '#99b8d7'
const paints = [red, '#ff9725', yellow, '#3cc983', blue, '#a77bff', '#ff76b7']
let ctx,
  t = 0,
  W,
  H
const tau = Math.PI * 2
function paint(fill, stroke, l = 4, p) {
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  if (fill) {
    ctx.fillStyle = fill
    p ? ctx.fill(p) : ctx.fill()
  }
  if (stroke) {
    ctx.lineWidth = l
    ctx.strokeStyle = stroke
    p ? ctx.stroke(p) : ctx.stroke()
  }
}
function rect(x, y, w, h, r, fill, stroke, l) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  paint(fill, stroke, l)
}
function oval(x, y, a, b, fill, stroke, l) {
  ctx.beginPath()
  ctx.ellipse(x, y, a, b, 0, 0, tau)
  paint(fill, stroke, l)
}
function path(d, f, s, l) {
  paint(f, s, l, new Path2D(d))
}
function move(x, y, angle = 0, scale = 1) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(scale, scale)
}
function pop() {
  ctx.restore()
}
function star(x, y, r, fill = yellow, s = ink) {
  move(x, y, 0, r / 20)
  path('M0 -21L6 -8L21 -6L11 5L13 20L0 13L-13 20L-11 5L-21 -6L-6 -8Z', fill, s, 3)
  pop()
}
function radius(c) {
  return [32, 54, 38, 33][c.wheel]
}
function lengthOf(c) {
  return [142, 164, 153, 201][c.body]
}
function wheel(type, a) {
  move(0, 0, a)
  let r = [32, 54, 38, 33][type]
  if (type === 2) path('M-6 -40Q0 -48 6 -40L40 20Q46 32 33 32H-33Q-46 32 -40 20Z', '#334665', ink, 5)
  else {
    oval(0, 0, r, r, '#314863', ink, 5)
    for (let i = 0; i < 14; i++) {
      ctx.rotate(tau / 14)
      rect(-4, -r - 2, 9, 6, 2, '#162c4a')
    }
    oval(0, 0, r * 0.74, r * 0.74, '#476583')
  }
  oval(0, 0, r * 0.59, r * 0.59, type === 3 ? '#6bea89' : white, ink, 4)
  oval(0, 0, r * 0.33, r * 0.33, yellow, ink, 3)
  oval(-2, -2, 3, 3, white)
  pop()
}
function part(k, a = 0) {
  if (k === 'motor') {
    rect(-28, -17, 56, 38, 7, '#576e91', ink)
    for (let i = -1; i <= 1; i++) rect(i * 16 - 6, -24, 12, 20, 4, steel, ink, 3)
    rect(-22, -1, 44, 15, 5, red, ink, 3)
    path('M3 -9L-9 6H-2L-4 18L10 1H3Z', yellow, ink, 1.5)
  }
  if (k === 'prop') {
    rect(-6, -4, 12, 30, 3, steel, ink)
    move(0, 0, 0, 1)
    ctx.scale(Math.cos(a * 3), 1)
    for (let i = 0; i < 2; i++) {
      ctx.rotate(Math.PI)
      rect(0, -8, 46, 16, 8, red, ink)
      rect(30, -6, 6, 12, 0, white)
    }
    pop()
    oval(0, 0, 10, 10, yellow, ink)
  }
  if (k === 'jet') {
    if (a) path('M-15 -12Q-38 -21 -67 0Q-49 18 -15 12', '#ff812c', yellow, 5)
    rect(-31, -14, 24, 28, 4, steel, ink)
    rect(-18, -18, 48, 36, 12, red, ink)
    rect(-7, -15, 9, 30, 1, white)
  }
  if (k === 'scoop') {
    path('M-38 -5L-4 3', null, ink, 16)
    path('M-38 -5L-4 3', null, steel, 8)
    path('M-9 -35Q-14 12 38 22H1Q-25 18 -23 -28Z', yellow, ink)
    path('M-13 15Q0 23 38 22', null, '#d68810', 4)
    oval(-17, -2, 5, 5, steel, ink, 2)
  }
  if (k === 'crane') {
    path('M27 -32V8Q39 22 26 26Q17 27 17 19', null, ink, 5)
    path('M-38 27L24 -42Q42 -45 38 -28L-21 32Z', yellow, ink)
    oval(27, -32, 6, 6, steel, ink, 3)
    path('M-26 23L2 -7', null, '#e48318', 6)
  }
  if (k === 'wing') {
    path('M41 21L-50 -39Q-44 -4 -29 -3Q-34 8 -15 12Q-7 29 41 21Z', white, ink)
    path('M-23 -8L17 13L-9 8', '#99e1ff', blue, 3)
  }
  if (k === 'balloon') {
    path('M0 17L0 68', null, ink, 3)
    oval(0, -8, 24, 31, red, ink)
    oval(-9, -21, 6, 9, '#ffbeb8')
    rect(-4, 22, 8, 6, 3, yellow, ink, 2)
  }
  if (k === 'float') {
    rect(-47, -12, 94, 24, 12, '#ff9036', ink)
    for (let i of [-26, 20]) rect(i, -10, 8, 20, 1, white)
  }
  if (k === 'eyes') {
    for (let i of [-15, 15]) {
      oval(i, 0, 15, 18, white, ink, 3)
      oval(i + 4, 2, 8, 11, ink)
      oval(i + 6, -2, 3, 4, white)
    }
  }
  if (k === 'light') {
    rect(-11, -22, 22, 46, 9, ink)
    rect(-7, -18, 14, 34, 7, '#fff28c')
    rect(-5, -16, 8, 14, 4, white)
  }
  if (k === 'flag') {
    path('M9 34L9 -36', null, ink, 5)
    path('M8 -34L-39 -22L8 -8Z', red, ink)
    oval(9, -37, 6, 6, yellow, ink, 3)
    star(-7, -22, 6, white, null)
  }
  if (k === 'sticker') star(0, 0, 23, yellow, white)
}
function chassis(c) {
  const w = lengthOf(c)
  if (c.body === 2) {
    rect(-w, 0, w * 2, 47, 24, '#49576a', ink, 6)
    for (let i = -3; i <= 3; i++) oval(i * 40, 23, 16, 16, steel, ink)
    for (let i = -7; i <= 7; i++) rect(i * 18 - 5, 43, 12, 7, 2, ink)
  }
  move(c.body === 1 ? 51 : 17, 0)
  path('M-111 -39L-78 -101Q-71 -116 -48 -116H29Q47 -115 54 -99L90 -39Z', c.color, ink, 6)
  path('M-87 -49L-62 -96Q-58 -102 -48 -102H28Q34 -102 41 -92L64 -49Z', '#a9edff', ink, 4)
  path('M-59 -55L-31 -96H-13L-40 -55Z', white)
  path('M-14 -101V-52', null, ink, 6)
  if (c.eyes) {
    move(21, -75, 0, 0.9)
    part('eyes')
    pop()
  }
  pop()
  rect(-w, -48, 2 * w, 60, 20, c.color, ink, 6)
  rect(-w + 10, -40, 2 * w - 20, 8, 4, '#ffffff66')
  rect(-w + 4, -5, 2 * w - 8, 14, 8, '#0002')
  rect(-w - 8, -8, 2 * w + 16, 18, 8, steel, ink, 5)
  if (c.body === 1) {
    rect(-w - 7, -94, 137, 60, 8, c.color, ink, 5)
    for (let j = 0; j < 4; j++) rect(-w + 10 + 31 * j, -85, 10, 40, 4, '#0002')
  }
  if (c.body === 2) rect(-w + 4, -74, 72, 28, 6, c.color, ink)
  if (c.body === 3) for (let j = 0; j < 3; j++) rect(-w + 5 + j * 31, -65, 26, 16, 4, c.color, ink)
  if (c.sticker) {
    move(0, -21, 0, 0.76)
    part('sticker')
    pop()
  }
  rect(-w + 3, -36, 14, 24, 7, red, ink, 3)
  path('M85 -29Q97 -13 110 -29', null, ink, 4)
}
function vehicle(c, spin = 0, a = 0) {
  let w = lengthOf(c)
  function draw(k, x, y, s = 1, rot = 0) {
    if (c[k]) {
      move(x, y, rot, s)
      part(k, a)
      pop()
    }
  }
  draw('flag', -w + 13, c.body === 1 ? -128 : -82)
  for (let i = 0; i < c.balloon; i++) {
    const x = (i - (c.balloon - 1) / 2) * 52
    draw('balloon', x - 30, -177, 1, 0.08 * Math.sin(t * 2 + i))
  }
  draw('crane', w - 19, -91, 1.55)
  chassis(c)
  draw('motor', -w + 46, c.body === 1 ? -116 : -68)
  draw('jet', -w - 5, -23)
  draw('light', w - 5, -26, 0.76)
  draw('wing', -33, -49, 1.55)
  for (let i = 0; i < c.prop; i++) {
    const x = (i - (c.prop - 1) / 2) * 95
    rect(x - 5, -137, 10, 93, 4, steel, ink, 3)
    draw('prop', x, -144)
  }
  draw('scoop', w + 49, 14, 1.4, a ? -0.2 * Math.sin(t * 4) : 0)
  for (let i = 0; i < c.n; i++) {
    const x = c.n === 1 ? 0 : ((i / (c.n - 1)) * 2 - 1) * (w - 37)
    const y = (c.body === 2 ? 16 : 5) + (c.wheel === 3 ? 19 + Math.cos(t * 5 + i) * 4 : 0)
    if (c.wheel === 3) {
      move(x, y)
      path('M0 -8L-10 -24L10 -32L-10 -40L10 -48L-6 -54', null, ink, 7)
      path('M0 -8L-10 -24L10 -32L-10 -40L10 -48L-6 -54', null, '#89ef77', 3)
      pop()
    }
    move(x, y)
    wheel(c.wheel, spin)
    pop()
  }
  for (let i = 0; i < c.float; i++) draw('float', (i - (c.float - 1) / 2) * 137, 38, 1.38)
}
function landscape(scroll) {
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.76)
  sky.addColorStop(0, '#6acaff')
  sky.addColorStop(1, '#d5faff')
  rect(0, 0, W, H, 0, sky)
  const sun = W * 0.73
  oval(sun, 93, 52, 52, '#fff8b5')
  oval(sun, 93, 42, 42, '#ffdc58')
  for (let i = -1; i < W / 310 + 2; i++) {
    let x = i * 310 - ((scroll * 0.06) % 310),
      y = 61 + ((i + 100 + Math.trunc((scroll * 0.06) / 310)) % 2) * 57
    oval(x, y, 62, 16, white)
    oval(x - 19, y - 9, 27, 25, white)
    oval(x + 16, y - 16, 31, 32, white)
  }
  for (let i = -1; i < W / 225 + 3; i++) {
    let x = i * 225 - ((scroll * 0.15) % 225),
      j = i + Math.trunc((scroll * 0.15) / 225)
    oval(x, 397, 195, 160 + 58 * Math.sin(j * 10), j % 2 ? '#86d1e4' : '#7ec5dc')
    oval(x, 431, 230, 140 + 27 * Math.cos(j * 5), '#77ceaf')
  }
  for (let i = -1; i < W / 116 + 2; i++) {
    let x = i * 116 - ((scroll * 0.31) % 116),
      y = 321 + 30 * Math.sin((i + Math.trunc((scroll * 0.31) / 116)) * 2.6)
    rect(x - 5, y, 10, 76, 4, '#8c8368')
    oval(x, y, 28, 42, '#46b693')
    oval(x - 5, y - 9, 24, 29, '#70db97')
    oval(x, 404, 127, 50, '#5bc881')
  }
}
function pillar(x) {
  move(x, 0)
  rect(-80, 0, 160, H, 0, '#5677a0', ink)
  rect(-34, 0, 80, H, 0, '#6f98be', ink)
  for (let i = 0; i < 6; i++) {
    rect(-27, 18 + i * 61, 65, 54, 5, '#52759b')
    oval(54, 36 + i * 61, 5, 5, '#ace4ff', ink, 2)
  }
  rect(-88, H * 0.57, 176, 94, 7, '#ffc82f', ink)
  for (let i = 0; i < 4; i++) {
    move(i * 42 - 83, H * 0.57 + 48, 0.35)
    rect(0, -45, 22, 90, 0, '#243451')
    pop()
  }
  pop()
}
function workshop(c) {
  landscape(0)
  const base = H * 0.755
  const width = Math.min(W * 0.82, 825),
    edge = (W - width) / 2
  rect(0, 0, W, H, 0, '#293c5712')
  for (let side of [0, 1]) {
    move(side ? W : 0, 0)
    if (side) ctx.scale(-1, 1)
    rect(0, 0, edge, base, 0, '#427290')
    for (let i = 0; i < 19; i++) rect(0, i * 21, edge, 4, 0, '#2f5672')
    pillar(edge - 76)
    if (edge > 116) {
      rect(0, base - 120, edge - 50, 122, 6, '#d85c39', ink)
      for (let i = 0; i < 3; i++) {
        rect(4, base - 105 + i * 34, edge - 62, 28, 5, '#ff8748', ink, 3)
        rect((edge - 60) / 2 - 15, base - 100 + i * 34, 30, 6, 3, white)
      }
      for (let i = 0; i < 2; i++) {
        move(30 + i * 46, base - 169, 0, 0.8)
        rect(-20, -25, 40, 70, 8, i ? yellow : blue, ink)
        rect(-12, -37, 24, 12, 3, steel, ink)
        star(0, 8, 12)
        pop()
      }
    }
    pop()
  }
  rect(0, 0, W, 44, 0, '#3b5b81', ink)
  rect(0, 7, W, 7, 0, '#779dc4')
  for (let x = W / 2 - 720; x < W + 120; x += 180) {
    rect(x - 55, 25, 110, 18, 8, '#fffbc4', '#142c52')
    rect(x - 48, 27, 96, 12, 6, white)
  }
  rect(0, base - 30, W, H - base + 30, 0, '#738eb1', ink)
  for (let x = W / 2 - 1250; x < W + 300; x += 125) {
    ctx.beginPath()
    ctx.moveTo(x, base - 28)
    ctx.lineTo(x + (x - W / 2) * 0.4, H)
    paint(null, '#56759b', 3)
  }
  const lift = Math.min(W * 0.87, 628)
  move(W / 2, base)
  rect(-lift / 2 + 18, 0, lift - 36, 42, 10, '#23446a', ink, 4)
  rect(-lift / 2, -8, lift, 33, 10, '#ffb52d', ink, 5)
  rect(-lift / 2 + 8, -5, lift - 16, 7, 4, '#ffeb7e')
  for (let x of [-lift / 2 + 23, lift / 2 - 23]) {
    oval(x, 10, 6, 6, steel, ink, 2)
  }
  const s = Math.min(
    1.28,
    (W * 0.9) / (2 * lengthOf(c) + 167),
    (base - 63) / (clearance(c) + (c.balloon ? 225 : 176)),
  )
  oval(0, -10, s * lengthOf(c) * 1.25, 11, '#0b2c5566')
  move(c.scoop ? -27 * s : 0, -12 - clearance(c) * s, 0, s)
  vehicle(c)
  pop()
  pop()
}
function clearance(c) {
  const r = radius(c) + (c.body === 2 ? 16 : 5) + (c.wheel === 3 ? 19 : 0)
  return Math.max(c.body === 2 ? 50 : 0, c.float ? 54 : 0, r)
}
