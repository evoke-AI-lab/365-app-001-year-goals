// The date header extends a child's chosen paper around the actual card.
// Calendar slots are independent of art, language, page size and ink.
import { box } from './local-studio.js'
import { layPaper, stock } from './paper-art.js'
import { sticker } from './sticker-book.js'
import { stampInk } from './stamp-ink.js'
import { monthBadge } from './stamp-months.js'
import { weekLabel } from './stamp-year.js'

const white = '#ffffff'
const palettes = {
  sky: ['#ecf7ff', '#143e61', '#12659b'],
  seasons: ['#fff6df', '#472c2a', '#98511f'],
  train: ['#e8f6f2', '#0d4051', '#0f7064'],
  orbit: ['#f0f1ff', '#282959', '#5148a2'],
  garden: ['#fff6dd', '#114d42', '#a2452d'],
  outline: [white, '#151515', '#383838'],
}
export function posterStock(style, sheet) {
  const [bg, ink, accent] = palettes[style] || stock(sheet || { theme: 0 })
  return { bg, ink, accent, edge: style === 'outline' ? '#444' : ink + '66', mono: style === 'outline' }
}
function pasted(g, d, id, x, y, w, angle = 0) {
  const art = sticker(id)
  if (!art) return
  d.at(x, y, 1, angle, () => {
    g.shadowColor = '#15294630'
    const scale = g.canvas.width / 595
    g.shadowOffsetY = 2 * scale
    g.shadowBlur = 3 * scale
    g.drawImage(art, -w / 2, -w / 2, w, w)
  })
}

// Each illustration gets a companion vignette from the card maker's sticker
// collection. Keep photos and hidden layers out of the page decorations.
const companions = [
  [1, 4, 69],
  [0, 2, 3],
  [40, 71, 10],
  [11, 7, 45],
  [39, 45, 15],
  [16, 46, 10],
  [14, 43, 69],
  [20, 22, 23],
  [30, 75, 70],
  [8, 12, 71],
  [37, 36, 27],
]
// Let the illustrated horizon continue across the fold. These colours also
// work when a child has replaced the picture or left the drawing area blank.
const horizons = [
  ['#4562a0', '#ffbe7c'],
  ['#339799', '#ffcf79'],
  ['#2f8eac', '#bde8cf'],
  ['#ab6570', '#ffd39c'],
  ['#4164a7', '#fcba83'],
  ['#28816c', '#ffe093'],
  ['#5747aa', '#b390e8'],
  ['#1c899c', '#86dedc'],
  ['#be3734', '#ffc45d'],
  ['#a3586b', '#ffc074'],
  ['#7a52a3', '#ffbfa9'],
]
function paperScene(g, d, src, x, top, h, p) {
  const [main, left, right] = src.custom ? [6, 9, 69] : companions[src.theme]
  const y = top + h * 0.46,
    size = Math.min(h * 0.76, (553 - x) * 0.88)
  const [sky, light] = horizons[src.custom ? 4 : src.theme]
  const glow = g.createLinearGradient(0, top, 0, top + h)
  glow.addColorStop(0, p.ink)
  glow.addColorStop(0.66, sky)
  glow.addColorStop(1, light)
  g.fillStyle = glow
  g.fillRect(26, top, 543, h + 38)
  for (const [delta, alpha] of [
    [0.83, '60'],
    [0.92, 'b0'],
  ]) {
    const base = top + delta * h
    d.paint('M26 ' + base + 'q62 -28 160 -4t145 3t122 2t116 -6v90H26Z', p.ink + alpha)
  }
  for (let i = 0; i < 69; i++) {
    const xx = 34 + ((i * 203) % 528),
      yy = top + 3 + ((i * i * 61) % (h + 12))
    d.oval(xx, yy, 0.65 + ((i * 11) % 4) * 0.25, i % 4 ? '#ffffff70' : '#ffe99ab0')
  }
  const spread = Math.min(91, (555 - x) * 0.72)
  d.at(x, y, spread / 88, 0, () => {
    d.paint(
      'M-248 5Q-188 -67 -140 -12C-110 22 -116 37 -140 28C-166 6 -81 -22 -55 -8S1 47 48 18S109 -12 170 -46',
      null,
      '#fff5c9',
      1.5,
      [4, 5],
    )
  })
  for (const k of [-1, 1]) {
    d.spark(x + k * spread * 0.62, y - k * size * 0.35, 6.5, '#ffdb77', p.ink)
    d.spark(x + k * spread * 1.09, y - k * size * 0.22, 4, white, p.ink)
  }
  pasted(g, d, left, x - spread, y - size * 0.14, size * 0.54, -0.2)
  pasted(g, d, right, x + spread, y + size * 0.15, size * 0.57, 0.19)
  pasted(g, d, main, x, y, size, src.theme === 0 ? -0.08 : 0.07)
}

