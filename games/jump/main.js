import { newRun, tick, DT, clamp, starPosition } from './level.js?v=7'
import { createWorld } from './world.js?v=7'
import { stages } from './stages.js?v=7'
const $ = (id) => document.getElementById(id)
const game = $('game')
const input = { jump: false, dash: false, axis: 0 }
const keys = new Set()
const storageKey = 'yoyo.jump.progress.v1'
let progress = {}
try {
  progress = JSON.parse(localStorage.getItem(storageKey)) || {}
} catch {}
const best = stages.map((level, i) =>
  Number.isInteger(progress.best?.[i]) ? clamp(progress.best[i], 0, level.stars.length) : -1,
)
function requestedStage() {
  const id = Number(location.hash.slice(1)) - 1
  return stages[id] ? id : stages[progress.current] ? progress.current : 0
}
let current = requestedStage(),
  hero = newRun(stages[current]),
  paused = false,
  elapsed = 0,
  stick,
  axis = 0,
  audio,
  muted = false,
  toastTime = 0,
  celebration = 0
document.body.classList.toggle('touch', matchMedia('(pointer:coarse)').matches)
window.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') document.body.classList.add('touch')
})
const narrow = matchMedia('(orientation:portrait)')
const blocked = () =>
  narrow.matches && document.body.classList.contains('touch') && !document.body.classList.contains('turned')
