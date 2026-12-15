// All parts use the same joints, so any head, body, feet and tail fit together.
const palettes = [
  ['#65e983', '#16af74'],
  ['#6fe4ff', '#2582e4'],
  ['#ffb5c9', '#f35994'],
  ['#ffdf52', '#ff8127'],
  ['#d6a7ff', '#8560ed'],
]
const patterns = [
  '#5dd57b',
  '#52bcff',
  '#ff8ab4',
  '#ffb228',
  '#ac82ff',
  'repeating-linear-gradient(60deg,#32c58a 0 7px,#138564 7px 12px)',
  'radial-gradient(#ffb422 4px,#fff0a4 5px) 0 0/14px 14px',
  'linear-gradient(135deg,#ff6775,#ffe855,#69ec95,#39b5ff,#d786ff)',
]
const views = [
  '425 14 238 220',
  '246 115 283 198',
  '310 215 128 128',
  '210 34 300 217',
  '110 127 240 173',
  '90 0 600 365',
]
let serial = 0
function dinosaur(parts, preview = -1) {
  const [head, body, legs, back, tail, skin] = parts
  const id = 'd' + serial++
  const [light, dark] = palettes[skin] || palettes[0]
  const ink = '#233c59',
    cream = '#fff3b3',
    paint = 'url(#' + id + ')'
  const path = (d, c = paint, w = 5) => `<path d="${d}" fill="${c}" stroke-width="${w}"/>`
  const oval = (x, y, w, h, c, s = 0) =>
    `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}" stroke-width="${s}"/>`
  const group = (name, inside) => `<g data-joint="${name}">${inside}</g>`
  const shine = (x, y) => oval(x, y, 7, 5, '#fff9')
  const gradient = skin === 7 ? ['#ff7772', '#ffce4b', '#90ef69', '#46c7ff', '#a474fa'] : [light, dark]
  const defs = `<defs><linearGradient id="${id}" x2="${skin === 7 ? 1 : 0}" y2="1">${gradient.map((c, i) => `<stop offset="${i / (gradient.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`
  const headOffset = head === 2 ? -46 : 0
  const collar =
    head === 1
      ? path('M535 190Q426 208 445 149Q400 97 458 85Q461 29 521 72Q561 41 579 99', '#ff9850') +
        oval(458, 116, 10, 13, cream) +
        oval(480, 86, 9, 11, cream)
      : ''
  const horns = head === 1 ? path('M531 95Q569 45 599 48L562 108 M580 129L606 92L610 137', cream) : ''
  const skull =
    collar +
    path(
      head === 2
        ? 'M480 165Q463 75 535 82Q579 82 587 122Q624 118 622 155Q623 206 553 204Q485 205 480 165Z'
        : 'M472 159Q456 75 534 74Q575 72 593 108Q641 105 637 151Q644 204 566 205Q484 217 472 159Z',
    ) +
    horns +
    path('M500 171Q556 196 624 161Q620 200 564 200Q521 204 500 171', cream, 0) +
    group(
      'jaw',
      path('M535 166Q571 177 610 156Q601 194 568 189Q548 188 535 166Z', '#772545', 3) +
        path('M553 182Q573 171 591 182Q575 193 553 182', '#ff7c90', 0) +
        (head === 0 ? path('M544 169L553 181L560 170M583 166L595 176L599 161', 'white', 2) : ''),
    ) +
    oval(522, 132, 25, 29, 'white', 4) +
    group('eye', oval(528, 134, 17, 22, ink) + oval(534, 126, 6, 8, 'white') + oval(524, 144, 3, 3, 'white')) +
    oval(503, 164, 14, 8, '#ff9796') +
    oval(603, 139, 4, 5, ink) +
    oval(590, 141, 3, 4, ink) +
    shine(506, 97)
  const neck = path(
    head === 2 ? 'M427 215Q476 174 473 85L556 124Q539 227 491 259' : 'M430 170L488 124L547 190L479 274',
  )
  const heads = group('neck', neck + `<g transform="translate(0 ${headOffset})">${skull}</g>`)
  const tails = group(
    'tail',
    path(
      [
        'M321 199Q214 268 154 185Q149 174 147 191Q153 315 337 276',
        'M315 207Q228 244 182 208L171 247Q241 291 331 274',
        'M319 208Q242 229 201 211L198 245Q269 297 333 266',
      ][tail],
    ) +
      (tail === 1
        ? path('M212 239Q211 277 173 272Q128 273 136 228Q116 182 165 186Q206 168 212 213Z', '#9574ea') +
          shine(156, 201)
        : tail === 2
          ? path('M219 230Q196 170 124 169Q123 212 160 229Q119 248 135 289Q199 283 219 230', '#39cbff') +
            path('M199 229L154 192M199 236L155 264', 'none', 3)
          : path('M191 218L184 196L217 227L212 197L242 228', '#ff9251', 4)),
  )
  function foot(x, far) {
    const k = legs === 1 ? 0.79 : 1
    const toe = path('M339 316Q343 298 363 299Q394 304 387 327H339Z', cream, 3)
    const footShape =
      legs === 2
        ? path('M316 242H369L356 278L371 318H318L323 277Z', '#98b5db') +
          oval(342, 262, 24, 23, '#64769c', 5) +
          oval(342, 262, 11, 11, '#ffce31', 3) +
          path('M314 301H369Q392 301 387 328H310Z', '#526b92')
        : path(
            'M316 247C309 216 374 209 368 254L360 292Q397 292 386 328H314Q301 320 316 283Z',
            far ? dark : paint,
          ) +
          toe +
          path('M356 323Q356 312 362 309M370 323Q370 311 376 311', 'none', 2.7)
    return group(
      'leg' + x,
      `<g transform="translate(${x - 340} 220) scale(1 ${k}) translate(0 -220)">${footShape}</g>`,
    )
  }
  const trunk =
    path(
      [
        'M268 227Q277 141 383 141Q490 135 505 224Q516 295 390 299Q265 301 268 227Z',
        'M258 226Q261 162 375 163Q506 155 509 233Q503 286 385 292Q251 287 258 226Z',
        'M269 221Q270 127 387 125Q489 125 503 208Q530 308 394 305Q262 305 269 221Z',
      ][body],
    ) +
    oval(413, 264, 73, 24, cream) +
    (body === 0
      ? [0, 1, 2, 3].map((i) => oval(316 + i * 36, 190 - (i % 2) * 9, 11, 14, '#ffe676')).join('')
      : body === 1
        ? [0, 1, 2, 3, 4].map((i) => oval(300 + i * 41, 211 - (i % 2) * 20, 16, 16, '#798bc1', 4)).join('')
        : oval(342, 162, 22, 9, '#fff8')) +
    (skin === 5
      ? [0, 1, 2, 3, 4].map((i) => path(`M${288 + i * 38} 190l18 -16 -4 54Z`, '#0c8056', 0)).join('')
      : skin === 6
        ? Array.from({ length: 12 }, (_, i) =>
            oval(294 + (i % 6) * 32, 190 + Math.floor(i / 6) * 34 + (i % 2) * 10, 11, 9, cream),
          ).join('')
        : '')
  const spikes = path(
    'M269 201L241 148L296 158L287 98L343 131L370 73L397 127L447 88L444 155L488 143L477 193Z',
    '#ff9742',
  )
  const shell =
    path('M251 207Q253 91 366 86Q471 78 488 188Z', '#38a977') +
    path('M314 102L333 142L401 139L430 103M333 142L309 194M401 139L440 188', 'none', 5) +
    path('M251 197L484 177Q507 184 487 203L258 220Q236 219 251 197', cream)
  const wing = group(
    'wing',
    path('M420 210Q374 60 224 70Q261 108 242 153Q303 132 327 199Q366 174 420 210Z', '#ae85ff') +
      path('M415 204Q343 106 251 87M251 87Q304 116 327 190', 'none', 4),
  )
  const backPiece = [spikes, wing, shell][back]
  const near = foot(339, false) + foot(449, false)
  const full =
    tails +
    foot(392, true) +
    foot(491, true) +
    (back === 0 ? spikes : '') +
    trunk +
    heads +
    near +
    (back === 0 ? '' : backPiece)
  const shift = legs === 1 ? 22 : 0
  return `<svg viewBox="${views[preview] || '0 0 800 374'}" aria-hidden="true" stroke="${ink}" stroke-linejoin="round" stroke-linecap="round" stroke-width="5">${defs}${preview >= 0 ? [skull, trunk, foot(340, false), backPiece, tails][preview] : oval(399, 330, 189, 19, '#1361444a') + group('root', `<g transform="translate(0 ${shift})">${full}</g>`)}</svg>`
}
