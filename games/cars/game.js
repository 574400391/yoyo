const $ = (id) => document.getElementById(id)
const scene = $('scene')
const groups = [
  ['底盘', ['小汽车', '卡车', '履带车', '加长车'], 'body'],
  ['轮子', ['小轮子', '巨型轮胎', '三角轮', '弹簧轮'], 'wheel'],
  ['动力', ['发动机', '螺旋桨', '喷气推进'], ['motor', 'prop', 'jet']],
  ['功能', ['挖斗', '吊臂', '翅膀', '气球', '浮筒'], ['scoop', 'crane', 'wing', 'balloon', 'float']],
  ['装饰', ['眼睛', '车灯', '小旗', '贴纸'], ['eyes', 'light', 'flag', 'sticker']],
]
const counts = { prop: 3, balloon: 3, float: 2 }
const initial = {
  body: 0,
  n: 2,
  wheel: 1,
  motor: 1,
  prop: 1,
  jet: 0,
  scoop: 0,
  crane: 0,
  wing: 0,
  balloon: 0,
  float: 0,
  eyes: 1,
  light: 1,
  flag: 1,
  sticker: 1,
  color: red,
}
const historyList = []
let drag = null,
  suppressClick = 0,
  tipUntil = 0
function tip(msg, seconds = 2.5) {
  $('tip').textContent = msg
  tipUntil = performance.now() + seconds * 1000
}
function localPoint(x, y) {
  const b = scene.getBoundingClientRect()
  return {
    x: (((x - b.left) * W) / b.width - view.x) / view.s,
    y: (((y - b.top) * H) / b.height - view.y) / view.s,
  }
}
function inside(p) {
  return Math.abs(p.x) < lengthOf(c) + 60 && p.y > -270 && p.y < clearance(c) + 45
}
function beginDrag(e, info) {
  if (testing || drag || !view || !e.isPrimary) return
  e.currentTarget.setPointerCapture(e.pointerId)
  drag = { ...info, pointer: e.pointerId, x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY }
}
scene.onpointerdown = (e) => {
  if (testing || !view) return
  const p = localPoint(e.clientX, e.clientY)
  const m = mounts(c)
    .reverse()
    .find((m) => Math.hypot(p.x - m.x, p.y - m.y) < 36 * m.s)
  if (m) beginDrag(e, m)
}
window.addEventListener('pointermove', (e) => {
  if (!drag || drag.pointer !== e.pointerId) return
  drag.x = e.clientX
  drag.y = e.clientY
  if (Math.hypot(drag.x - drag.ox, drag.y - drag.oy) > 7) {
    drag.moved = true
    tip(inside(localPoint(drag.x, drag.y)) ? '松手装在这里' : drag.id ? '松手拆下' : '拖到车身上')
  }
})
window.addEventListener('pointercancel', () => (drag = null))
window.addEventListener('pointerup', (e) => {
  if (!drag || drag.pointer !== e.pointerId) return
  const d = drag
  drag = null
  if (!d.moved) {
    if (d.id) tip('拖动换位置，拖出车身拆下')
    return
  }
  suppressClick = performance.now() + 250
  const p = localPoint(e.clientX, e.clientY),
    k = d.k,
    locations = { ...c.locations }
  if (!inside(p)) {
    if (d.id) {
      delete locations[d.id]
      const count = c[k] - 1
      if (count > d.i && locations[k + count]) {
        locations[d.id] = locations[k + count]
        delete locations[k + count]
      }
      updateCar({ [k]: count, locations })
      tip('拆下来了！')
    }
    return
  }
  if (k === 'body' || k === 'wheel') updateCar({ [k]: d.i })
  else {
    const amount = Math.min(counts[k] || 1, c[k] + (d.id ? 0 : 1))
    const id = d.id || k + (amount - 1)
    locations[id] = {
      x: clamp(p.x / lengthOf(c), -1.06, k === 'scoop' ? 1.26 : 1.06),
      y: clamp(p.y, k === 'balloon' ? -205 : -144, k === 'float' ? 32 : 2),
    }
    updateCar({ [k]: amount, locations })
  }
  tip('咔哒，装好了！')
})
tip('点选零件，或把它拖到车上', 6)
let c = { ...initial },
  category = 1,
  testing = false,
  sound = true,
  audio
