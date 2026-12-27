// The original postcard and these seven compositions share the same physical
// paper, artwork, editable title layer, Starling signature and photo projection.
import { layPaper, stock } from './paper-art.js'
import { face, fitText, box, linesOf } from './local-studio.js'
import { layoutsByName as kind } from './goal-layout.js'

const serif = '"Georgia","Times New Roman",serif'
const hand = '"Bradley Hand","Kaiti TC","STKaiti","Segoe Print",' + face
const gold = '#ffce61'
const dark = '#061935'
function rule(g, x, y, xx, yy, color, w, dash = []) {
  g.save()
  g.lineCap = 'round'
  g.strokeStyle = color
  g.lineWidth = w
  g.setLineDash(dash)
  g.beginPath()
  g.moveTo(x, y)
  g.lineTo(xx, yy)
  g.stroke()
  g.restore()
}
function oval(g, x, y, r, color, width = 0, dash = []) {
  g.save()
  g.setLineDash(dash)
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  if (width) {
    g.strokeStyle = color
    g.lineWidth = width
    g.stroke()
  } else {
    g.fillStyle = color
    g.fill()
  }
  g.restore()
}
function shadow(g, blur = 25, dy = 14) {
  const scale = g.getTransform().a
  g.shadowColor = '#11223942'
  g.shadowBlur = Math.abs(scale * blur)
  g.shadowOffsetY = Math.abs(scale * dy)
}
function tape(g, x, y, w, a, tint) {
  g.save()
  g.translate(x, y)
  g.rotate(a)
  g.beginPath()
  for (const i of [1, -1]) {
    g.lineTo((i * w) / 2, i * 29)
    for (let j = 0; j < 12; j++) g.lineTo(i * (w / 2 + (j % 2 ? 0 : 5)), i * (26 - j * 5))
  }
  g.closePath()
  g.fillStyle = tint
  g.fill()
  g.clip()
  for (let i = -w / 2; i <= w / 2 + 45; i += 27) rule(g, i, -29, i - 43, 29, '#ffffff52', 10)
  g.restore()
}
function sparkle(g, x, y, r, color) {
  g.save()
  g.translate(x, y)
  g.beginPath()
  g.moveTo(0, -r)
  for (let j = 0; j < 4; j++) {
    g.quadraticCurveTo(0.1 * r, -0.09 * r, r, 0)
    g.rotate(Math.PI / 2)
  }
  g.fillStyle = color
  g.fill()
  g.restore()
}
// The circular and arched masks have an inscribed rectangle for “fit” photos.
// For full bleed styles also leave the main lettering off that rectangle.
export function protectedPhoto(p) {
  const [, , w, h] = p.picture
  switch (p.layout) {
    case kind.arch:
      return [0, w * 0.235, w, h - w * 0.235]
    case kind.medal:
      return [w * 0.145, h * 0.145, w * 0.71, h * 0.71]
    case kind.poster:
      return [w * 0.42, 0, w * 0.42, h * 0.69]
    case kind.note:
      return [w * 0.405, 0, w * 0.427, h * 0.71]
    case kind.reverse:
      return [0, h * 0.053, w, h * 0.704]
    default:
      return [0, 0, w, h]
  }
}
function framedImage(g, s, p, paint) {
  const [x, y, w, h] = p.picture
  const [, ink, accent] = stock(s)
  g.save()
  g.translate(x + w / 2, y + h / 2)
  g.rotate(p.angle)
  g.translate(-w / 2, -h / 2)
  if (p.layout === kind.arch) {
    const frame = (dx, color, line) =>
      box(g, -dx, -dx, w + dx * 2, h + dx * 2, [w / 2 + dx, w / 2 + dx, 22, 22], null, color, line)
    frame(16, accent, 3.7)
    frame(4, '#fffdf6', 10)
    sparkle(g, -25, 92, 35, accent)
    sparkle(g, -37, 34, 14, '#e8a320')
    sparkle(g, 26, 16, 18, ink)
    frame(0, accent, 1.5)
    g.clip()
  } else if (p.layout === kind.medal) {
    const r = w / 2
    for (let j = 0; j < 32; j++) {
      const a = (j * Math.PI) / 16,
        side = Math.cos(a)
      if (Math.abs(side) < 0.42) continue
      const at = (d) => [r + side * (r + d), r + Math.sin(a) * (r + d)]
      if (j % 2) oval(g, ...at(48), 4, accent)
      else rule(g, ...at(41), ...at(66), gold, 7)
    }
    oval(g, r, r, r + 20, '#fffdf4')
    oval(g, r, r, r + 21, accent, 3.4)
    oval(g, r, r, r + 11, accent + 'ca', 2.2, [7, 6])
    oval(g, r, r, r, ink, 1)
    g.beginPath()
    g.arc(r, r, r, 0, 2 * Math.PI)
    g.clip()
  } else if (p.layout === kind.instant) {
    g.save()
    shadow(g)
    box(g, -23, -23, w + 46, h + 88, 6, '#fffefa', '#172d4218', 2)
    g.restore()
    const a = (w - 114) / 2
    rule(g, a - 28, h + 31, a + 136, h + 31, accent + '9a', 4, [4, 13])
    sparkle(g, w - 26, h + 33, 18, accent)
    sparkle(g, w - 61, h + 38, 11, '#edb22d')
  }
  if (s.theme === 4 && !s.coverImage) {
    g.fillStyle = '#fffdf8'
    g.fillRect(0, 0, w, h)
    if (p.layout === kind.note || p.layout === kind.instant) {
      for (let i = 21; i < w; i += 34) for (let j = 19; j < h; j += 34) oval(g, i, j, 1.65, accent + '36')
    }
  } else paint(g, w, h, protectedPhoto(p))
  g.restore()
  if (p.layout === kind.instant) {
    tape(g, x + 126, y - 12, 223, -0.143, '#ffcc67df')
    tape(g, x + w - 96, y + h + 31, 196, -0.22, accent + 'ba')
  }
}
function shadeImage(g, p) {
  const { layout, h, edge } = p
  if (layout === kind.reverse || layout === kind.poster) {
    const reverse = layout === kind.reverse
    const from = reverse ? h * 0.748 : h * 0.257,
      to = reverse ? h : p.picture[3]
    const gradient = g.createLinearGradient(0, from, 0, to)
    gradient.addColorStop(0, dark + '00')
    gradient.addColorStop(reverse ? 0.53 : 0.51, dark + 'cb')
    gradient.addColorStop(1, reverse ? dark + 'f7' : dark)
    g.fillStyle = gradient
    g.fillRect(0, from, 1080, (reverse ? to : edge + 37) - from)
  }
  if (layout === kind.note) {
    const from = h * 0.292,
      to = p.picture[3]
    const gradient = g.createLinearGradient(0, from, 0, to)
    gradient.addColorStop(0, dark + '00')
    gradient.addColorStop(1, dark)
    g.fillStyle = gradient
    g.fillRect(0, from, 1080, h - from)
    // A constellation border around the taped sheet, including the visible foot.
    for (const side of [0, 1]) {
      for (let i = 0; i < 6; i++) {
        const x = 49 + Math.sin(i * 2.3) * 15,
          y = (0.47 + i * 0.088) * h
        sparkle(g, side ? 1080 - x : x, y, i % 3 ? 7 : 15, i % 3 ? '#fff6dbcf' : gold)
      }
    }
    for (let i = -3; i <= 3; i++) {
      if (i === 0) sparkle(g, 540, h * 0.952, 21, gold)
      else oval(g, 540 + i * 43, h * 0.952, i === 1 || i === -1 ? 4 : 2.7, '#fff8dfcf')
    }
  }
  if (layout === kind.poster || layout === kind.note) {
    const gradient = g.createRadialGradient(110, 0.09 * h, 55, 110, 0.09 * h, 488)
    gradient.addColorStop(0, dark + 'cc')
    gradient.addColorStop(1, dark + '00')
    g.fillStyle = gradient
    g.fillRect(0, 0, 1080, h)
  }
}
function fullStock(g, s, h) {
  // Continue the paper colour to all four trimmed edges.
  g.fillStyle = stock(s)[0]
  g.fillRect(0, 0, 1080, h)
  layPaper(g, s, s.paperStyle === 1 ? 26 : s.paperStyle === 2 ? -11 : 16, h, false)
}
function note(g, s, p) {
  const [x, y, w, h] = p.panel,
    k = w / 1080
  const [paper, ink, accent] = stock(s)
  g.save()
  g.translate(x, y)
  g.scale(k, k)
  shadow(g, 32, 14)
  box(g, 0, 3, 1080, h / k - 3, 3, paper)
  g.shadowColor = 'transparent'
  g.save()
  g.beginPath()
  g.rect(0, -80, 1080, h / k + 80)
  g.clip()
  layPaper(g, s, 0, h / k, true)
  g.restore()
  if (!s.paperStyle) {
    rule(g, 36, 0, 36, h / k, accent + '4f', 2)
    for (let yy = 35; yy < h / k; yy += 44) rule(g, 0, yy, 1080, yy, ink + '13', 1.8)
  }
  g.restore()
  tape(g, 540, y, 290, -0.049, '#ffd66be8')
}
export function layoutBackground(g, s, p, paint) {
  const { layout, edge, h } = p
  if ([kind.arch, kind.medal, kind.instant].includes(layout)) fullStock(g, s, h)
  framedImage(g, s, p, paint)
  if (s.theme !== 4 || s.coverImage) shadeImage(g, p)
  g.save()
  if (layout === kind.reverse) {
    g.translate(1080, edge)
    g.rotate(Math.PI)
    layPaper(g, s, 0, edge, true)
  } else if (layout === kind.left) {
    g.translate(edge, h)
    g.rotate(-Math.PI / 2)
    const k = h / 1080
    g.scale(k, 1)
    layPaper(g, s, 0, 1080 - edge, true)
  } else if (layout === kind.poster) {
    layPaper(g, s, edge, h, true)
  } else if (layout === kind.note) note(g, s, p)
  g.restore()
}

