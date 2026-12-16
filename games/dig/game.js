const $ = (s) => document.querySelector(s)
const world = $('#world'),
  screen = world.getContext('2d')
const sky = document.createElement('canvas'),
  ground = document.createElement('canvas')
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const names = ['挖掘机', '自卸车', '推土机', '吊车']

const tips = ['点闪光的泥土，挖宝！', '点坑洼处，倒土填坑', '按方向键推土、推箱子', '点建材吊起，再点放下']
const prizes = ['石头', '金币', '恐龙头骨', '蓝宝石', '地下洞穴', '地下水']
const N = 88,
  M = 12,
  dw = 16,
  dh = 16,
  T = 308,
  G = T - 18,
  L = N * dw,
  H = 584
const scale = 1.15
const backdrop = new Image()
backdrop.src = 'quarry.webp'
let W,
  viewHeight,
  cam,
  offsetY,
  car,
  cars,
  grid,
  blocks,
  holding,
  soil,
  found,
  treasures,
  fx,
  springs,
  caves,
  collection
let job,
  queue,
  move = 0,
  held = false,
  clock = 0,
  until = 0,
  muted = false,
  audio
const colAt = (x) => clamp(Math.floor(x / dw), 0, N - 1)
const xAt = (i) => (i + 0.5) * dw
const surfaceAt = (x) => T + grid[colAt(x)] * dh
const active = () => cars[car]
const supportY = (x, r = 50) => Math.min(...grid.slice(colAt(x - r), colAt(x + r) + 1)) * dh + T
const smooth = (t) => t * t * (3 - 2 * t)
const mix = (a, b, t) => a + (b - a) * t
const ends = [141, -96, 106, 125]
function front() {
  return colAt(active().x + active().dir * ends[car])
}
function tone(note = 300, delay = 0) {
  if (muted || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
  const o = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime + delay
  o.type = 'sine'
  o.frequency.value = note
  gain.gain.value = 0.09
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32)
  o.connect(gain).connect(audio.destination)
  o.start(t)
  o.stop(t + 0.34)
}

function hint(msg, seconds = 2) {
  $('#hint').textContent = msg
  until = clock + seconds
}
function update() {
  $('#soil').textContent = soil
  $('#found').textContent = found
  $('#act').textContent = holding !== null ? '放下来' : ['挖一斗', '倒土', '向前推', '吊起来'][car]
  Array.from($('#collection').children).forEach((icon, i) => {
    icon.classList.toggle('seen', collection.has(i))
  })
}
function preview(canvas, fn) {
  c = canvas.getContext('2d')
  space(0, 0)
  fn()
  c.restore()
  c = screen
}
preview($('#gem'), () => prize(3, 32, 32, 1.18))
preview($('#dirt'), () => prize(6, 32, 32, 1.25))
names.forEach((name, i) => {
  const btn = document.createElement('button'),
    icon = document.createElement('canvas')
  icon.width = 244
  icon.height = 175
  preview(icon, () => toy(i, i === 1 ? 122 : 88, 170, 0.92, 1))
  btn.append(icon, name)
  btn.onclick = () => select(i)
  $('#garage').append(btn)
})