const storageKey = 'yoyo-factory-v1'
try {
  const prev = JSON.parse(localStorage.getItem(storageKey))
  if (prev && prev.n >= 1 && prev.n <= 8 && paints.includes(prev.color)) c = { ...initial, ...prev }
} catch {}
function beep(freq = 510, duration = 0.1) {
  if (!sound || !audio || audio.state !== 'running') return
  const tone = audio.createOscillator(),
    gain = audio.createGain(),
    end = audio.currentTime + duration
  tone.frequency.value = freq
  gain.gain.value = 0.065
  gain.gain.exponentialRampToValueAtTime(0.0001, end)
  tone.connect(gain).connect(audio.destination)
  tone.start()
  tone.stop(end)
}
function enableAudio() {
  if (!sound || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
}
document.addEventListener('pointerdown', enableAudio)
if (!window.AudioContext) $('sound').hidden = true
$('sound').onclick = () => {
  sound = !sound
  $('sound').textContent = sound ? '🔊' : '🔇'
  enableAudio()
  beep()
}
function updateCar(change) {
  historyList.push(c)
  if (historyList.length > 60) historyList.shift()
  c = { ...c, ...change }
  refresh()
  beep(450 + Math.random() * 180)
}
$('undo').onclick = () => {
  if (historyList.length) {
    c = historyList.pop()
    refresh()
    beep(380)
  }
}
$('minus').onclick = () => updateCar({ n: Math.max(1, c.n - 1) })
$('plus').onclick = () => updateCar({ n: Math.min(8, c.n + 1) })
const randomInt = (n) => Math.floor(Math.random() * n)
$('random').onclick = () => {
  updateCar({
    locations: {},
    body: randomInt(4),
    wheel: randomInt(4),
    n: 1 + randomInt(8),
    color: paints[randomInt(paints.length)],
    jet: randomInt(2),
    motor: 1,
    prop: randomInt(4),
    balloon: randomInt(4),
    wing: randomInt(2),
    float: randomInt(3),
    scoop: randomInt(2),
    crane: randomInt(2),
    sticker: randomInt(2),
    eyes: 1,
    flag: randomInt(2),
  })
}
function btn(parent, label, fn) {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = label
  b.onclick = fn
  $(parent).append(b)
  return b
}
groups.forEach(([name], i) =>
  btn('tabs', name, () => {
    category = i
    refresh()
    beep(360 + i * 60)
  }),
)
paints.forEach((color, i) => {
  const b = btn('paints', '', () => updateCar({ color }))
  b.style.backgroundColor = color
  b.setAttribute('aria-label', ['红色', '橙色', '黄色', '绿色', '蓝色', '紫色', '粉色'][i])
})
function refresh() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(c))
  } catch {}
  $('qty').textContent = '轮子 × ' + c.n
  $('minus').disabled = c.n === 1
  $('plus').disabled = c.n === 8
  $('undo').disabled = !historyList.length
  Array.from($('tabs').children).forEach((b, i) => b.setAttribute('aria-pressed', category === i))
  Array.from($('paints').children).forEach((b, i) => {
    b.setAttribute('aria-pressed', c.color === paints[i])
    b.textContent = c.color === paints[i] ? '✓' : ''
  })
  const [, names, keys] = groups[category]
  const grid = $('parts')
  grid.replaceChildren()
  grid.style.setProperty('--cols', names.length)
  grid.style.setProperty('--small', names.length)
  names.forEach((name, i) => {
    const key = category < 2 ? keys : keys[i],
      on = category < 2 ? c[key] === i : !!c[key]
    const limit = counts[key] || 1
    const b = btn('parts', name + (limit > 1 ? ' ×' + c[key] : ''), () => {
      if (performance.now() < suppressClick) return
      const value = category < 2 ? i : (c[key] + 1) % (limit + 1)
      const locations = { ...c.locations }
      if (value === 0) for (const id of Object.keys(locations)) if (id.startsWith(key)) delete locations[id]
      updateCar({ [key]: value, locations })
      tip(category < 2 ? name + '，装好了！' : value ? '已装上' + name : '已拆下' + name)
    })
    b.onpointerdown = (e) => beginDrag(e, { k: key, i })
    b.setAttribute('aria-pressed', on)
    const icon = document.createElement('canvas')
    b.prepend(icon)
    const bounds = icon.getBoundingClientRect()
    icon.width = Math.max(1, bounds.width * 2)
    icon.height = Math.max(1, bounds.height * 2)
    ctx = icon.getContext('2d')
    const s =
      category === 0
        ? Math.min(icon.height / 199, icon.width / 450)
        : Math.min(icon.height / 128, icon.width / 135)
    move(icon.width / 2, icon.height / 2, 0, s)
    if (category === 0) {
      ctx.translate(0, 35)
      chassis({ ...c, body: i, color: paints[[0, 1, 3, 4][i]] })
    } else if (category === 1) wheel(i, 0)
    else {
      if (key === 'balloon') ctx.translate(0, -13)
      part(key)
    }
    pop()
  })
}

