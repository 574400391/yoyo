// Vector toys use the pavement as y=0 and face right.
let c
const ink = '#293b55',
  yellow = '#ffbf1d',
  red = '#ff6340',
  blue = '#3e9af3',
  green = '#69c84c'
function finish(fill, edge, w = 3) {
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (edge) {
    c.strokeStyle = edge
    c.lineWidth = w
    c.stroke()
  }
}
function box(x, y, w, h, r, f, s, l) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  finish(f, s, l)
}
function oval(x, y, w, h, f, s, l) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  finish(f, s, l)
}
function path(points, f, s, w) {
  c.beginPath()
  c.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  if (f) c.closePath()
  finish(f, s, w)
}
function line(a, b, x, y, color, w) {
  path([a, b, x, y], null, color, w)
}
function text(str, x, y, size, color = '#fff', stroke) {
  c.font = '900 ' + size + 'px Round, Microsoft YaHei, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = size * 0.22
    c.strokeText(str, x, y)
  }
  c.fillStyle = color
  c.fillText(str, x, y)
}
function space(x, y, z = 1, angle = 0) {
  c.save()
  c.translate(x, y)
  c.scale(z, z)
  c.rotate(angle)
  c.lineJoin = c.lineCap = 'round'
}
function star(x, y, z, col = '#fffbd0') {
  c.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      r = i % 2 ? z * 0.32 : z
    c.lineTo(x + r * Math.sin(a), y + r * Math.cos(a))
  }
  finish(col)
}

function prize(type, x, y, z = 1) {
  space(x, y, z)
  if (type === 0) {
    path([-20, 7, -15, -8, -6, -15, 9, -14, 19, -5, 22, 8, 9, 15, -11, 14], '#8499b1', ink)
    path([-20, 6, -15, -8, -6, -15, 9, -14, -3, -5, -6, 11], '#b9cfe0')
    line(-9, -8, -4, -11, 'white', 3)
  } else if (type === 1) {
    oval(0, 0, 20, 20, '#ffb90b', '#a75815')
    oval(0, -1, 15, 15, '#ffe346', '#ff941e')
    star(0, -1, 13, '#ffffbf')
    star(-13, -14, 7)
  } else if (type === 2) {
    path(
      [-26, 8, -29, -7, -18, -20, -5, -24, 10, -19, 15, -10, 30, -4, 34, 8, 27, 12, 3, 9, -7, 16, -18, 13],
      '#ffefc4',
      '#683d39',
    )
    path([-4, 10, 0, 20, 4, 9, 8, 17, 13, 10, 16, 19, 20, 11, 24, 18, 28, 10], '#fff8de', '#683d39', 2)
    oval(-9, -5, 10, 10, '#573a43')
    oval(23, 1, 4, 3, '#573a43')
    line(-22, -10, -14, -17, '#fff', 4)
    star(29, -15, 8)
  } else if (type === 3) {
    path([-24, -6, -14, -17, 13, -17, 24, -6, 0, 19], '#28d3fa', '#235088')
    path([-22, -6, 22, -6, 12, -15, -13, -15], '#aafaff')
    path([-9, -6, 9, -6, 0, 17], '#2d89fd')
    star(-9, -11, 10)
  } else if (type === 4) {
    path([-23, 15, -17, -4, -9, -12, 0, -16, 12, -12, 20, -4, 25, 15], '#805151', '#482833')
    oval(2, 9, 12, 10, '#382437')
    star(-12, -11, 9)
  } else if (type === 5) {
    c.beginPath()
    c.moveTo(0, -24)
    c.bezierCurveTo(-53, 39, 53, 39, 0, -24)
    finish('#3ecbff', '#2461b6')
    line(-9, 3, -7, -2, 'white', 4)
  } else {
    oval(-6, 6, 14, 11, '#cf6722', '#8e4720')
    oval(7, 4, 15, 13, '#ef9445', '#8e4720')
    oval(0, -6, 12, 10, '#ffad58', '#8e4720')
    oval(-4, -9, 4, 2, '#ffda84')
  }
  c.restore()
}

