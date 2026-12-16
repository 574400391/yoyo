import { island } from './level.js?v=7'

// Each step gives the gap from the last edge, width, height and a feature.
// Keep the finish at y=1 so the lighthouse always sits on the landing.
function course(name, icon, hint, steps, settings = {}) {
  const platforms = [[-6, 6, 0]],
    springs = [],
    checkpoints = [],
    dashes = [],
    stars = [[2.6, 1]]
  let edge = 6
  for (const [gap, width, y, feature] of steps) {
    const l = edge + gap
    edge = l + width
    const type = ['ferry', 'lift', 'cookie'].includes(feature) ? feature : undefined
    platforms.push([l, edge, y, type])
    if (feature === 'flag' || feature === 'dash') checkpoints.push({ x: l + 1.4, y })
    if (feature === 'spring') springs.push({ x: edge - 1.3, y })
    if (feature === 'dash') dashes.push({ x: edge, y })
  }
  // Trace the jump arcs with stars. Moving clouds carry their own stars.
  platforms.forEach(([l, r, y, type], i) => {
    const spring = springs.find((s) => s.x === r - 1.3)
    const dash = dashes.some((d) => d.x === r)
    if (i === platforms.length - 1) {
      stars.push([l + 3.1, y + 1])
      return
    }
    if (spring) {
      stars.push([spring.x - 0.8, y + 1], [spring.x + 0.9, y + 4.55], [spring.x + 2.7, y + 5.05])
    } else {
      stars.push([r - (type ? 1.05 : 1.32), y + 1, type ? i : undefined])
      stars.push([r + 1.5, y + 3.06])
      if (dash) stars.push([r + 4, y + 3.05])
    }
  })
  return { name, icon, hint, platforms, springs, checkpoints, dashes, stars, finish: edge - 5, ...settings }
}

export const stages = [
  { ...island, name: '风铃浮岛', icon: '🌱', hint: '沿着星星向右跳，去点亮灯塔！', dashes: [] },
  course('樱花山谷', '🌸', '跑上弹跳花，弹起来后继续向右！', [
    [2, 5, 0.5],
    [2.2, 6, 1, 'spring'],
    [2.1, 5, 3.8],
    [2.5, 5, 2.55],
    [2.55, 6, 1.5, 'flag'],
    [2.35, 6, 0.4, 'spring'],
    [2.35, 6, 3.25, 'spring'],
    [2.3, 5, 6],
    [2.7, 6, 4.6, 'flag'],
    [2.6, 4.8, 3.1],
    [2.75, 4.7, 2],
    [2.85, 10, 1],
  ]),
  course(
    '蜜橙云海',
    '🍊',
    '白云会左右飘，靠近对岸再跳！',
    [
      [2.3, 4.8, 0.65, 'ferry'],
      [2.5, 5, 1.1],
      [2.45, 4.7, 1.5, 'ferry'],
      [2.8, 6, 1, 'flag'],
      [2.55, 4.65, 0.7, 'ferry'],
      [2.7, 4.6, 1, 'ferry'],
      [2.8, 6, 1.25, 'spring'],
      [2.5, 6, 4.1, 'flag'],
      [2.8, 4.5, 3.2, 'ferry'],
      [2.85, 4.6, 2.4],
      [2.75, 4.5, 1.7, 'ferry'],
      [2.8, 4.5, 1.3, 'ferry'],
      [2.9, 10, 1],
    ],
    { travel: 0.75 },
  ),
  course(
    '雪峰电梯',
    '❄️',
    '蓝冰台会上下动，升高时往前跳！',
    [
      [2.4, 4.65, 0.6, 'lift'],
      [2.5, 4.7, 1.55],
      [2.6, 4.6, 2.2, 'lift'],
      [2.5, 6, 3.05, 'flag'],
      [2.8, 4.35, 2.35, 'ferry'],
      [2.7, 4.4, 1.35, 'lift'],
      [2.9, 6, 0.4, 'spring'],
      [2.55, 6, 3.55, 'flag'],
      [2.75, 4.45, 3.75, 'lift'],
      [2.55, 4.2, 4.05, 'lift'],
      [2.9, 5.5, 3, 'flag'],
      [2.85, 4.25, 2.6, 'ferry'],
      [2.9, 4.25, 1.8, 'lift'],
      [3, 10, 1],
    ],
    { travel: 0.9 },
  ),
  course(
    '饼干小镇',
    '🍪',
    '饼干抖起来就快跳，碎了还会长回来！',
    [
      [2.5, 4.8, 0.3, 'cookie'],
      [2.7, 5, 1],
      [2.75, 4.6, 1.65, 'cookie'],
      [2.8, 6, 1.2, 'flag'],
      [2.9, 4.4, 1.7, 'cookie'],
      [2.9, 4.3, 2.1, 'cookie'],
      [2.95, 6, 1.4, 'spring'],
      [2.55, 6, 4.3, 'flag'],
      [3, 4.25, 3.2, 'cookie'],
      [2.8, 4.3, 2.7, 'lift'],
      [3, 5.6, 2, 'flag'],
      [2.95, 4.2, 2.5, 'cookie'],
      [3, 4, 2, 'cookie'],
      [3.1, 4, 1.4, 'cookie'],
      [3.15, 10, 1],
    ],
    { crumble: 1.45 },
  ),
  course(
    '流星峡谷',
    '🌙',
    '遇到橙色箭头，先跳起来，再按冲刺！',
    [
      [2.65, 4.8, 0.5],
      [2.75, 7, 1, 'dash'],
      [5.9, 6.5, 0.25],
      [2.95, 4.3, 0.8, 'cookie'],
      [2.9, 4.4, 1.3, 'lift'],
      [2.85, 7, 1.65, 'dash'],
      [6.1, 6.5, 1.65],
      [3, 4.25, 1.2, 'ferry'],
      [2.9, 6.4, 0.5, 'spring'],
      [2.55, 6, 3.55, 'flag'],
      [3.1, 4.15, 3, 'cookie'],
      [3.15, 4.1, 2.4, 'cookie'],
      [3.05, 7, 1.6, 'dash'],
      [6.25, 6.3, 1.45],
      [3.15, 4.2, 1.7],
      [3.3, 10, 1],
    ],
    { travel: 0.95, crumble: 1.25 },
  ),
  course(
    '彩虹之巅',
    '🌈',
    '把学会的本领都用上，点亮彩虹灯塔！',
    [
      [2.9, 4.25, 0.5, 'lift'],
      [2.85, 6.4, 1, 'spring'],
      [2.6, 5.8, 4.05, 'flag'],
      [3, 4.1, 3.45, 'ferry'],
      [3, 4.15, 3, 'cookie'],
      [3.15, 4, 2.35, 'cookie'],
      [3.2, 7, 1.8, 'dash'],
      [6.3, 6.4, 1.9],
      [3, 4, 1.5, 'lift'],
      [3.1, 6.1, 0.5, 'spring'],
      [2.7, 6, 3.6, 'flag'],
      [3.15, 4, 3.8, 'cookie'],
      [3, 4.15, 3.5, 'ferry'],
      [3, 4, 2.65, 'lift'],
      [3.1, 7, 2, 'dash'],
      [6.55, 6.4, 1.65],
      [3.25, 4, 2, 'cookie'],
      [3.3, 3.9, 1.65, 'cookie'],
      [3.4, 10, 1],
    ],
    { travel: 1, crumble: 1.05 },
  ),
]
