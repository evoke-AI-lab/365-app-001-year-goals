import sky from '../art/play/sky.webp'
import cards from '../art/play/postcards.webp'
import { sticker, readySheets } from './sticker-book.js'
import { papers, ratios } from './intent.js'
import { clamp } from './dom.js'
import { pad, brush, photoOf, cover, fitText, box, wrap, face } from './local-studio.js'
let art = []
const pictures = new Map(),
  graphic = new Map(),
  font = '"Georgia","Times New Roman",serif'
export const painterReady = Promise.all([photoOf(sky), photoOf(cards), readySheets]).then((v) => (art = v))
export const clearArt = () => {
  pictures.clear()
  graphic.clear()
  inkCache = null
}
export async function loadPhotos(state) {
  const desired = new Set(state.layers.map((l) => l.photo).filter(Boolean))
  for (const k of pictures.keys()) if (!desired.has(k)) pictures.delete(k)
  await Promise.all(
    [...desired].filter((url) => !pictures.has(url)).map(async (url) => pictures.set(url, await photoOf(url))),
  )
}
export const H = (s) => ratios[s.ratio][2]
export const seam = (h) => (h === 1080 ? 447 : h === 1350 ? 590 : 890)
function backdrop(g, i, x, y, w, h) {
  if (i === 4) {
    g.fillStyle = '#fffdf8'
    g.fillRect(x, y, w, h)
    return
  }
  if (!art.length) return
  const rect = i ? [4, 512 * (i - 1) + 6, 1016, 501] : null
  cover(g, i ? art[1] : art[0], x, y, w, h, rect, [0.5, 0.55, 0.61, 0.55][i], 0.5)
}
export function wallpaper(i) {
  const c = pad(280, 170),
    g = brush(c)
  backdrop(g, i, 0, 0, 280, 170)
  if (i === 4) {
    g.fillStyle = '#d7d1bd'
    for (let j = 15; j < 280; j += 20) for (let k = 15; k < 170; k += 20) g.fillRect(j, k, 3, 3)
  }
  return c.toDataURL('image/jpeg', 0.82)
}
const bgCache = { id: '', surface: null }
function background(s, g, h) {
  const key = s.theme + '-' + h
  if (bgCache.id === key && bgCache.surface && art.length) {
    g.drawImage(bgCache.surface, 0, 0)
    return
  }
  const a = pad(1080, h),
    ctx = brush(a),
    t = seam(h),
    color = papers[s.theme][3]
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 1080, h)
  if (s.theme !== 4) {
    backdrop(ctx, s.theme, 0, 0, 1080, t + 26)
    const vignette = ctx.createRadialGradient(146, 107, 0, 146, 107, 530)
    vignette.addColorStop(0, s.theme === 0 ? '#00082620' : '#00172698')
    vignette.addColorStop(1, '#00132c00')
    ctx.fillStyle = vignette
    ctx.fillRect(0, 0, 1080, t + 15)
    ctx.beginPath()
    let seed = 60703
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    ctx.moveTo(0, t)
    for (let x = 0; x <= 1090; x += 2)
      ctx.lineTo(x, t + Math.sin(x / 44) * 4 + Math.sin(x / 108) * 7 + Math.sin(x / 12) * 1.6 + random() * 5)
    ctx.lineTo(1080, h)
    ctx.lineTo(0, h)
    ctx.closePath()
    ctx.save()
    ctx.shadowColor = '#2e130452'
    ctx.shadowBlur = 10
    ctx.shadowOffsetY = -6
    ctx.fillStyle = color
    ctx.fill()
    ctx.restore()
  }
  ctx.save()
  ctx.fillStyle = '#77591910'
  let v = 123567
  for (let j = 0; j < 29000; j++) {
    v = (v * 16807) % 2147483647
    const x = (v / 2147483647) * 1080
    v = (v * 16807) % 2147483647
    const y = (v / 2147483647) * h
    if (y > t || s.theme === 4) ctx.fillRect(x, y, 1.4, 0.96)
  }
  ctx.restore()
  g.drawImage(a, 0, 0)
  if (art.length) {
    bgCache.id = key
    bgCache.surface = a
  }
}
function title(s, g, h) {
  const [_, fg, accent] = papers[s.theme],
    t = seam(h),
    padL = 76,
    extra = h === 1920,
    small = h === 1080,
    gap = h - t,
    yy = extra ? 139 : small ? 71 : 89
  g.save()
  if (s.year.trim()) {
    g.save()
    g.translate(62, yy)
    g.rotate(-0.067)
    g.fillStyle = s.theme === 4 ? fg : '#fff6dc'
    g.textBaseline = 'middle'
    g.textAlign = 'left'
    const px = fitText(g, s.year.trim(), 351, extra ? 135 : small ? 93 : 113, 'italic 700', font)
    const width = g.measureText(s.year.trim()).width
    g.shadowColor = s.theme === 4 ? 'transparent' : '#04152b55'
    g.shadowBlur = 7
    g.shadowOffsetY = 2
    g.fillText(s.year.trim(), 0, 4)
    g.strokeStyle = s.theme === 4 ? accent : '#ffce61'
    g.lineWidth = 6
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(1, px * 0.57)
    g.quadraticCurveTo(width * 0.43, px * 0.43, width, px * 0.57)
    g.stroke()
    g.restore()
  }
  const content = t + gap * 0.095
  g.fillStyle = accent
  g.textAlign = 'left'
  g.textBaseline = 'middle'
  if (s.tag.trim()) {
    // Envelope mark
    const v = extra ? 25 : 20
    g.lineWidth = 3.6
    g.lineJoin = 'round'
    box(g, padL, content - v * 0.74, 2.12 * v, 1.48 * v, 5, null, accent, 3.6)
    g.beginPath()
    g.moveTo(padL + 2, content - v * 0.6)
    g.lineTo(padL + v * 1.06, content + v * 0.08)
    g.lineTo(padL + v * 2.12 - 2, content - v * 0.6)
    g.stroke()
    fitText(g, s.tag.trim(), 654, extra ? 42 : 34, 750)
    g.fillText(s.tag.trim(), padL + v * 2.12 + 19, content + 2, 654)
  }
  const gt = s.goal.trim(),
    st = s.step.trim()
  if (gt) {
    const top = t + (s.tag.trim() ? 0.173 : 0.088) * gap,
      maxH = (st ? 0.51 : 0.739) * gap + (t - top)
    g.fillStyle = fg
    const size = extra ? 106 : small ? 79 : 90
    // A hand-drawn highlight follows the measured number, even after editing.
    const prev = pad(1),
      dummy = brush(prev)
    const q = wrap(dummy, gt, padL, top, 930, maxH, size, 820, face, 1.21)
    const j = q.lines.findIndex((l) => /\d+/.test(l))
    if (j >= 0) {
      g.font = dummy.font
      const m = q.lines[j].match(/\d+/)
      const x = padL + g.measureText(q.lines[j].slice(0, m.index)).width - 5,
        y = top + q.px * (1.21 * j + 1.015),
        w = g.measureText(m[0]).width + 7
      g.beginPath()
      g.lineWidth = q.px * 0.212
      g.strokeStyle = '#ffcc48bd'
      g.lineCap = 'round'
      g.moveTo(x, y)
      g.quadraticCurveTo(x + w * 0.54, y - q.px * 0.079, x + w, y - q.px * 0.025)
      g.stroke()
    }
    wrap(g, gt, padL, top, 930, maxH, size, 820, face, 1.21)
  }
  if (st) {
    const top = t + gap * 0.557
    g.fillStyle = accent
    g.font = '750 ' + (extra ? 36 : 31) + 'px ' + face
    g.fillText('第一步', padL, top + 27)
    g.lineWidth = 2.6
    g.strokeStyle = accent
    const x = extra ? 202 : 186
    g.beginPath()
    g.moveTo(x, top + 27)
    g.lineTo(x + 36, top + 27)
    g.moveTo(x + 23, top + 15)
    g.lineTo(x + 36, top + 27)
    g.lineTo(x + 23, top + 39)
    g.stroke()
    g.fillStyle = fg
    const max = 995 - x - 62,
      pt = extra ? 47 : small ? 38 : 42
    const single = fitText(g, st, max - 12, pt, 570)
    const preferred = single >= Math.round(pt * 0.77) ? single : pt
    let line = st
    if (preferred > single) {
      const comma = st.search(/[，、。！？]/)
      if (comma > 0 && comma > st.length * 0.26 && comma < st.length * 0.74)
        line = st.slice(0, comma + 1) + '\n' + st.slice(comma + 1).trim()
    }
    wrap(g, line, x + 59, top + 1, max, gap * 0.216, preferred, 570, face, 1.3)
  }
  const bottom = t + gap * 0.815
  g.strokeStyle = fg + '48'
  g.lineWidth = 2
  g.setLineDash([8, 8])
  g.beginPath()
  g.moveTo(padL, bottom)
  g.lineTo(1004, bottom)
  g.stroke()
  g.setLineDash([])
  const foot = t + gap * 0.905
  g.save()
  g.translate(103, foot)
  g.rotate(-Math.PI / 4)
  for (let i = 0; i < 4; i++)
    box(g, -25 + (i % 2) * 29, -25 + Math.floor(i / 2) * 29, 21, 21, 4, i === 0 || i === 3 ? fg : accent)
  g.restore()
  g.fillStyle = fg
  g.font = '800 35px ' + face
  g.textAlign = 'left'
  g.textBaseline = 'middle'
  g.fillText('DD365', 152, foot + 2)
  if (s.name.trim()) {
    g.save()
    g.translate(994, foot)
    g.rotate(-0.04)
    fitText(
      g,
      s.name.trim(),
      617,
      extra ? 81 : small ? 61 : 71,
      700,
      '"Bradley Hand","Kaiti TC","STKaiti","Segoe Print",' + face,
    )
    g.textAlign = 'right'
    g.fillText(s.name.trim(), 0, 0, 615)
    g.restore()
  }
  g.restore()
}
function labelSheet(l) {
  const k = l.label + l.color
  if (graphic.has(k)) return graphic.get(k)
  const c = pad(900, 238),
    g = brush(c)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  fitText(g, l.label, 823, 178, 850, '"Chalkboard SE",' + face)
  g.strokeStyle = '#fffefa'
  g.lineWidth = 24
  g.strokeText(l.label, 450, 124, 827)
  g.fillStyle = l.color
  g.fillText(l.label, 450, 124, 827)
  if (graphic.size > 25) graphic.clear()
  graphic.set(k, c)
  return c
}
export function layerSize(l) {
  if (l.kind === 'label') {
    const g = brush(labelSheet(l)),
      ratio = Math.min(1, (g.measureText(l.label).width + 42) / 900)
    return [l.w, (l.w * 238) / (900 * ratio)]
  }
  if (l.kind === 'photo') {
    const img = pictures.get(l.photo),
      k = img ? img.naturalHeight / img.naturalWidth : 1
    return [l.w, l.w * clamp(k, 0.54, 1.72) + 0.096 * l.w]
  }
  return [l.w, l.w]
}
const toRad = (deg) => (deg * Math.PI) / 180
export function toLayer(l, [x, y], h) {
  const a = -toRad(l.r),
    dx = x - l.x,
    dy = y - h * l.y
  return [Math.cos(a) * dx - Math.sin(a) * dy, Math.sin(a) * dx + Math.cos(a) * dy]
}
export function toCard(l, [x, y], h) {
  const a = toRad(l.r)
  return [l.x + Math.cos(a) * x - Math.sin(a) * y, h * l.y + Math.sin(a) * x + Math.cos(a) * y]
}
export function traceBounds(l) {
  let x = Infinity,
    y = Infinity,
    r = -Infinity,
    b = -Infinity
  for (const s of l.strokes) {
    if (s.tool === 'eraser') continue
    const d = s.size * 0.5
    for (const [u, v] of s.points) {
      x = Math.min(x, u - d)
      y = Math.min(y, v - d)
      r = Math.max(r, u + d)
      b = Math.max(b, v + d)
    }
  }
  return x === Infinity ? null : [x, y, r, b]
}
export function frame(l, h) {
  if (!l || l.kind === 'title') return null
  if (l.kind === 'ink') {
    const a = traceBounds(l)
    if (!a) return null
    const [x, y, r, b] = a.map((k) => (k * l.w) / 1080)
    return [...toCard(l, [(x + r) / 2, (y + b) / 2], h), r - x, b - y]
  }
  return [l.x, l.y * h, ...layerSize(l)]
}
export function hit(l, x, y, h, gutter = 10) {
  if (!l.show || l.locked || l.kind === 'title') return false
  const p = frame(l, h)
  if (!p) return false
  const [u, v, w, b] = p,
    [a, c] = toLayer({ ...l, x: u, y: v / h }, [x, y], h)
  if (Math.abs(a) > w / 2 + gutter || Math.abs(c) > b / 2 + gutter) return false
  if (l.kind === 'ink') {
    const [dx, dy] = toLayer(l, [x, y], h).map((o) => (o * 1080) / l.w)
    for (const stroke of l.strokes)
      if (stroke.tool !== 'eraser')
        for (const [i, [px, py]] of stroke.points.entries()) {
          const [X, Y] = stroke.points[i + 1] || [px, py],
            vx = X - px,
            vy = Y - py
          const t = clamp(((dx - px) * vx + (dy - py) * vy) / (vx * vx + vy * vy || 1), 0, 1)
          if (Math.hypot(px + t * vx - dx, py + t * vy - dy) < stroke.size / 2 + (gutter * 1080) / l.w)
            return true
        }
    return false
  }
  return true
}
function photoLayer(g, l, w, h) {
  const img = pictures.get(l.photo)
  if (!img) return
  const border = w * 0.043
  box(g, -w / 2, -h / 2, w, h, 0.034 * w, '#fffdf8')
  g.shadowColor = 'transparent'
  g.save()
  g.beginPath()
  g.rect(-w / 2 + border, -h / 2 + border, w - 2 * border, h - 3.3 * border)
  g.clip()
  const k = Math.min((w - 2 * border) / img.naturalWidth, (h - 3.3 * border) / img.naturalHeight)
  const iw = k * img.naturalWidth,
    ih = k * img.naturalHeight
  g.fillStyle = '#e6e7db'
  g.fillRect(-w / 2, -h / 2, w, h)
  g.drawImage(img, -iw / 2, -0.65 * border - ih / 2, iw, ih)
  g.restore()
}
export function stroke(g, s) {
  const a = s.points
  if (!a.length) return
  g.save()
  if (s.tool === 'eraser') g.globalCompositeOperation = 'destination-out'
  if (s.tool === 'marker') g.globalAlpha = 0.48
  g.lineJoin = g.lineCap = 'round'
  g.lineWidth = s.size
  g.strokeStyle = g.fillStyle = s.color
  if (a.length === 1) {
    g.beginPath()
    g.arc(...a[0], s.size / 2, 0, 2 * Math.PI)
    g.fill()
    g.restore()
    return
  }
  g.beginPath()
  g.moveTo(...a[0])
  for (let i = 1; i < a.length; i++) {
    const [x, y] = a[i - 1],
      [X, Y] = a[i],
      last = i === a.length - 1
    const end = last ? [X, Y] : [(x + X) / 2, (y + Y) / 2]
    g.quadraticCurveTo(x, y, ...end)
    if (s.tool === 'rainbow') {
      g.strokeStyle = 'hsl(' + ((i * 4) % 360) + ' 85% 58%)'
      g.stroke()
      g.beginPath()
      g.moveTo(...end)
    }
  }
  if (s.tool !== 'rainbow') g.stroke()
  g.restore()
}
let inkCache = null
function drawLayer(g, l, h, tmp) {
  if (l.kind === 'ink') {
    if (inkCache?.l !== l || inkCache?.h !== h) {
      const c = tmp || pad(1080, h),
        t = brush(c)
      t.clearRect(0, 0, c.width, c.height)
      t.save()
      t.translate(l.x, l.y * h)
      t.rotate(toRad(l.r))
      t.scale(l.w / 1080, l.w / 1080)
      for (const s of l.strokes) stroke(t, s)
      t.restore()
      inkCache = { l, h, c }
    }
    g.drawImage(inkCache.c, 0, 0)
    return
  }
  g.save()
  g.translate(l.x, h * l.y)
  g.rotate(toRad(l.r))
  g.shadowColor = '#18233349'
  g.shadowOffsetY = 5
  g.shadowBlur = 10
  const [w, b] = layerSize(l)
  if (l.kind === 'sticker') {
    const c = sticker(l.item)
    if (c) g.drawImage(c, -w / 2, -b / 2, w, b)
  } else if (l.kind === 'label') {
    const c = labelSheet(l),
      sw = Math.min(900, brush(c).measureText(l.label).width + 42)
    g.drawImage(c, (900 - sw) / 2, 0, sw, 238, -w / 2, -b / 2, w, b)
  } else if (l.kind === 'photo') photoLayer(g, l, w, b)
  g.restore()
}
export function drawCard(c, s, only = null) {
  const h = H(s)
  if (c.width !== 1080) c.width = 1080
  if (c.height !== h) c.height = h
  const g = brush(c)
  g.save()
  g.imageSmoothingQuality = 'high'
  if (!only) background(s, g, h)
  else g.clearRect(0, 0, 1080, h)
  let tmp
  for (const l of s.layers) {
    if (only ? l.id !== only : !l.show) continue
    if (l.kind === 'title') {
      title(s, g, h)
      continue
    }
    if (l.kind === 'ink') tmp ??= inkCache?.h === h ? inkCache.c : pad(1080, h)
    drawLayer(g, l, h, tmp)
  }
  g.restore()
  return c
}
export function cardThumb(s, w = 240) {
  const c = pad(w, (w * H(s)) / 1080),
    tmp = drawCard(pad(1080, H(s)), s)
  brush(c).drawImage(tmp, 0, 0, c.width, c.height)
  tmp.width = tmp.height = 1
  return c.toDataURL('image/jpeg', 0.92)
}