function scene(g, d, style, stockInfo, x, top, h, p) {
  const { paint, oval, at, cloud, smile, spark } = d
  const y = top + h * 0.47,
    end = top + h,
    unit = Math.min(h / 133, 1.24)
  if (style === 'card') return paperScene(g, d, stockInfo, x, top, h, p)
  const gradient = g.createLinearGradient(0, top, 0, end)
  const [a, b] = {
    sky: ['#abe0ff', '#eaf8ff'],
    seasons: ['#f6d791', '#fff3d7'],
    train: ['#a2deed', '#ffefd1'],
    orbit: ['#172851', '#45458b'],
    garden: ['#ffd989', '#fff3d1'],
    outline: [white, white],
  }[style]
  gradient.addColorStop(0, a)
  gradient.addColorStop(1, b)
  g.fillStyle = gradient
  g.fillRect(26, top, 543, h + 35)
  if (style === 'sky') {
    cloud(275, y - 29, 0.9)
    cloud(501, y + 27, 0.83)
    cloud(331, y + 24, 0.74)
    oval(526, y - 24, 24, '#ffca55')
    smile(526, y - 24, 1.21)
    paint('M259 ' + y + 'q63 -62 66 -10t77 -6', null, '#4786ab', 1.6, [4, 5])
    pasted(g, d, 5, x, y, 101 * unit, -0.18)
  } else if (style === 'orbit') {
    for (let i = 0; i < 78; i++)
      oval(
        31 + ((i * 29) % 533),
        top + ((i * i * 37) % (h + 14)),
        0.6 + (i % 6) * 0.15,
        i % 4 ? '#eeebfe' : '#ffd683',
      )
    at(505, y - 14, unit, -0.36, () => {
      oval(0, 0, 22, '#ffb55f')
      oval(0, 1, 34, null, '#efe4fb', 3, 6.7)
    })
    spark(x - 64, y - 33, 7)
    spark(x + 33, y + 25, 8)
    pasted(g, d, 14, x, y, 96 * unit, 0.16)
  } else if (style === 'train') {
    cloud(348, y - 24, 0.7)
    oval(516, y - 20, 22, '#ffe49a')
    paint('M26 ' + (y + 4) + 'q80 -68 162 -8t130 1t131 0t120 3v104H26Z', '#71b5a1')
    paint('M26 ' + (y + 29) + 'q70 -43 162 -4t132 1t129 -4t120 5v100H26Z', '#33796b')
    at(x, y + 10, Math.min(1, unit), 0, () => {
      const line = '#0e4053'
      box(g, -175, 25, 370, 8, 1, line)
      for (let i = -165; i < 192; i += 12) box(g, i, 27, 5, 4, 0, '#ecc986')
      for (let i = 0; i < 3; i++) {
        const k = i * 56 - 109
        box(g, k, -6, 54, 24, 4, ['#ffba47', '#75bde3', '#fff7d5'][i], line, 1.7)
        for (let j = 0; j < 3; j++) box(g, k + 6 + j * 15, -1, 11, 10, 1, white, line, 0.95)
        for (const r of [12, 41]) oval(k + r, 19, 5, line)
      }
      box(g, 61, -18, 25, 37, 3, '#ee6851', line)
      box(g, 56, -23, 35, 6, 2, '#3186b4', line)
      box(g, 67, -12, 12, 12, 3, white, line)
      box(g, 86, 0, 31, 18, 4, '#ee6851', line)
      box(g, 97, -12, 11, 13, 1, line)
      box(g, 94, -16, 17, 6, 2, '#ffc057', line)
      for (const r of [71, 91, 108]) {
        oval(r, 19, 6, line)
        oval(r, 19, 3, white)
      }
      for (let i = 0; i < 3; i++) oval(101 - i * 13, -24 - i * 10, 4 + i * 2, white)
    })
  } else if (style === 'outline') {
    for (let i = 0; i < 6; i++)
      spark(
        x + (i % 2 ? 1 : -1) * (50 + Math.floor(i / 2) * 26),
        y - 24 + (i % 3) * 23,
        6 + (i % 3) * 2,
        white,
        p.ink,
      )
    at(x, y, 1.7 * unit, 0, () => {
      paint('M-18 -17 H18 Q18 7 4 9 V15 H13 V20 H-13 V15 H-4 V9 Q-18 7 -18 -17 Z', white, p.ink, 1.4)
      paint('M-18 -12H-27Q-26 2 -15 3 M18 -12H27 Q26 2 15 3', null, p.ink, 1.5)
      spark(0, -5, 6, white, p.ink)
    })
    paint('M26 ' + end + 'H569', null, p.ink, 1.2, [3, 3])
  } else if (style === 'garden') {
    for (const [offset, scale, tone] of [
      [-81, 0.7, '#f88b72'],
      [0, 1.05, '#ac92db'],
      [81, 0.78, '#7ab8eb'],
    ]) {
      at(x + offset, y + (scale < 1 ? 15 : -8), unit * scale, 0, () => {
        paint('M0 0V88 M0 59Q-32 57 -31 38Q-11 35 0 59M0 46Q3 21 26 28Q23 44 0 46Z', '#70bb86', '#154b41', 2)
        for (let i = 0; i < 7; i++) at(0, 0, 1, (i * 2 * Math.PI) / 7, () => oval(0, -23, 13, tone, p.ink, 1.5, 16))
        oval(0, 0, 18, '#ffd451', p.ink, 1.7)
        smile(0, 1, 1.2)
      })
    }
  } else if (style === 'seasons') {
    for (let i = 0; i < 4; i++) {
      const xx = x + 54 * (i - 1.5)
      at(xx, y + Math.abs(i - 1.5) * 6, unit * 0.9, (i - 1.5) * 0.13, () => {
        box(g, -25, -31, 50, 62, 3, white, '#bc7c3d', 1)
        box(g, -11, -35, 22, 9, 0, '#ef9f44')
        monthBadge(g, [3, 7, 9, 11][i], -22, -22, 44)
      })
    }
  }
}

