// The screen, the downloadable image and every page in a batch use the same
// painter. A photo is available only inside the flattened, already cropped card.
import { box, fitText } from './local-studio.js'
import { monthBadge } from './stamp-months.js'
import { stampInk } from './stamp-ink.js'
import { pageHeight, pageWidth, posterPlan } from './poster-plan.js'
import { dateHead, dateGrid, posterStock } from './poster-calendar.js'

const ink = '#173858',
  snow = '#ffffff',
  sun = '#ffc64e',
  jade = '#148776',
  coral = '#fa785a'
const seasons = [
  ['#e4f6ef', '#77c7ab', '#175d55'],
  ['#fff1cf', '#f2b343', '#7b430d'],
  ['#ffe9de', '#ee9374', '#813c34'],
  ['#e8edff', '#95a8ea', '#3b4d92'],
]
const mid = pageWidth / 2
function tools(g) {
  const paint = (p, fill, stroke, width = 1.6, dash = []) => {
    const path = typeof p === 'string' ? new Path2D(p) : p
    if (fill) {
      g.fillStyle = fill
      g.fill(path)
    }
    if (stroke) {
      g.lineWidth = width
      g.strokeStyle = stroke
      g.setLineDash(dash)
      g.stroke(path)
      g.setLineDash([])
    }
  }
  const oval = (x, y, r, fill, stroke, w, ry = r, angle = 0, dash) => {
    const p = new Path2D()
    p.ellipse(x, y, r, ry, angle, 0, 2 * Math.PI)
    paint(p, fill, stroke, w, dash)
  }
  const text = (value, x, y, size, max, fill = ink, weight = 800) => {
    fitText(g, value, max, size, weight)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = fill
    g.fillText(value, x, y, max)
  }
  const at = (x, y, scale, rotation, draw) => {
    g.save()
    g.translate(x, y)
    g.rotate(rotation)
    g.scale(scale, scale)
    draw()
    g.restore()
  }
  const spark = (x, y, r, color = sun, outline) =>
    at(x, y, r / 10, 0, () => {
      paint('M0 -12 Q1 -1 10 0 Q1 1 0 12 Q-1 1 -10 0 Q-1 -1 0 -12 Z', color, outline)
    })
  const sky = (y, h, a, b, r = 21) => {
    const shade = g.createLinearGradient(0, y, 0, y + h)
    shade.addColorStop(0, a)
    shade.addColorStop(1, b)
    box(g, 26, y, 543, h, r, shade)
  }
  const cloud = (x, y, s = 1) =>
    at(x, y, s, 0, () => {
      paint('M-37 11 C-49 11 -48 -5 -34 -5 C-33 -20 -10 -25 -5 -10 C4 -38 39 -23 33 -4 C48 -3 47 11 35 11Z', snow)
    })
  const smile = (x, y, unit) =>
    at(x, y, unit, 0, () => {
      oval(-6, -1, 1.5, ink)
      oval(6, -1, 1.5, ink)
      paint('M-2 2 Q0 5 2 2', null, ink, 1.4)
    })
  return { paint, oval, text, at, spark, sky, cloud, smile }
}