function resize() {
  const ratio = Math.min(devicePixelRatio, 2)
  scene.width = Math.round(scene.clientWidth * ratio)
  scene.height = Math.round(scene.clientHeight * ratio)
  H = testing ? Math.max(480, (550 * scene.height) / scene.width) : 480
  W = (H * scene.width) / scene.height
  if (!testing) refresh()
}
window.addEventListener('resize', resize)
resize()

// Heights are world coordinates. Positive Y points down the screen.
const finish = 6600,
  water = 363
const zones = [0, 420, 1560, 2680, 3970, 4930, 6020]
const labels = ['出发啦！', '⛰️ 小山坡', '🌊 大水坑', '🚀 大跳台', '🧱 积木墙', '💧 泥土地', '🏁 冲刺！']
function ground(x) {
  if (x > 520 && x < 1540) return 365 - (1 - Math.cos(((x - 520) * tau) / 510)) * (x < 1030 ? 55 : 82)
  if (x > 1680 && x < 2490) return 365 + Math.min(82, (x - 1680) * 0.4, (2490 - x) * 0.4)
  if (x > 2860 && x < 3230) return 365 - 133 * Math.pow((x - 2860) / 370, 2)
  if (x >= 3230 && x < 3450) return 365 - 133 * Math.max(0, 1 - (x - 3230) / 100)
  if (x > 5100 && x < 5920)
    return 365 + 18 * Math.sin(((x - 5100) * Math.PI) / 820) + 6 * Math.sin(((x - 5100) * Math.PI) / 82)
  return 365
}
let truck,
  stars,
  blocks,
  particles,
  boost = false,
  brake = false,
  won = false
