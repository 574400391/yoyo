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
  for (let i = 0; i < 5; i++) {
    ctx.rotate(tau / 5)
    oval(0, -r * 0.46, 2.3, 2.3, ink)
  }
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
  const bodyPaint = ctx.createLinearGradient(0, -116, 0, 12)
  bodyPaint.addColorStop(0, 'white')
  bodyPaint.addColorStop(0.12, c.color)
  bodyPaint.addColorStop(0.85, c.color)
  bodyPaint.addColorStop(1, '#62263b')
  move(c.body === 1 ? 51 : 17, 0)
  path('M-111 -39L-78 -101Q-71 -116 -48 -116H29Q47 -115 54 -99L90 -39Z', bodyPaint, ink, 6)
  path('M-87 -49L-62 -96Q-58 -102 -48 -102H28Q34 -102 41 -92L64 -49Z', '#a9edff', ink, 4)
  path('M-59 -55L-31 -96H-13L-40 -55Z', white)
  path('M-14 -101V-52', null, ink, 6)

  pop()
  rect(-w, -48, 2 * w, 60, 20, bodyPaint, ink, 6)
  rect(-w + 10, -40, 2 * w - 20, 8, 4, '#ffffff66')
  rect(-w + 4, -5, 2 * w - 8, 14, 8, '#0002')
  rect(-w - 8, -8, 2 * w + 16, 18, 8, steel, ink, 5)
  if (c.body === 1) {
    rect(-w - 7, -94, 137, 60, 8, c.color, ink, 5)
    for (let j = 0; j < 4; j++) rect(-w + 10 + 31 * j, -85, 10, 40, 4, '#0002')
  }
  if (c.body === 2) rect(-w + 4, -74, 72, 28, 6, c.color, ink)
  if (c.body === 3) for (let j = 0; j < 3; j++) rect(-w + 5 + j * 31, -65, 26, 16, 4, c.color, ink)

  rect(-w + 3, -36, 14, 24, 7, red, ink, 3)
  path('M85 -29Q97 -13 110 -29', null, ink, 4)
}

const garage = new Image(),
  hills = new Image()
garage.src = 'garage.webp'
hills.src = 'hills.webp'
function landscape(scroll) {
  if (hills.naturalWidth) {
    const w = Math.max(W * 1.2, H * 2.4)
    ctx.drawImage(hills, -(w - W) * (0.5 + 0.5 * Math.sin(scroll * 0.00048 - 1.6)), 0, w, H)
  } else rect(0, 0, W, H, 0, '#87d8ff')
}
function axle(car, i) {
  const width = lengthOf(car) - 30
  return car.n === 1 ? 0 : ((i * 2) / (car.n - 1) - 1) * width
}
function wheelScale(car) {
  if (car.n === 1) return 1
  const spacing = axle(car, 1) - axle(car, 0)
  return Math.min(1, spacing / (2 * radius(car) + 7))
}
function clearance(car) {
  return Math.max(
    car.body === 2 ? 51 : 0,
    car.float ? 45 : 0,
    (radius(car) + 2) * wheelScale(car) + 8 + (car.wheel === 3 ? 20 : 0),
  )
}
// Locations are relative to the chassis. A saved coordinate follows the car on every course.
function mounts(car) {
  const w = lengthOf(car),
    list = []
  function add(k, x, y, s = 1, i = 0) {
    if (!car[k]) return
    const id = k + i,
      offset = car.locations?.[id]
    if (offset) {
      x = offset.x * w
      y = offset.y
    }
    list.push({ k, id, x, y, s, i })
  }
  add('flag', -w + 16, car.body === 1 ? -133 : -88)
  add('crane', w - 16, -92, 1.52)
  add('motor', -w + 48, car.body === 1 ? -116 : -70)
  add('jet', -w, -22, 1.16)
  add('light', w - 7, -25, 0.88)
  add('sticker', 0, -23, 0.8)
  add('wing', -36, -48, 1.45)
  add('eyes', car.body === 1 ? 72 : 38, -76, 0.99)
  for (let i = 0; i < car.prop; i++) add('prop', (i - (car.prop - 1) / 2) * 96, -147, 1, i)
  for (let i = 0; i < car.balloon; i++)
    add('balloon', (i - (car.balloon - 1) / 2) * 55 - 8, car.prop ? -206 : -175, 1, i)
  add('scoop', w + 43, 7, 1.34)
  for (let i = 0; i < car.float; i++) add('float', (i - (car.float - 1) / 2) * 138, 32, 1.36, i)
  return list
}
function vehicle(car, spin = 0, a = 0) {
  const list = mounts(car)
  for (const m of list) {
    if (m.y < -118) {
      path(`M${m.x} ${m.y}L${m.x * 0.75} -49`, null, ink, m.k === 'prop' ? 9 : 3)
      if (m.k === 'prop') path(`M${m.x} ${m.y}L${m.x * 0.75} -49`, null, steel, 4)
    }
  }
  chassis(car)
  for (const { k, id, x, y, s } of list) {
    if (!testing && drag?.id === id && drag.moved) continue
    move(x, y, k === 'scoop' && a ? -0.22 * Math.sin(t * 4) : k === 'balloon' ? Math.sin(t * 2) * 0.06 : 0, s)
    part(k, k === 'prop' ? t * 3 : a)
    pop()
  }
  for (let i = 0; i < car.n; i++) {
    const x = axle(car, i),
      s = wheelScale(car)
    const y = clearance(car) - (radius(car) + 2) * s
    if (car.wheel === 3) {
      move(x, y)
      path('M0 -8L-10 -22L10 -29L-10 -36L10 -43L-6 -50', null, ink, 7)
      path('M0 -8L-10 -22L10 -29L-10 -36L10 -43L-6 -50', null, '#89ef77', 3)
      pop()
    }
    move(x, y, 0, s)
    wheel(car.wheel, spin)
    pop()
  }
}
let view
function workshop(car) {
  if (garage.naturalWidth) ctx.drawImage(garage, 0, 0, W, H)
  else rect(0, 0, W, H, 0, '#bdeafe')
  const floor = H * 0.78,
    w = lengthOf(car)
  const s = Math.min(
    1.57,
    (W * 0.91) / (2 * w + 112),
    (floor - 68) / (clearance(car) + (car.balloon ? 250 : 178)),
  )
  const x = W / 2 - (car.scoop ? 35 * s : 0),
    y = floor - clearance(car) * s
  view = { x, y, s }
  const wide = Math.min(W * 0.91, (w + 68) * s * 2)
  rect(W / 2 - wide / 2, floor - 1, wide, 22, 10, '#234365', ink)
  rect(W / 2 - wide / 2, floor - 2, wide, 12, 6, yellow, ink, 3)
  oval(x, floor, w * s * 1.04, 10, '#15293f66')
  move(x, y, 0, s)
  vehicle(car)
  if (drag?.moved) {
    const a = localPoint(drag.x, drag.y)
    const ok = inside(a)
    ctx.setLineDash([10, 7])
    rect(-w - 28, -154, 2 * w + 56, 209, 30, '#ffffff28', ok ? '#00ca7b' : '#fff', 4)
    ctx.setLineDash([])
    move(a.x, a.y)
    if (drag.k === 'wheel') wheel(drag.i, 0)
    else if (drag.k === 'body') chassis({ ...car, body: drag.i })
    else part(drag.k)
    pop()
  }
  pop()
}