function flight(d, t) {
  const { sky, cloud, oval, at, spark, paint, text, smile } = d
  sky(26, 458, '#b4e2ff', '#f2faff')
  oval(79, 96, 35, '#ffe58c')
  oval(79, 96, 29, '#ffca55')
  smile(79, 97, 1.55)
  cloud(94, 130, 1.08)
  cloud(497, 87, 0.87)
  cloud(525, 330, 0.82)
  cloud(86, 388, 1.05)
  cloud(528, 430, 0.66)
  paint('M40 342 C153 295 111 201 66 234 C22 268 112 301 143 173', null, '#4485ab', 1.65, [4, 6])
  paint('M531 394 C471 320 470 263 521 262 C569 261 515 330 487 222 Q483 204 499 177', null, '#4485ab', 1.7, [4, 6])
  at(507, 159, 0.91, -0.12, () => {
    paint('M-41 -10 L44 -33 L17 31 L-5 10 L-22 22 L-21 4Z', snow, ink, 2.2)
    paint('M-21 4 L44 -33 L-5 10 L-22 22Z', '#63b2f1', ink, 2)
    paint('M-22 22 L-10 6 L-5 10Z', '#2878c0', ink, 1.3)
    paint('M-5 10 L17 31 L24 13Z', '#ffae42', ink, 1.5)
  })
  for (const [x, y, r] of [
    [133, 69, 8],
    [58, 179, 10],
    [118, 351, 8],
    [65, 416, 8],
    [538, 214, 8],
    [492, 358, 6],
    [453, 55, 9],
  ])
    spark(x, y, r, '#ffbf36', '#e79724')
  text(t.posterHeads[1], mid, 55, 24, 278)
  paint('M39 452 Q135 406 233 451 T556 428 V472 H39Z', '#d9f2e9')
  paint('M26 454 Q82 426 166 452 C238 469 427 420 569 456 V465 Q569 484 550 484 H45 Q26 484 26 465Z', '#b0e4d9')
  text(t.posterRhythm, mid, 493, 10.5, 440, '#265e66', 720)
}

function album(g, d, t) {
  const { text, oval, paint, spark, at } = d
  box(g, 132, 32, 331, 783, 25, '#fbf6e9')
  for (let y = 45; y <= 802; y += 12) for (let x = 143; x <= 455; x += 12) oval(x, y, 0.53, '#dbcdb9')
  text('2 0 2 7', mid, 66, 39, 239, ink, 900)
  paint('M184 92 L215 92 V117 H184 L193 104 Z M411 92 H380 V117 H411 L402 104 Z', '#dc774e')
  box(g, 202, 87, 191, 29, 4, '#ffbb62')
  text(t.posterHeads[2], mid, 101, 16, 176)
  for (const i of [-1, 1]) {
    at(mid + i * 117, 62, 0.85, i * 0.28, () => {
      paint('M0 16 Q-2 -2 10 -17', null, jade, 2)
      oval(-3, 2, 5, '#7aceaf', jade, 1.3, 10, -0.64)
      oval(8, 6, 5, '#7aceaf', jade, 1.3, 9, 0.84)
      oval(7, -10, 4, '#7aceaf', jade, 1.3, 9, 0.56)
    })
  }
  box(g, 150, 627, 295, 169, 12, snow, '#d2b99b', 1.3)
  box(g, 171, 614, 139, 27, 6, '#ffda90')
  text(t.posterNote, 240.5, 627.5, 13.8, 127, '#563417')
  for (const y of [679, 722, 765]) paint('M168 ' + y + 'H427', null, '#aeada5', 0.95, [3, 3])
  spark(408, 639, 9, '#fb9855')
  spark(424, 652, 6, '#ffcc56')
  text(t.posterRhythm, mid, 805, 10.2, 294, '#735635', 670)
}