$('turnNow').onclick = async () => {
  document.body.classList.add('turned')
  try {
    await document.documentElement.requestFullscreen?.()
    await screen.orientation.lock('landscape')
  } catch {}
}
let world
try {
  world = createWorld(game, hero.level, current)
} catch (e) {
  $('turn').style.display = 'none'
  $('modal').hidden = false
  document.querySelector('h1').textContent = '无法开启 3D 画面'
  document.querySelector('article p').textContent = '请使用支持 WebGL 2 的浏览器，并开启硬件加速。'
  $('resume').hidden = $('restart').hidden = true
  throw e
}
function tone(f, d = 0.15, delay = 0) {
  if (!audio || muted) return
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime + delay
  o.frequency.setValueAtTime(f, t)
  o.frequency.linearRampToValueAtTime(f * 1.27, t + d)
  g.gain.setValueAtTime(0.085, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + d)
  o.connect(g).connect(audio.destination)
  o.start(t)
  o.stop(t + d)
}
function initAudio() {
  if (!window.AudioContext || muted) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
}
if (!window.AudioContext) $('sound').hidden = true
$('sound').onclick = () => {
  muted = !muted
  $('sound').setAttribute('aria-pressed', !muted)
  $('waves').setAttribute('d', muted ? 'M17 9l5 6m-5 0l5-6' : 'M17 8q4 4 0 8M20 5q6 7 0 14')
  initAudio()
  tone(610)
}
function notify(msg, time = 2) {
  $('toast').textContent = msg
  $('toast').style.opacity = 1
  toastTime = time
}
function event(type, i) {
  const p = hero
  if (type === 'star') {
    const [x, y] = starPosition(p, i)
    world.burst(x, y, 9, 0xffea43)
    tone(690 + (p.taken.size % 5) * 86)
  } else if (type === 'jump') {
    tone(396)
    world.burst(p.x, p.y, 4, 0xffffff)
  } else if (type === 'land') world.burst(p.x, p.y, 5, 0xffffff)
  else if (type === 'dash') tone(230, 0.24)
  else if (type === 'spring') {
    tone(480)
    tone(790, 0.2, 0.1)
    world.burst(p.x, p.y, 15, 0xff78a5)
  } else if (type === 'flag') {
    const runway = p.level.dashes.some((d) => d.x > p.x && d.x - p.x < 6)
    notify(runway ? '🚩  先跳跃，再冲刺！' : '🚩  已点亮存档旗！', 1.35)
    tone(540)
    tone(820, 0.2, 0.14)
    world.burst(p.x, p.y + 1, 14, 0xffdc31)
  } else if (type === 'crumble') {
    const f = p.floors[i]
    world.burst((f.l + f.r) / 2, f.y, 14, 0xffab55)
    if (Math.abs(p.x - f.r) < 6) tone(185, 0.11)
  } else if (type === 'fall') {
    tone(142, 0.25)
  } else if (type === 'back') {
    notify(p.level.dashes.some((d) => d.x > p.x && d.x - p.x < 6) ? '跳到半空再按冲刺！' : '再试一次吧！', 1.3)
  } else if (type === 'win') {
    celebration = 1.35
    best[current] = Math.max(best[current], p.taken.size)
    save()
    for (const [j, f] of [523, 659, 784, 1046].entries()) tone(f, 0.37, 0.15 * j)
    world.burst(p.x, 4, 38, 0xffe641)
    clearInputs()
  }
}
function clearInputs() {
  keys.clear()
  axis = input.axis = 0
  input.jump = input.dash = false
  stick = null
  $('stick').removeAttribute('style')
  document.querySelector('#stick i').removeAttribute('style')
  document.querySelectorAll('.pressed').forEach((el) => el.classList.remove('pressed'))
}
function pause(win = false) {
  clearInputs()
  paused = true
  $('modal').hidden = false
  $('badge').textContent = win ? '🏆' : '🐰'
  document.querySelector('h1').textContent = win
    ? best.every((n) => n >= 0) && current === stages.length - 1
      ? '七座灯塔都亮啦！'
      : '灯塔亮啦！'
    : '休息一下'
  document.querySelector('article p').textContent = win
    ? hero.level.name + '　★ ' + hero.taken.size + ' / ' + hero.level.stars.length
    : hero.level.hint
  $('resume').hidden = win
  $('pick').hidden = false
  $('next').hidden = !win || current === stages.length - 1
  if (!$('next').hidden) $('next').textContent = '下一关 · ' + stages[current + 1].name + ' ›'
  $('restart').textContent = win ? '再玩一次' : '重新开始'
}
function resume() {
  clearInputs()
  paused = false
  elapsed = 0
  $('modal').hidden = true
}
$('resume').onclick = resume
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ current, best }))
  } catch {}
}
function label() {
  const level = hero.level
  document.title = '飞兔大冒险 · ' + level.name
  $('level').querySelector('b').textContent = String(current + 1).padStart(2, '0')
  $('level').querySelector('span').textContent = level.name
  game.dataset.stage = current + 1
  document.querySelector('#stars small').textContent = '/ ' + level.stars.length
  if (current) notify(level.hint, 3)
}
function start(i) {
  if (i !== current) world = createWorld(game, stages[i], i, world)
  current = i
  hero = newRun(stages[i])
  $('map').hidden = true
  celebration = toastTime = 0
  $('toast').style.opacity = 0
  history.replaceState(null, '', '#' + (i + 1))
  save()
  label()
  resume()
}
$('next').onclick = () => start(current + 1)
$('restart').onclick = () => start(current)
window.addEventListener('hashchange', () => {
  if (requestedStage() !== current) start(requestedStage())
})
$('level').onclick = $('pick').onclick = () => {
  if (celebration > 0) return
  clearInputs()
  paused = true
  $('map').hidden = false
  $('total').textContent = '已点亮 ' + best.filter((n) => n >= 0).length + ' / ' + stages.length
  $('routes').replaceChildren(
    ...stages.map((level, i) => {
      const button = document.createElement('button')
      button.innerHTML =
        '<b>0' +
        (i + 1) +
        '</b><span>' +
        level.icon +
        '</span>' +
        level.name +
        '<small>' +
        (best[i] >= 0 ? '★ ' + best[i] + ' / ' + level.stars.length : '未通关') +
        '</small>'
      if (i === current) button.setAttribute('aria-current', 'true')
      button.onclick = () => start(i)
      return button
    }),
  )
  $('closeMap').focus()
}
$('closeMap').onclick = () => {
  $('map').hidden = true
  if ($('modal').hidden) resume()
}
$('pause').onclick = () => {
  if (!hero.won) pause()
}
window.addEventListener('blur', clearInputs)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !hero.won && !paused && !blocked()) pause()
})
narrow.addEventListener('change', clearInputs)
window.addEventListener('keydown', (e) => {
  if (!$('map').hidden) {
    if (e.code === 'Escape') $('closeMap').click()
    return
  }
  if (e.code === 'Escape' && !hero.won) {
    if (paused) resume()
    else pause()
    return
  }
  if (
    paused ||
    blocked() ||
    hero.won ||
    !['ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight'].includes(e.code)
  )
    return
  e.preventDefault()
  if (e.repeat) return
  if (!stick && !narrow.matches) document.body.classList.remove('touch')
  initAudio()
  keys.add(e.code)
  if (e.code === 'Space') input.jump = true
  if (e.code.startsWith('Shift')) input.dash = true
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
document.addEventListener('pointerdown', initAudio)
game.oncontextmenu = (e) => e.preventDefault()
for (const id of ['jump', 'dash']) {
  const button = $(id)
  button.onpointerdown = (e) => {
    if (paused || hero.won) return
    e.preventDefault()
    button.setPointerCapture(e.pointerId)
    input[id] = true
    button.classList.add('pressed')
  }
  button.onlostpointercapture = () => button.classList.remove('pressed')
}
const zone = $('zone')
function point(e) {
  const b = zone.getBoundingClientRect()
  return document.body.classList.contains('turned') && narrow.matches
    ? { x: e.clientY - b.top, y: b.right - e.clientX }
    : { x: e.clientX - b.left, y: e.clientY - b.top }
}
zone.onpointerdown = (e) => {
  if (stick || hero.won || paused) return
  zone.setPointerCapture(e.pointerId)
  stick = { ...point(e), id: e.pointerId }
  $('stick').style.left = stick.x + 'px'
  $('stick').style.top = stick.y + 'px'
}
zone.onpointermove = (e) => {
  if (e.pointerId !== stick?.id) return
  const p = point(e),
    limit = $('stick').offsetWidth * 0.32
  const delta = clamp(p.x - stick.x, -limit, limit)
  // Slide the base too, so reversing is immediate even after a long swipe.
  stick.x = p.x - delta
  stick.y = p.y - clamp(p.y - stick.y, -limit, limit)
  $('stick').style.left = stick.x + 'px'
  $('stick').style.top = stick.y + 'px'
  document.querySelector('#stick i').style.transform = 'translateX(' + delta + 'px)'
  axis = Math.sign(delta) * clamp((Math.abs(delta) - 4) / (limit * 0.58), 0, 1)
}
zone.onlostpointercapture =
  zone.onpointercancel =
  zone.onpointerup =
    (e) => {
      if (e.pointerId !== stick?.id) return
      stick = null
      axis = 0
      $('stick').removeAttribute('style')
      document.querySelector('#stick i').removeAttribute('style')
    }
label()
let last = performance.now(),
  lastCount = -1
function frame(ms) {
  const dt = Math.min(0.1, (ms - last) / 1000)
  last = ms
  if (!paused && !blocked()) {
    elapsed += dt
    input.axis = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')) || axis
    while (elapsed >= DT) {
      tick(hero, input, event)
      input.jump = input.dash = false
      elapsed -= DT
    }
    if (toastTime > 0) {
      toastTime -= dt
      if (toastTime <= 0) $('toast').style.opacity = 0
    }
    if (hero.won && celebration > 0) {
      celebration -= dt
      if (celebration <= 0) pause(true)
    }
    if (hero.taken.size !== lastCount) {
      lastCount = hero.taken.size
      document.querySelector('#stars strong').textContent = lastCount
    }
    document.querySelector('#meter i').style.width = clamp((hero.x / hero.level.finish) * 100, 0, 100) + '%'
    const dashZone = hero.level.dashes.some((d) => hero.x > d.x - 5.5 && hero.x < d.x + 4)
    game.classList.toggle('boost', dashZone && !hero.usedDash)
    $('dash').classList.toggle('cool', hero.cool > 0 || hero.usedDash)
    world.draw(hero, dt)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