function wheel(x, y, size, angle) {
  space(x, y, size / 16, angle)
  oval(0, 0, 16, 16, '#46576f', '#202e47')
  oval(0, 0, 10, 10, '#bdceda', ink, 2)
  oval(0, 0, 5, 5, '#657b90', ink, 2)
  for (let i = 0; i < 4; i++) {
    line(0, 8, 0, 6, 'white', 2)
    c.rotate(Math.PI / 2)
  }
  c.restore()
}
function driver(x, y, color) {
  space(x, y)
  path([-25, 0, -22, -43, -15, -51, 14, -51, 25, -25, 25, 0], '#a3edff', ink, 4)
  path([-20, -30, -19, -41, -14, -47, 6, -47, -19, -17], '#ecfbff')
  // Little bear in a hard hat
  for (const i of [-1, 1]) oval(i * 14, -26, 6, 7, '#ad5836', '#5d392e', 2)
  oval(0, -19, 17, 16, '#de8951', '#703c2d', 2)
  oval(5, -14, 10, 7, '#fff2c2')
  for (const i of [-1, 1]) oval(4 + i * 8, -21, 2.2, 3, '#3e2935')
  oval(6, -16, 3, 2, '#512932')
  path([3, -12, 6, -10, 9, -12], null, '#512932', 1.6)
  oval(-10, -15, 3, 2, '#fe8b76')
  oval(0, -34, 17, 9, yellow, '#945413', 2)
  box(-19, -35, 40, 6, 3, '#ffdf44', '#945413', 2)
  box(-27, -54, 47, 8, 4, color, ink)
  box(-27, -9, 55, 16, 5, color, ink)
  line(-18, -4, -10, -4, ink, 3)
  c.restore()
}
function beam(x, y, a, b, w, color) {
  line(x, y, a, b, ink, w + 6)
  line(x, y, a, b, color, w)
  line(x, y - 3, a, b - 3, '#ffffff77', w * 0.27)
}
function joint(x, y) {
  oval(x, y, 7, 7, '#d5e3e8', ink)
  oval(x, y, 2.8, 2.8, ink)
}
function toy(type, x, y, scale, dir, spin = 0, action = 0, tool) {
  space(x, y, scale)
  c.scale(dir, 1)
  const color = [yellow, red, green, blue][type]
  const reach = tool || { x: type === 0 ? 148 : 96, y: -44 }
  const tracks = type === 0 || type === 2
  if (tracks) {
    box(-60, -32, 120, 31, 16, '#51657c', ink, 4)
    for (let i = -4; i <= 4; i++) {
      const tx = i * 11 + ((spin * 6) % 10)
      line(tx, -29, tx + 4, -25, '#7f95a7', 3)
    }
    for (let j = -2; j <= 2; j++) wheel(j * 21, -15, 10, spin)
  } else {
    box(-61, -40, 127, 24, 6, ink)
    for (const j of [-45, -13, 46]) wheel(j, -18, 16, spin)
  }
  box(-64, -52, 130, 21, 7, color, ink)
  box(-58, -49, 105, 5, 2, '#fff8')
  box(-60, -37, 121, 4, 2, '#0002')
  box(53, -48, 14, 10, 3, '#fff9ba', ink, 2)
  box(-67, -48, 11, 10, 3, '#ff6741', ink, 2)
  if (type === 1) {
    driver(39, -48, color)
    space(-65, -50, 1, -action * 0.8)
    c.translate(78, 0)
    path([-85, -47, 2, -47, 0, -3, -76, -3], '#ffbd26', ink, 4)
    for (let i = -65; i <= -15; i += 16) line(i, -36, i + 3, -13, '#e88c11', 6)
    if (action < 0.65 && reach.load !== 0) {
      for (let i = 0; i < 4; i++) prize(6, -71 + i * 19, -47, 0.63)
    }
    box(-90, -51, 98, 8, 3, '#ffdc45', ink)
    c.restore()
  } else {
    driver(type === 3 ? 31 : -5, -52, color)
    if (type === 0 || type === 2) {
      box(-62, -70, 33, 27, 6, color, ink)
      for (let i = 0; i < 3; i++) line(-54 + i * 8, -63, -54 + i * 8, -53, ink, 3)
      box(-52, -79, 10, 10, 3, '#ff6c24', ink, 2)
    }
    if (type === 0) {
      // Two rigid links. Solve the elbow on the upper side of the boom.
      const dx = reach.x - 29,
        dy = reach.y + 48
      const a = 125,
        b = 135,
        d = Math.min(a + b - 0.1, Math.max(b - a + 0.1, Math.hypot(dx, dy)))
      const baseAngle = Math.atan2(dy, dx)
      const angle = baseAngle - Math.acos((d * d + a * a - b * b) / (2 * a * d))
      const ex = 29 + a * Math.cos(angle),
        ey = -48 + a * Math.sin(angle)
      const tx = 29 + d * Math.cos(baseAngle),
        ty = -48 + d * Math.sin(baseAngle)
      beam(29, -48, ex, ey, 20, yellow)
      beam(ex, ey, tx, ty, 15, yellow)
      function hydraulic(x, y, x2, y2, offset) {
        const theta = Math.atan2(y2 - y, x2 - x)
        space(x, y, 1, theta)
        const len = Math.hypot(x2 - x, y2 - y)
        line(10, offset, len - 6, offset, ink, 7)
        line(10, offset, len - 6, offset, '#d1e7ef', 4)
        line(15, offset, len * 0.57, offset, ink, 10)
        line(15, offset, len * 0.57, offset, '#e09216', 5)
        line(len - 6, offset, len, 0, ink, 4)
        line(10, offset, 5, 0, ink, 4)
        c.restore()
      }
      hydraulic(29, -48, ex, ey, 16)
      hydraulic(ex, ey, tx, ty, -12)
      space(tx, ty, 1, action * 1.05)
      path([-7, -8, 13, -5, 21, 11, 12, 30, -31, 30, -35, 24, -15, 19, -4, 7], '#435570', ink, 4)
      path([-3, 1, 8, 0, 13, 11, 7, 21, -17, 24, -9, 18], '#9db5c9')
      for (let j = -26; j < 1; j += 10) line(j, 26, j - 6, 32, ink, 4)
      if (reach.loaded) prize(6, -17, 9, 0.79)
      c.restore()
      joint(29, -48)
      joint(ex, ey)
      joint(tx, ty)
    } else if (type === 2) {
      line(33, -39, 87, -19, ink, 12)
      line(40, -41, 91, -22, '#a4b5c8', 6)
      space(80, -1 - action * 21)
      path([-5, -54, 14, -57, 9, -15, 27, -4, 20, 1, -4, -2, -14, -25], '#92aac5', ink, 4)
      line(-4, -45, 5, -46, '#e4f7ff', 4)
      joint(-5, -23)
      c.restore()
    } else {
      beam(-30, -54, 25, -122, 18, color)
      beam(25, -122, reach.x, -136, 12, yellow)
      joint(-30, -54)
      joint(25, -122)
      const hy = reach.y - 19
      line(reach.x, -136, reach.x, hy, ink, 3)
      joint(reach.x, -136)
      box(reach.x - 10, hy - 9, 20, 14, 4, yellow, ink)
      line(reach.x + 2, hy - 6, reach.x - 3, hy + 3, ink, 4)
      c.beginPath()
      c.arc(reach.x, hy + 11, 7, -Math.PI / 2, Math.PI)
      finish(null, ink, 4)
    }
  }
  c.restore()
}