function train(g, d, t) {
  const { sky, cloud, paint, text, oval, at, smile } = d
  box(g, 27, 27, 541, 43, 10, '#134459')
  box(g, 38, 34, 75, 29, 6, '#ffe380')
  text('2027', 75, 49, 19, 66)
  text(t.posterHeads[3], mid, 49, 21, 316, snow)
  for (let i = 0; i < 13; i++) box(g, 484 + i * 5, 39, 1 + ((i * 3) % 4), 20, 0, snow)
  sky(179, 431, '#d5eff0', '#fff6d5', 13)
  cloud(83, 241, 0.94)
  cloud(512, 305, 0.88)
  oval(512, 216, 18, '#ffc95b')
  paint('M26 434 L84 339 L143 426 L195 355 L288 475 L404 344 L453 408 L507 321 L569 415 V545 H26Z', '#89c5b4')
  paint('M26 485 Q102 387 271 478 Q468 527 569 405 V573 H26Z', '#56a38f')
  paint('M26 539 Q198 479 446 528 Q530 542 569 506 V604 H26Z', '#a8ce7b')
  for (const [x, y, s] of [
    [54, 480, 0.9],
    [86, 512, 1.27],
    [503, 482, 0.83],
    [538, 464, 1.14],
  ])
    at(x, y, s, 0, () => {
      box(g, -3, -22, 6, 23, 1, '#a05839')
      paint('M0 -66 L-17 -32 L-10 -32 L-22 -15 L22 -15 L11 -32 L17 -32Z', '#1f755d', ink, 1.35)
    })
  box(g, 26, 599, 543, 13, 3, '#ffd982')
  for (let x = 32; x < 564; x += 16) box(g, x, 599, 7, 13, 1, '#bf7445')
  box(g, 26, 598, 543, 4, 1, ink)
  box(g, 26, 608, 543, 3, 1, ink)
  for (let i = 0; i < 5; i++)
    at(72 + i * 82, 573, 1, 0, () => {
      box(g, -35, -15, 74, 34, 5, [sun, coral, '#86bdec', snow, '#ffc45f'][i], ink, 1.6)
      box(g, -37, -17, 78, 5, 2, ink)
      box(g, 39, 9, 8, 4, 0, ink)
      for (const x of [-23, -6, 11, 28]) box(g, x - 5, -6, 11, 13, 3, '#edffff', ink, 1.3)
      for (const x of [-19, 23]) {
        oval(x, 19, 7, ink)
        oval(x, 19, 3, snow)
      }
    })
  at(499, 569, 1, 0, () => {
    box(g, -49, -29, 37, 53, 5, '#fa7059', ink, 2)
    box(g, -55, -35, 49, 8, 3, '#317ab1', ink, 2)
    box(g, -39, -20, 17, 20, 3, '#fffcdf', ink, 1.6)
    box(g, 13, -23, 17, 28, 2, '#39658b', ink, 2)
    box(g, 7, -25, 29, 8, 2, sun, ink, 2)
    box(g, -13, -6, 55, 31, 8, '#ed6a52', ink, 2)
    smile(14, 8, 1.1)
    box(g, -54, 17, 103, 6, 1, sun, ink, 1.7)
    for (const x of [-34, -7, 20]) {
      oval(x, 21, 10, ink)
      oval(x, 21, 6, snow)
      oval(x, 21, 3, '#ee7352')
    }
    for (const [x, y, r] of [
      [23, -37, 6],
      [15, -52, 9],
      [1, -71, 14],
      [-26, -82, 17],
    ])
      oval(x, y, r, snow)
  })
}

