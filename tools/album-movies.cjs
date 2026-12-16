// Render illustrated memories offline. Coordinates in 480-unit square; the website only needs the MP4s.
const { createCanvas, loadImage, Path2D } = require('@napi-rs/canvas')
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const root = path.resolve(__dirname, '../assets/album')
const W = 720,
  fps = 24,
  seconds = 8,
  frames = fps * seconds
const canvas = createCanvas(W, W),
  c = canvas.getContext('2d')
const { sin, cos, PI, abs, exp } = Math
const tau = 2 * PI
const clamp = (x) => Math.min(1, Math.max(0, x))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const phase = (x) => x - Math.floor(x)
const noise = (i) => phase(sin(i * 32.117 + 1.76) * 6453.12)
const mix = (a, b, u) => a + (b - a) * u
const shape = new Map()
function paint(d, color, edge, w = 1) {
  if (!shape.has(d)) shape.set(d, new Path2D(d))
  const p = shape.get(d)
  c.fillStyle = color
  c.fill(p)
  if (edge) {
    c.strokeStyle = edge
    c.lineWidth = w
    c.stroke(p)
  }
}
function ellipse(x, y, r, h, color) {
  c.beginPath()
  c.ellipse(x, y, r, h, 0, 0, tau)
  c.fillStyle = color
  c.fill()
}
function stroke(color, w) {
  c.strokeStyle = color
  c.lineWidth = w
  c.stroke()
}
function line(x, y, u, v, col, w) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(u, v)
  stroke(col, w)
}
function enter(x, y, r = 0, scale = 1) {
  c.save()
  c.translate(x, y)
  c.rotate(r)
  c.scale(scale, scale)
}
function glow(x, y, r, color) {
  const grad = c.createRadialGradient(x, y, 0, x, y, r)
  grad.addColorStop(0, color)
  grad.addColorStop(1, color.slice(0, 7) + '00')
  ellipse(x, y, r, r, grad)
}
function sparkle(x, y, r) {
  if (r < 0.3) return
  glow(x, y, r * 2, '#ffec9299')
  enter(x, y, 0, r)
  paint('M0 -1 Q.08 -.06 .85 0 Q.08 .07 0 1 Q-.08 .06 -.85 0 Q-.08 -.07 0 -1', '#fffdea')
  c.restore()
}
function glitter(t, x, y, w, h, n) {
  for (let i = 0; i < n; i++) {
    const p = phase(t * 0.7 + noise(i + 2))
    sparkle(x + noise(i + 100) * w, y + noise(i + 230) * h - 6 * p, (3 + 5 * noise(i)) * sin(p * PI) ** 8)
  }
}
// Project spinning paper petals on three depth planes. Near leaves fall past the lens faster.
function breeze(t, kind, n, speed = 1) {
  const colors = {
    leaf: ['#e76e1d', '#ed9830', '#ffcd35', '#c54624'],
    petal: ['#ff97b0', '#fff2f1', '#ffc0ce'],
    gold: ['#ffbe22', '#fff19c', '#ffe767'],
    green: ['#9ac944', '#64b360', '#e0ec7f'],
  }
  const maple =
    'M0 9L-5 11L-4 6L-13 3L-9 2L-12 -5L-4 -2L-5 -7L-2 -6L0 -14L3 -6L6 -8L5 -1L12 -6L10 1L14 3L5 6L6 10Z'
  for (let i = 0; i < n; i++) {
    const z = 1 + noise(i + 71) * 2.8,
      depth = 1 / z
    const a = noise(i + 1) * tau + t * (1.3 + depth)
    const y = -35 + 550 * phase(noise(42 + i) + t * (0.054 + 0.115 * depth) * speed) + 9 * sin(a)
    const x = -45 + 570 * phase(noise(i + 284) - t * 0.095 * speed * depth) + sin(a * 1.2) * 36 * depth
    if (x > 100 && x < 390 && y < 257 && y > 47) continue
    enter(x, y, a + sin(a * 0.85), depth * (kind === 'leaf' ? 1.65 : 1))
    c.scale(1, 0.21 + 0.79 * abs(cos(t * 2.05 + i)))
    paint(
      kind === 'leaf' ? maple : 'M-9 1Q-2 -8 9 -3Q8 7 -9 1',
      colors[kind][i % colors[kind].length],
      '#fff5c58a',
      0.65,
    )
    if (kind === 'leaf') line(0, 15, 0, -9, '#9a5729', 0.8)
    c.restore()
  }
}
function butterfly(t, x, y, size, hue = '#46bbf1', angle = 0) {
  enter(x, y + sin(t * 5) * 3, angle + 0.22 * sin(t * 3), size)
  const flap = 0.53 + 0.45 * sin(t * 22)
  for (let s of [-1, 1]) {
    c.save()
    c.scale(s * flap, 1)
    paint('M0 3C4 -2 23 0 16 11C9 22 4 11 0 3', hue, '#4c4464', 2)
    paint('M0 4Q-2 -12 17 -19C31 -24 24 -3 19 0Q12 5 0 4', hue, '#323961', 2.6)
    line(0, 3, 15, -11, '#39266894', 0.85)
    for (let j = 0; j < 3; j++) ellipse(20 - j * j, -11 - 2.5 * j, 1.45, 1.45, '#fffce6')
    ellipse(10, 8, 2.6, 2.6, '#fff9d9')
    c.restore()
    c.beginPath()
    c.moveTo(0, -4)
    c.quadraticCurveTo(s * 3, -11, s * 6, -10)
    stroke('#453453', 1)
  }
  ellipse(0, 1, 1.9, 8, '#382b49')
  c.restore()
}
function bee(t, x, y, dir) {
  enter(x, y + 6 * sin(9 * t), 0.12 * sin(t * 6), dir * 0.86)
  const flap = 5 + 4 * sin(t * 42)
  ellipse(-6, -9, 6, flap, '#e5fbfff0')
  ellipse(3, -10, 5, flap + 1, '#fffef9e0')
  ellipse(0, 0, 14, 9, '#633f22')
  ellipse(0, 0, 12.5, 8, '#ffcf33')
  for (let i of [-6, 0]) line(i, -6, i, 6, '#5f3824', 3.6)
  ellipse(8, -2, 1.65, 2, '#34293e')
  ellipse(10, 2, 2, 1, '#fa8063')
  c.restore()
}
function bubbles(t, x, y, n) {
  for (let i = 0; i < n; i++) {
    const p = phase(t * (0.125 + noise(i + 44) * 0.15) + noise(i))
    const r = 3 + 12 * noise(i + 91)
    const u = x + 55 * sin(i * 12.1) + 13 * cos(7 * p + i),
      v = y - 360 * p
    c.save()
    c.globalAlpha *= sin(p * PI)
    glow(u, v, r, '#9feaff33')
    c.beginPath()
    c.arc(u, v, r, 0, tau)
    stroke('#c1faffbc', 1.25)
    c.beginPath()
    c.arc(u, v, r * 0.8, 3.5, 4.56)
    stroke('#ffffff', 2)
    c.beginPath()
    c.arc(u, v, r * 0.9, 0.53, 1.92)
    stroke('#f4aaff', 1.6)
    ellipse(u + r * 0.5, v - r * 0.48, 1.3, 1.3, 'white')
    c.restore()
  }
}
function fish(t, x, y, scale, col) {
  enter(x, y, 0.12 * sin(t * 5), scale)
  c.scale(-1, 1)
  const flap = sin(t * 12)
  c.save()
  c.translate(-17, 0)
  c.scale(0.74 + 0.23 * flap, 1)
  c.rotate(0.24 * flap)
  paint('M1 0L-21 -17 Q-15 0 -20 15Z', col, '#ffe5ac', 1.3)
  c.restore()
  paint('M-14 -6 Q-4 -28 9 -9Z', col)
  ellipse(0, 0, 23, 13, '#ffe8af')
  ellipse(0, 0, 22, 11, col)
  for (let x of [-11, 5]) {
    c.beginPath()
    c.moveTo(x, -9)
    c.quadraticCurveTo(x - 6, 1, x, 10)
    stroke('white', 4.2)
  }
  ellipse(13, -2, 3, 3, '#422946')
  ellipse(14, -3, 1, 1, 'white')
  c.restore()
}
function birds(t, x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = sin(t * 4.6 - i * 1.3)
    enter(x - i * 41, y + 13 * i + sin(2 * t + i) * 4, -0.06 + 0.08 * a, 0.86 - 0.116 * i)
    for (const s of [-1, 1]) {
      c.beginPath()
      c.moveTo(0, 0)
      c.quadraticCurveTo(8 * s, -8 + 4 * a, s * 19, 11 * a - 4)
      stroke('#527496', 4.7)
      stroke('#fffcf2', 2.8)
    }
    c.restore()
  }
}
function surf(t, x, y, w) {
  for (let i = 0; i < 45; i++) {
    const p = phase(t * 0.85 + noise(i))
    const u = x + w * noise(i + 25) + 7 * p,
      v = y + noise(i + 72) * 44 + 4 * p
    const d = sin(p * PI) ** 3
    line(u - 5 * d, v, u + 5 * d, v, '#fbffffbc', 1.5 * d + 0.1)
    if (i % 5 === 0) sparkle(u, v, 5 * d)
  }
}
function sail(t, x, y) {
  enter(x, y + 1.2 * sin(4 * t), 0.05 * sin(t * 4))
  line(-24, 2, 28, 2, '#ffffffaa', 1.5)
  paint('M-19 -6 L18 -6 L12 0 L-12 0Z', '#b94b36', '#fff3d7')
  line(0, -36, 0, -5, '#6a5245', 1.2)
  paint('M-2 -32L-2 -8L-17 -8Q-9 -17 -2 -32', '#fffaf0')
  paint('M2 -28Q15 -24 15 -8H2Z', '#fb654b', '#fffdeb')
  c.restore()
}
function stream(t) {
  for (let i = 0; i < 155; i++) {
    const p = phase(t * 1.21 + noise(i + 2)),
      x = noise(i + 89) * 66
    const y = 55 + p * p * 278,
      u = x + 9 * sin(i + 3 * p)
    if (y < 285 || u < 52) {
      line(u, y, u + sin(i * 4), y + 15 * p, '#ecffff70', 0.5 + noise(i) * 1.8)
      if (p > 0.68) ellipse(u, y + 8, 1.55, 1.6, '#ffffffad')
    }
    if (i % 3 === 0) {
      const a = phase(t * 1.9 + noise(i + 22))
      ellipse(x + 30 * a, 343 - 108 * a * (1 - a), 1.6, 1.8, '#fffdf2da')
    }
  }
  glitter(t, 3, 104, 62, 240, 12)
  glitter(t, 302, 410, 169, 45, 14)
}