prizes.forEach((name, i) => {
  const icon = document.createElement('canvas')
  icon.width = icon.height = 80
  icon.title = name
  icon.setAttribute('aria-label', name)
  preview(icon, () => prize(i, 40, 40, 1.1))
  $('#collection').append(icon)
})
function select(i) {
  if (job?.cargo) loadTruck(job.cargo.x, job.cargo.y, job.cargo.amount)
  if (holding !== null && i !== 3) dropBlock(active().x + active().dir * 115)
  stop()
  job = null
  queue = null
  car = i
  active().bay = null
  Array.from($('#garage').children).forEach((b, j) => b.setAttribute('aria-pressed', i === j))
  hint(tips[i], 4)
  update()
  tone(435 + i * 65)
}
function restart() {
  cars = [
    { x: 570, dir: 1 },
    { x: 400, dir: -1 },
    { x: 967, dir: 1 },
    { x: 1160, dir: 1 },
  ].map((v) => ({ ...v, y: T, spin: 0 }))
  grid = Array(N).fill(0)
  blocks = [
    { x: 159, type: 1 },
    { x: 845, type: 0 },
    { x: 1314, type: 2 },
  ]
  found = soil = 0
  holding = job = queue = null
  fx = []
  springs = new Set()
  caves = []
  collection = new Set()
  // The first dig site has three finds at different depths. Other seams move on each reset.
  treasures = [
    { col: 44, r: 1, type: 0 },
    { col: 45, r: 4, type: 1 },
    { col: 43, r: 8, type: 2 },
  ]
  for (let i = 3; i < N - 2; i += 6) {
    if (i >= 39 && i <= 49) continue
    const type = i === 33 ? 5 : i === 51 ? 4 : i === 57 ? 3 : Math.floor(Math.random() * 6)
    treasures.push({
      col: i + Math.floor(Math.random() * 3),
      r: type === 4 || type === 5 ? 7 : 1 + Math.floor(Math.random() * 9),
      type,
    })
  }
  select(0)
  cam = clamp(active().x - W / 2, 0, L - W)
}
function resize() {
  const b = world.getBoundingClientRect()
  W = clamp((H * b.width) / b.height, 510, L)
  viewHeight = (W * b.height) / b.width
  offsetY = (viewHeight - H) * 0.47
  const ratio = Math.min(2, devicePixelRatio)
  world.width = Math.round(b.width * ratio)
  world.height = Math.round(b.height * ratio)
  screen.setTransform(world.width / W, 0, 0, world.height / viewHeight, 0, 0)
  if (cars) cam = clamp(active().x - W / 2, 0, L - W)
}
ground.width = L
ground.height = 900
preview(ground, () => surface(L, Math.round(H * 0.95), G))
function burst(x, y, color, count = 10) {
  for (let i = 0; i < count; i++)
    fx.push({ x, y, vx: Math.random() * 210 - 105, vy: -Math.random() * 160 - 80, color, t: clock })
}
function discover() {
  for (const item of treasures) {
    if (item.got || grid[item.col] <= item.r) continue
    item.got = true
    found++
    collection.add(item.type)
    const x = xAt(item.col),
      y = T + item.r * dh
    if (item.type === 5) springs.add(item.col)
    if (item.type === 4) caves.push({ x, y })
    fx.push({ x, y, type: item.type, t: clock })
    burst(x, y, '#fff49c', 16)
    hint(collection.size === 6 ? '六种宝藏都找到啦！' : '发现了' + prizes[item.type] + '！', 2.3)
    tone(523)
    tone(659, 0.09)
    tone(784, 0.19)
  }
}
function loadTruck(x, y, n) {
  soil += n
  fx.push({ x, y, t: clock, load: true })
  update()
}
function excavate(j) {
  // Only remove a bucketful at contact. The bucket cuts a rounded notch.
  let n = 0
  for (let k = -3; k <= 3; k++) {
    const i = j.col + k
    if (i < 0 || i >= N) continue
    const old = grid[i],
      limit = Math.min(M, j.row + 3 - Math.floor(Math.abs(k) * 0.82))
    grid[i] = Math.max(old, Math.min(old + 3, limit))
    n += grid[i] - old
  }
  if (n) {
    burst(xAt(j.col), T + j.row * dh, '#ffbb47', 18)
    j.cargo = { amount: n, x: xAt(j.col), y: T + j.row * dh }
    discover()
    tone(118)
  } else hint('换个地方挖挖看！')
}
function fill(col, n) {
  let used = 0
  for (let depth = M; depth > -3 && used < n; depth--) {
    for (const k of [0, -1, 1, -2, 2, -3, 3]) {
      const i = col + k
      const min = Math.abs(k) - 3
      if (grid[i] === depth && grid[i] > min && used < n) {
        grid[i]--
        used++
        if (grid[i] <= 0) springs.delete(i)
      }
    }
  }
  return used
}
function dump(j) {
  const amount = fill(j.col, Math.min(soil, 22))
  soil -= amount
  burst(xAt(j.col), surfaceAt(xAt(j.col)), '#ef9940', 18)
  hint(!amount ? '换个地方倒土吧' : '倒好啦！')
  tone(180)
  update()
}
function push(v) {
  const x = v.x + v.dir * 105
  const col = colAt(x),
    to = col + v.dir * 2
  for (const b of blocks) if (Math.abs(b.x - x) < 29) b.x = clamp(x + v.dir * 31, 34, L - 34)
  if (to >= 0 && to < N && grid[col] < grid[to]) {
    grid[col]++
    grid[to]--
    if (grid[to] <= 0) springs.delete(to)
    burst(x, surfaceAt(x), '#ec9746', 5)
    discover()
    update()
  }
}
function dropBlock(x) {
  blocks[holding].x = clamp(x, 34, L - 34)
  holding = null
  burst(x, surfaceAt(x), '#f7ad46')
  tone(180)
}
function request(col = front(), manual = false) {
  if (job) {
    queue = { col, manual }
    return
  }
  const v = active()
  col = clamp(col, 0, N - 1)
  if (car === 0 && grid[col] >= M) {
    if (manual) {
      hint('挖到底啦！试试旁边')
      return
    }
    const available = grid.map((d, i) => i).filter((i) => grid[i] < M)
    if (!available.length) {
      hint('挖到底啦，换自卸车吧')
      return
    }
    col = available.sort((a, b) => Math.abs(a - col) - Math.abs(b - col))[0]
  }
  if (car === 1 && !manual && grid.some((h) => h > 0)) {
    col = grid.reduce((best, h, i) => (h > grid[best] ? i : best), col)
  }
  if (car === 1 && !soil) {
    hint('让挖掘机先装土吧！')
    return
  }
  let x = xAt(col),
    target = -1
  if (car === 3 && holding === null) {
    target = blocks.reduce((a, b, i) => (Math.abs(b.x - x) < Math.abs(blocks[a].x - x) ? i : a), 0)
    x = blocks[target].x
    col = colAt(x)
  }
  const reach = ends[car]
  let dir = x >= v.x ? 1 : -1
  if (car === 1) dir *= -1
  if (x - reach * dir < 75 || x - reach * dir > L - 75) dir *= -1
  if (car === 2 && !manual) dir = v.dir
  const dest = clamp(x - reach * dir + (car === 2 ? 82 * dir : 0), 75, L - 75)
  job = { x, col, dir, dest, target, age: 0, row: grid[col], phase: 'drive' }
}
function drive(v, dx) {
  const before = v.x
  v.x = clamp(v.x + dx, 75, L - 75)
  v.spin += Math.abs(v.x - before) / 13
  if (car === 2 && colAt(before + v.dir * 105) !== front()) push(v)
}
function advance(dt) {
  const v = active()
  if (!job && move) {
    v.dir = move
    drive(v, move * 225 * dt)
  }
  // Move parked machines to an open bay beside the working vehicle.
  for (let i = 0; i < cars.length; i++) {
    if (i === car || (car === 0 && i === 1)) continue
    const parked = cars[i]
    if (!parked.bay && Math.abs(parked.x - v.x) < 162) {
      const side = parked.x > v.x ? 1 : -1
      const bays = [side, -side, 2 * side, -2 * side, 3 * side, -3 * side].map((n) => v.x + n * 189)
      parked.bay = bays.find(
        (x) => x > 72 && x < L - 72 && cars.every((other) => other === parked || Math.abs(other.x - x) > 154),
      )
    }
    if (parked.bay) {
      const dx = clamp(parked.bay - parked.x, -380 * dt, 380 * dt)
      parked.x += dx
      parked.spin += Math.abs(dx) / 13
      if (Math.abs(parked.x - parked.bay) < 1) parked.bay = null
    }
  }
  if (!job && held && !move && car !== 3) request()
  // Bring the truck to the opposite side of the excavator while loading.
  if (car === 0) {
    const truck = cars[1],
      park = v.x - v.dir * 169
    if (park >= 72 && park < L - 72) {
      const dx = clamp(park - truck.x, -dt * 430, dt * 430)
      truck.dir = -v.dir
      truck.x += dx
      truck.spin += Math.abs(dx) / 14
    }
  }
  const j = job
  if (!j) return
  v.dir = j.dir
  if (j.phase === 'drive') {
    const diff = j.dest - v.x
    drive(v, clamp(diff, -380 * dt, 380 * dt))
    if (Math.abs(diff) > 2) return
    j.phase = 'work'
    j.age = 0
  }
  j.age += dt
  if (car === 1 && j.age > 0.31 && j.age < 0.6) {
    fx.push({ dump: true, x: v.x - v.dir * 83, y: v.y - 68, to: j.x, depth: surfaceAt(j.x), t: clock })
  }
  if (!j.touched && j.age >= (car === 1 ? 0.68 : 0.48)) {
    j.touched = true
    if (car === 0) excavate(j)
    if (car === 1) dump(j)
    if (car === 2) tone(130)
    if (car === 3) {
      if (holding === null) {
        holding = j.target
        hint('点地面，放下建材', 4)
        tone(570)
      } else dropBlock(j.x)
    }
    update()
  }
  if (j.age >= 0.94) {
    if (j.cargo) loadTruck(v.x + v.dir * 129, v.y - 70, j.cargo.amount)
    job = null
    if (queue) {
      const next = queue
      queue = null
      request(next.col, next.manual)
    }
  }
}