function space(g, d, t) {
  const { sky, paint, oval, text, at, spark } = d
  sky(26, 500, '#172b59', '#385298', 28)
  for (let i = 0; i < 95; i++) {
    const x = 38 + ((i * 79) % 517),
      y = 40 + ((i * i * 47) % 467)
    oval(x, y, 0.7 + (i % 7) / 7, i % 4 ? '#cddaff' : '#ffdb86')
  }
  oval(mid, 296, 270, null, '#859cdb', 1, 95, -0.39, [4, 6])
  oval(mid, 297, 263, null, '#90b1ed', 1, 79, 0.51)
  for (const [x, y, r] of [
    [103, 71, 9],
    [61, 244, 9],
    [93, 338, 6],
    [69, 466, 13],
    [526, 304, 11],
    [492, 91, 9],
    [517, 226, 5],
    [541, 446, 6],
  ])
    spark(x, y, r)
  at(74, 146, 0.79, -0.36, () => {
    oval(0, 0, 31, '#ffc565')
    paint('M-29 -10 Q-26 -18 -16 -26 Q-1 -20 29 -11 Q33 0 30 7Z', '#ff995c')
    paint('M-28 -8 C-91 3 -19 23 40 8 Q77 0 29 -8', null, '#c0dcff', 5.6)
  })
  at(518, 385, 0.92, 0.57, () => {
    paint('M-13 24 Q-13 48 0 58 Q14 47 12 24 Z', '#ff8d54', ink, 2)
    paint('M-6 21 Q-8 40 0 48 Q8 42 6 21Z', '#ffdb69')
    paint('M-19 -3 Q-36 8 -33 36 L-13 22 L16 21 L33 36 Q37 7 18 -3Z', coral, ink, 1.8)
    paint('M0 -54 Q31 -26 17 26 H-17 Q-31 -24 0 -54Z', snow, ink, 2)
    paint('M-15 -31 Q-9 -44 0 -54 Q10 -43 15 -31Z', coral, ink, 1.5)
    oval(0, -7, 12, '#64bde6', ink, 2)
    oval(-4, -10, 3, snow)
    box(g, -18, 21, 36, 9, 3, '#8ba8db', ink, 2)
  })
  text(t.posterHeads[4], mid, 56, 24, 321, snow)
  text(t.posterRhythm, mid, 534, 10.5, 444, '#273f7a', 720)
}

function garden(g, d, t) {
  const { sky, oval, at, paint, text, smile } = d
  sky(26, 441, '#fff2d6', '#fffced')
  const flower = (x, y, r, color) =>
    at(x, y, r / 32, 0, () => {
      for (let i = 0; i < 7; i++)
        at(0, 0, 1, (i * Math.PI * 2) / 7, () => {
          oval(0, -20, 10, color, ink, 1.2, 14)
        })
      oval(0, 0, 14, '#ffd760', ink, 1.5)
      smile(0, 0, 1)
    })
  for (let k of [-1, 1]) {
    g.save()
    if (k === 1) {
      g.translate(595, 0)
      g.scale(-1, 1)
    }
    paint('M70 451 C154 361 27 231 75 124 M85 309 Q85 266 112 243 M91 364 Q87 343 56 347', null, '#247960', 3.5)
    for (const [x, y, a] of [
      [86, 414, 0.83],
      [79, 322, -0.81],
      [62, 281, -0.82],
      [82, 208, 0.84],
      [53, 181, -0.75],
      [112, 389, 0.66],
    ]) {
      at(x, y, 1, a, () => {
        paint('M0 21 C-19 3 -9 -14 0 -22 C17 -10 18 3 0 21Z', '#7bce9d', '#24684f', 1.6)
        paint('M0 19 V-8', null, '#24684f', 1.3)
      })
    }
    flower(76, 114, 36, k === 1 ? '#f68974' : '#a5b6ff')
    flower(106, 239, 23, k === 1 ? '#c3a7ef' : '#ff9b8a')
    flower(61, 346, 26, k === 1 ? '#8eccef' : '#ffa45e')
    g.restore()
  }
  text(t.posterHeads[5], mid, 54, 24, 326, '#225846')
  paint('M26 435 Q89 406 173 444 C302 455 415 412 569 438 V447 Q569 467 545 467 H50 Q26 467 26 444 Z', '#c8e8bd')
}

function outlines(g, d, t) {
  const { text, paint, spark, at, oval } = d
  const ink = '#262626'
  box(g, 26, 27, 543, 786, 15, snow, '#333', 1.4)
  text(t.posterHeads[6], mid, 52, 23, 366, '#171717')
  for (const i of [-1, 1]) {
    at(mid + i * 215, 52, 0.76, 0, () => {
      paint('M-19 -12 H19 Q19 7 4 9 V16 H13 V20 H-13 V16 H-4 V9 Q-19 7 -19 -12 Z', snow, ink, 1.8)
      paint('M-19 -8 H-28 Q-28 4 -15 3 M19 -8 H28 Q28 4 15 3', null, ink, 2)
      spark(0, -3, 6, snow, ink)
    })
    spark(mid + i * 175, 51, 7, snow, ink)
    spark(mid + i * 248, 45, 5, snow, ink)
    oval(mid + i * 248, 62, 3, snow, ink, 1.1)
  }
  box(g, 129, 192, 337, 493, 14, null, '#333', 1.2)
}