function crab(t) {
  const x = mix(530, 343, smooth((t - 0.4) / 3.1)) + 210 * smooth((t - 5.2) / 2.9)
  enter(x, 419 + 2 * sin(18 * t), 0.09 * cos(t * 4))
  ellipse(0, 13, 27, 4, '#8b452377')
  for (let s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      c.moveTo(12, 4)
      c.lineTo(23 - i * 4, 4 + i * 2)
      c.lineTo(26 - i * 3 + 2 * sin(t * 21 + i), 12 + 1.5 * i)
      stroke('#d04c2a', 2.4)
    }
    const lift = sin(t * 6 + s) * 5
    line(15, 2, 27, -10 + lift, '#e25030', 4)
    enter(28, -10 + lift, 0.26 * sin(6 * t))
    paint('M0 1Q-12 -2 -5 -13L0 -7L5 -14Q14 1 0 1', '#fc6338', '#ac3826', 1)
    c.restore()
    c.restore()
  }
  ellipse(0, 0, 19, 12, '#c33222')
  ellipse(0, -2, 18, 11, '#ff6d36')
  for (let i of [-7, 7]) {
    ellipse(i, -11, 5, 6, '#ffffee')
    ellipse(i, -12, 2, 3, '#38253d')
  }
  c.beginPath()
  c.arc(0, -3, 4, 0.25, 2.9)
  stroke('#7f2d2a', 1.8)
  c.restore()
}
function plane(t) {
  const u = 1.18 - (t - 0.4) * 0.185
  const x = 480 * u,
    y = 76 + 39 * cos(u * 5)
  enter(x, y, -0.36 * sin(u * 5), 0.7 + 0.23 * cos(u * 4))
  paint('M-51 -2L35 -26L17 -1L30 20Z', '#fdfdf8', '#659ac6', 1.4)
  paint('M-51 -2L17 0L8 17Z', '#609ade')
  paint('M-51 -2L29 20L9 14Z', '#fffcea')
  paint('M-51 -2L17 0L34 -26Z', '#b6e4ff')
  c.restore()
  for (let i = 1; i <= 9; i++) {
    const v = u + 0.033 * i
    sparkle(480 * v, 76 + 39 * cos(v * 5), 6.5 - 0.64 * i)
  }
}
function ribbon(t) {
  const progress = smooth((t - 1) / 2.9)
  c.save()
  c.globalAlpha *= 0.65 * (1 - smooth((t - 5.3) / 2.4))
  for (let i = 0; i < 6; i++) {
    c.beginPath()
    c.arc(91, 134, 87 - i * 4, PI, PI * (1 + progress))
    stroke(['#f7888c', '#ffb752', '#ffe656', '#73eaa7', '#55cdfb', '#ab96ff'][i], 4.5)
  }
  c.restore()
  sparkle(91 - 77 * cos(progress * PI), 134 - 77 * sin(progress * PI), 11 * sin(progress * PI))
}
function pinwheel(t) {
  // Pinwheel in the foreground turns faster as the tricycle comes around the bend.
  enter(97 + 9 * sin(t * 1.5), 304 + 20 * cos(t * 1.4), 0.14, 0.9)
  line(0, 0, 0, 220, '#fff2c4', 5)
  c.rotate(4 * t + 0.22 * t * t)
  for (let i = 0; i < 4; i++) {
    c.rotate(PI / 2)
    paint(
      'M0 0L0 -45 Q20 -50 24 -23Q25 -12 0 0',
      ['#ff6562', '#ffb62a', '#27bfb0', '#599dff'][i],
      '#fff4d9',
      1.3,
    )
    paint('M0 0L0 -45L-8 -20Z', '#fffefc')
  }
  ellipse(0, 0, 6, 6, '#fff6ad')
  c.restore()
}
function gong(t) {
  for (let j = 0; j < 4; j++) {
    const p = (t - 0.82 - j * 1.75) / 1.5
    if (p < 0 || p >= 1) continue
    c.save()
    c.globalAlpha *= 1 - p
    for (let k = 0; k < 3; k++) {
      const r = 97 + 163 * p - 16 * k
      for (const a of [-0.87, 2.82]) {
        c.beginPath()
        c.arc(239, 164, r, a, a + 0.74)
        stroke('#ffeb86', 3 - k * 0.6)
      }
    }
    c.restore()
  }
  for (let i = 0; i < 10; i++) {
    const p = phase(i * 0.37 + t * 0.35)
    enter(
      i % 2 ? 380 + 40 * p : 98 - 54 * p,
      310 - 288 * p + 9 * cos(t * 3 + i),
      0.4 * sin(t * 4 + i),
      0.64 + 0.4 * sin(PI * p),
    )
    c.globalAlpha *= sin(p * PI)
    paint('M0 0L0 -26L19 -31V-7H15V-23L4 -20V0Z', '#ffcc41', '#fff6d6', 1.4)
    for (const d of [0, 15]) ellipse(d - 2, -d * 0.4, 6, 4.8, '#ffdd45')
    c.restore()
  }
}
function toyTrain(t) {
  enter(-60 + 103 * t, 395 + sin(t * 16) * 1.25, 0, 0.9)
  for (let i = 0; i < 8; i++) {
    const f = phase(t * 1.65 + i * 0.13)
    ellipse(-219 * f, -32 - 63 * f, 4 + 10 * f, 4 + 12 * f, '#ffffff90')
  }
  for (let i = 0; i < 4; i++) {
    enter(-i * 73, 0)
    line(-46, 0, 0, 0, '#3b3b51', 6)
    c.fillStyle = ['#df4334', '#2f8eda', '#31ab83', '#f28a22'][i]
    c.beginPath()
    c.roundRect(-33, -31, 66, 40, 6)
    c.fill()
    if (!i) {
      c.fillStyle = '#ffc143'
      c.fillRect(-34, -51, 35, 37)
      c.fillStyle = '#38518e'
      c.fillRect(-39, -57, 46, 7)
      c.fillRect(15, -47, 10, 18)
      c.fillStyle = '#ffda88'
      c.fillRect(11, -51, 18, 6)
      glow(34, -13, 16, '#ffe780d9')
    }
    for (const x of [-19, 18]) {
      if (i || x < 0) {
        c.fillStyle = '#d2f2ff'
        c.fillRect(x - 9, i ? -25 : -44, 18, 16)
      }
      enter(x, 9, t * 11)
      ellipse(0, 0, 10, 10, '#33395d')
      ellipse(0, 0, 6, 6, '#ffe586')
      line(-4, 0, 4, 0, '#e54e3d', 2)
      c.restore()
    }
    c.restore()
  }
  c.restore()
}
// Focus point and lens travel are chosen per composition. The camera settles back on the whole print.
const scenes = {
  greenhouse: [
    278,
    284,
    0.34,
    (t) => {
      butterfly(t, 108 + 55 * t, 232 - 99 * sin(1.24 * t) + 12 * sin(4 * t), 0.9, '#649bf7')
      butterfly(t + 1, 38 + t * 20, 120 + 55 * sin(t * 1.8), 0.54, '#ffb148')
      glitter(t, 80, 43, 285, 139, 21)
    },
  ],
  waterfall: [
    233,
    144,
    0.26,
    (t) => {
      stream(t)
      bubbles(t, 25, 436, 9)
    },
  ],
  'two-rocks': [
    234,
    240,
    0.21,
    (t) => {
      breeze(t, 'petal', 38)
      plane(t)
    },
  ],
  peek: [
    231,
    66,
    0.3,
    (t) => {
      breeze(t, 'green', 31)
      butterfly(t, 385 + 54 * cos(t * 1.8), 88 + 42 * sin(t * 2), 0.87, '#fcad36', 0.5)
      glitter(t, 95, 87, 87, 68, 7)
    },
  ],
  'golden-flowers': [
    240,
    207,
    0.085,
    (t) => {
      breeze(t, 'gold', 32)
      bee(t, 46 + 57 * t, 89 + 43 * cos(1.47 * t), 1)
      glitter(t, 345, 265, 133, 85, 10)
    },
  ],
  salute: [
    242,
    223,
    0.18,
    (t) => {
      bubbles(t, 44, 448, 14)
      bubbles(t + 0.6, 420, 396, 13)
      breeze(t, 'petal', 19)
    },
  ],
  willows: [
    220,
    220,
    0.18,
    (t) => {
      butterfly(t, 363 + 64 * cos(t * 1.2), 93 + 48 * sin(1.88 * t), 1, '#ff949b', 0.42)
      breeze(t, 'gold', 30, 0.8)
      glitter(t, 305, 262, 164, 175, 20)
    },
  ],
  'rainbow-walk': [
    222,
    27,
    0.2,
    (t) => {
      surf(t, 2, 147, 117)
      surf(t, 371, 142, 99)
      sail(t, 365 + 11 * t, 157)
      c.save()
      c.beginPath()
      c.rect(0, 0, 217, 120)
      c.rect(319, 0, 162, 110)
      c.clip()
      birds(t, -47 + 78 * t, 34 + 13 * sin(t), 3)
      c.restore()
      ribbon(t)
    },
  ],
  sandcastle: [
    225,
    184,
    0.14,
    (t) => {
      crab(t)
      birds(t, -33 + 88 * t, 40 + 12 * cos(t), 4)
      glitter(t, 205, 291, 136, 58, 8)
    },
  ],
  tricycle: [
    250,
    38,
    0.19,
    (t) => {
      breeze(t, 'green', 45, 1.57)
      pinwheel(t)
    },
  ],
  autumn: [
    223,
    48,
    0.34,
    (t) => {
      breeze(t, 'leaf', 49, 1.33)
      glitter(t, 300, 158, 170, 190, 17)
    },
  ],
  blue: [
    239,
    186,
    0.13,
    (t) => {
      bubbles(t, 26, 460, 17)
      bubbles(t, 444, 464, 16)
      for (let i = 0; i < 4; i++)
        fish(
          t + i,
          555 - 112 * t + 52 * i,
          421 - 7 * i + 10 * cos(t * 2 + i),
          1.14 - 0.16 * i,
          i % 2 ? '#ff983c' : '#ff6556',
        )
      glitter(t, 24, 16, 215, 65, 12)
    },
  ],
  train: [
    239,
    185,
    0.16,
    (t) => {
      toyTrain(t)
      glitter(t, 224, 6, 234, 90, 19)
    },
  ],
  picnic: [
    213,
    256,
    0.13,
    (t) => {
      for (let i = 0; i < 3; i++) {
        c.beginPath()
        for (let j = 0; j < 70; j++) {
          let u = phase(t * 0.63 + i * 0.3 + j / 290)
          const x = 89 - 19 * u + 9 * sin(u * 8 + i * 3),
            y = 266 - u * 84
          if (!j || u < 0.0035) c.moveTo(x, y)
          else c.lineTo(x, y)
        }
        stroke('#fff8dc9a', 1.85)
      }
      glitter(t, 37, 247, 110, 184, 12)
      breeze(t, 'green', 17)
    },
  ],
  gong: [
    240,
    181,
    0.23,
    (t) => {
      gong(t)
      glitter(t, 95, 12, 290, 103, 15)
    },
  ],
}
function drawFrame(image, scene, t) {
  const [x, y, zoom, action] = scene
  c.setTransform(W / 480, 0, 0, W / 480, 0, 0)
  c.imageSmoothingQuality = 'high'
  c.lineCap = c.lineJoin = 'round'
  const progress = sin((PI * t) / seconds) ** 2
  const k = zoom * progress
  c.translate(-k * (x + 34 * sin(t * 0.78)), -k * (y + 16 * cos(t * 0.6)))
  c.scale(1 + k, 1 + k)
  c.drawImage(image, 0, 0, 480, 480)
  c.save()
  c.globalAlpha = smooth(t / 0.65) * smooth((seconds - t) / 0.7)
  action(t)
  c.restore()
}

