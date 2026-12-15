const $ = (id) => document.getElementById(id)
const tabs = ['🦖 头部', '🦕 身体', '🐾 四肢', '🪽 背部', '🐟 尾巴', '🎨 皮肤']
const choices = [
  ['霸王龙', '三角龙', '长颈龙'],
  ['剑龙', '甲龙', '雷龙'],
  ['粗壮腿', '小短腿', '机械腿'],
  ['尖刺', '翅膀', '龟壳'],
  ['长尾巴', '锤子尾', '鱼尾巴'],
  ['薄荷绿', '天空蓝', '樱花粉', '橘子黄', '葡萄紫', '条纹', '斑点', '彩虹'],
]
const moves = ['🐾 散步', '🍎 吃东西', '📣 吼叫', '💦 游泳', '☁️ 飞翔']
const key = 'yoyo-dino-v1'
let parts = [0, 0, 0, 1, 0, 0],
  tab = 0,
  move = -1,
  start = 0,
  book = [],
  audio
let joints = {}
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (Array.isArray(saved))
    book = saved.filter(
      (p) => Array.isArray(p) && p.length === 6 && p.every((v, i) => Number.isInteger(v) && choices[i][v]),
    )
} catch {}
function nameOf(p) {
  const [head, body, legs, back, tail, skin] = p
  const trait =
    legs !== 0
      ? ['', '短腿', '机械'][legs]
      : back === 1
        ? '飞天'
        : tail === 1
          ? '大锤'
          : tail === 2
            ? '鱼尾'
            : body === 1
              ? '铁甲'
              : '蹦蹦'
  return choices[5][skin] + trait + choices[0][head]
}
function button(parent, title, callback, html) {
  const b = document.createElement('button')
  b.setAttribute('aria-label', title)
  b.innerHTML = html || title.replace(/^(\S+) (.+)$/, '<span>$1</span>$2')
  b.onclick = callback
  $(parent).append(b)
  return b
}
function highlight(parent, index) {
  Array.from($(parent).children).forEach((b, i) => b.setAttribute('aria-pressed', i === index))
}
function show() {
  $('scene').innerHTML = dinosaur(parts)
  $('name').textContent = nameOf(parts)
  $('notice').textContent = ''
  joints = {}
  document.querySelectorAll('#scene [data-joint]').forEach((j) => (joints[j.dataset.joint] = j))
  const food = document.createElementNS('http://www.w3.org/2000/svg', 'text')
  food.textContent = '🍎'
  food.setAttribute('font-size', '43')
  food.setAttribute('stroke', 'none')
  joints.root.append(food)
  joints.food = food
}
function options(i) {
  tab = i
  highlight('tabs', i)
  $('choices').className = i === 5 ? 'row skin' : 'row'
  $('choices').replaceChildren()
  choices[i].forEach((label, j) => {
    const preview = parts.slice()
    preview[i] = j
    button(
      'choices',
      label,
      () => {
        parts[i] = j
        show()
        highlight('choices', j)
        sing(430 + j * 70)
      },
      (i === 5 ? `<i style="background:${patterns[j]}"></i>` : dinosaur(preview, i)) + label,
    )
  })
  highlight('choices', parts[i])
}
function sing(freq, roar = false) {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  const t = audio.currentTime,
    osc = audio.createOscillator(),
    vol = audio.createGain()
  osc.type = roar ? 'triangle' : 'sine'
  osc.frequency.setValueAtTime(freq, t)
  osc.frequency.exponentialRampToValueAtTime(roar ? 68 : freq * 1.4, t + (roar ? 0.7 : 0.12))
  vol.gain.setValueAtTime(roar ? 0.21 : 0.065, t)
  vol.gain.exponentialRampToValueAtTime(0.001, t + (roar ? 0.95 : 0.21))
  osc.connect(vol).connect(audio.destination)
  osc.start()
  osc.stop(t + 1)
}
function animate(i) {
  move = i
  start = performance.now()
  $('moves').hidden = i < 0
  $('lab').hidden = i >= 0
  $('live').textContent = i < 0 ? '✨ 复活' : '🧩 继续拼'
  document.querySelector('.stage').classList.toggle('swim', i === 3)
  highlight('moves', i)
  $('notice').textContent = i === 4 && parts[3] !== 1 ? '没有翅膀也能乘着风飞！' : ''
  if (i >= 0) sing(i === 2 ? 220 : 610, i === 2)
}
tabs.forEach((s, i) => button('tabs', s, () => options(i)))
moves.forEach((s, i) => button('moves', s, () => animate(i)))
$('live').onclick = () => animate(move < 0 ? 0 : -1)
$('random').onclick = () => {
  parts = choices.map((arr) => Math.floor(Math.random() * arr.length))
  show()
  options(tab)
  animate(-1)
  sing(740)
}
$('save').onclick = () => {
  if (book.some((p) => p.join() === parts.join())) {
    $('notice').textContent = '这只小恐龙已经在图鉴里啦！'
    return
  }
  book.unshift(parts.slice())
  try {
    localStorage.setItem(key, JSON.stringify(book))
    $('notice').textContent = '⭐ 已收入图鉴！一共 ' + book.length + ' 只恐龙'
  } catch {
    $('notice').textContent = '浏览器无法保存，只能在本次游戏查看哦。'
  }
  sing(830)
}
const dialog = document.querySelector('dialog')
$('book').onclick = () => {
  $('entries').replaceChildren()
  if (!book.length) $('entries').textContent = '还没有小恐龙，点「存图鉴」收下第一只吧！'
  for (const saved of book) {
    button(
      'entries',
      nameOf(saved),
      () => {
        parts = saved.slice()
        show()
        options(0)
        animate(-1)
        dialog.close()
      },
      dinosaur(saved) + nameOf(saved),
    )
  }
  dialog.showModal()
}
$('close').onclick = () => dialog.close()
function transform(part, value) {
  joints[part].setAttribute('transform', value)
}
function frame(now) {
  const t = (now - start) / 1000,
    s = Math.sin(t * 6),
    pulse = Math.sin(t * 3),
    walk = move === 0,
    swim = move === 3,
    fly = move === 4
  const lift = fly ? -46 + 14 * pulse : swim ? 15 + 8 * pulse : walk ? -7 * Math.abs(s) : pulse * 2
  const x = walk || fly || swim ? Math.sin(t * 1.5) * 64 : 0
  const scale = fly ? 0.83 : 1
  transform(
    'root',
    `translate(${x + 400 * (1 - scale)} ${lift + 205 * (1 - scale)}) scale(${scale}) rotate(${swim ? 4 * s : 0} 400 230)`,
  )
  const bite = move === 1 ? (1 - pulse) / 2 : 0
  const roar = move === 2 ? (1 + Math.sin(8 * t)) / 2 : 0
  transform('neck', `rotate(${bite * 25 - roar * 16 + pulse * 1.7} 464 216)`)
  transform('jaw', `translate(0 168) scale(1 ${0.83 + roar * 0.94 - bite * 0.64}) translate(0 -168)`)
  transform('eye', `translate(0 130) scale(1 ${t % 3.3 > 3.13 ? 0.1 : 1}) translate(0 -130)`)
  transform('tail', `rotate(${s * (swim ? 19 : 7)} 304 232)`)
  if (joints.wing) transform('wing', `rotate(${Math.sin(t * (fly ? 13 : 4)) * (fly ? 27 : 6)} 417 206)`)
  for (const k of [339, 392, 449, 491]) {
    const a = k === 339 || k === 491 ? 1 : -1
    transform('leg' + k, `rotate(${walk || swim ? a * s * 22 : fly ? 25 : 0} ${k} 237)`)
  }
  transform(
    'food',
    move === 1
      ? `translate(${590 + 65 * (1 - bite)} ${258 + (parts[0] === 2 ? -40 : 0) + (parts[2] === 1 ? 22 : 0)}) scale(${1 - 0.6 * bite})`
      : 'scale(0)',
  )
  requestAnimationFrame(frame)
}
show()
options(0)
requestAnimationFrame(frame)
