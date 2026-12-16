const find = selector => document.querySelector(selector)

function makeImage(src) {
  const img = new Image()
  img.loading = 'lazy'
  img.src = src
  img.alt = ''
  return img
}

for (const game of games) {
  const card = document.createElement('a')
  card.className = 'game ' + game.color
  card.href = game.url
  card.innerHTML = `
    <div class="game-info">
      <div><h3></h3><p></p></div>
      <span class="play" aria-hidden="true"><svg><use href="#play"/></svg></span>
    </div>`
  card.prepend(makeImage(game.cover))
  card.querySelector('h3').textContent = game.title
  card.querySelector('p').textContent = game.intro
  find('.game-list').append(card)
}

function markSection() {
  const hash = location.hash || '#home'
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === hash) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
window.addEventListener('hashchange', markSection)
markSection()

function setFullButton(button, active, label) {
  button.title = active ? '退出全屏' : label
  button.setAttribute('aria-label', button.title)
  button.querySelector('use').setAttribute('href', active ? '#shrink' : '#expand')
}

const pageFull = find('.page-full')
const root = document.documentElement
if (document.fullscreenEnabled || document.webkitFullscreenEnabled) {
  const current = () => document.fullscreenElement || document.webkitFullscreenElement
  const sync = () => setFullButton(pageFull, current() === root, '网页全屏')
  pageFull.hidden = false
  document.addEventListener('fullscreenchange', sync)
  document.addEventListener('webkitfullscreenchange', sync)
  pageFull.onclick = async () => {
    try {
      if (current()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document)
      else await (root.requestFullscreen || root.webkitRequestFullscreen).call(root)
    } catch {
      sync()
      pageFull.title = '浏览器未允许全屏'
    }
  }
}

const dialog = find('dialog')
const picture = find('.picture')
const media = find('.memory')
const watch = find('.watch')
const filmControls = find('.film-controls')
const toggleFilm = find('.toggle-film')
const volume = find('.volume')
const seek = find('.seek')
const statusText = find('.film-status')
let film = null
let muted = true
let fadeTimer
let current = 0

function showControls() {
  clearTimeout(fadeTimer)
  filmControls.classList.remove('quiet')
  if (film && !film.paused) {
    fadeTimer = setTimeout(() => filmControls.classList.add('quiet'), 1900)
  }
}

function showStill(label = '播放短片') {
  const player = film
  film = null
  if (player) {
    player.pause()
    player.removeAttribute('src')
    player.load()
    player.remove()
    updateAudio()
  }
  clearTimeout(fadeTimer)
  statusText.textContent = ''
  filmControls.hidden = true
  watch.hidden = !memories[current].film
  find('.watch span').textContent = label
}

function syncPlayback() {
  if (!film) return
  toggleFilm.setAttribute('aria-label', film.paused ? '继续播放' : '暂停')
  find('.toggle-film use').setAttribute('href', film.paused ? '#play' : '#pause-film')
  volume.setAttribute('aria-label', film.muted ? '开启声音' : '静音')
  find('.volume use').setAttribute('href', film.muted ? '#silent' : '#speaker')
  showControls()
  updateAudio()
}

function playFilm(player) {
  player.play().catch(error => {
    if (error.name !== 'AbortError' && film === player) player.onerror()
  })
}

watch.onclick = () => {
  const item = memories[current]
  if (!item.film || film) return
  // Each selection owns its own element so late events can't change the next photo.
  const player = document.createElement('video')
  film = player
  player.playsInline = true
  player.muted = muted
  player.poster = item.image
  player.setAttribute('aria-label', item.title + ' · 动画短片')
  player.onloadedmetadata = () => {
    if (player === film) seek.max = player.duration
  }
  player.ontimeupdate = () => {
    if (player !== film) return
    seek.value = player.currentTime
    find('.film-controls time').textContent = '0:' + String(Math.floor(player.currentTime)).padStart(2, '0')
  }
  player.onwaiting = () => {
    if (player === film) statusText.textContent = '短片加载中…'
  }
  player.onplaying = player.onpause = () => {
    if (player !== film) return
    statusText.textContent = ''
    syncPlayback()
  }
  player.onended = () => {
    if (player === film) showStill('再看一次')
  }
  player.onerror = () => {
    if (player !== film) return
    showStill('重新播放')
    statusText.textContent = '短片暂时无法播放'
  }
  watch.hidden = true
  filmControls.hidden = false
  statusText.textContent = '短片加载中…'
  media.insertBefore(player, watch)
  player.ontimeupdate()
  player.src = item.film
  playFilm(player)
  syncPlayback()
}
toggleFilm.onclick = () => {
  if (!film) return
  if (film.paused) playFilm(film)
  else film.pause()
}
volume.onclick = () => {
  if (!film) return
  muted = film.muted = !film.muted
  syncPlayback()
}
seek.oninput = () => {
  if (film && film.readyState) film.currentTime = Number(seek.value)
  showControls()
}
find('.still').onclick = () => showStill()
media.onpointermove = () => { if (film) showControls() }
dialog.addEventListener('close', () => showStill())

