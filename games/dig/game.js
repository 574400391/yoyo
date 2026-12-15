const $ = (s) => document.querySelector(s)
const world = $('#world'),
  screen = world.getContext('2d')
const sky = document.createElement('canvas'),
  ground = document.createElement('canvas')
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const names = ['挖掘机', '自卸车', '推土机', '吊车']
const tips = ['点泥土，挖宝藏！', '点深坑，倒土填平！', '开过去，推土开路！', '点建材，把它吊起来！']
const prizes = ['石头', '金币', '恐龙头骨', '蓝宝石', '地下洞穴', '地下水']
const N = 28,
  M = 10,
  H = 640,
  G = 262,
  T = G + 18,
  dh = (H - T) / M
let W, dw, z, soil, found, grid, buried, water, caves, blocks, car, holding, px, dir, spin
let time = 0,
  fx = [],
  swing,
  down = 0,
  move = 0,
  repeat = 0,
  flash = 0,
  next = 0,
  audio,
  muted = false
let park = null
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
function hint(str, seconds = 1.7) {
  $('#hint').textContent = str
  flash = time + seconds
}
function update() {
  $('#soil').textContent = soil
  $('#found').textContent = found
  $('#act').textContent = holding !== null ? '放下去' : ['挖一挖', '倒一车', '推一推', '吊起来'][car]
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
  icon.width = 204
  icon.height = 146
  preview(icon, () => toy(i, i === 1 ? 102 : 80, 141, 0.91, 1))
  btn.append(icon, name)
  btn.onclick = () => select(i)
  $('#garage').append(btn)
})
function select(i) {
  if (holding !== null && i !== car) drop(front())
  car = i
  swing = null
  park = null
  for (const [k, button] of [...$('#garage').children].entries())
    button.setAttribute('aria-pressed', String(i === k))
  update()
  hint(tips[i], 1000)
  tone(420 + i * 55)
}
function restart() {
  soil = 12
  found = 0
  grid = Array(N).fill(0)
  water = new Set()
  caves = new Set()
  buried = grid.map(() => 2 + Math.floor(Math.random() * 8))
  blocks = [3, 18, 24].map((col, type) => ({ col, type }))
  px = 0.355
  dir = 1
  spin = 0
  holding = null
  swing = null
  fx = []
  move = down = next = 0
  select(0)
}
function resize() {
  const b = world.getBoundingClientRect()
  W = (H * b.width) / b.height
  dw = W / N
  z = clamp(W / 730, 0.7, 1.35)
  const ratio = (Math.min(2, devicePixelRatio) * b.height) / H
  for (const canvas of [world, sky, ground]) {
    canvas.width = Math.ceil(ratio * W)
    canvas.height = Math.ceil(ratio * H)
    c = canvas.getContext('2d')
    c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
    c.lineJoin = c.lineCap = 'round'
  }
  preview(sky, () => scenery(W, H, G))
  preview(ground, () => surface(W, H, G))
}
const colAt = (x) => clamp(Math.floor(x / dw), 0, N - 1)
const front = () => colAt(px * W + dir * 100 * z)
function burst(col, y, color, count = 9) {
  for (let i = 0; i < count; i++)
    fx.push({
      x: (col + 0.5) / N,
      y,
      vx: Math.random() * 180 - 90,
      vy: -150 - Math.random() * 100,
      t: time,
      color,
    })
}
function discover(col, row) {
  const type = found < 5 ? [0, 1, 2, 4, 5][found] : [1, 1, 2, 3, 3, 3, 0, 4, 5][Math.floor(Math.random() * 9)]
  const y = T + row * dh
  if (type === 4) {
    caves.add(col)
    for (let k = -3; k <= 3; k++) {
      const i = col + k
      if (i < 0 || i >= N) continue
      const bottom = clamp(row + 3 - Math.abs(k), grid[i], M)
      soil += bottom - grid[i]
      grid[i] = bottom
    }
  }
  if (type === 5) water.add(col)
  found++
  hint('发现了' + prizes[type] + '！')
  fx.push({ x: (col + 0.5) / N, y, t: time, type })
  burst(col, y, type === 5 ? '#64eaff' : '#fff89a', 18)
  tone(550)
  tone(690, 0.09)
  tone(830, 0.18)
}
function arm(col, row) {
  dir = (col + 0.5) / N > px ? 1 : -1
  park = (col + 0.5) / N - (dir * 98 * z) / W
  swing = { col, row, t: time }
}
function dig(col, row) {
  if (grid[col] === M) {
    col = grid.reduce((a, d, i) => (d < M && Math.abs(i - col) < Math.abs(a - col) ? i : a), 100)
    if (col === 100) {
      hint('挖到底啦！换自卸车填土吧')
      return
    }
  }
  const before = grid[col]
  const depth = clamp(row + 1, before + 1, M)
  arm(col, depth - 1)
  let lucky = found < 5
  for (let i = Math.max(0, col - 1); i <= Math.min(N - 1, col + 1); i++) {
    const old = grid[i]
    grid[i] = Math.max(old, depth - Math.abs(col - i))
    soil += grid[i] - old
    if (old < buried[i] && grid[i] >= buried[i]) {
      lucky = true
      buried[i] = 99
    }
  }
  burst(col, T + depth * dh, '#ef9a49', 15)
  if (lucky) discover(col, depth - 1)
  else tone(134)
}
function fill(col, amount) {
  let used = 0
  for (const offset of [0, -1, 1, -2, 2]) {
    const i = col + offset
    if (i < 0 || i >= N) continue
    const n = Math.min(grid[i], amount - used)
    grid[i] -= n
    used += n
    if (!grid[i]) water.delete(i)
    if (n) burst(i, T + grid[i] * dh, '#ffbd5e')
  }
  soil = Math.max(0, soil - used)
  return used
}
function dump(col) {
  if (!grid[col] && grid.some(Boolean))
    col = grid.reduce((a, d, i) => (d && Math.abs(i - col) < Math.abs(a - col) ? i : a), 100)
  arm(col, -1)
  dir *= -1
  if (!fill(col, 15)) {
    blocks.push({ col, type: 1 })
    if (blocks.length > 14) blocks.shift()
    hint('运来了一车砖！')
  }
  burst(col, G, '#ec813a')
  tone(230)
  tone(145, 0.16)
}
function push(col) {
  if (!move) {
    if (grid[col] >= 2 && col + dir >= 0 && col + dir < N) col += dir
    arm(col, 0)
  }
  const ahead = clamp(col + dir * 2, 0, N - 1)
  for (const b of blocks) if (Math.abs(b.col - col) <= 1) b.col = ahead
  if (grid[col] < 2) {
    soil += 2 - grid[col]
    grid[col] = 2
  } else if (grid[col] > 2) fill(col, 2)
  if (ahead !== col) fill(ahead, 2)
  burst(col, G + 18, '#f9b248', 11)
  tone(105)
  swing = { col, row: 0, t: time }
}
function drop(col) {
  blocks[holding].col = col
  holding = null
  burst(col, G, '#ffd773')
  tone(222)
}
function crane(col) {
  if (holding !== null) {
    drop(col)
    hint(tips[3])
    return
  }
  holding = blocks.reduce((a, b, i) => (Math.abs(b.col - col) <= Math.abs(blocks[a].col - col) ? i : a), 0)
  const b = blocks[holding]
  arm(b.col, -1)
  hint('点一下，放到那里！', 1000)
  tone(630)
}
function operate(col = car === 1 ? colAt(px * W - dir * 72 * z) : front(), row = grid[col]) {
  if (car === 0) dig(col, row)
  if (car === 1) dump(col)
  if (car === 2) push(col)
  if (car === 3) crane(col)
  update()
}
function stop() {
  down = move = 0
  document.querySelectorAll('.holding').forEach((b) => b.classList.remove('holding'))
}
function hold(btn, d) {
  btn.onpointerdown = (e) => {
    btn.setPointerCapture(e.pointerId)
    btn.classList.add('holding')
    if (d) {
      move = dir = d
      px += 0.016 * d
    } else {
      down = 1
      operate()
      repeat = time + 0.47
    }
  }
  btn.onlostpointercapture = stop
  btn.onclick = (e) => {
    if (!e.detail) {
      if (d) {
        dir = d
        px += 0.04 * d
      } else operate()
    }
  }
}
hold($('#left'), -1)
hold($('#right'), 1)
hold($('#act'), 0)
addEventListener('blur', stop)
addEventListener('keydown', (e) => {
  if ($('dialog').open) return
  if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault()
  if (e.repeat) return
  if (e.key === 'ArrowLeft') move = dir = -1
  if (e.key === 'ArrowRight') move = dir = 1
  if (e.key === ' ') {
    operate()
    down = 1
    repeat = time + 0.47
  }
  if (/^[1-4]$/.test(e.key)) select(+e.key - 1)
})
addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key.startsWith('Arrow')) stop()
})
let drag
function point(e) {
  const b = world.getBoundingClientRect(),
    x = ((e.clientX - b.left) * W) / b.width,
    y = ((e.clientY - b.top) * H) / b.height
  const col = colAt(x),
    row = clamp(Math.floor((y - T) / dh), 0, M - 1)
  if (e.type === 'pointermove' && (car !== 0 || drag === col + ':' + row || time < next)) return
  if (y < G - 20 && car !== 3) {
    park = x / W
    return
  }
  drag = col + ':' + row
  next = time + 0.09
  operate(col, row)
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
  c.drawImage(sky, 0, 0, W, H)
  c.save()
  c.beginPath()
  grid.forEach((d, i) => c.rect(i * dw, T + d * dh, dw + 0.5, H))
  c.clip()
  c.drawImage(ground, 0, 0, W, H)
  c.restore()
  for (const col of caves) {
    if (grid[col] < 2) continue
    const x = (col + 0.5) * dw,
      y = T + grid[col] * dh
    for (const offset of [-1, 0, 1]) {
      space(x + offset * dw * 0.5, y, Math.min(1, dw / 31), offset * 0.36)
      path([-9, 0, -11, -31, 0, -51, 11, -31, 9, 0], '#9563df', '#613681')
      path([0, -48, 8, -30, 7, -3, 1, -5], '#f4a2ff')
      c.restore()
    }
    star(x, y - 37, 7 + Math.sin(time * 6) * 3)
  }
  const wet = new Set()
  for (const k of water) {
    for (const d of [-1, 1]) {
      for (let i = k; grid[i] > 0; i += d) wet.add(i)
    }
  }
  grid.forEach((d, i) => {
    const x = i * dw,
      y = T + d * dh
    if (d > 0) {
      line(x, y, x + dw, y, '#ffca6b', 4)
      if (wet.has(i)) {
        const h = T + dh * 0.55 + Math.sin(time * 5 + i) * 3
        box(x, h, dw + 0.6, y - h, 0, '#27aeeb')
        line(x, h, x + dw, h, '#a3f5ff', 4)
        oval(x + dw * 0.55, h + ((time * 58 + i * 11) % (y - h)), 3, 3, '#97eaff')
      }
    }
    if (buried[i] <= M && i % 3 === 1 && buried[i] > d) {
      star(x + dw * 0.52, T + (buried[i] - 0.5) * dh, 8 + 4 * Math.sin(time * 3 + i))
    }
  })
}
function drawVehicle() {
  const travel = swing ? time - swing.t : 1
  const amount = travel < 0.56 ? Math.sin((travel * Math.PI) / 0.56) : 0
  let tool = { x: 100, y: -44 }
  if (car === 0 && swing) {
    const dist = (((swing.col + 0.5) / N - px) * W * dir) / z
    tool.x += (dist - tool.x) * amount
    tool.y += ((T + (swing.row + 0.2) * dh - G) / z + 44) * amount
  }
  if (car === 3) {
    tool.y = -22
    if (holding !== null) {
      const up = clamp(travel * 3, 0, 1)
      tool.x = (blocks[holding].col + 0.5) * dw - px * W
      tool.x = ((tool.x * dir) / z) * (1 - up) + 96 * up
      tool.y = -44 - 36 * up
    }
  }
  const stack = []
  blocks.forEach((b, i) => {
    if (i === holding) return
    const level = stack[b.col] || 0
    block((b.col + 0.5) * dw, G - 12 - level * 41 * z, z, b.type)
    stack[b.col] = Math.min(3, level + 1)
  })
  if (holding !== null) block(px * W + tool.x * dir * z, G + (tool.y + 42) * z, z, blocks[holding].type)
  oval(px * W, G, 75 * z, 7 * z, '#21364b66')
  toy(car, px * W, G, z, dir, spin, amount, tool)
  if ((car === 0 || car === 1) && !amount) {
    const x = (car === 0 ? front() : colAt(px * W - dir * 72 * z)) * dw + dw * 0.5
    const y = Math.min(H - 22, T + grid[colAt(x)] * dh + 22) + Math.sin(time * 6) * 5
    path([x - 14, y - 7, x, y + 5, x + 14, y - 7], null, '#a84916', 12)
    path([x - 14, y - 7, x, y + 5, x + 14, y - 7], null, '#fff9b1', 7)
  }
}
function effects() {
  fx = fx.filter((p) => {
    const t = time - p.t
    if (p.type !== undefined) {
      if (t > 1.6) return false
      c.save()
      c.globalAlpha = clamp((1.6 - t) * 4, 0, 1)
      const x = clamp(p.x * W, 69, W - 69)
      const y = Math.max(138, Math.min(p.y - 35, H - 80) - t * 95)
      prize(p.type, x, y, (p.type === 2 ? 2 : 1.65) * Math.min(1, t * 7) * z)
      text(prizes[p.type], x, y + 57 * z, 21 * z, 'white', '#673d31')
      c.restore()
    } else {
      if (t > 0.5) return false
      const x = p.x * W + p.vx * t,
        y = p.y + p.vy * t + 400 * t * t
      oval(x, y, 6 - t * 10, 6 - t * 10, p.color)
    }
    return true
  })
}
let last = 0
function frame(ms) {
  const dt = Math.min(0.05, (ms - last) / 1000)
  last = ms
  time += dt
  if (time > flash) hint(holding !== null ? '点一下，放到那里！' : tips[car], 1000)
  const edge = (64 * z) / W
  if (move) {
    park = null
    const old = front()
    spin += dt * 10
    px += (move * dt * 205 * z) / W
    if (car === 2 && front() !== old) operate()
  } else if (park !== null) {
    const distance = clamp(park, edge, 1 - edge) - px
    px += distance * Math.min(1, dt * 18)
    spin += Math.abs(distance) * dt * 25
    if (Math.abs(distance) < 0.001) park = null
  }
  px = clamp(px, edge, 1 - edge)
  if (down && time > repeat && car !== 3) {
    operate()
    repeat = time + 0.4
  }
  drawGround()
  drawVehicle()
  effects()
  requestAnimationFrame(frame)
}
resize()
restart()
new ResizeObserver(resize).observe(world)
requestAnimationFrame(frame)
