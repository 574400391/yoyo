const { Engine, Bodies, Body, Composite } = Matter
const $ = (id) => document.getElementById(id)
const canvas = document.querySelector('canvas')
const g = canvas.getContext('2d')
g.scale(2, 2)
const colors = ['#ff5051', '#ff9527', '#ffd32c', '#63c93a', '#12c2ac', '#239ff7', '#9057ed']
const names = ['红', '橙', '黄', '绿', '青', '蓝', '紫']
const plans = ['🏙️ 高楼', '🏰 城堡', '🔺 金字塔', '🧱 围墙', '🗼 积木塔', '🧹 清空']
const actions = ['🎳 保龄球', '🏗️ 吊车铁球', '🚜 推土机', '🌀 大风扇', '〽️ 地震', '🐥 橡皮鸭', '🦖 恐龙']
const floor = 425
const engine = Engine.create({ positionIterations: 10, velocityIterations: 8 })
let design = new Map(),
  undo = [],
  color = 0,
  building = true,
  dragging = false
let bricks = [],
  ground,
  tool,
  action = -1,
  tick = 0,
  particles = [],
  sound
const X = (i) => (i % 24) * 40 + 20
const Y = (i) => floor - 16 - 32 * Math.floor(i / 24)
const saveKey = 'yoyo-demolition-1'
function remember() {
  undo.push(new Map(design))
  if (undo.length > 40) undo.shift()
  $('undo').disabled = false
}
function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify([...design]))
  } catch {}
  $('undo').disabled = !undo.length
}
function plan(k) {
  remember()
  design.clear()
  for (let j = 0; j < 11; j++)
    for (let i = 0; i < 24; i++) {
      const d = Math.abs(i - 11.5)
      const fill = [
        d < 4 && (j < 10 || d < 2),
        d < 7 &&
          (d > 4 ? j < 9 || (j === 9 && d !== 5.5) : (j >= 4 || d > 1) && (j < 6 || (j === 6 && i % 2 === 0))),
        d < 10 - j,
        d < 9 && j < 6,
        d < 2 || (d < 4 && j % 3 === 1),
        false,
      ][k]
      if (fill) design.set(i + j * 24, (j + Math.floor(d / 3) * 2) % 7)
    }
  save()
  reset()
}
function button(parent, label, handler) {
  const b = document.createElement('button')
  b.innerHTML = label.replace(/^(\S+) (.+)$/, '<span>$1</span>$2')
  b.onclick = handler
  $(parent).append(b)
  return b
}
function select(c) {
  color = c
  document.querySelectorAll('#palette button:not(#undo)').forEach((b, i) => {
    b.setAttribute('aria-pressed', i === c)
    if (i < 7) b.textContent = i === c ? '✓' : ''
  })
  $('tip').textContent = c === 7 ? '擦掉不想要的积木' : '点一点，拖一拖，搭积木！'
}
colors.forEach((c, i) => {
  const b = button('palette', '', () => select(i))
  b.style.setProperty('--color', c)
  b.dataset.color = i
  b.setAttribute('aria-label', names[i] + '色积木')
})
button('palette', '橡皮擦', () => select(7))
button('palette', '↶ 撤销', () => {
  if (undo.length) {
    design = undo.pop()
    save()
    reset()
  }
}).id = 'undo'
plans.forEach((v, i) => button('plans', v, () => plan(i)))
actions.forEach((v, i) => button('actions', v, () => launch(i)))
function reset() {
  Composite.clear(engine.world, false)
  Engine.clear(engine)
  ground = Bodies.rectangle(480, floor + 50, 2000, 100, { isStatic: true })
  bricks = Array.from(design, ([i, c]) => {
    const b = Bodies.rectangle(X(i), Y(i), 40, 32, { friction: 0.65, restitution: 0.14 })
    b.paint = c
    return b
  })
  Composite.add(engine.world, [ground, ...bricks])
  particles = []
  tool = null
  action = -1
  tick = 0
  $('tip').textContent = building
    ? color === 7
      ? '擦掉不想要的积木'
      : '点一点，拖一拖，搭积木！'
    : '选一个，看看会怎样！'
  Array.from($('actions').children).forEach((b) => b.setAttribute('aria-pressed', false))
  draw()
}
function mode(build) {
  if (!build && !design.size) {
    $('tip').textContent = '先放一块积木吧！'
    return
  }
  reset.hidden = build
  building = build
  $('tools').hidden = !build
  $('actions').hidden = build
  $('build').setAttribute('aria-pressed', build)
  $('break').setAttribute('aria-pressed', !build)
  reset()
}
$('build').onclick = () => mode(true)
$('break').onclick = () => mode(false)
$('reset').onclick = reset
function paint(e) {
  if (!building || !dragging) return
  const box = canvas.getBoundingClientRect()
  const x = Math.floor(((e.clientX - box.left) * 24) / box.width)
  const y = Math.floor((floor - ((e.clientY - box.top) * 468) / box.height) / 32)
  if (x < 0 || x >= 24 || y < 0 || y >= 12) return
  const id = y * 24 + x
  if (color === 7) design.delete(id)
  else design.set(id, color)
  draw()
}
canvas.onpointerdown = (e) => {
  if (!building || dragging) return
  remember()
  dragging = true
  canvas.setPointerCapture(e.pointerId)
  paint(e)
}
canvas.onpointermove = paint
canvas.onlostpointercapture = () => {
  dragging = false
  save()
}
function thump(f) {
  if (!sound) return
  const o = sound.createOscillator(),
    a = sound.createGain(),
    t = sound.currentTime
  o.frequency.setValueAtTime(f, t)
  o.frequency.exponentialRampToValueAtTime(40, t + 0.18)
  a.gain.setValueAtTime(0.12, t)
  a.gain.exponentialRampToValueAtTime(0.001, t + 0.21)
  o.connect(a).connect(sound.destination)
  o.start(t)
  o.stop(t + 0.22)
}
function launch(k) {
  // Every experiment starts from an untouched copy of the child's design.
  reset()
  action = k
  if (window.AudioContext) sound ??= new AudioContext()
  thump(450)
  $('actions').children[k].setAttribute('aria-pressed', true)
  $('tip').textContent = actions[k] + ' 来啦！'
  const heavy = { density: 0.05, friction: 0.18, restitution: 0.24 }
  if (k === 0) {
    tool = Bodies.circle(-65, 350, 64, heavy)
    Body.setVelocity(tool, { x: 20, y: 0 })
    Body.setAngularVelocity(tool, 0.25)
  }
  if (k === 1) tool = Bodies.circle(-80, 80, 66, { isStatic: true })
  if (k === 2) tool = Bodies.rectangle(-110, 354, 168, 138, { isStatic: true })
  if (k === 5) tool = Bodies.circle(480, -130, 105, { ...heavy, restitution: 0.49 })
  if (k === 6) tool = Bodies.circle(-100, 310, 105, { isStatic: true })
  if (tool) Composite.add(engine.world, tool)
}
function move(x, y) {
  Body.setPosition(tool, { x, y }, true)
}
function step() {
  const t = ++tick
  if (action === 1) {
    const a = -1.5 * Math.cos(t * 0.032) * Math.exp(-t * 0.005)
    move(455 + 470 * Math.sin(a), -125 + 470 * Math.cos(a))
  }
  if (action === 2) move(t * 6 - 100, 354)
  if (action === 3 && t < 165) {
    for (const b of bricks) {
      const lift = Math.max(0, (floor - b.position.y) / 380)
      Body.applyForce(b, b.position, {
        x: b.mass * (0.0015 + lift * 0.006) * (1 + Math.sin(t * 0.13) * 0.5),
        y: -b.mass * 0.0007,
      })
    }
  }
  if (action === 4 && t < 145) {
    Body.setPosition(ground, { x: 480 + Math.sin(t * 0.48) * 29, y: floor + 50 + Math.sin(t * 0.4) * 12 }, true)
    if (t % 10 === 1)
      bricks.forEach((b) =>
        Body.setVelocity(b, { x: b.velocity.x + (Math.random() - 0.5) * 7, y: b.velocity.y - 2 }),
      )
  } else if (action === 4 && t === 145) Body.setPosition(ground, { x: 480, y: floor + 50 }, true)
  if (action === 6) move(t * 7 - 110, 320 - 145 * Math.abs(Math.sin(t * 0.084)))
  Engine.update(engine, 1000 / 60)
  if (t % 5 === 0 && t < 180) {
    const fast = bricks.filter(
      (b) => b.speed > 5 && b.position.y < 425 && b.position.x > 0 && b.position.x < 960,
    )
    if (fast.length && t % 15 === 0) thump(110 + Math.random() * 65)
    for (const b of fast.slice(0, 5))
      particles.push({ ...b.position, dx: Math.random() * 6 - 3, dy: -Math.random() * 5, life: 24 })
  }
  for (const p of particles) {
    p.x += p.dx
    p.y += p.dy
    p.dy += 0.32
    p.life--
  }
  particles = particles.filter((p) => p.life > 0)
  if (t === 210) $('tip').textContent = '再选一种，或者按「恢复」！'
}
function rect(x, y, w, h, r, c) {
  g.fillStyle = c
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  g.fill()
}
function circle(x, y, r, c) {
  g.fillStyle = c
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fill()
}
function block(x, y, a, c) {
  g.save()
  g.translate(x, y)
  g.rotate(a)
  rect(-20, -16, 40, 32, 5, '#254066')
  rect(-18.6, -14.8, 37.2, 29.6, 4, colors[c])
  rect(-18, 8, 36, 6, 3, '#411f642e')
  rect(-15, -13, 30, 4, 2, '#ffffff96')
  circle(0, 0, 7, '#0002')
  circle(0, -1.5, 6.5, colors[c])
  circle(-2, -4, 2, '#fff8')
  g.restore()
}
function emoji(v, x, y, s) {
  g.save()
  g.font = s + 'px "Segoe UI Emoji","Apple Color Emoji",sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(v, x, y)
  g.restore()
}
function drawTool() {
  if (action === 3 && tick < 180) {
    for (let i = 0; i < 14; i++) rect(((tick * 18 + i * 87) % 1060) - 120, 85 + i * 23, 134, 6, 3, '#fffc')
    g.save()
    g.translate(87, 267)
    g.rotate(tick * 0.32)
    for (let i = 0; i < 5; i++) {
      g.rotate((Math.PI * 2) / 5)
      rect(-22, -90, 44, 90, 22, '#226bdf')
      rect(-16, -85, 14, 55, 7, '#63ccff')
    }
    circle(0, 0, 23, '#ffc332')
    g.restore()
  }
  if (!tool) return
  const { x, y } = tool.position
  g.save()
  if (action === 1) {
    g.lineWidth = 9
    g.strokeStyle = '#36476a'
    g.beginPath()
    g.moveTo(455, -125)
    g.lineTo(x, y)
    g.stroke()
  }
  g.translate(x, y)
  g.rotate(tool.angle)
  if (action < 2) {
    const shine = g.createRadialGradient(-23, -30, 3, 0, 0, 66)
    shine.addColorStop(0, '#fff')
    shine.addColorStop(0.25, action ? '#9aadc9' : '#b483ff')
    shine.addColorStop(1, action ? '#14274b' : '#330c82')
    circle(0, 0, 65, shine)
    if (!action)
      for (const [a, b] of [
        [13, -37],
        [35, -26],
        [10, -12],
      ])
        circle(a, b, 8, '#241247')
  }
  if (action === 2) {
    rect(-84, -3, 147, 72, 32, '#233353')
    for (let i = -52; i < 58; i += 42) circle(i, 32, 16, '#fdbc26')
    rect(-76, -56, 120, 69, 10, '#ffac0a')
    rect(-62, -74, 72, 56, 9, '#fcce34')
    rect(-54, -66, 55, 40, 5, '#54d2fb')
    rect(45, -50, 36, 118, 7, '#ff892b')
    rect(70, -48, 14, 116, 6, '#4c6192')
  }
  if (action === 5) {
    g.scale(-1, 1)
    circle(-13, 13, 98, '#ffb008')
    rect(-115, -38, 209, 140, 68, '#ffdb31')
    circle(44, -61, 65, '#ffe03c')
    rect(77, -62, 67, 36, 17, '#ff8114')
    circle(60, -77, 11, '#192448')
    circle(64, -81, 4, 'white')
    circle(37, -51, 13, '#ff9974')
    rect(-100, -19, 103, 73, 36, '#ffbf1b')
    rect(-77, -10, 56, 9, 5, '#fff7')
  }
  if (action === 6) {
    g.scale(-1, 1)
    emoji('🦖', 0, -14, 221)
  }
  g.restore()
}
function draw() {
  g.clearRect(0, 0, 960, 468)
  g.save()
  if (action === 4 && tick < 145) g.translate(Math.sin(tick) * 7, Math.cos(tick) * 5)
  const y = ground.position.y - 50
  rect(-20, y, 1000, 80, 0, '#b67743')
  rect(-20, y, 1000, 16, 0, '#ffcd49')
  for (let i = -1; i < 26; i++) {
    g.save()
    g.translate(i * 40, y)
    g.transform(1, 0, -0.6, 1, 0, 0)
    rect(0, 0, 20, 16, 0, '#544657')
    g.restore()
  }
  if (building) {
    for (let i = 0; i < 288; i++) circle(X(i), Y(i), 2.6, '#2b6d9659')
    design.forEach((c, i) => block(X(i), Y(i), 0, c))
  } else bricks.forEach((b) => block(b.position.x, b.position.y, b.angle, b.paint))
  drawTool()
  for (const p of particles) circle(p.x, p.y, p.life / 4, '#fff6ad')
  g.restore()
}
let last = 0,
  acc = 0
function loop(now) {
  if (action >= 0 && tick < 360) {
    acc += Math.min(80, now - last)
    while (acc >= 1000 / 60) {
      step()
      acc -= 1000 / 60
    }
    draw()
  }
  last = now
  requestAnimationFrame(loop)
}
try {
  design = new Map(JSON.parse(localStorage.getItem(saveKey)))
} catch {}
if (!design.size) {
  plan(1)
  undo = []
  save()
}
select(0)
mode(true)
requestAnimationFrame(loop)