// Fit the complete text. Prefer a balanced last line over a one-character tail.
// Never drop a long line of an exported goal or split a manually inserted line.
function paragraph(g, value, area, size, weight, leading, color, centered, highlight = '') {
  const [x, y, w, h] = area
  const text = value.trim().replace(/\n\s*\n+/g, '\n')
  if (!text) return
  const paragraphs = text.split(/\r?\n/)
  const measure = (px) => {
    g.font = weight + ' ' + px + 'px ' + face
    const groups = paragraphs.map((part) => linesOf(g, part, w - 6))
    const lines = groups.flat()
    const width = lines.map((l) => g.measureText(l).width)
    const orphan = groups.some(
      (group) =>
        group.length > 1 &&
        (group.some((line) => /^\p{Script=Han}[，。！？]?$/u.test(line)) ||
          g.measureText(group.at(-1)).width < 0.28 * w),
    )
    return { groups, lines, width, px, orphan, fits: px * leading * lines.length <= h && Math.max(...width) <= w }
  }
  let lo = 2,
    hi = Math.round(size),
    best = measure(2)
  while (lo <= hi) {
    const mid = (lo + hi) >> 1,
      result = measure(mid)
    if (result.fits) {
      best = result
      lo = mid + 1
    } else hi = mid - 1
  }
  if (best.orphan || (!highlight && best.lines.length === 2)) {
    const min = Math.ceil(best.px * (best.orphan ? 0.79 : 0.85))
    for (let px = best.px - 1; px >= min; px--) {
      const test = measure(px)
      if (test.fits && !test.orphan && (best.orphan || test.lines.length < best.lines.length)) {
        best = test
        break
      }
    }
  }
  const { px } = best
  g.font = weight + ' ' + px + 'px ' + face
  const lines = best.groups.flatMap((group, i) => {
    if (group.length === 1) return group
    const part = paragraphs[i]
    // A pause after a comma reads better than a break inside a word.
    if (group.length === 2) {
      const split = part.search(/[，。！？、,]/)
      const halves = [part.slice(0, split + 1).trim(), part.slice(split + 1).trim()]
      if (split > 0 && halves.every((v) => g.measureText(v).width <= w && g.measureText(v).width >= w * 0.27))
        return halves
    }
    if (g.measureText(group.at(-1)).width > w * 0.42) return group
    for (const fraction of [0.78, 0.86, 0.92]) {
      const candidate = linesOf(g, part, w * fraction)
      if (
        candidate.length === group.length &&
        candidate.every((v) => g.measureText(v).width <= w) &&
        g.measureText(candidate.at(-1)).width > g.measureText(group.at(-1)).width
      )
        return candidate
    }
    return group
  })
  const width = lines.map((l) => g.measureText(l).width)
  const top = y + (h - px * leading * lines.length) / 2
  g.textAlign = 'left'
  g.fillStyle = color
  g.textBaseline = 'middle'
  for (const [index, line] of lines.entries()) {
    const u = centered ? x + (w - width[index]) / 2 : x
    const v = top + (index + 0.5) * px * leading
    const number = highlight && line.match(/\d+/)
    if (number) {
      const start = u + g.measureText(line.slice(0, number.index)).width
      const length = g.measureText(number[0]).width
      rule(g, start, v + px * 0.411, start + length, v + px * 0.374, highlight, px * 0.173)
      highlight = ''
    }
    g.fillText(line, u, v, w)
  }
}
function yearLabel(g, text, p, ink, accent) {
  if (!text) return
  const [x, y, w, h] = p.year
  const center = p.layout === kind.medal
  const right = p.layout === kind.instant || p.layout === kind.reverse
  const upright = p.layout === kind.arch || p.layout === kind.left
  g.save()
  const size = fitText(g, text, w, Math.min(h * 0.99, 157), upright ? '900' : 'italic 700', upright ? face : serif)
  const actual = g.measureText(text).width
  g.translate(x + (center ? (w - actual) * 0.5 : right ? w - actual : 0), y + h / 2)
  if (!upright) g.rotate(-0.05)
  g.fillStyle = ink
  g.textAlign = 'left'
  g.textBaseline = 'middle'
  g.fillText(text, 0, 0, w)
  if (!center) {
    if (upright) {
      rule(g, 3, size * 0.61, actual * 0.64, size * 0.61, accent, 9)
      oval(g, actual * 0.64 + 24, size * 0.61, 5, gold)
    } else {
      g.lineCap = 'round'
      g.strokeStyle = accent
      g.lineWidth = 5
      g.beginPath()
      g.moveTo(3, size * 0.565)
      g.quadraticCurveTo(actual * 0.46, size * 0.465, actual, size * 0.565)
      g.stroke()
    }
  }
  g.restore()
}
function caption(g, text, p, accent) {
  if (!text) return
  const [x, y, w, h] = p.tag,
    cy = y + h / 2
  g.save()
  g.textBaseline = 'middle'
  g.textAlign = 'left'
  if (p.layout === kind.medal) {
    // A folded prize ribbon across the lower rim of the window.
    const width = Math.max(386, Math.min(w + 80, text.length * 42 + 169)),
      u = 540 - width / 2
    for (const side of [-1, 1]) {
      g.save()
      g.translate(540 + (side * width) / 2, cy)
      g.scale(side, 1)
      g.fillStyle = accent
      g.beginPath()
      g.moveTo(-35, -10)
      g.lineTo(83, -10)
      g.lineTo(57, 19)
      g.lineTo(83, 53)
      g.lineTo(-35, 53)
      g.closePath()
      g.fill()
      g.fillStyle = '#00000050'
      g.fill()
      g.restore()
    }
    box(g, u, cy - 34, width, 68, 8, accent)
    rule(g, u + 10, cy - 27, u + width - 10, cy - 27, '#ffffff8a', 1.6, [5, 7])
    rule(g, u + 10, cy + 27, u + width - 10, cy + 27, '#ffffff8a', 1.6, [5, 7])
    fitText(g, text, width - 48, 34, 780)
    g.textAlign = 'center'
    g.fillStyle = '#ffffff'
    g.fillText(text, 540, cy, width - 48)
  } else {
    const center = p.layout === kind.note
    const size = fitText(g, text, w - 55, Math.min(41, h * 0.74), 740)
    const start = center ? x + (w - g.measureText(text).width - 53) / 2 : x
    sparkle(g, start + 17, cy, Math.min(23, size * 0.62), accent)
    g.fillStyle = accent
    g.fillText(text, start + 51, cy, w - 55)
  }
  g.restore()
}
function firstStep(g, text, p, ink, accent, label) {
  if (!text) return
  const [x, y, w, h] = p.step
  const stacked = w < 590
  const top = stacked ? y + 23 : y + h / 2
  if (stacked) rule(g, x + 135, top, x + w, top, accent + '7a', 2.5, [3, 9])
  const tag = stacked ? 111 : 135
  box(g, x, top - 24, tag, 48, 24, accent)
  g.textBaseline = 'middle'
  g.textAlign = 'center'
  g.fillStyle = '#ffffff'
  fitText(g, label, tag - 22, stacked ? 27 : 30, 780)
  g.fillText(label, x + tag / 2, top, tag - 22)
  const area = stacked ? [x, y + 58, w, Math.min(155, h - 58)] : [x + tag + 23, y, w - tag - 23, h]
  paragraph(g, text, area, stacked ? 39 : Math.min(48, p.h * 0.034), 630, 1.24, ink, false)
}
function signature(g, s, p, ink, brand) {
  const [x, y, w, h] = p.foot
  const cy = y + h / 2,
    compact = w < 590
  const onPhoto = p.layout === kind.reverse && (s.theme !== 4 || s.coverImage)
  if (!onPhoto) rule(g, x, y - 7, x + w, y - 7, ink + '60', 2, [7, 8])
  const scale = compact ? 0.73 : 0.92
  g.save()
  g.translate(x, cy)
  g.scale(scale, scale)
  if (onPhoto) box(g, -13, -38, 233, 76, 36, '#fffdf3f7')
  g.translate(-73, 0)
  brand(g, 0, ink, stock(s)[2])
  g.restore()
  if (!s.name.trim()) return
  g.save()
  g.translate(x + w - 4, cy + 4)
  g.rotate(-0.028)
  const max = w - (compact ? 181 : 247)
  g.fillStyle = onPhoto ? '#fffbef' : ink
  g.textAlign = 'right'
  g.textBaseline = 'middle'
  fitText(g, s.name.trim(), max, Math.min(h * 0.64, compact ? 59 : 79), 700, hand)
  g.fillText(s.name.trim(), 0, 0, max)
  g.restore()
}
export function layoutText(g, s, p, brand, firstLabel) {
  const [, ink, accent] = stock(s)
  const onPhoto = s.theme !== 4 || s.coverImage
  const light = (p.layout === kind.poster || p.layout === kind.note) && onPhoto
  const poster = p.layout === kind.poster && onPhoto
  g.save()
  yearLabel(g, s.year.trim(), p, light ? '#fff9e8' : ink, light ? gold : accent)
  caption(g, s.tag.trim(), p, poster ? gold : accent)
  const size = p.layout === kind.poster ? 134 : p.layout === kind.left || p.layout === kind.arch ? 88 : 106
  paragraph(
    g,
    s.goal,
    p.goal,
    size,
    850,
    1.195,
    poster ? '#fffff7' : ink,
    p.center,
    poster ? '#ffbd3296' : '#ffcf58bb',
  )
  firstStep(g, s.step.trim(), p, ink, accent, firstLabel)
  signature(g, s, p, ink, brand)
  g.restore()
}