function stop() {
  held = false
  move = 0
  document.querySelectorAll('.holding').forEach((b) => b.classList.remove('holding'))
}
function press(d) {
  if (d) {
    move = d
    drive(active(), d * 9)
  } else {
    held = true
    request()
  }
}
for (const [id, d] of [
  ['left', -1],
  ['right', 1],
  ['act', 0],
]) {
  const b = $('#' + id)
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId)
    b.classList.add('holding')
    press(d)
  }
  b.onlostpointercapture = b.onpointercancel = b.onpointerup = stop
  b.oncontextmenu = (e) => e.preventDefault()
  b.onclick = (e) => {
    if (!e.detail && !e.pointerType) {
      press(d)
      stop()
    }
  }
}
window.addEventListener('blur', stop)
window.onkeydown = (e) => {
  if ($('dialog').open || !['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) return
  e.preventDefault()
  if (!e.repeat) press(e.code === 'Space' ? 0 : e.code === 'ArrowLeft' ? -1 : 1)
}
window.onkeyup = (e) => {
  if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) stop()
}
let lastCol
function point(e) {
  const b = world.getBoundingClientRect()
  const x = cam + (W * (e.clientX - b.left)) / b.width,
    y = (viewHeight * (e.clientY - b.top)) / b.height - offsetY
  const col = colAt(x)
  if (e.type === 'pointermove') {
    if (car || Math.abs(lastCol - col) < 2) return
  } else {
    const other = cars.findIndex((v, i) => i !== car && Math.abs(v.x - x) < 69 && y > v.y - 118 && y < v.y)
    if (
      other >= 0 &&
      Math.abs(cars[other].x - active().x) >= 148 &&
      y < T - 30 &&
      !(car === 3 && holding !== null)
    ) {
      select(other)
      return
    }
    if (y < T - 70 && car !== 3) {
      job?.phase === 'drive' && (job = null)
      if (!job) {
        active().dir = x >= active().x ? 1 : -1
        active().goal = clamp(x, 75, L - 75)
      }
      return
    }
  }
  active().goal = null
  lastCol = col
  request(col, true)
}
world.onpointerdown = (e) => {
  world.setPointerCapture(e.pointerId)
  point(e)
}
world.onpointermove = (e) => {
  if (world.hasPointerCapture(e.pointerId)) point(e)
}
$('#reset').onclick = () => {
  stop()
  $('dialog').returnValue = ''
  $('dialog').showModal()
}
$('dialog').onclose = () => {
  if ($('dialog').returnValue === 'go') restart()
}
$('#sound').onclick = () => {
  muted = !muted
  $('#slash').setAttribute('visibility', muted ? 'visible' : 'hidden')
  $('#sound').setAttribute('aria-label', muted ? '开启音效' : '关闭音效')
  tone(460)
}
function drawGround() {
  box(0, -600, L, 1600, 0, '#82d2ff')
  const y0 = Math.min(0, -offsetY)
  if (backdrop.naturalWidth) c.drawImage(backdrop, 0, y0, L, T - y0 + 32)
  box(0, T, L, 700, 0, '#663339')
  for (const site of caves) {
    const bottom = surfaceAt(site.x)
    oval(site.x, bottom - 30, 50, 44, '#432b49')
    for (const dx of [-22, 2, 23]) {
      space(site.x + dx, bottom, 1, dx * 0.02)
      path([-10, 0, -11, -30, 0, -52, 12, -30, 9, 0], '#ac6bff', '#442989')
      path([0, -46, 7, -27, 1, -8], '#ffb8ff')
      c.restore()
    }
  }
  // Rounded edges between neighboring soil cells.
  c.beginPath()
  c.moveTo(0, 900)
  for (let i = 0; i < N; i++) {
    const x = dw * i,
      y = T + grid[i] * dh
    c.lineTo(x + 4, y)
    const next = T + (grid[i + 1] ?? grid[i]) * dh
    c.bezierCurveTo(x + dw, y, x + dw, next, x + dw + 4, next)
  }

  c.lineTo(L + 1, 900)
  c.closePath()
  c.lineWidth = 7
  c.strokeStyle = '#ffc566'
  c.stroke()
  c.save()
  c.clip()
  box(0, 0, L, 900, 0, '#8a4430')
  c.drawImage(ground, 0, 0)
  for (let i = 0; i < N; i++) if (grid[i] < 0) box(i * dw, 0, dw + 1, T + 8, 0, '#ffc369')
  c.restore()

  for (const target of treasures) {
    if (target.got) continue
    const x = xAt(target.col),
      y = T + (target.r + 0.4) * dh
    const distance = target.r - grid[target.col]
    c.save()
    c.globalAlpha = distance <= 3 ? 0.85 : 0.16
    prize(target.type, x, y, target.type === 2 ? 1.42 : 0.78)
    c.restore()
    star(x + 13, y - 14, 9 + Math.sin(clock * 4 + x) * 3)
  }
  const wet = new Set()
  for (const s of springs) for (const d of [-1, 1]) for (let i = s; grid[i] > 0; i += d) wet.add(i)
  for (const i of wet) {
    const x = i * dw,
      y = T + 9 + Math.sin(i * 0.7 + clock * 4) * 2,
      bottom = T + grid[i] * dh
    box(x, y, dw + 1, bottom - y, 0, '#28bbffe3')
    line(x, y, x + dw, y, '#98f8ff', 4)
    oval(x + 7, y + ((clock * 40 + i * 9) % (bottom - y)), 2, 2, '#c8ffff')
  }
}
function toolPosition(i, v) {
  const j = i === car && job?.phase === 'work' ? job : null
  const r = j ? smooth(Math.min(1, j.age / 0.48, Math.max(0, (0.94 - j.age) / 0.46))) : 0
  const tool = { x: 142, y: -42, load: soil, loaded: !!j?.cargo }
  if (i === 0 && j) {
    tool.x = mix(142, ((j.x - v.x) * v.dir) / scale, r)
    tool.y = mix(-42, (T + j.row * dh - v.y) / scale - 10, r)
  }
  if (i === 3) {
    const y = j ? surfaceAt(j.x) - v.y : 0
    tool.x = j ? mix(102, ((j.x - v.x) * v.dir) / scale, r) : 102
    tool.y = mix(-75, y / scale - 38, r)
  }
  return { r, tool }
}
function drawVehicle(i) {
  const v = cars[i],
    { r, tool } = toolPosition(i, v)
  const size = i === car ? scale : 0.86
  if (i !== car && Math.abs(active().x - v.x) < 148) return
  space(v.x, v.y)
  oval(0, 0, 67 * size, 7, '#57210554')
  toy(i, 0, 0, size, v.dir, v.spin, r, tool)
  if (i === 3 && holding !== null)
    block(tool.x * size * v.dir, (tool.y + 38) * size, size, blocks[holding].type)
  if (i === car) {
    const h = -128 * size + Math.sin(clock * 5) * 5
    path([-14, h - 9, 0, h + 3, 14, h - 9], null, '#91491b', 12)
    path([-14, h - 9, 0, h + 3, 14, h - 9], null, '#fff474', 7)
  }
  c.restore()
  c.globalAlpha = 1
}
function effects() {
  fx = fx.filter((p) => {
    const t = clock - p.t
    if (p.dump) {
      if (t > 0.35) return false
      const k = t / 0.35
      prize(6, mix(p.x, p.to, k), mix(p.y, p.depth, k * k), 0.55)
    } else if (p.load) {
      if (t > 0.6) return false
      const k = t / 0.6
      prize(
        6,
        mix(p.x, cars[1].x - cars[1].dir * 28, k),
        mix(p.y, cars[1].y - 94, k) - Math.sin(k * Math.PI) * 85,
        0.85,
      )
    } else if (p.type !== undefined) {
      if (t > 1.65) return false
      c.save()
      c.globalAlpha = clamp((1.65 - t) * 4, 0, 1)
      const x = clamp(p.x, cam + 78, cam + W - 78),
        y = Math.max(102, Math.min(p.y - 75, 360) - t * 108)
      prize(p.type, x, y, (p.type === 2 ? 2.35 : 1.65) * Math.min(1, t * 7))
      text(prizes[p.type], x, y + 62, 24, 'white', '#623536')
      c.restore()
    } else {
      if (t > 0.55) return false
      oval(p.x + p.vx * t, p.y + p.vy * t + 425 * t * t, 6 - 9 * t, 6 - 9 * t, p.color)
    }
    return true
  })
}
let last = 0
function frame(ms) {
  const dt = $('dialog').open ? 0 : Math.min(0.05, (ms - last) / 1000)
  last = ms
  clock += dt
  const v = active()
  if (clock >= until) hint(holding !== null ? '点地面，放下建材' : tips[car], 10)
  if (v.goal != null && !job && !move) {
    if (Math.abs(v.goal - v.x) < 2) v.goal = null
    else drive(v, clamp(v.goal - v.x, -dt * 285, dt * 285))
  } else v.goal = null
  advance(dt)
  for (const vehicle of cars) vehicle.y = mix(vehicle.y, supportY(vehicle.x, 58), Math.min(1, dt * 15))
  cam = mix(cam, clamp(v.x + (car === 0 ? 0 : v.dir * 42) - W / 2, 0, L - W), Math.min(1, dt * 7))
  c = screen
  c.save()
  c.translate(-cam, offsetY)
  c.lineJoin = c.lineCap = 'round'
  drawGround()
  blocks.forEach((b, i) => {
    if (i === holding) return
    const level = blocks.slice(0, i).filter((a, j) => j !== holding && Math.abs(a.x - b.x) < 44).length
    block(b.x, surfaceAt(b.x) - level * 42, 1, b.type)
  })
  for (let i = 0; i < 4; i++) if (i !== car) drawVehicle(i)
  drawVehicle(car)
  const x = job ? job.x : xAt(front()),
    y = surfaceAt(x)
  if (car === 0) {
    oval(x, y + 3, 31 + Math.sin(clock * 5) * 4, 9, '#ffb82455', '#fffbc3', 3)
    if (!job) text('↓', x, y - 17, 25, '#fff9c4', '#9b5312')
  }
  effects()
  c.restore()
  requestAnimationFrame(frame)
}
resize()
restart()
new ResizeObserver(resize).observe(world)
requestAnimationFrame(frame)
