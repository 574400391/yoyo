import * as T from './three.module.min.js'
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js'
import { clamp, starPosition } from './level.js?v=7'

const cache = new Map(),
  materials = new Map()
function geometry(k, fn) {
  if (!cache.has(k)) cache.set(k, fn())
  return cache.get(k)
}
function mesh(parent, geo, color, x, y, z) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.72 }))
  const m = new T.Mesh(geo, materials.get(color))
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
function ball(p, c, x, y, z, w, h = w, d = w) {
  const m = mesh(
    p,
    geometry('ball', () => new T.SphereGeometry(1, 14, 10)),
    c,
    x,
    y,
    z,
  )
  m.scale.set(w, h, d)
  return m
}
function box(p, c, x, y, z, w, h, d, r = 0.08) {
  return mesh(
    p,
    geometry([w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 1, r)),
    c,
    x,
    y,
    z,
  )
}
function cylinder(p, c, x, y, z, top, bottom, height, n = 14) {
  return mesh(
    p,
    geometry('c' + [top, bottom, height, n].join(), () => new T.CylinderGeometry(top, bottom, height, n)),
    c,
    x,
    y,
    z,
  )
}
// Bake fixed scenery into one vertex-colored mesh per island.
const bakedMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 })
function bake(g) {
  const pos = [],
    normal = [],
    color = [],
    idx = [],
    pt = new T.Vector3(),
    nm = new T.Matrix3()
  g.updateMatrixWorld()
  const inv = g.matrixWorld.clone().invert()
  g.traverse((m) => {
    if (!m.isMesh) return
    const geo = m.geometry,
      { position, normal: n } = geo.attributes,
      base = pos.length / 3
    const mat = inv.clone().multiply(m.matrixWorld)
    nm.getNormalMatrix(mat)
    const c = m.material.color
    for (let i = 0; i < position.count; i++) {
      pt.fromBufferAttribute(position, i).applyMatrix4(mat)
      pos.push(pt.x, pt.y, pt.z)
      pt.fromBufferAttribute(n, i).applyNormalMatrix(nm)
      normal.push(pt.x, pt.y, pt.z)
      color.push(c.r, c.g, c.b)
    }
    if (geo.index) for (const i of geo.index.array) idx.push(base + i)
    else for (let i = 0; i < position.count; i++) idx.push(base + i)
  })
  const geo = new T.BufferGeometry()
  for (const [key, data] of Object.entries({ position: pos, normal, color }))
    geo.setAttribute(key, new T.Float32BufferAttribute(data, 3))
  geo.setIndex(idx)
  g.clear()
  g.add(new T.Mesh(geo, bakedMat))
}
const cream = 0xfff9e9,
  ink = 0x2a2141,
  orange = 0xff571a,
  gold = 0xffb31d,
  leaf = 0x45b552