function mount(g, d, card, rect, style) {
  const { x, y, w, h } = rect
  const outline = style === 'outline'
  const border = outline ? '#222' : style === 'orbit' ? '#ffdb81' : '#21446242'
  if (!outline) box(g, x - 6, y - 3, w + 16, h + 16, 7, '#0a2b4c22')
  box(g, x - 8, y - 8, w + 16, h + 16, 7, snow, border, outline ? 1.6 : 1.2)
  // Cover only the mat, never the pupil's card, including any drawings at the edge.
  g.drawImage(card, x, y, w, h)
  if (style === 'seasons' || style === 'garden') {
    for (const edge of [-1, 1])
      d.at(x + w / 2, y + (edge === 1 ? h + 6 : -6), 1, 0, () => {
        const color = style === 'garden' ? '#78bca8' : '#f1bd61'
        box(g, -39, -4.5, 78, 9, 1, color)
        for (let i = -36; i <= 36; i += 9) d.oval(i, 0, 1.5, snow)
      })
  } else if (style === 'sky' || style === 'train') {
    for (const edge of [-1, 1])
      d.oval(x + w / 2 + edge * w * 0.37, y - 4.5, 2.9, edge === 1 ? coral : sun, '#764920', 0.6)
  }
}

function stampCell(g, d, style, t, cell, mark, paper) {
  const { x, y, w, h, m, cx, cy, r, type } = cell
  const { text, oval, paint } = d,
    mono = style === 'outline'
  const [base, edge, fg] =
    style === 'card'
      ? [paper.bg, paper.accent + '73', paper.ink]
      : mono
        ? [snow, '#2e2e2e', '#151515']
        : seasons[style === 'seasons' ? Math.floor(m / 3) : style === 'orbit' ? 3 : (m + Math.floor(m / 4)) % 4]
  const wide = type === 'wide' || type === 'ticket'
  const radius = type === 'ticket' ? 6 : type === 'flower' ? h / 2 : style === 'orbit' ? 18 : 12
  box(g, x, y, w, h, radius, base, edge, mono ? 1.2 : 1)
  if (type === 'ticket') {
    for (const u of [x, x + w]) {
      g.save()
      g.beginPath()
      g.rect(x - 1, y - 1, w + 2, h + 2)
      g.clip()
      oval(u, cy, 5, snow, edge, 1)
      g.restore()
    }
    paint('M' + (cx - r - 5) + ' ' + (y + 6) + 'v' + (h - 12), null, edge, 1.3, [2, 3])
  }
  const label = t.months[m].length > 4 && w < 150 ? t.months[m].slice(0, 3) : t.months[m]
  if (wide) {
    const width = cx - r - x - (type === 'ticket' ? 5 : 0)
    const a = x + width / 2 + (type === 'ticket' ? 1 : 0)
    const size = Math.min(width - 9, h - 33)
    text(label, a, y + 17, 14.5, width - 8, fg)
    monthBadge(g, m, a - size / 2, y + h / 2 + 10 - size / 2, size, mono)
  } else if (type === 'flower') {
    monthBadge(g, m, x + 6, cy - 23, 46)
    text(label, x + 75, cy, 15, 43, fg)
  } else {
    const room = cy - r - y,
      center = x + w / 2
    if (mono) {
      text(label, center, y + 18, 16, w - 12, fg)
      monthBadge(g, m, center - 24, y + 26, 48, true)
    } else {
      const size = Math.min(w * 0.43, room - 9)
      monthBadge(g, m, x + 5, y + (room - size) / 2, size)
      text(label, x + w * 0.73, y + room / 2, 14.5, w * 0.37, fg)
    }
  }
  oval(cx, cy, r, snow, mono ? '#494949' : fg, 1.05, r, 0, [2.7, 3.2])
  if (mark)
    d.at(cx, cy, 1, (((m * 29) % 17) - 8) * 0.012, () =>
      g.drawImage(stampInk(mark, mono), -r + 2, -r + 2, 2 * r - 4, 2 * r - 4),
    )
}