const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
let course = 0
const checkpoints = zones.slice(0, 6)
const courseButtons = ['🏁 起点', '⛰️ 山坡', '🌊 水坑', '🚀 跳台', '🧱 积木', '🟤 泥地']
const hints = [
  '按住油门出发！',
  '大轮胎爬坡更快',
  '两个浮筒可以浮起来',
  '冲上跳台，点一下跳跃！',
  '挖斗可以推开积木',
  '履带不怕泥巴',
]
courseButtons.forEach((name, i) => btn('courses', name, () => reset(i)))
function reset(i = 0) {
  course = i
  drag = null
  tip(hints[i], 3)
  Array.from($('courses').children).forEach((b, j) => b.setAttribute('aria-pressed', j === i))
  testing = true
  won = false
  boost = false
  brake = false
  document.body.classList.add('testing')
  document.querySelector('aside').hidden = true
  resize()
  truck = { x: checkpoints[i], y: 365, speed: 0, vy: 0, angle: 0, spin: 0, grounded: true, score: 0, zone: -1 }
  stars = [330, 780, 1285, 1900, 2250, 2700, 3170, 3600, 4020, 4870, 5400, 5700, 6120, 6410].map((x) => ({
    x,
    y: x === 3600 ? 212 : Math.min(water, ground(x)) - 57,
  }))
  stars = stars.filter((star) => star.x >= checkpoints[i])
  blocks = []
  for (let col = 0; col < 6; col++)
    for (let row = 0; row < [2, 3, 5, 4, 3, 2][col]; row++)
      blocks.push({ x: 4330 + 44 * col, y: 343 - 44 * row, color: paints[(col + row) % 5], vx: 0, vy: 0, a: 0 })
  particles = []
  updateHud()
  beep(650)
}
function build() {
  testing = false
  if (truck) course = won ? 0 : Math.min(5, truck.zone)
  tip('试试换一种零件吧！')
  won = false
  document.querySelector('aside').hidden = true
  document.body.classList.remove('testing')
  resize()
}
$('go').onclick = $('restart').onclick = () => reset(course)
$('again').onclick = () => reset(0)
$('edit').onclick = $('back').onclick = build
function jump() {
  if (!testing || won || (!truck.grounded && !c.wing)) return
  truck.vy = c.wheel === 3 ? -505 : -380
  truck.grounded = false
  beep(740, 0.22)
}
$('jump').onclick = jump
for (const id of ['gas', 'brake']) {
  const pedal = $(id)
  function set(v) {
    pedal.classList.toggle('held', v)
    if (id === 'gas') boost = v
    else brake = v
  }
  pedal.onpointerdown = (e) => {
    pedal.setPointerCapture(e.pointerId)
    set(true)
  }
  pedal.onlostpointercapture = pedal.onpointercancel = pedal.onpointerup = () => set(false)
  pedal.oncontextmenu = (e) => e.preventDefault()
}
window.addEventListener('blur', () => {
  boost = false
  brake = false
})
function key(e) {
  if (!testing || won || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(e.code)) return
  e.preventDefault()
  const held = e.type === 'keydown'
  if (e.code === 'ArrowLeft') brake = held
  else if (e.code === 'ArrowRight') boost = held
  else if (held && !e.repeat) jump()
}
window.addEventListener('keydown', key)
window.addEventListener('keyup', key)
function updateHud() {
  const v = truck
  const zone = zones.filter((x) => x <= v.x).length - 1
  if (v.zone !== zone) {
    v.zone = zone
    Array.from($('courses').children).forEach((b, j) => b.setAttribute('aria-pressed', j === Math.min(5, zone)))
    if (zone > 0 && zone < 6) tip(hints[zone], 2.2)
    $('level').textContent = labels[zone]
  }
  $('hud').querySelector('progress').value = v.x
  $('score').textContent = '⭐ ' + v.score + ' / ' + stars.length
}
function spray(x, y, color, n) {
  for (let i = 0; i < n; i++)
    particles.push({ x, y, vx: Math.random() * 250 - 145, vy: -50 - Math.random() * 260, life: 0.7, color })
}