function showPhoto(index) {
  current = (index + memories.length) % memories.length
  showStill()
  const item = memories[current]
  picture.src = item.image
  picture.alt = item.title
  find('#photo-title').textContent = item.title
  find('#caption').textContent = item.caption
  find('.count').textContent = (current + 1) + ' / ' + memories.length
}

memories.forEach((item, index) => {
  const photo = document.createElement('button')
  photo.type = 'button'
  photo.className = 'photo'
  photo.setAttribute('aria-haspopup', 'dialog')
  photo.append(makeImage(item.thumbnail || item.image), item.title)
  photo.onclick = () => {
    showPhoto(index)
    dialog.showModal()
  }
  find('.album-list').append(photo)
})

find('.close').onclick = () => dialog.close()
find('.previous').onclick = () => showPhoto(current - 1)
find('.next').onclick = () => showPhoto(current + 1)
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return
  const box = dialog.getBoundingClientRect()
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dialog.close()
})
dialog.addEventListener('keydown', event => {
  if (event.target === seek) return
  if (event.key === 'ArrowLeft') showPhoto(current - 1)
  if (event.key === 'ArrowRight') showPhoto(current + 1)
})
let gesture
media.addEventListener('pointerdown', event => {
  if (!event.isPrimary || (event.target !== picture && event.target !== film)) return
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY }
  event.target.setPointerCapture(event.pointerId)
})
media.addEventListener('pointercancel', () => { gesture = null })
media.addEventListener('pointerup', event => {
  if (gesture?.id !== event.pointerId) return
  const dx = event.clientX - gesture.x
  const dy = event.clientY - gesture.y
  gesture = null
  if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) showPhoto(current + (dx < 0 ? 1 : -1))
  else if (event.target === film && Math.hypot(dx, dy) < 10) toggleFilm.click()
})

// A quiet, locally synthesized music-box loop. Only start after a click.
const music = find('.music')
let audio
let playing = false

function createMusic() {
  const context = new AudioEngine()
  const melody = [
    76,79,81,0,79,76,74,0, 72,74,76,79,76,0,0,0,
    74,76,79,0,81,83,81,0, 79,76,74,0,72,0,0,0,
    81,84,83,81,79,0,76,0, 77,79,81,0,76,0,74,0,
    72,76,79,81,79,76,74,0, 76,74,72,0,0,0,0,0
  ]
  const bass = [48,52,50,48,53,50,55,48]
  const beat = .32
  const buffer = context.createBuffer(1, Math.round(context.sampleRate * beat * melody.length), context.sampleRate)
  const samples = buffer.getChannelData(0)

  function chime(note, time, volume) {
    const frequency = 440 * 2 ** ((note - 69) / 12)
    const start = Math.round(time * context.sampleRate)
    for (let i = 0; i < context.sampleRate * 1.5; i++) {
      const t = i / context.sampleRate
      const phase = 2 * Math.PI * frequency * t
      const envelope = Math.min(1, t * 60) * Math.exp(-5 * t)
      samples[(start + i) % samples.length] += volume * envelope * (Math.sin(phase) + .18 * Math.sin(phase * 2))
    }
  }
  melody.forEach((note, i) => {
    if (note) chime(note, i * beat, .095)
    if (i % 8 === 0) chime(bass[i / 8], i * beat, .12)
    if (i % 8 === 4) chime(bass[Math.floor(i / 8)] + 7, i * beat, .07)
  })
  const source = context.createBufferSource()
  source.buffer = buffer
  source.loop = true
  source.connect(context.destination)
  source.start()
  return context
}

function updateAudio() {
  if (!audio) return
  if (playing && !document.hidden && (!film || film.muted || film.paused)) audio.resume()
  else audio.suspend()
}
const AudioEngine = window.AudioContext || window.webkitAudioContext
if (!AudioEngine) music.remove()
music.onclick = () => {
  audio ??= createMusic()
  playing = !playing
  music.setAttribute('aria-pressed', String(playing))
  music.title = playing ? '暂停音乐' : '播放音乐'
  updateAudio()
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) film?.pause()
  updateAudio()
})
