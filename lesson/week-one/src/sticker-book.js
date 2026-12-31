import { drawStarling } from '../../room/signature.mjs'
import hk from '../art/play/stickers.webp'
import pets from '../art/play/pet.webp'
import hobbies from '../art/play/hobby.webp'
import { pad, brush, box, photoOf, fitText } from './local-studio.js'
import { names } from './intent.js'
const cells = [
  [50, 47, 251, 294],
  [331, 89, 290, 241],
  [657, 51, 228, 278],
  [946, 54, 257, 272],
  [26, 367, 296, 234],
  [328, 386, 283, 228],
  [618, 395, 311, 196],
  [946, 356, 282, 275],
  [21, 671, 296, 230],
  [319, 686, 302, 191],
  [658, 647, 223, 265],
  [931, 672, 298, 227],
  [40, 920, 264, 293],
  [312, 961, 293, 243],
  [648, 937, 246, 288],
  [910, 940, 325, 261],
  [44, 41, 261, 294],
  [337, 46, 291, 282],
  [661, 44, 245, 292],
  [939, 52, 279, 277],
  [22, 341, 311, 272],
  [321, 349, 294, 272],
  [625, 354, 303, 262],
  [927, 378, 307, 234],
  [19, 639, 295, 271],
  [318, 629, 301, 275],
  [627, 633, 291, 275],
  [928, 635, 284, 269],
  [20, 920, 294, 310],
  [318, 910, 290, 315],
  [622, 927, 309, 298],
  [946, 917, 286, 306],
  [39, 50, 261, 261],
  [340, 48, 262, 266],
  [641, 42, 255, 280],
  [931, 57, 303, 253],
  [29, 351, 266, 264],
  [323, 335, 288, 302],
  [623, 348, 281, 281],
  [924, 360, 308, 278],
  [19, 641, 303, 285],
  [329, 630, 282, 302],
  [622, 637, 276, 296],
  [916, 667, 326, 241],
  [32, 942, 287, 283],
  [350, 943, 239, 284],
  [592, 969, 329, 247],
  [940, 948, 282, 279],
]
export const readySheets = Promise.all([hk, pets, hobbies].map(photoOf)).then((v) => (plates = v))
let plates = []
const colors = [
  '#f64647',
  '#1163aa',
  '#17865c',
  '#dc562a',
  '#cc346d',
  '#7756b4',
  '#117061',
  '#1f4688',
  '#c3432a',
  '#cc3270',
  '#3850ad',
  '#198761',
  '#183567',
  '#175883',
  '#ec4923',
  '#334eac',
]
const accents = ['#ffcc39', '#b1e4ff', '#c2ecc4', '#ffe281', '#ffd2e7', '#ecd1ff', '#ffe575', '#a4d9ff']
const hand = '"Chalkboard SE","PingFang HK","Microsoft JhengHei",sans-serif'
function path(g, d, fill, stroke = '', w = 1) {
  const p = new Path2D(d)
  if (fill) {
    g.fillStyle = fill
    g.fill(p)
  }
  if (stroke) {
    g.strokeStyle = stroke
    g.lineWidth = w
    g.stroke(p)
  }
}
function disc(g, x, y, r, c) {
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fillStyle = c
  g.fill()
}
function flower(g, x, y, r, k, c, ratio = 0.8) {
  g.save()
  g.translate(x, y)
  g.beginPath()
  for (let j = 0; j < k * 2; j++) {
    const t = (j * Math.PI) / k,
      d = j % 2 ? r * ratio : r
    g.lineTo(Math.sin(t) * d, -Math.cos(t) * d)
  }
  g.closePath()
  g.fillStyle = c
  g.fill()
  g.restore()
}
function word(g, i) {
  const k = i - 48,
    a = colors[k],
    b = accents[k % 8]
  g.translate(160, 160)
  g.rotate(k % 2 ? 0.072 : -0.074)
  if (i === 61) {
    box(g, -149, -67, 298, 134, 46, '#fff', '#eef7f5', 4)
    drawStarling(g, -123, -45, 246)
    flower(g, 111, -58, 25, 4, 'white', 0.39)
    flower(g, 111, -58, 19, 4, '#ffbf24', 0.33)
    return
  }
  if (k % 4 === 0 || k % 4 === 3) {
    box(g, -148, -73, 296, 146, k % 4 === 0 ? 62 : 26, 'white')
    box(g, -137, -62, 274, 124, k % 4 === 0 ? 56 : 19, a)
    g.setLineDash([7, 8])
    box(g, -130, -54, 260, 108, k % 4 === 0 ? 50 : 14, null, b, 3)
    g.setLineDash([])
  } else {
    g.save()
    g.scale(1, 0.61)
    flower(g, 0, 0, 154, k % 4 === 1 ? 16 : 25, 'white', k % 4 === 1 ? 0.85 : 0.94)
    flower(g, 0, 0, 141, k % 4 === 1 ? 16 : 25, a, k % 4 === 1 ? 0.85 : 0.94)
    g.restore()
  }
  g.textBaseline = 'middle'
  g.textAlign = 'center'
  fitText(g, names[i], 218, 78, 900, hand)
  g.fillStyle = '#0c224960'
  g.fillText(names[i], 2, 7)
  g.fillStyle = '#fffdf6'
  g.fillText(names[i], 0, 1)
  flower(g, 104, -64, 27, 4, 'white', 0.39)
  flower(g, 104, -64, 21, 4, '#ffbf24', 0.33)
  flower(g, -95, 62, 22, 5, 'white', 0.51)
  flower(g, -95, 62, 15, 5, b, 0.53)
}
function journal(g, i) {
  const k = i - 64,
    red = '#f44148',
    ink = '#122e57',
    blue = '#1982d6',
    pink = '#ff72a9',
    gold = '#ffc02c',
    white = '#fffdf7'
  g.lineJoin = g.lineCap = 'round'
  if (k < 4) {
    const strip =
      'M8 104 L46 111 L60 103 L185 109 L224 103 L311 110 L298 126 L311 138 L297 153 L312 168 L307 188 L315 207 L264 213 L168 208 L74 215 L10 208 L19 186 L7 169 L16 151 L8 142 L19 125 Z'
    path(g, strip, [gold, '#97dccc', pink, '#465793'][k])
    g.clip(new Path2D(strip))
    g.globalAlpha = 0.84
    if (k === 0) {
      g.lineWidth = 3
      g.strokeStyle = white
      g.beginPath()
      for (let j = 0; j < 320; j += 28) {
        g.moveTo(j, 95)
        g.lineTo(j, 226)
        g.moveTo(0, 104 + j)
        g.lineTo(320, 104 + j)
      }
      g.stroke()
    }
    if (k === 1)
      for (let j = 0; j < 21; j++)
        disc(g, 13 + 45 * (j % 7) + 20 * (Math.floor(j / 7) % 2), 124 + 36 * Math.floor(j / 7), 9, white)
    if (k === 2)
      for (let j = 0; j < 7; j++) {
        g.fillStyle = [red, '#ff9c38', gold, '#63c47e', '#4fa2d6', '#966bce', pink][j]
        g.fillRect(j * 46, 94, 46, 130)
      }
    if (k === 3)
      for (let j = 0; j < 9; j++) flower(g, 19 + 35 * j, 143 + 30 * (j % 2), 17, 5, j % 2 ? gold : white, 0.54)
  }
  if (k === 4) {
    path(g, 'M160 281 C-120 85 110 -32 160 115 C232 -38 418 110 160 281Z', red, white, 18)
    path(g, 'M76 125 Q80 98 103 103', '', white, 14)
  }
  if (k === 5) {
    flower(g, 144, 173, 149, 4, white, 0.34)
    flower(g, 144, 173, 128, 4, gold, 0.34)
    flower(g, 247, 72, 56, 4, white, 0.33)
    flower(g, 247, 72, 44, 4, gold, 0.33)
  }
  if (k === 6) {
    for (let j = 0; j < 2; j++) {
      for (let b = 0; b < 7; b++) {
        const a = (2 * b * Math.PI) / 7
        disc(g, 160 + 84 * Math.sin(a), 160 - 84 * Math.cos(a), j ? 53 : 65, j ? pink : white)
      }
    }
    disc(g, 160, 160, 62, gold)
    disc(g, 141, 146, 7, ink)
    disc(g, 179, 146, 7, ink)
    path(g, 'M140 169 Q159 198 180 169', '', ink, 7)
  }
  if (k === 7 || k === 14) {
    if (k === 7) {
      flower(g, 160, 160, 155, 13, white, 0.74)
      flower(g, 160, 160, 140, 13, '#fc9b28', 0.72)
    }
    disc(g, 160, 160, k === 7 ? 96 : 139, white)
    disc(g, 160, 160, k === 7 ? 87 : 126, gold)
    disc(g, 125, 142, 10, ink)
    disc(g, 195, 142, 10, ink)
    path(g, 'M123 177 Q160 224 197 177', '', ink, 10)
    if (k === 14) {
      disc(g, 94, 171, 16, '#f88167')
      disc(g, 226, 171, 16, '#f88167')
    }
  }
  if (k === 8)
    for (let j = 0; j < 2; j++)
      path(g, 'M30 221 C117 55 153 263 274 108 M196 105 L280 89 L276 169', '', j ? blue : white, j ? 31 : 50)
  if (k === 9)
    for (let j = 0; j < 2; j++)
      path(
        g,
        'M250 88 C62 18 -97 280 159 252 C311 236 356 43 137 80 C33 102 27 187 41 198',
        '',
        j ? red : white,
        j ? 14 : 25,
      )
  if (k === 10)
    for (let j = 0; j < 2; j++)
      path(g, 'M20 159 Q181 77 296 115 M61 212 Q183 161 260 167', '', j ? red : white, j ? 20 : 35)
  if (k === 11) {
    path(g, 'M68 244 L28 80 L116 143 L159 52 L199 142 L294 81 L245 245Z', gold, white, 18)
    for (const [x, y] of [
      [32, 81],
      [160, 52],
      [289, 81],
    ]) {
      disc(g, x, y, 26, white)
      disc(g, x, y, 18, red)
    }
    path(g, 'M104 201 L215 201', '', white, 13)
  }
  if (k === 12) {
    for (const [x, y, r] of [
      [79, 151, 60],
      [129, 115, 61],
      [196, 112, 58],
      [237, 156, 60],
      [152, 166, 72],
      [80, 251, 24],
      [42, 284, 13],
    ])
      disc(g, x, y, r, white)
  }
  if (k === 13) {
    path(
      g,
      'M85 60 H238 Q292 60 292 116 V167 Q292 217 237 217 H131 L66 262 L76 215 Q28 215 28 167 V115 Q28 60 85 60Z',
      white,
      ink,
      9,
    )
  }
  if (k === 15) {
    path(g, 'M72 290 L72 42', '', white, 30)
    path(g, 'M72 290 L72 42', '', ink, 14)
    path(g, 'M72 42 L274 108 L72 185Z', red, white, 14)
    flower(g, 138, 111, 38, 5, white, 0.45)
  }
}
const pool = new Map()
export function sticker(i) {
  if (pool.has(i)) return pool.get(i)
  if (i < 48 && !plates.length) return null
  const c = pad(320),
    g = brush(c)
  if (i < 48) {
    const [x, y, w, h] = cells[i],
      s = 307 / Math.max(w, h)
    g.translate(160, 160)
    g.scale(s, s)
    g.translate(-w / 2, -h / 2)
    if (i === 20 || i === 21) {
      // The whale's tail and octopus arm share a narrow vertical strip.
      const l = i === 20 ? 0 : w
      g.beginPath()
      g.moveTo(l, 0)
      g.lineTo(340 - x, 0)
      g.lineTo(340 - x, 476 - y)
      g.lineTo(318 - x, 499 - y)
      g.lineTo(318 - x, h)
      g.lineTo(l, h)
      g.closePath()
      g.clip()
    }
    g.drawImage(plates[Math.floor(i / 16)], x, y, w, h, 0, 0, w, h)
  } else if (i < 64) word(g, i)
  else journal(g, i)
  pool.set(i, c)
  return c
}
export function stickerIcon(i, size = 116) {
  const c = pad(size),
    s = sticker(i)
  if (s) brush(c).drawImage(s, 0, 0, size, size)
  return c.toDataURL()
}