function zoom() {
  return Math.min(0.77, (W / (lengthOf(c) * 2 + 130)) * 0.47)
}
function step(dt) {
  const v = truck,
    x = v.x,
    tracked = c.body === 2,
    big = c.wheel === 1
  const mud = x > 5100 && x < 5920 && v.grounded
  const inWater = x > 1680 && x < 2490 && v.y >= 358
  const grip = tracked ? 1 : big ? 0.84 : Math.min(0.7, c.n * 0.1)
  const span = (c.n === 1 ? 12 : lengthOf(c) - 30) * zoom()
  function contact(x) {
    const floor = ground(x)
    return floor - clamp((floor - water) / 82, 0, 1) * [0, 44, 82][c.float]
  }
  function support(x) {
    // Fit the axle line to the terrain under the two outer tires.
    let dx = span,
      slope = 0,
      left,
      right
    for (let i = 0; i < 3; i++) {
      left = contact(x - dx)
      right = contact(x + dx)
      slope = Math.atan2(right - left, 2 * dx)
      dx = span * Math.cos(slope)
    }
    let y = (left + right) / 2
    for (let i = 1; i < c.n - 1; i++) {
      const axleX = axle(c, i) * zoom()
      y = Math.min(y, contact(x + axleX * Math.cos(slope)) - axleX * Math.sin(slope))
    }
    return { y, angle: slope }
  }
  const track = support(x)
  const drive = boost === brake ? 0 : boost ? 1 : -1
  let target = drive * (drive < 0 ? 165 : 260 + 105 * c.motor + 125 * c.jet + 12 * c.prop)
  if (v.grounded && track.angle * drive < 0) target *= 1 - Math.min(0.82, Math.abs(track.angle) * (1.23 - grip))
  if (inWater) target *= [0.25, 0.58, 1][c.float]
  if (mud) target *= tracked ? 1 : big ? 0.65 : 0.27
  if (!drive && v.grounded) target = 110 * Math.sin(track.angle)
  v.speed += (target - v.speed) * dt * (drive ? 4.4 : v.grounded ? 6 : 1.4)
  v.x = Math.max(0, x + v.speed * dt)
  if (v.x === 0 && v.speed < 0) v.speed = 0
  v.spin += (v.speed * dt) / ((radius(c) + 2) * wheelScale(c) * zoom())
  const road = support(v.x)
  if (v.grounded) {
    if (x < 3225 && v.x >= 3225) {
      v.vy = -150 - v.speed * 0.48
      v.grounded = false
    } else if (c.prop === 3 && boost && v.speed > 75) {
      v.vy = -160
      v.grounded = false
    } else if (c.wheel === 3 && Math.floor(x / 290) !== Math.floor(v.x / 290)) {
      v.vy = -262
      v.grounded = false
    }
  }
  if (!v.grounded) {
    const acceleration = boost ? Math.max(110, 980 - 170 * c.prop - 103 * c.balloon - (c.wing ? 400 : 0)) : 990
    v.vy += acceleration * dt
    if (c.prop === 3 && boost) v.vy = Math.min(v.vy, -125)
    v.y += v.vy * dt
    const ceiling = 110
    if (v.y < ceiling) {
      v.y = ceiling
      v.vy = Math.max(0, v.vy)
    }
    if (v.y >= road.y) {
      if (v.vy > 180) spray(v.x, road.y, inWater ? '#ceffff' : '#ffce78', 11)
      v.grounded = true
      v.vy = 0
    }
  }
  if (v.grounded) v.y = road.y
  const tilt = v.grounded ? road.angle : clamp(v.vy * 0.00075, -0.34, 0.3)
  v.angle = v.grounded ? tilt : v.angle + (tilt - v.angle) * dt * 10
  if (Math.abs(v.speed) > 32 && v.grounded && Math.random() < dt * 28)
    spray(v.x - 58, v.y, inWater ? '#e4fbff' : mud ? '#8c4b26' : '#ffdd90', 1)
  for (const item of stars) {
    if (!item.got && Math.abs(item.x - v.x) < 79 && Math.abs(item.y - v.y + 48) < 98) {
      item.got = true
      v.score++
      beep(520 + v.score * 32, 0.2)
      spray(item.x, item.y, yellow, 12)
    }
  }
  for (const block of blocks) {
    if (
      !block.hit &&
      Math.abs(block.x - v.x) < (c.scoop ? 132 : 95) &&
      block.y < v.y + 20 &&
      block.y > v.y - (c.crane ? 128 : 82)
    ) {
      block.hit = true
      block.vx = (0.5 + Math.random()) * v.speed + (c.scoop ? 180 : 55)
      block.vy = -140 - Math.random() * 220 - (c.crane ? 190 : 0)
      if (!c.scoop && !c.crane) v.speed *= 0.9
      beep(150 + randomInt(115))
    }
    if (block.hit) {
      block.vy += 815 * dt
      block.y += block.vy * dt
      block.x += block.vx * dt
      block.a += block.vx * 0.02 * dt
      if (block.y > 344) {
        block.y = 344
        block.vy *= -0.34
        block.vx *= 0.89
      }
    }
  }

  particles.forEach((p) => {
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vy += 620 * dt
    p.life -= dt
  })
  particles = particles.filter((p) => p.life > 0)
  updateHud()
  if (v.x >= finish) {
    tip('')
    won = true
    const modal = document.querySelector('aside')
    modal.hidden = false
    modal.querySelector('p').textContent = '收集了 ' + v.score + ' 颗星星 ⭐'
    ;[523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.35), 140 * i))
  }
}
function track() {
  const v = truck
  const scroll = v.x - Math.max(190, W * 0.34)
  landscape(scroll)
  const follow = Math.max(0, 355 - v.y)
  move(-scroll, H * 0.72 - 355 + follow * 0.71)
  const first = Math.floor(scroll / 5) * 5 - 5,
    last = scroll + W + 6
  const dirt = ctx.createLinearGradient(0, 302, 0, H)
  dirt.addColorStop(0, '#ffd69a')
  dirt.addColorStop(0.45, '#edab65')
  dirt.addColorStop(1, '#b5603b')
  ctx.beginPath()
  for (let x = first; x <= last; x += 5) ctx.lineTo(x, ground(x))
  ctx.lineTo(last, H + 175)
  ctx.lineTo(first, H + 175)
  ctx.closePath()
  paint(dirt, '#77462a', 4)
  for (let x = Math.floor(first / 42) * 42; x < last; x += 42) {
    oval(x, ground(x) + 40 + Math.cos(x) * 9, 9, 5, '#ae583543')
    oval(x + 12, ground(x) + 78 + Math.sin(x) * 11, 6, 6, '#ffcd884d')
  }
  for (const edge of [true, false])
    for (let x = first; x < last; x += 5) {
      const mud = x > 5100 && x < 5920,
        ramp = x > 2860 && x < 3230
      const y = ground(x)
      ctx.beginPath()
      ctx.moveTo(x, y + 7)
      ctx.lineTo(x + 5, ground(x + 5) + 7)
      if (edge) paint(null, mud ? '#904823' : ramp ? '#ea4d24' : '#428b47', 16)
      else paint(null, mud ? '#af6437' : ramp ? '#ffc033' : '#a3e344', 9)
    }
  if (first < 2500 && last > 1680) {
    path('M1680 365L1885 447H2285L2490 365Z', '#218ddd')
    for (let i = 0; i < 10; i++) {
      const x = 1820 + i * 56
      oval(x, 402 + Math.sin(i * 3 + t) * 7, 11, 5, '#60c9fa')
      oval(x + 17, 399 + Math.sin(i * 3 + t) * 7, 3, 3, white)
    }
  }
  for (let x of [2900, 3000, 3100, 3190]) {
    move(x, ground(x) - 40, -0.4)
    path('M-13 -14L2 0L-13 14H4L19 0L4 -14Z', '#fff391', '#f57325', 4)
    pop()
  }
  rect(finish - 4, 150, 8, 213, 4, white, ink)
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++) rect(finish + i * 19, 150 + j * 19, 19, 19, 0, (i + j) % 2 ? white : ink)
  for (const b of blocks) {
    if (b.x < first - 40 || b.x > last + 40) continue
    move(b.x, b.y, b.a)
    rect(-21, -21, 42, 42, 6, b.color, ink, 3)
    rect(-16, -16, 32, 6, 3, '#fff7')
    star(0, 0, 10, '#fff9', null)
    pop()
  }
  for (const item of stars) {
    if (item.got || item.x < first - 40 || item.x > last + 40) continue
    move(item.x, item.y + 5 * Math.sin(t * 3 + item.x), Math.sin(t * 3) * 0.14)
    star(0, 0, 23, '#ffda34', '#f48417')
    star(0, -1, 11, '#fff9a8', null)
    pop()
  }
  if (v.grounded && !(v.x > 1680 && v.x < 2490)) {
    for (let i = 0; i < c.n; i++) {
      const tx = v.x + axle(c, i) * zoom() * Math.cos(v.angle)
      move(tx, ground(tx) + 2, v.angle)
      oval(0, 0, 24 * wheelScale(c), 4, '#42281f47')
      pop()
    }
  }
  const bounce = c.wheel === 2 ? Math.abs(Math.sin(v.spin * 1.5)) * 4 : 0
  move(v.x, v.y - bounce, v.angle + (c.n === 1 ? 0.13 * Math.sin(t * 5) : 0), zoom())
  ctx.translate(0, -clearance(c))
  vehicle(c, v.spin, Math.abs(v.speed) > 15 ? t : 0)
  pop()
  if (first < 2500 && last > 1680) {
    ctx.beginPath()
    for (let x = 1680; x <= 2490; x += 9) ctx.lineTo(x, 365 + Math.sin(x * 0.06 + t * 3) * 3)
    paint(null, '#a3f3ff', 6)
    ctx.lineTo(2285, 447)
    ctx.lineTo(1885, 447)
    ctx.closePath()
    paint('#44baff91')
  }
  for (const p of particles) oval(p.x, p.y, p.life * 6, p.life * 6, p.color)
  pop()
}
let lastFrame = 0
function frame(ms) {
  let dt = Math.min(0.065, (ms - lastFrame) / 1000)
  lastFrame = ms
  t = ms / 1000
  if (ms > tipUntil && $('tip').textContent) tip('')
  if (!document.hidden) {
    ctx = scene.getContext('2d')
    ctx.setTransform(scene.width / W, 0, 0, scene.height / H, 0, 0)
    if (testing) {
      while (dt > 0 && !won) {
        const tick = Math.min(dt, 1 / 90)
        step(tick)
        dt -= tick
      }
      track()
    } else workshop(c)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