export function dateHead(g, d, plan, style, t, page, paper, p) {
  const mode = page?.mode || 'month',
    monthly = mode === 'month',
    daily = mode === 'day'
  const { card, bottom } = plan,
    top = 26,
    h = bottom - top
  const src = paper || { theme: 0, paperTint: 0, paperStyle: 0 }
  const detailStart = card.x + card.w + 24
  const width = 546 - detailStart,
    x = detailStart + width / 2
  const end = top + Math.round(h * (monthly ? 0.48 : 0.49))
  const infoY = end + (bottom - end) * 0.25,
    nameY = end + (bottom - end) * 0.51
  g.save()
  g.beginPath()
  g.roundRect(26, top, 543, h, 16)
  g.clip()
  g.fillStyle = p.bg
  g.fillRect(26, top, 543, h)
  scene(g, d, style, src, x, top, end - top, p)
  if (style === 'card') {
    g.save()
    g.translate(26, 0)
    const k = 543 / 1080
    g.scale(k, k)
    layPaper(g, src, end / k, bottom / k, true)
    g.restore()
  } else if (!p.mono) {
    const seam = 'M26 ' + end + 'Q165 ' + (end - 13) + ' 294 ' + end + 'T569 ' + end + 'V' + bottom + 'H26Z'
    d.paint(seam, p.bg)
  }
  g.restore()
  box(g, 26, top, 543, h, 16, null, p.edge, 1)
  const label = monthly
    ? t.posterHeads[0]
    : daily
      ? t.months[page.index]
      : page.whole
        ? t.posterCalendar.weeks
        : t.half[page.index]
  const sub = '2027   /   ' + t.modes[mode]
  const marker = Math.min(132, width * 0.72)
  const outline = p.mono
  box(g, x - marker / 2, infoY - 10.5, marker, 21, 10.5, outline ? white : p.ink, p.ink, 0.9)
  d.text(sub, x, infoY, 11.7, marker - 13, outline ? p.ink : white, 790)
  const size = monthly ? 28 : daily ? Math.min(35, (bottom - end) * 0.221) : Math.min(27, (bottom - end) * 0.196)
  d.text(label, x, nameY, size, width - 8, p.ink, 860)
  if (monthly) {
    d.text(t.posterNote, x, bottom - 67, 13.3, width - 12, p.accent, 680)
    d.paint('M' + (detailStart + 8) + ' ' + (bottom - 33) + 'h' + (width - 16), null, p.accent, 0.86, [2, 3])
  } else {
    d.text(t.rhythms[mode], x, end + (bottom - end) * 0.76, 11.2, width - 12, p.accent, 670)
  }
}

