// All boundaries are static, same-origin assets. The viewport and selection are ephemeral.
(() => {
  const board = document.querySelector('.travel-board')
  const atlas = board.querySelector('.atlas')
  const land = atlas.querySelector('.land')
  const mode = atlas.querySelector('.map-mode')
  const reset = atlas.querySelector('.map-reset')
  const full = atlas.querySelector('.map-full')
  const [plus, minus] = atlas.querySelectorAll('.map-tools button')
  const level = atlas.querySelector('.map-level')
  const tip = atlas.querySelector('.map-tip')
  const list = board.querySelector('.places')
  const detail = land.querySelector('#detail')
  const names = land.querySelector('.region-names')
  const regions = land.querySelector('#regions')
  const dots = land.querySelector('.dots')
  const cities = new Set(places.map(place => place.city))
  board.querySelector('h3').innerHTML =
    `去过 <b>${cities.size}</b> 座城市<span>·</span>打卡 <b>${places.length}</b> 个地点`

  const svg = tag => document.createElementNS(land.namespaceURI, tag)
  const clamp = (x, low, high) => Math.max(low, Math.min(high, x))
  const maxZoom = 96
  const home = [400, 280]
  const footprint = [557, 238.5]
  let zoom = 1
  let center = home
  let selected = -1
  let expanded = false
  let frame = 0
  // Keep the same projection for the SVG, HTML labels and gestures at any aspect ratio.
  function scaleUnit(width, height) {
    return Math.min(width / 800, height / 560)
  }
  function expandMap(active) {
    expanded = active
    const slot = board.parentElement
    slot.style.height = active ? board.offsetHeight + 'px' : ''
    board.classList.toggle('expanded', active)
    document.documentElement.classList.toggle('map-open', active)
    for (const sibling of document.querySelectorAll('header,main > :not(#travel),#travel-title,footer')) {
      sibling.inert = active
    }
    tip.hidden = true
    setFullButton(full, active, '地图全屏')
    full.focus({ preventScroll: true })
    if (!active) board.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    redraw()
  }
  full.onclick = () => expandMap(!expanded)
  document.addEventListener('keydown', event => {
    if (expanded && event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      expandMap(false)
    }
  }, true)
  window.addEventListener('hashchange', () => { if (expanded) expandMap(false) })
  function redraw() {
    if (!frame) frame = requestAnimationFrame(render)
  }
  function setView([x, y], scale) {
    zoom = clamp(scale, 1, maxZoom)
    if (zoom === 1) selected = -1
    center = zoom === 1 ? home : [
      clamp(x, 400 / zoom, 800 - 400 / zoom),
      clamp(y, 280 / zoom, 752 - 280 / zoom)
    ]
    tip.hidden = true
    redraw()
  }
  function zoomBy(factor, anchor) {
    const scale = clamp(zoom * factor, 1, maxZoom)
    if (!anchor) return setView(zoom === 1 ? footprint : center, scale)
    setView(center.map((c, i) => c + anchor[i] * (1 / zoom - 1 / scale)), scale)
  }
  function select(i) {
    selected = i
    const place = places[i]
    setView(place.point, place.code.endsWith('00') ? 23 : 48)
  }
  const buttons = places.map((place, i) => {
    const { name, city, icon } = place
    const card = document.createElement('button')
    const marker = document.createElement('button')
    card.type = marker.type = 'button'
    card.className = 'place'
    card.innerHTML = `<img src="assets/travel/${icon}.svg" alt=""><strong></strong><span></span>`
    card.querySelector('strong').textContent = name
    card.querySelector('span').textContent = place.region || city
    marker.className = 'map-label' + (place.below ? ' below' : '')
    marker.innerHTML = '<span></span>'
    marker.firstChild.textContent = name
    marker.setAttribute('aria-label', (place.region || city) + ' · ' + name)
    marker.dataset.place = i
    card.onclick = () => {
      select(i)
      if (atlas.getBoundingClientRect().top < 0) atlas.scrollIntoView({ block: 'nearest' })
    }
    card.onpointerenter = event => {
      if (event.pointerType !== 'mouse') return
      const box = atlas.getBoundingClientRect()
      const unit = scaleUnit(box.width, box.height) * zoom
      const x = .5 + (place.point[0] - center[0]) * unit / box.width
      const y = .5 + (place.point[1] - center[1]) * unit / box.height
      if (x > 0 && x < 1 && y > 0 && y < 1) {
        preview(marker, box.left + x * box.width, box.top + y * box.height)
      }
    }
    card.onpointerleave = () => { tip.hidden = true }
    atlas.querySelector('#markers').append(marker)
    list.append(card)
    const dot = svg('circle')
    dot.dataset.place = i
    dot.setAttribute('cx', place.point[0])
    dot.setAttribute('cy', place.point[1])
    dots.append(dot)
    return { card, marker, dot }
  })

  // Only load the city or county layers intersecting the current view.
  const layers = new Map()
  function layer(key) {
    if (!layers.has(key)) {
      layers.set(key, null)
      fetch('assets/atlas/' + key + '.json')
        .then(response => {
          if (!response.ok) throw Error(response.status)
          return response.json()
        })
        .then(data => { layers.set(key, data); redraw() })
        .catch(() => { layers.set(key, false); redraw() })
    }
    return layers.get(key)
  }

  const colors = ['#91dbac', '#aae4a1', '#bce792', '#86dabe', '#a3e7b8']
  const paths = new WeakMap()
  const data = new WeakMap()
  function areaPath(area) {
    if (paths.has(area)) return paths.get(area)
    const path = svg('path')
    const { id, name, d } = area
    const prefix = id.endsWith('0000') ? id.slice(0, 2) : id.endsWith('00') ? id.slice(0, 4) : id
    const visits = places.filter(place => place.code.startsWith(prefix))
    path.setAttribute('d', d)
    path.setAttribute('fill', colors[(+id.slice(0, prefix.length) || 0) % colors.length])
    if (visits.length) path.classList.add('visited')
    if (!area.center) path.classList.add('sea-lines')
    paths.set(area, path)
    const title = visits.length === 1 && name === visits[0].name ? visits[0].region || name : name
    data.set(path, { area, visits, name: title })
    return path
  }
  chinaRegions.forEach(area => regions.append(areaPath(area)))

  function render() {
    frame = 0
    const wide = atlas.clientWidth
    const high = atlas.clientHeight
    if (!wide || !high) return
    const unit = scaleUnit(wide, high) * zoom
    const width = wide / unit, height = high / unit
    const left = center[0] - width / 2, top = center[1] - height / 2
    const visible = ([x0, y0, x1, y1]) => x1 >= left && y1 >= top &&
      x0 <= left + width && y0 <= top + height
    land.setAttribute('viewBox', zoom === 1 ? '0 0 800 560' : [left, top, width, height].join(' '))
    mode.style.left = zoom === 1 ? (wide / 2 + 168 * unit) + 'px' : ''
    mode.style.top = zoom === 1 ? (high / 2 - 90 * unit) + 'px' : ''
    atlas.classList.toggle('zoom', zoom > 1)
    atlas.classList.toggle('close-up', zoom > 11)
    plus.disabled = zoom >= maxZoom
    minus.disabled = zoom === 1
    reset.hidden = zoom === 1
    mode.querySelector('span').textContent = zoom === 1 ? '放大足迹' : '足迹'
    const showCities = zoom >= 4
    const showCounties = zoom >= 16
    const active = new Set()
    const labels = []
    let pending = false, failed = false
    for (const province of chinaRegions) {
      const base = paths.get(province)
      if (zoom > 1 && !visible(province.bounds)) {
        base.style.display = 'none'
        continue
      }
      const showDetail = province.center && province.id !== '710000'
        && (province.direct ? showCounties : showCities)
      const key = province.id.slice(0, 2)
      const cities = showDetail && layer(key)
      base.style.display = cities ? 'none' : ''
      if (showDetail && !cities) {
        pending ||= cities === null
        failed ||= cities === false
      }
      if (!cities) {
        if (zoom >= 1.6 && province.center) labels.push(province)
        continue
      }
      const districts = showCounties && !province.direct ? layer(key + '-counties') : {}
      pending ||= districts === null
      failed ||= districts === false
      for (const city of cities) {
        if (!visible(city.bounds)) continue
        for (const area of districts?.[city.id] || [city]) {
          if (!visible(area.bounds)) continue
          active.add(areaPath(area))
          labels.push(area)
        }
      }
    }
    // Keep existing paths under the pointer while panning or loading a neighbor.
    for (const child of [...detail.children]) if (!active.has(child)) child.remove()
    for (const path of active) if (!path.parentNode) detail.append(path)
    level.textContent = failed ? '部分边界加载失败' : pending ? '加载中…' :
      showCounties ? '区县' : showCities ? '城市' : zoom > 1 ? '省份' : '全国'

    // Pack names in screen space, reserving room for controls and place markers.
    const toolsEdge = wide * .02 + plus.offsetWidth + 4
    const occupied = [[0, 0, 70, 36], [wide - 64, 0, wide, 58],
      [0, high - 110, toolsEdge, high], [wide - 156, high - 49, wide, high]]
    function fits(x, y, w, h) {
      const a = x - w / 2, b = y - h / 2, c = x + w / 2, d = y + h / 2
      if (a < 0 || b < 0 || c > wide || d > high) return false
      if (occupied.some(([l, t, r, bottom]) => a < r && c > l && b < bottom && d > t)) return false
      occupied.push([a, b, c, d])
      return true
    }
    buttons.forEach(({ card, marker, dot }, i) => {
      const place = places[i]
      const [px, py] = place.point
      const x = (px - left) * unit, y = (py - top) * unit
      const on = i === selected
      card.setAttribute('aria-pressed', String(on))
      marker.setAttribute('aria-pressed', String(on))
      const cityOnly = place.code.endsWith('00') && showCounties
      const span = Math.min(wide, high * 800 / 560)
      let shift = zoom < 12 ? (place.shift || 0) * span / 100 : 0
      const em = clamp(.029 * span, 13, 23)
      const below = zoom < 12 && (place.below || (wide < 360 && x < wide * .3))
      const labelY = cityOnly ? y : y + (below ? 1 : -1) * em * 1.63
      const labelWidth = (place.name.length + 1.36) * em
      if (x > toolsEdge && labelY + em * 1.1 > high - 110) {
        shift = Math.max(shift, Math.min(1.2 * em, toolsEdge + 1 + labelWidth / 2 - x))
      }
      const hasLabel = zoom >= 6 && fits(x + shift, labelY, labelWidth, 2.2 * em)
      marker.hidden = !hasLabel
      marker.classList.toggle('below', !!below)
      marker.classList.toggle('city-only', cityOnly)
      marker.style.setProperty('--shift', shift + 'px')
      marker.style.left = x + 'px'
      marker.style.top = y + 'px'
      dot.setAttribute('r', (wide < 450 ? 3.7 : 5) / unit)
      dot.style.display = hasLabel || cityOnly ? 'none' : ''
      if (!cityOnly) occupied.push([x - 7, y - 7, x + 7, y + 7])
    })
    const font = clamp(wide * .021, 12, 16)
    names.replaceChildren()
    names.setAttribute('font-size', font / unit)
    for (const area of labels) {
      const [cx, cy] = area.center
      const visited = data.get(paths.get(area)).visits.length
      const offset = showCounties && visited ? Math.max(24, font * 1.7) : 0
      if (!fits((cx - left) * unit, (cy - top) * unit + offset, area.name.length * font + 16, font + 13)) continue
      const label = svg('text')
      label.setAttribute('x', cx)
      label.setAttribute('y', cy + offset / unit)
      label.textContent = area.name
      names.append(label)
    }
  }

  function describe(target) {
    const button = target.closest('[data-place]')
    if (button) {
      const place = places[button.dataset.place]
      const area = [...detail.children].map(path => data.get(path).area).find(a => a.id === place.code)
      const city = place.region || place.city
      const name = area && area.name !== place.name ? city + ' · ' + area.name : city
      return { name, visits: [place] }
    }
    if (target.closest('.map-mode')) return { name: '旅行足迹', visits: places }
    return data.get(target)
  }
  function preview(target, x, y) {
    const info = describe(target)
    if (!info) { tip.hidden = true; return }
    if (tip.hidden || tip.dataset.key !== info.name + info.visits[0]?.name) {
      tip.dataset.key = info.name + info.visits[0]?.name
      tip.textContent = info.name
      for (const place of info.visits) {
        const row = document.createElement('span')
        const icon = new Image()
        icon.src = 'assets/travel/' + place.icon + '.svg'
        icon.alt = ''
        row.append(icon, place.name)
        tip.append(row)
      }
      tip.hidden = false
    }
    const box = atlas.getBoundingClientRect()
    const w = tip.offsetWidth, h = tip.offsetHeight
    const button = target.closest('button:not([hidden])')?.getBoundingClientRect()
    const dx = x - box.left, dy = y - box.top
    const right = button ? button.right - box.left + 8 : dx + 14
    const left = button ? button.left - box.left - w - 8 : dx - w - 14
    tip.style.left = clamp(right + w + 6 < box.width ? right : left, 6, box.width - w - 6) + 'px'
    tip.style.top = clamp(dy - h / 2, 6, box.height - h - 6) + 'px'
  }
  function activate(target, x, y) {
    const button = target.closest('[data-place]')
    const region = data.get(target)
    if (button) select(+button.dataset.place)
    else if (region?.visits.length === 1) select(places.indexOf(region.visits[0]))
    else if (region && zoom < 16) {
      const [l, t, r, b] = region.area.bounds
      const scale = Math.max(zoom * 1.5, Math.min(640 / (r - l), 440 / (b - t)))
      setView([(l + r) / 2, (t + b) / 2], scale)
    } else if (region) preview(target, x, y)
  }

  reset.onclick = () => { selected = -1; setView(home, 1) }
  mode.onclick = () => { selected = -1; setView(footprint, 7.5) }
  plus.onclick = () => zoomBy(1.6)
  minus.onclick = () => zoomBy(1 / 1.6)
  atlas.addEventListener('keydown', event => {
    const offsets = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }
    const dir = offsets[event.key]
    if (dir) setView(center.map((v, i) => v + dir[i] * 90 / zoom), zoom)
    else if (event.key === '+' || event.key === '=') plus.click()
    else if (event.key === '-') minus.click()
    else if (event.key === 'Home' || event.key === 'Escape') reset.click()
    else return
    event.preventDefault()
  })

  function relative(x, y) {
    const rect = atlas.getBoundingClientRect()
    const unit = scaleUnit(rect.width, rect.height)
    return [(x - rect.left - rect.width / 2) / unit, (y - rect.top - rect.height / 2) / unit]
  }
  atlas.addEventListener('wheel', event => {
    if (!event.deltaY || (zoom === 1 && event.deltaY > 0) || (zoom === maxZoom && event.deltaY < 0)) return
    event.preventDefault()
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : 1)
    zoomBy(Math.exp(-clamp(delta * .0028, -.55, .55)), relative(event.clientX, event.clientY))
  }, { passive: false })

  // A pinch keeps the map point under the moving midpoint of both fingers.
  const fingers = new Map()
  let start, pressed, dragged = false
  function gesture() {
    const [a, b = a] = fingers.values()
    const point = relative((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    return { point, center, zoom, distance: Math.hypot(a[0] - b[0], a[1] - b[1]) }
  }
  atlas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.target.closest('.map-tools,.map-mode,.map-reset,.map-full')) return
    tip.hidden = true
    fingers.set(event.pointerId, [event.clientX, event.clientY])
    pressed = event.target
    atlas.setPointerCapture(event.pointerId)
    start = gesture()
    dragged = fingers.size > 1
  })
  atlas.addEventListener('pointermove', event => {
    if (!fingers.has(event.pointerId)) {
      if (event.pointerType === 'mouse') preview(event.target, event.clientX, event.clientY)
      return
    }
    fingers.set(event.pointerId, [event.clientX, event.clientY])
    const now = gesture()
    if (!dragged && Math.hypot(...now.point.map((v, i) => v - start.point[i])) < 6) return
    dragged = true
    atlas.classList.add('panning')
    const ratio = start.distance ? now.distance / start.distance : 1
    const scale = clamp(start.zoom * ratio, 1, maxZoom)
    setView(start.center.map((c, i) => c + start.point[i] / start.zoom - now.point[i] / scale), scale)
  })
  function release(event) {
    if (!fingers.delete(event.pointerId)) return
    if (fingers.size) start = gesture()
    else {
      atlas.classList.remove('panning')
      if (!dragged && event.type === 'pointerup') activate(pressed, event.clientX, event.clientY)
    }
  }
  atlas.addEventListener('pointerup', release)
  atlas.addEventListener('pointercancel', release)
  atlas.addEventListener('lostpointercapture', release)
  atlas.addEventListener('pointerleave', () => { tip.hidden = true })
  atlas.addEventListener('click', event => {
    if (!event.detail) activate(event.target, event.clientX, event.clientY)
  })
  new ResizeObserver(redraw).observe(atlas)
  render()
})()