// Original plucked music-box phrases, 4 bars at 120 bpm. No recordings or voices.
function score(id) {
  const rate = 44100,
    samples = new Float32Array(seconds * rate)
  function note(when, midi, duration, volume, bright) {
    const w = tau * 440 * 2 ** ((midi - 69) / 12)
    const start = Math.round(when * rate)
    for (let i = 0; i < duration * rate && start + i < samples.length; i++) {
      const u = i / rate,
        env = (1 - exp(-u * 95)) * exp((-4.5 * u) / duration) * (1 - u / duration)
      const angle = w * u
      samples[start + i] +=
        volume * env * (sin(angle) + 0.27 * sin(2 * angle) + bright * sin(3.003 * angle) * exp(-5 * u))
    }
  }
  const key = [0, 5, 2, 7, 3][id % 5]
  const phrases = [
    [72, 76, 79, 81, 79, 76, 74, 72],
    [79, 81, 84, 83, 79, 74, 76, 72],
    [76, 79, 74, 76, 72, 74, 79, 76],
  ]
  const melody = phrases[id % 3]
  for (let bar = 0; bar < 4; bar++) {
    const chords = [
      [48, 55, 64, 67],
      [45, 52, 60, 64],
      [41, 48, 57, 64],
      [48, 55, 64, 67],
    ][bar]
    chords.forEach((pitch, j) => note(bar * 2 + j * 0.32, pitch + key, 2, 0.118, 0.08))
    const pitches = bar === 3 ? [76, 74, 72] : melody.slice(bar * 2, bar * 2 + 4)
    pitches.forEach((pitch, j) => note(bar * 2 + [0, 0.5, 0.82, 1.5][j], pitch + key, 1.55, 0.128, 0.32))
  }
  const raw = Buffer.alloc(samples.length * 2)
  samples.forEach((s, i) =>
    raw.writeInt16LE(Math.round(Math.tanh(s) * 31000 * smooth((samples.length - i) / 12000)), i * 2),
  )
  return raw
}
async function render(name) {
  const input = path.join(root, name + '.webp')
  const output = path.join(root, 'films', name + '.mp4')
  if (!Object.hasOwn(scenes, name)) throw Error('Unknown scene ' + name)
  const image = await loadImage(input)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'album-film-'))
  const audio = path.join(dir, 'score.pcm')
  fs.writeFileSync(audio, score(Object.keys(scenes).indexOf(name)))
  const tmp = path.join(dir, name + '.mp4')
  try {
    const ff = spawn(
      process.env.FFMPEG || 'ffmpeg',
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-f',
        'rawvideo',
        '-pix_fmt',
        'rgba',
        '-s',
        W + 'x' + W,
        '-r',
        String(fps),
        '-i',
        'pipe:0',
        '-f',
        's16le',
        '-ar',
        '44100',
        '-ac',
        '1',
        '-i',
        audio,
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-crf',
        '23',
        '-pix_fmt',
        'yuv420p',
        '-threads',
        '5',
        '-vf',
        'scale=out_color_matrix=bt709',
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-c:a',
        'aac',
        '-b:a',
        '80k',
        '-movflags',
        '+faststart',
        tmp,
      ],
      { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true },
    )
    const done = once(ff, 'close')
    for (let i = 0; i < frames; i++) {
      drawFrame(image, scenes[name], i / fps)
      if (!ff.stdin.write(Buffer.from(canvas.data()))) await once(ff.stdin, 'drain')
    }
    ff.stdin.end()
    const [code] = await done
    if (code !== 0) throw Error('Encoding failed for ' + name)
    fs.mkdirSync(path.dirname(output), { recursive: true })
    fs.copyFileSync(tmp, output)
    console.log(name, fs.statSync(output).size)
  } finally {
    for (const f of [tmp, audio]) if (fs.existsSync(f)) fs.unlinkSync(f)
    fs.rmdirSync(dir)
  }
}
async function build() {
  const names = process.argv.slice(2)
  for (const name of names.length ? names : Object.keys(scenes)) await render(name)
}
build().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