// Desaturate only the card on the colouring sheet. Canvas filters are not
// available on all classroom iPads, so use its actual print pixels.
function greyCard(g, rect) {
  const { x, y, w, h } = rect,
    a = g.canvas.width / pageWidth,
    b = g.canvas.height / pageHeight
  // A high-quality resample may bleed a pixel beyond a fractional edge.
  // Include the inset white mat so a monochrome print is truly greyscale.
  const startX = Math.floor(x * a) - 2,
    startY = Math.floor(y * b) - 2
  const part = g.getImageData(startX, startY, Math.ceil(w * a) + 5, Math.ceil(h * b) + 5)
  const px = part.data
  for (let i = 0; i < px.length; i += 4) {
    const grey = Math.round((54 * px[i] + 183 * px[i + 1] + 19 * px[i + 2]) / 256)
    px[i] = px[i + 1] = px[i + 2] = grey
  }
  g.putImageData(part, startX, startY)
}

export function paintPoster(c, card, style, t, marks, scale = 3, page, stock) {
  const width = Math.round(pageWidth * scale),
    height = Math.round(pageHeight * scale)
  if (c.width !== width) c.width = width
  if (c.height !== height) c.height = height
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g) throw Error('canvas')
  g.save()
  try {
    g.setTransform(width / pageWidth, 0, 0, height / pageHeight, 0, 0)
    g.imageSmoothingQuality = 'high'
    g.lineCap = g.lineJoin = 'round'
    g.fillStyle = snow
    g.fillRect(0, 0, pageWidth, pageHeight)
    const d = tools(g)
    const plan = posterPlan(style, card.width / card.height, page)
    const palette = posterStock(style, stock)
    if (plan.bottom) dateHead(g, d, plan, style, t, page, stock, palette)
    else {
      if (style === 'sky') flight(d, t)
      if (style === 'seasons') album(g, d, t)
      if (style === 'train') train(g, d, t)
      if (style === 'orbit') space(g, d, t)
      if (style === 'garden') garden(g, d, t)
      if (style === 'outline') outlines(g, d, t)
    }
    mount(g, d, card, plan.card, style)
    if (page && page.mode !== 'month') dateGrid(g, d, plan, style, t, page, marks, palette)
    else for (const cell of plan.cells) stampCell(g, d, style, t, cell, marks?.[cell.m], palette)
    if (style === 'outline') greyCard(g, plan.card)
  } finally {
    g.restore()
  }
  return c
}

// A blank G05 card can be handed to a class without a device. Do not place
// these lines over any artwork, altered layout, photo, name or filled field.
export function writingLines(card, t) {
  const g = card.getContext('2d')
  g.save()
  g.strokeStyle = '#728188'
  g.lineWidth = 2.4
  g.setLineDash([9, 10])
  g.beginPath()
  g.roundRect(68, 174, 944, 382, 18)
  g.stroke()
  g.setLineDash([])
  const label = (txt, x, y, max) => {
    fitText(g, txt, max, 39, 740)
    g.fillStyle = '#3d515f'
    g.textBaseline = 'middle'
    g.fillText(txt, x, y, max)
  }
  label(t.posterDraw, 455, 102, 535)
  label(t.current, 76, 751, 750)
  label(t.firstLabel, 76, 1025, 750)
  for (const y of [847, 946, 1124]) {
    g.beginPath()
    g.moveTo(76, y)
    g.lineTo(1004, y)
    g.stroke()
  }
  g.restore()
}