function rabbit(scene) {
  const root = group(scene),
    figure = group(root),
    head = group(figure, 0, 1.08, 0),
    legs = [],
    arms = [],
    ears = []
  ball(figure, 0x2880ee, 0, 0.51, 0, 0.365, 0.39, 0.34)
  ball(figure, cream, 0, 0.64, 0.12, 0.29, 0.28, 0.27)
  ball(figure, cream, 0, 0.49, -0.37, 0.17)
  ball(figure, orange, 0, 0.84, 0, 0.425, 0.135, 0.41)
  const scarf = group(figure, 0, 0.86, -0.23)
  box(scarf, orange, 0, 0.02, -0.38, 0.11, 0.18, 0.77, 0.055).rotation.x = 0.08
  box(scarf, 0xff8931, 0.02, -0.1, -0.29, 0.1, 0.14, 0.56, 0.04).rotation.x = -0.26
  const skull = group(head)
  ball(skull, cream, 0, 0.16, 0.03, 0.54, 0.48, 0.5)
  ball(skull, 0x743923, 0, 0.39, 0.016, 0.514, 0.145, 0.48)
  for (const side of [-1, 1]) {
    const ear = group(head, side * 0.225, 0.49, -0.06)
    const form = group(ear)
    ball(form, cream, 0, 0.345, 0, 0.148, 0.44, 0.13)
    ball(form, 0xff9c9d, 0, 0.365, 0.074, 0.098, 0.32, 0.073)
    bake(form)
    ears.push(ear)
    const x = side * 0.235
    ball(skull, ink, x, 0.14, 0.48, 0.069, 0.103, 0.061)
    ball(skull, 0xffffff, x - 0.017, 0.178, 0.531, 0.022)
    ball(skull, 0xff9984, side * 0.326, 0.046, 0.39, 0.09, 0.042, 0.05)
    const lens = group(skull, side * 0.213, 0.46, 0.361)
    lens.rotation.y = side * 0.33
    lens.rotation.x = -0.38
    ball(lens, 0x7f4126, 0, 0, 0, 0.229, 0.2, 0.105)
    ball(lens, gold, 0, 0, 0.038, 0.218, 0.184, 0.111)
    ball(lens, 0x1065a9, 0, 0, 0.079, 0.177, 0.145, 0.097)
    ball(lens, 0x74def8, -0.025, 0.03, 0.129, 0.126, 0.082, 0.05)
    ball(lens, 0xffffff, -0.06, 0.06, 0.172, 0.04, 0.024, 0.01)
    const leg = group(figure, side * 0.18, 0.41, 0)
    ball(leg, cream, 0, -0.135, 0, 0.126, 0.16, 0.125)
    ball(leg, orange, 0, -0.267, 0.055, 0.166, 0.141, 0.234)
    ball(leg, 0xffda80, 0, -0.345, 0.063, 0.174, 0.061, 0.235)
    bake(leg)
    legs.push(leg)
    const arm = group(figure, 0.315 * side, 0.736, 0)
    ball(arm, cream, side * 0.052, -0.15, 0.01, 0.121, 0.22, 0.135)
    arm.rotation.z = side * 0.28
    arms.push(arm)
  }
  ball(skull, 0xff7863, 0, 0.062, 0.535, 0.068, 0.048, 0.055)
  ball(skull, ink, 0, -0.025, 0.491, 0.077, 0.053, 0.028)
  ball(skull, 0xff897c, 0, -0.047, 0.51, 0.047, 0.025, 0.012)
  bake(skull)
  let angle = 0.74,
    stride = 0
  return (p, t, dt) => {
    const run = clamp(Math.abs(p.vx) / 5.7, 0, 1),
      air = p.ground < 0
    stride += dt * run * 15
    angle += ((p.vx !== 0 ? 1.04 : 0.68) * p.face - angle) * Math.min(1, dt * 16)
    root.position.set(p.x, p.y, 0)
    figure.rotation.y = angle
    figure.rotation.z = -p.face * (p.dash > 0 ? 0.37 : run * 0.09)
    figure.position.y = air ? 0 : Math.abs(Math.sin(stride)) * 0.094 * run
    head.position.y = 1.08 + 0.026 * Math.sin(t * 4)
    scarf.rotation.x = 0.22 * Math.sin(t * 9) - 0.45 + run * 0.57
    for (let i = 0; i < 2; i++) {
      const sign = 2 * i - 1,
        swing = sign * (air ? 0.68 : run * Math.sin(stride) * 0.85)
      legs[i].rotation.x = swing
      arms[i].rotation.x = -swing
      arms[i].rotation.z = sign * (air ? 1.2 : 0.32)
      ears[i].rotation.z = sign * (0.19 + 0.065 * Math.sin(t * 5 + i))
      ears[i].rotation.x = -0.27 - run * 0.67 + (air ? p.vy * 0.023 : 0.08 * Math.cos(t * 7 + i))
    }
  }
}
const colors = [
  [0x9cdb32, 0x54b833, 0x218e62, 0x91d52e],
  [0xc2ef64, 0x5abc69, 0xc3407d, 0xffacd4],
  [0xffce53, 0xee8033, 0xc35322, 0xffb628],
  [0xf5ffff, 0x80defe, 0x257497, 0xc1faff],
  [0xffcee3, 0xfa779e, 0xb64a98, 0xff90cb],
  [0xb9acff, 0x7854d9, 0x5439a7, 0x9277ee],
  [0x69ebc9, 0x32be9d, 0x287598, 0x1ee8cf],
]
const rainbow = [0xfc525e, 0xff9035, 0xffe045, 0x58db7c, 0x37c5ff, 0x8e72ef]
function tree(g, x, size, stage) {
  const t = group(g, x, 0, -0.99)
  t.scale.setScalar(size)
  const [, , dark, light] = colors[stage]
  if (stage === 3) {
    cylinder(t, 0x654361, 0, 0.45, 0, 0.23, 0.26, 0.9)
    for (let i = 0; i < 3; i++) {
      cylinder(t, dark, 0, 1.4 + i * 0.94, 0, 0.04, 1.23 - i * 0.21, 1.95, 9)
      cylinder(t, 0xf1ffff, 0, 1.67 + i * 0.94, 0, 0.04, 1.02 - i * 0.17, 1.64, 9)
    }
    return
  }
  if (stage === 4) {
    cylinder(t, cream, 0, 1.45, 0, 0.12, 0.12, 2.9)
    ball(t, cream, 0, 3, 0, 1.12, 1.12, 0.26)
    for (let i = 0; i < 20; i++) {
      const a = i * 0.54,
        r = 0.2 + i * 0.04
      ball(t, 0xff437c, Math.cos(a) * r, 3 + Math.sin(a) * r, 0.215, 0.16, 0.16, 0.072)
    }
    return
  }
  if (stage === 5) {
    for (let i = -1; i <= 1; i++) {
      const crystal = group(t, i * 0.32, 0, 0)
      crystal.rotation.z = -i * 0.37
      const h = i === 0 ? 3.2 : 1.9,
        color = i === 0 ? 0x7051db : 0xc154cd
      cylinder(crystal, color, 0, h / 2, 0, 0.48, 0.36, h, 6)
      cylinder(crystal, i === 0 ? 0x66dfff : 0xff85d8, 0, h + 0.4, 0, 0.01, 0.48, 0.81, 6)
    }
    return
  }
  if (stage === 6) {
    t.position.z = -2.7
    for (let i = 0; i < 6; i++) {
      mesh(
        t,
        geometry('arc' + i, () => new T.TorusGeometry(3.48 - 0.25 * i, 0.136, 6, 36, Math.PI)),
        rainbow[i],
        0,
        0.12,
        0,
      )
    }
    return
  }
  cylinder(t, 0x975337, 0, 1.09, 0, 0.14, 0.26, 2.25, 9)
  for (let i = -1; i <= 1; i += 2)
    cylinder(t, 0x975337, i * 0.34, 1.5, 0, 0.09, 0.12, 1.18, 9).rotation.z = -i * 0.79
  ball(t, dark, 0, 2.25, 0, 1.38, 0.92, 0.86)
  ball(t, [0x56bd41, 0xf479b3, 0xf08026][stage], -0.63, 2.61, 0.01, 0.88, 0.91, 0.86)
  ball(t, [0x6bc930, 0xff8bc2, 0xff8a36][stage], 0.69, 2.54, 0.04, 0.82, 0.88, 0.87)
  ball(t, light, 0, 3.12, 0, 1.09, 1.13, 0.93)
  for (const [xx, y] of [
    [-0.81, 2.6],
    [0.39, 3.22],
    [0.92, 2.35],
    [-0.33, 3.64],
  ])
    ball(t, stage === 1 ? 0xfff0eb : 0xff652d, xx, y, 0.82, 0.148)
}
function flower(g, x, z, c) {
  cylinder(g, leaf, x, 0.18, z, 0.025, 0.032, 0.4, 6)
  ball(g, 0x73da45, x + 0.09, 0.14, z, 0.12, 0.048, 0.06).rotation.z = 0.54
  for (let i = 0; i < 5; i++)
    ball(g, c, x + Math.sin(i * 1.257) * 0.12, 0.39 + Math.cos(i * 1.257) * 0.12, z, 0.094)
  ball(g, gold, x, 0.39, z + 0.08, 0.093)
}
function islandModel(scene, f, index, stage) {
  const w = f.r - f.l,
    root = group(scene, (f.r + f.l) / 2, f.y, 0)
  if (f.type === 'lift') {
    box(root, 0x1d7bd6, 0, -0.38, 0, w, 0.72, 2, 0.18)
    box(root, 0x96faff, 0, -0.11, 0, w + 0.04, 0.23, 2.06)
    for (const side of [-1, 1]) {
      for (const dir of [-1, 1]) {
        box(root, cream, side * w * 0.27 + dir * 0.115, -0.46, 1, 0.36, 0.09, 0.08).rotation.z = -dir * 0.62
      }
    }
    for (let x = -w / 2 + 0.27; x < w / 2; x += 0.5)
      cylinder(root, 0x5edfff, x, -0.8, 0.76, 0.17, 0, 0.4 + 0.26 * Math.sin(x * 7), 5)
    bake(root)
    return root
  }
  if (f.type === 'cookie') {
    box(root, 0xaa5932, 0, -0.43, 0, w, 0.52, 2, 0.19)
    box(root, 0xffbf61, 0, -0.21, 0, w, 0.43, 2.08, 0.18)
    for (let x = -w / 2 + 0.24; x < w / 2; x += 0.34) {
      ball(root, 0x863723, x, -0.22, 1.01, 0.09, 0.09, 0.06)
      ball(root, 0x974825, x, 0.005, Math.sin(x * 6) * 0.64, 0.095, 0.018, 0.1)
    }
    bake(root)
    return root
  }
  if (f.type) {
    box(root, 0xa5daf7, 0, -0.29, 0, w, 0.57, 2, 0.26)
    for (let x = -w / 2 + 0.28; x < w / 2; x += 0.46) ball(root, 0xfffeff, x, -0.29, 0.78, 0.385, 0.31, 0.36)
    box(root, 0xffffff, 0, -0.112, 0, w, 0.25, 1.91, 0.12)
    bake(root)
    return root
  }
  const [grass, bush, dark] = colors[stage]
  const count = Math.ceil(w / 0.83),
    step = w / count
  const rock =
    stage === 3
      ? [0x549cd8, 0x71bbe5, 0x8ed8ff, 0x679de3]
      : stage >= 5
        ? [0x554495, 0x655ab9, 0x8776c9, 0x7762b4]
        : [0xcd7035, 0xe98a43, 0xf29e4e, 0xc76934]
  box(root, rock[0], 0, -1.36, 0, w - 0.12, 2.3, 2.45, 0.43)
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * step - w / 2
    const depth = 1.3 + Math.sin(i * 9 + index) * 0.36 + Math.min(i, count - 1 - i) * 0.35
    box(root, rock[(i + index) % 4], x, -0.44 - depth * 0.5, 1.02, step + 0.04, depth, 0.88, 0.17)
    box(root, stage === 3 || stage >= 5 ? dark : 0x955039, x, -depth - 0.45, 0.6, step, 0.92, 1.15, 0.23)
    ball(root, 0xffbf66, x + 0.18, -0.92 - (i % 3) * 0.35, 1.46, 0.074, 0.109, 0.045)
    ball(root, bush, x, -0.36, 1.39, 0.54, 0.28 + 0.12 * Math.cos(i), 0.23)
    if (i % 3 === 1) {
      for (let k = 0; k < 4; k++)
        ball(
          root,
          stage ? dark : 0x25984c,
          x + Math.sin(k * 3) * 0.14,
          -0.57 - k * 0.2,
          1.53,
          0.118,
          0.194,
          0.093,
        ).rotation.z = k % 2 ? 0.66 : -0.66
    }
  }
  box(root, bush, 0, -0.31, 0, w + 0.11, 0.5, 3, 0.19)
  box(root, grass, 0, -0.12, 0, w + 0.12, 0.25, 3.04, 0.123)
  for (let i = 0; i < w; i++) {
    const x = -w / 2 + 0.28 + i
    ball(
      root,
      stage ? (i % 2 ? bush : dark) : i % 2 ? 0x63ab36 : 0x389a45,
      x,
      0.02,
      -1.25,
      0.55,
      0.29 + (i % 3) * 0.09,
      0.42,
    )
    if (i % 3 === 0 && !(index === 0 && Math.abs(x) < 0.8) && !(index === 3 && x > 2))
      flower(root, x, 0.92, i % 2 ? 0xff6b98 : cream)
    else ball(root, stage ? cream : 0xc2e843, x, 0.008, 0.84, 0.21, 0.015, 0.085)
  }
  if (index === 0) {
    if (stage !== 6) tree(root, 3.4, 0.91, stage)
    tree(root, stage === 6 ? 0 : -1.88, 1.16, stage)
  }
  if (stage ? index > 0 && w < 10 && (stage !== 6 || index % 3 === 0) : [1, 3, 5, 7, 9].includes(index))
    tree(root, stage ? -w * 0.12 : w * 0.24, index === 1 ? 0.79 : 0.93, stage)
  bake(root)
  return root
}