function surface(W, H, g) {
  const layers = ['#efb65e', '#e49648', '#b96138', '#8a4430']
  for (let i = 0; i < 4; i++) {
    const start = g + 18 + (H - g - 18) * [0, 0.23, 0.52, 0.8][i]
    c.beginPath()
    c.moveTo(0, H)
    for (let x = 0; x < W + 12; x += 10)
      c.lineTo(x, start + (i ? 8 * Math.sin(x * 0.031 + i) + 5 * Math.sin(x * 0.013) : 0))
    c.lineTo(W, H)
    finish(layers[i])
  }
  for (let i = 0; i < W * 0.58; i++) {
    const x = Math.random() * W,
      y = g + 23 + Math.random() * (H - g - 23)
    const z = Math.random() * 6 + 1.1
    oval(x, y, z, z * 0.68, i % 3 ? '#73302740' : '#ffe48968')
  }
}
function block(x, y, size, kind) {
  space(x, y, size)
  if (kind === 0) {
    box(-27, -43, 54, 43, 4, '#c87a3e', '#704637')
    for (const d of [-1, 1]) line(20 * d, -37, -20 * d, -6, '#ffca74', 6)
    box(-24, -40, 48, 37, 1, null, '#ffb44b', 5)
  } else if (kind === 1) {
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) {
        const x = -28 + 28 * i
        box(x, -42 + j * 20, 27, 20, 3, '#e65c32', '#8c4135')
        line(x + 4, -38 + j * 20, x + 23, -38 + j * 20, '#ffad78', 3)
      }
  } else {
    for (const [x, y] of [
      [-14, -13],
      [14, -13],
      [0, -33],
    ]) {
      oval(x, y, 13, 13, '#cce4ec', ink)
      oval(x, y, 7, 7, '#526783')
    }
  }
  c.restore()
}