function stampTarget(g, d, c, mark, p) {
  const { cx, cy, r, type } = c
  const tight = type === 'compact'
  if (tight) {
    const frame = new Path2D()
    frame.roundRect(cx - r, cy - r, r * 2, r * 2, 6)
    d.paint(frame, white, p.mono ? '#484848' : p.ink + 'a6', 0.8, [2.5, 2.5])
  } else d.oval(cx, cy, r, white, p.mono ? '#494949' : p.ink + 'a3', 0.88, r, 0, [2.5, 2.65])
  if (mark)
    d.at(cx, cy, 1, (((c.m * 29) % 17) - 8) * 0.012, () => {
      const size = 2 * r - 3
      g.drawImage(stampInk(mark, p.mono), -size / 2, -size / 2, size, size)
    })
}
export function dateGrid(g, d, plan, style, t, page, marks, p) {
  const daily = page.mode === 'day'
  const { top, dx, cells, groups } = plan
  if (daily) {
    for (const [i, day] of t.days.entries()) {
      const x = 26 + i * dx,
        w = dx - 4
      const ink = i >= 5 ? p.accent : p.ink
      box(g, x, top - 29, w, 24, 7, p.mono ? white : ink, ink, 0.8)
      d.text(day, x + w / 2, top - 17, 13, w - 8, p.mono ? p.ink : white)
    }
  } else {
    for (const m of groups) {
      const { x, y, w, h, month, labelW } = m
      box(g, x, y, w, h, 9, p.bg, p.edge, 0.85)
      const size = page.whole ? 29 : 43
      const label = t.months[month]
      const centre = x + labelW / 2
      d.text(
        label.length > 4 ? label.slice(0, 3) : label,
        centre,
        y + h / 2 - size * 0.47,
        page.whole ? 11 : 13.6,
        labelW - 3,
        p.ink,
      )
      monthBadge(g, month, centre - size / 2, y + h / 2 - size / 2 + 9, size, p.mono)
    }
    d.text(t.weeklyRule, 297.5, 808, 9.8, 540, p.ink, 570)
  }
  for (const c of cells) {
    const { x, y, w, h, slot } = c
    if (daily) {
      const weekend = slot.column >= 5
      box(g, x, y, w, h, style === 'train' ? 4 : 9, weekend ? p.bg : white, p.edge, 0.86)
      d.text(String(slot.day), x + 10.5, y + 9.5, 12.5, 17, weekend ? p.accent : p.ink, 800)
    } else {
      const range =
        page.whole && slot.start.month === slot.end.month ? slot.start.day + '–' + slot.end.day : weekLabel(slot)
      d.text(range, c.cx, y + 10, page.whole ? 9.6 : 11.7, w - 3, p.ink, 740)
    }
    stampTarget(g, d, c, marks?.[c.m], p)
  }
  // Unused dates stay empty. A small monthly motif is placed only when it
  // fits an entire run outside the first or the last week of the calendar.
  if (daily) {
    const first = cells[0],
      last = cells.at(-1)
    const start = first.slot.column,
      finish = 6 - last.slot.column
    if (!start && !finish) return
    const head = start >= finish
    const item = head ? first : last
    const n = head ? start : finish
    const cx = head ? 26 + (n * dx - 4) / 2 : 569 - (n * dx - 4) / 2
    const cy = item.y + item.h / 2
    const size = Math.min(item.h - 9, 64)
    monthBadge(g, page.index, cx - size / 2, cy - size / 2, size, p.mono)
    if (n > 1)
      for (const sign of [-1, 1]) {
        d.spark(cx + sign * size * 0.82, cy - 7, 6, p.mono ? white : '#ffce65', p.accent)
        if (n > 2) d.spark(cx + sign * size * 1.2, cy + 9, 4, p.mono ? white : '#ffad86', p.accent)
      }
  }
}