function starGeo() {
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.184 : 0.344
    const x = r * Math.sin((i * Math.PI) / 5),
      y = r * Math.cos((i * Math.PI) / 5)
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  return new T.ExtrudeGeometry(shape, {
    depth: 0.105,
    bevelSegments: 3,
    bevelSize: 0.039,
    bevelThickness: 0.05,
  })
}
function lighthouse(scene, x, final) {
  const tower = group(scene, x + 0.55, 1, -1.94)
  tower.scale.setScalar(0.83)
  cylinder(tower, cream, 0, 1.66, 0, 0.89, 1.27, 3.3, 20)
  if (final) {
    rainbow.forEach((c, i) =>
      cylinder(tower, c, 0, 2.81 - i * 0.25, 0, 0.947 + i * 0.029, 0.977 + i * 0.029, 0.26, 20),
    )
  } else cylinder(tower, 0xe84638, 0, 2.39, 0, 0.99, 1.06, 0.69, 20)
  cylinder(tower, 0x24527a, 0, 0.15, 0, 1.32, 1.38, 0.32)
  box(tower, 0x235174, 0, 0.6, 1.13, 0.8, 1.25, 0.21, 0.13)
  ball(tower, 0xffdf61, 0.22, 0.59, 1.24, 0.062)
  cylinder(tower, 0x244669, 0, 3.32, 0, 1.12, 1.09, 0.23)
  for (let i = 0; i < 6; i++)
    cylinder(tower, 0xb33334, Math.cos(i * 1.047) * 0.73, 3.96, Math.sin(i * 1.047) * 0.73, 0.064, 0.064, 1.21)
  cylinder(tower, 0xf3453d, 0, 4.89, 0, 0.05, 1.21, 0.92, 20)
  ball(tower, gold, 0, 5.39, 0, 0.14)
  bake(tower)
  const lamp = ball(tower, 0xffd563, 0, 3.97, 0, 0.57)
  lamp.material = new T.MeshBasicMaterial({ color: 0xffedac })
  return lamp
}
function sign(scene, x, y) {
  const g = group(scene, x, y, -0.95)
  cylinder(g, 0xb66a35, 0, 0.62, 0, 0.093, 0.12, 1.24)
  box(g, 0x9e4b26, 0, 1, 0, 1.32, 0.83, 0.21)
  box(g, 0xffaa35, 0, 1.05, 0.09, 1.36, 0.79, 0.21)
  box(g, cream, -0.066, 1.05, 0.219, 0.69, 0.124, 0.05)
  for (const i of [-1, 1])
    box(g, cream, 0.236, 1.05 + 0.112 * i, 0.219, 0.43, 0.135, 0.05).rotation.z = -i * 0.71
  bake(g)
}
export function createWorld(game, level, stage, previous) {
  const canvas = game.querySelector('canvas')
  const renderer =
    previous?.release() ??
    new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 80)
  const sun = new T.DirectionalLight(0xfff6d8, 2.05)
  sun.position.set(-4, 8, 4)
  scene.add(sun)
  scene.add(new T.HemisphereLight(0xfffaff, 0xffd6d3, 1.73))
  const rim = new T.DirectionalLight(0xfffaec, 1.03)
  rim.position.set(2, 5, -6)
  scene.add(rim)
  let span,
    height,
    camX = 3,
    camY = 1.5
  function resize() {
    const w = game.clientWidth,
      h = game.clientHeight
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75, 1920 / w))
    renderer.setSize(w, h, false)
    height = clamp((16 * h) / w, 8.35, 11.4)
    span = (height * w) / h
    camera.left = -span / 2
    camera.right = span / 2
    camera.top = height / 2
    camera.bottom = -height / 2
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(game)
  resize()
  const animateRabbit = rabbit(scene)
  const courses = level.platforms.map(([l, r, y, type], i) => islandModel(scene, { l, r, y, type }, i, stage))
  sign(scene, 1.35, 0)
  if (stage === 0) sign(scene, 49.15, 2.5)
  for (const { x, y } of level.dashes) {
    const runway = group(scene, x - 1.3, y, 0)
    box(runway, 0xff6712, 0, -0.23, 0.13, 2.7, 0.57, 3.03, 0.12)
    for (const lane of [-0.81, 0, 0.81])
      for (const side of [-1, 1]) {
        box(runway, cream, lane + side * 0.01, 0.065, side * 0.36, 0.16, 0.03, 0.96, 0.01).rotation.y =
          -side * 0.68
        box(runway, cream, lane, -0.22 + side * 0.112, 1.66, 0.4, 0.1, 0.08).rotation.z = -side * 0.7
      }
    bake(runway)
  }
  const petals = []
  if ([1, 3, 5].includes(stage)) {
    for (let i = 0; i < 44; i++) {
      const m = ball(scene, stage === 1 ? 0xffceda : cream, 0, 0, -4, 0.05, stage === 1 ? 0.105 : 0.05, 0.035)
      petals.push(m)
    }
  }
  const shadow = ball(scene, 0x385e35, 0, 0, 0, 0.46, 0.02, 0.26)
  shadow.material = new T.MeshBasicMaterial({ transparent: true, opacity: 0.3, color: 0x26423b })
  const lamp = lighthouse(scene, level.finish, stage === 6)
  const beacon = group(scene, level.finish + 0.55, 4.29, -1.94)
  for (let i = 0; i < 12; i++) {
    const ray = group(beacon)
    ray.rotation.z = (i * Math.PI) / 6
    const streak = box(ray, 0xfffc98, 0, 1.65, 0, 0.09, i % 2 ? 0.57 : 1.04, 0.07)
    streak.material = lamp.material
  }
  const stars = level.stars.map(([x, y]) => {
    const s = mesh(scene, geometry('star', starGeo), 0xffbd06, x, y, 0.1)
    s.material.emissive.set(0xff7600)
    s.material.emissiveIntensity = 0.32
    return s
  })
  const flags = level.checkpoints.map(({ x, y }) => {
    const pole = group(scene, x, y, -0.88)
    cylinder(pole, 0xf7f2d5, 0, 1.47, 0, 0.046, 0.07, 2.94)
    ball(pole, 0xffc028, 0, 2.98, 0, 0.14)
    const flag = group(pole, 0, 2.78, 0)
    const fabric = box(flag, 0xf65543, 0.54, -0.36, 0, 1.13, 0.72, 0.09)
    fabric.material = fabric.material.clone()
    mesh(flag, geometry('star', starGeo), cream, 0.54, -0.37, 0.065).scale.setScalar(0.62)
    return flag
  })
  const pads = level.springs.map(({ x, y }) => {
    const flower = group(scene, x, y, 0)
    for (let i = 0; i < 8; i++)
      ball(flower, 0xff536b, 0.47 * Math.cos(i * 0.785), 0.2, 0.47 * Math.sin(i * 0.785), 0.29, 0.19, 0.29)
    ball(flower, 0xffcc20, 0, 0.32, 0, 0.56, 0.24, 0.56)
    bake(flower)
    return flower
  })
  const sparks = Array.from({ length: 48 }, () => {
    const m = ball(scene, cream, 0, 0, 0, 0.06)
    m.visible = false
    return m
  })
  let index = 0
  function burst(x, y, n, col) {
    for (let i = 0; i < n; i++) {
      const m = sparks[index++ % sparks.length]
      m.visible = true
      m.position.set(x, y, 0.37)
      if (!materials.has(col)) materials.set(col, new T.MeshBasicMaterial({ color: col }))
      m.material = materials.get(col)
      m.userData = {
        vx: (Math.random() - 0.5) * 5,
        vy: 1 + Math.random() * 4,
        left: 0.24 + Math.random() * 0.35,
      }
    }
  }
  function draw(p, dt) {
    const t = p.time
    const targetX = Math.min(p.x + span * 0.167, level.finish - 1.4)
    const targetY = Math.max(p.lastFloor + 1.47, p.y + 0.21, 1.47 + clamp(p.x - level.finish + 5, 0, 2) * 0.84)
    if (Math.abs(targetX - camX) > span * 0.65) {
      camX = targetX
      camY = targetY
    }
    camX += (targetX - camX) * (1 - Math.exp(-dt * 8))
    camY += (targetY - camY) * (1 - Math.exp(-dt * 5))
    camera.position.set(camX + 1.1, camY + 4.8, 22)
    camera.lookAt(camX, camY, 0)
    game.style.backgroundPosition = 15 + (camX * 71) / level.finish + '% 50%'
    petals.forEach((m, i) => {
      m.position.x = camX + span * (((i * 0.618 + t * 0.034) % 1) - 0.5)
      m.position.y = camY + height * (0.5 - ((i * 0.291 + t * (stage === 5 ? 0.014 : 0.1)) % 1))
      m.rotation.z = t * 2 + i
      m.scale.x = 0.05 + 0.023 * Math.cos(i + t * 3)
    })
    animateRabbit(p, t, dt)
    let ground = -100
    p.floors.forEach((f, i) => {
      const m = courses[i]
      m.visible = !f.gone && f.r > camX - span * 0.56 && f.l < camX + span * 0.56
      m.position.x = (f.r + f.l) / 2
      m.position.y = f.y
      if (f.timer > 0) {
        m.position.x += Math.sin(t * 46) * 0.064
        m.rotation.z = Math.cos(t * 32) * 0.034
      } else m.rotation.z = 0
      if (f.gone) return
      if (f.l <= p.x && f.r >= p.x && f.y <= p.y + 0.03) ground = Math.max(ground, f.y)
    })
    shadow.position.set(p.x, ground + 0.034, 0)
    shadow.material.opacity = 0.31 / (1 + Math.max(0, p.y - ground) * 0.72)
    stars.forEach((s, i) => {
      const [x, y] = starPosition(p, i)
      s.position.x = x
      s.visible = !p.taken.has(i) && Math.abs(s.position.x - camX) < span * 0.55
      s.rotation.y = 0.64 * Math.sin(t * 3 + i * 0.44)
      s.rotation.z = 0.094 * Math.sin(t * 3 + i)
      s.position.y = y + 0.097 * Math.sin(t * 3 + i)
    })
    flags.forEach((f, i) => {
      f.rotation.y = 0.15 * Math.sin(t * 6)
      f.children[0].material.color.set(i < p.flags ? 0x0cc599 : 0xff5138)
    })
    pads.forEach((m) => (m.scale.y = 0.95 + 0.16 * Math.sin(t * 6)))
    lamp.material.color.set(p.won ? 0xffffff : 0xffbd32)
    lamp.scale.setScalar(p.won ? 0.8 : 0.52)
    beacon.visible = p.won
    beacon.rotation.z += dt
    if (p.dash > 0) burst(p.x - p.face * 0.45, p.y + 0.65, 2, 0x70ffff)
    for (const m of sparks)
      if (m.visible) {
        const a = m.userData
        a.left -= dt
        a.vy -= 11 * dt
        m.position.x += a.vx * dt
        m.position.y += a.vy * dt
        m.scale.setScalar(Math.max(0, a.left) * 0.195)
        m.visible = a.left > 0
      }
    renderer.render(scene, camera)
  }
  // Reuse the WebGL context and shared primitives across the whole adventure.
  function release() {
    observer.disconnect()
    const shared = new Set([...cache.values(), ...materials.values(), bakedMat])
    scene.traverse((m) => {
      if (!m.isMesh) return
      for (const item of [m.geometry, m.material])
        if (!shared.has(item)) {
          item.dispose()
          shared.add(item)
        }
    })
    return renderer
  }
  return { draw, burst, release }
}
