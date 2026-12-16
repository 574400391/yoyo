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

const dialog = find('dialog')
const picture = find('.picture')
let current = 0

function showPhoto(index) {
  current = (index + memories.length) % memories.length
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
  if (event.key === 'ArrowLeft') showPhoto(current - 1)
  if (event.key === 'ArrowRight') showPhoto(current + 1)
})
let startX
picture.addEventListener('pointerdown', event => {
  startX = event.clientX
  picture.setPointerCapture(event.pointerId)
})
picture.addEventListener('pointerup', event => {
  const distance = event.clientX - startX
  if (Math.abs(distance) > 44) showPhoto(current + (distance < 0 ? 1 : -1))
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
  if (playing && !document.hidden) audio.resume()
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
document.addEventListener('visibilitychange', updateAudio)
