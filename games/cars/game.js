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
  wheel: 0,
  motor: 1,
  prop: 0,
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
let c = { ...initial },
  category = 0,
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
      updateCar({ [key]: category < 2 ? i : (c[key] + 1) % (limit + 1) })
    })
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
  dirty = true
}
let dirty = true
function resize() {
  const ratio = Math.min(devicePixelRatio, 2)
  scene.width = Math.round(scene.clientWidth * ratio)
  scene.height = Math.round(scene.clientHeight * ratio)
  H = 480
  W = (H * scene.width) / scene.height
  if (!testing) refresh()
}
window.addEventListener('resize', resize)
resize()

// Heights are world coordinates. Positive Y points down the screen.
const finish = 6600,
  water = 363
const zones = [0, 520, 1560, 2670, 3940, 5020, 6020]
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
function reset() {
  testing = true
  won = false
  boost = false
  brake = false
  document.body.classList.add('testing')
  document.querySelector('aside').hidden = true
  resize()
  truck = { x: 0, y: 365, speed: 120, vy: 0, angle: 0, spin: 0, grounded: true, score: 0, zone: -1 }
  stars = [330, 780, 1285, 1900, 2250, 2700, 3170, 3600, 4020, 4870, 5400, 5700, 6120, 6410].map((x) => ({
    x,
    y: x === 3600 ? 212 : Math.min(water, ground(x)) - 57,
  }))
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
  won = false
  document.querySelector('aside').hidden = true
  document.body.classList.remove('testing')
  resize()
}
$('go').onclick = $('again').onclick = $('restart').onclick = reset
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
    $('level').textContent = labels[zone]
  }
  $('hud').querySelector('progress').value = v.x
  $('score').textContent = '⭐ ' + v.score + ' / ' + stars.length
}
function spray(x, y, color, n) {
  for (let i = 0; i < n; i++)
    particles.push({ x, y, vx: Math.random() * 250 - 145, vy: -50 - Math.random() * 260, life: 0.7, color })
}
function step(dt) {
  const v = truck,
    x = v.x
  const inWater = x > 1680 && x < 2490 && v.y >= water - 5
  const inMud = x > 5100 && x < 5920 && v.grounded
  const slope = (ground(x + 35) - ground(x - 35)) / 70
  const tracked = c.body === 2,
    big = c.wheel === 1
  const traction = tracked || big || c.n >= 5
  let target = 157 + 58 * c.motor + 88 * c.jet + 15 * c.prop + (boost ? 148 : 0)
  if (v.grounded && slope < 0) target *= 1 + Math.max(-0.65, slope * (traction ? 0.28 : 0.72))
  if (inWater) target *= [0.38, 0.64, 0.94][c.float]
  if (inMud) target *= tracked ? 1 : big ? 0.66 : 0.4
  if (brake) target = 0
  v.speed += (target - v.speed) * (brake ? 9 : 3) * dt
  v.x += v.speed * dt
  v.spin += (v.speed * dt) / (radius(c) * 0.54)
  const floor = ground(v.x)
  const depth = Math.min(1, Math.max(0, (floor - water) / 75))
  const bottom = floor - depth * [0, 44, 82][c.float]
  const gravity = 980 - 205 * c.prop - 105 * c.balloon - (c.wing ? Math.min(320, v.speed) : 0)
  if (v.grounded) {
    if (x < 3230 && v.x >= 3230) {
      v.vy = -225 - v.speed * 0.45
      v.grounded = false
    } else if (gravity <= 5 && v.speed > 90) {
      v.grounded = false
      v.vy = -150
    } else if (c.wheel === 3 && Math.floor(x / 330) < Math.floor(v.x / 330)) {
      v.vy = -253
      v.grounded = false
    }
  }
  if (!v.grounded) {
    v.vy += Math.max(gravity, 85) * dt
    if (gravity <= 5 && v.y > 230 && v.speed > 90) v.vy = Math.min(v.vy, -95)
    v.y += v.vy * dt
    if (v.y < 190) {
      v.y = 190
      v.vy = Math.max(0, v.vy)
    }
    if (v.y >= bottom) {
      if (v.vy > 200) spray(v.x, v.y, inWater ? '#cdf6ff' : '#d6a55a', 8)
      v.grounded = true
      v.vy = 0
    }
  }
  if (v.grounded) v.y = bottom
  const tilt = v.grounded
    ? Math.atan(clamp(slope, -0.58, 0.58)) * (inWater && c.float === 2 ? 0 : 1)
    : clamp(v.vy * 0.0008, -0.28, 0.33)
  v.angle += (tilt - v.angle) * dt * 9
  if (v.speed > 35 && v.grounded && Math.random() < dt * 23)
    spray(v.x - 55, v.y, inWater ? '#e4fbff' : inMud ? '#8c4b26' : '#ecc374', 1)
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
  particles = particles.filter((p) => p.life > 0)
  particles.forEach((p) => {
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vy += 620 * dt
    p.life -= dt
  })
  updateHud()
  if (v.x >= finish) {
    won = true
    const modal = document.querySelector('aside')
    modal.hidden = false
    modal.querySelector('p').textContent = '收集了 ' + v.score + ' 颗星星 ⭐'
    ;[523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.35), 140 * i))
  }
}
function track() {
  const v = truck
  const scroll = v.x - Math.max(145, W * 0.33)
  landscape(scroll)
  move(-scroll, 0)
  const first = Math.floor(scroll / 5) * 5 - 5,
    last = scroll + W + 6
  const dirt = ctx.createLinearGradient(0, 302, 0, H)
  dirt.addColorStop(0, '#ffd69a')
  dirt.addColorStop(0.45, '#edab65')
  dirt.addColorStop(1, '#b5603b')
  ctx.beginPath()
  for (let x = first; x <= last; x += 5) ctx.lineTo(x, ground(x))
  ctx.lineTo(last, H + 20)
  ctx.lineTo(first, H + 20)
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
  if (v.grounded) oval(v.x, v.y + 3, 94, 10, '#17293a40')
  const bounce = c.wheel === 2 ? Math.abs(Math.sin(v.spin * 1.5)) * 4 : 0
  move(v.x, v.y - bounce, v.angle + (c.n === 1 ? 0.13 * Math.sin(t * 5) : 0), 0.54)
  ctx.translate(0, -clearance(c))
  vehicle(c, v.spin, v.speed > 15 ? t : 0)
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
  if (dirty || testing) {
    dirty = false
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
