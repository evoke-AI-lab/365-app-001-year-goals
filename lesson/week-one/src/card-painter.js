import { drawStarling } from '../../room/signature.mjs'
import sky from '../art/play/sky.webp'
import cards from '../art/play/postcards.webp'
import adventures from '../art/play/goal-adventures.webp'
import encore from '../art/play/goal-encore.webp'
import { layPaper, stock } from './paper-art.js'
import { cardPlan, seam, layoutsByName as kind } from './goal-layout.js'
import { layoutBackground, layoutText } from './layout-art.js'
import { words } from './goal-start.js'
import { photoWindow } from './goal-path.js'
import { sticker, readySheets } from './sticker-book.js'
import { ratios } from './intent.js'
import { clamp } from './dom.js'
import { pad, brush, photoOf, cover, fitText, box, wrap, linesOf, face } from './local-studio.js'
let art = []
const pictures = new Map(),
  graphic = new Map(),
  font = '"Georgia","Times New Roman",serif'
export const painterReady = Promise.all([
  photoOf(sky),
  photoOf(cards),
  photoOf(adventures),
  photoOf(encore),
  readySheets,
]).then((v) => (art = v))
export const clearArt = () => {
  imageGeneration++
  pictures.clear()
  graphic.clear()
  inkCache = null
  bgCache.surface = bgCache.photo = null
}
let imageGeneration = 0
export async function loadPhotos(state) {
  const generation = ++imageGeneration
  const desired = new Set([...state.layers.map((l) => l.photo), state.coverImage?.photo].filter(Boolean))
  const fresh = await Promise.all(
    [...desired].filter((url) => !pictures.has(url)).map(async (url) => [url, await photoOf(url)]),
  )
  if (generation !== imageGeneration) return
  for (const k of pictures.keys()) if (!desired.has(k)) pictures.delete(k)
  for (const [key, img] of fresh) pictures.set(key, img)
}
export const photoReady = (s) =>
  (!s.coverImage || pictures.has(s.coverImage.photo)) && s.layers.every((l) => !l.photo || pictures.has(l.photo))
export const keepCover = (photo, image) => pictures.set(photo, image)
export const coverOf = (s) => pictures.get(s.coverImage?.photo)
export const H = (s) => ratios[s.ratio][2]
function tile(i) {
  if (!i) return [art[0], [0, 0, art[0].naturalWidth, art[0].naturalHeight], 0.5]
  if (i < 4) return [art[1], [4, 512 * (i - 1) + 6, 1016, 501], [0, 0.55, 0.61, 0.55][i]]
  const index = i - 5
  return [
    art[2 + Math.floor(index / 3)],
    [3, 512 * (index % 3) + 7, 1018, 497],
    [0.66, 0.57, 0.67, 0.74, 0.72, 0.65][index],
  ]
}
export function backdrop(g, i, x, y, w, h) {
  if (i === 4) {
    g.fillStyle = '#fffdf8'
    g.fillRect(x, y, w, h)
    return
  }
  if (!art.length) return
  const [image, rect, focus] = tile(i)
  cover(g, image, x, y, w, h, rect, focus, 0.5)
}
// A portrait window only shows a fraction of a panoramic illustration. Frame
// the subject (e.g. the panda or the paper plane), then fade into the paper
// ink above and below it. Do not change the crop of a child's uploaded photo.
function framedArt(g, s, w, h) {
  if (!art.length || s.theme === 4) return
  const i = s.theme
  const [img, [x, y, a, b]] = tile(i)
  const focus = [0.65, 0.55, 0.844, 0.626, 0.5, 0.65, 0.61, 0.675, 0.688, 0.682, 0.704][i]
  const column = s.layout === kind.left || s.layout === kind.arch
  const aspect = [0.79, 0.86, 0.41, 0.737, 1, 0.89, 0.94, 0.83, 1.035, 0.99, 0.94][i]
  const height = column ? Math.min(h, w / aspect) : h
  const scale = Math.min(a / w, b / height)
  const sw = w * scale,
    sh = height * scale
  const sx = x + clamp(focus * a - sw * 0.5, 0, a - sw)
  const sy = y + (b - sh) * 0.5
  const top = (h - height) / 2
  if (top < 1) {
    g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h)
    return
  }
  const ink = stock(s)[1]
  g.fillStyle = ink
  g.fillRect(0, 0, w, h)
  g.drawImage(img, sx, sy, sw, sh, 0, top, w, height)
  for (const end of [0, 1]) {
    const start = top + end * height
    const direction = end ? -1 : 1
    const band = Math.min(height * 0.19, top * 1.5)
    const gradient = g.createLinearGradient(0, start, 0, start + direction * band)
    gradient.addColorStop(0, ink)
    gradient.addColorStop(0.48, ink + '6b')
    gradient.addColorStop(1, ink + '00')
    g.fillStyle = gradient
    g.fillRect(0, start - direction, w, direction * (band + 1))
    if (top < 110) continue
    g.save()
    g.fillStyle = '#ffdd8e'
    g.translate(w * (end ? 0.72 : 0.28), end ? h - top * 0.55 : top * 0.55)
    for (let n = -2; n <= 2; n++) {
      g.beginPath()
      if (n) g.arc(n * 31, 0, 4 / Math.abs(n), 0, 2 * Math.PI)
      else {
        g.moveTo(0, -20)
        g.lineTo(9, 0)
        g.lineTo(0, 20)
        g.lineTo(-9, 0)
      }
      g.fill()
    }
    g.restore()
  }
}
export function wallpaper(i) {
  const c = pad(280, 170),
    g = brush(c)
  backdrop(g, i, 0, 0, 280, 170)
  if (i === 4) {
    g.fillStyle = '#d7d1bd'
    for (let j = 15; j < 280; j += 20) for (let k = 15; k < 170; k += 20) g.fillRect(j, k, 3, 3)
  }
  const url = c.toDataURL('image/jpeg', 0.86)
  c.width = c.height = 1
  return url
}
// The same crop is used in the position control, live card, and every export.
export function paintCover(ctx, img, placement, w, h, base, safe = [0, 0, w, h]) {
  const iw = img.naturalWidth,
    ih = img.naturalHeight
  if (placement.fit === 'fill') {
    ctx.drawImage(img, ...photoWindow(iw, ih, w, h, placement), 0, 0, w, h)
    return
  }
  ctx.save()
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  ctx.globalAlpha = 0.19
  cover(ctx, img, 0, 0, w, h)
  ctx.globalAlpha = 1
  const [sx, sy, sw, sh] = safe
  const k = Math.min((sw - 52) / iw, (sh - 65) / ih)
  const dx = sx + (sw - iw * k) / 2,
    dy = sy + (sh - ih * k) / 2 - 8
  ctx.shadowColor = '#17334335'
  ctx.shadowBlur = 16
  ctx.shadowOffsetY = 5
  box(ctx, dx - 11, dy - 11, iw * k + 22, ih * k + 22, 8, '#fffef9')
  ctx.shadowColor = 'transparent'
  ctx.drawImage(img, dx, dy, iw * k, ih * k)
  ctx.restore()
}
const bgCache = { id: '', surface: null, photo: null }
function background(s, g, h) {
  const key = [s.theme, h, s.paperStyle, s.paperTint, s.layout].join('-')
  if (bgCache.id === key && bgCache.photo === s.coverImage && bgCache.surface && art.length) {
    g.drawImage(bgCache.surface, 0, 0)
    return
  }
  const a = pad(1080, h)
  paintBackground(s, brush(a), h, false)
  g.drawImage(a, 0, 0)
  if (art.length && (!s.coverImage || coverOf(s))) {
    if (bgCache.surface) bgCache.surface.width = bgCache.surface.height = 1
    bgCache.id = key
    bgCache.photo = s.coverImage
    bgCache.surface = a
  } else a.width = a.height = 1
}
function paintBackground(s, ctx, h, miniature) {
  const t = seam(h),
    color = stock(s)[0]
  const img = s.coverImage && pictures.get(s.coverImage.photo)
  const illustrated = !!img || s.theme !== 4
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 1080, h)
  if (s.layout) {
    layoutBackground(ctx, s, cardPlan(s), (g, w, height, safe) => {
      if (img) paintCover(g, img, s.coverImage, w, height, color, safe)
      else framedArt(g, s, w, height)
    })
  } else if (illustrated) {
    if (img) paintCover(ctx, img, s.coverImage, 1080, t + 26, color)
    else backdrop(ctx, s.theme, 0, 0, 1080, t + 26)
    const vignette = ctx.createRadialGradient(146, 107, 0, 146, 107, 530)
    vignette.addColorStop(0, img ? '#041736ad' : s.theme === 0 ? '#00082620' : '#00172698')
    vignette.addColorStop(1, '#00132c00')
    ctx.fillStyle = vignette
    ctx.fillRect(0, 0, 1080, t + 15)
  }
  if (!s.layout) layPaper(ctx, s, t, h, illustrated)
  if (miniature) return
  ctx.save()
  ctx.fillStyle = '#77591910'
  let v = 123567
  for (let j = 0; j < 29000; j++) {
    v = (v * 16807) % 2147483647
    const x = (v / 2147483647) * 1080
    v = (v * 16807) % 2147483647
    const y = (v / 2147483647) * h
    if (s.layout || y > t || !illustrated) ctx.fillRect(x, y, 1.4, 0.96)
  }
  ctx.restore()
}
function title(s, g, h) {
  const firstLabel = words().firstLabel
  if (s.layout) return layoutText(g, s, cardPlan(s), cardBrand, firstLabel)
  const [_, fg, accent] = stock(s),
    blank = s.theme === 4 && !s.coverImage,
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
    g.fillStyle = blank ? fg : '#fff6dc'
    g.textBaseline = 'middle'
    g.textAlign = 'left'
    const px = fitText(g, s.year.trim(), 351, extra ? 135 : small ? 93 : 113, 'italic 700', font)
    const width = g.measureText(s.year.trim()).width
    g.shadowColor = blank ? 'transparent' : '#04152b55'
    g.shadowBlur = 7
    g.shadowOffsetY = 2
    g.fillText(s.year.trim(), 0, 4)
    g.strokeStyle = blank ? accent : '#ffce61'
    g.lineWidth = 6
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(1, px * 0.57)
    g.quadraticCurveTo(width * 0.43, px * 0.43, width, px * 0.57)
    g.stroke()
    g.restore()
  }
  const content = t + Math.max(gap * 0.095, s.paperStyle === 2 ? 76 : 0)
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
    // Measure once for both the number highlight and the actual paint pass.
    // Keep manual breaks. Try a smaller title before rebalancing the final line.
    const measure = (px) => wrap(dummy, gt, padL, top, 930, maxH, px, 820, face, 1.21)
    const orphan = (lines) => lines.length > 1 && /^\p{Script=Han}[，。！？]?$/u.test(lines.at(-1))
    let q = measure(size)
    if (!gt.includes('\n') && orphan(q.lines)) {
      const min = Math.ceil(q.px * 0.79)
      for (let px = q.px - 1; px >= min; px--) {
        const next = measure(px)
        if (!orphan(next.lines)) {
          q = next
          break
        }
      }
      if (orphan(q.lines)) {
        dummy.font = '820 ' + q.px + 'px ' + face
        for (const width of [705, 790, 855]) {
          const lines = linesOf(dummy, gt, width)
          if (lines.length === q.lines.length && !orphan(lines)) {
            q.lines = lines
            break
          }
        }
      }
    }
    g.font = dummy.font
    const j = q.lines.findIndex((l) => /\d+/.test(l))
    if (j >= 0) {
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
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    q.lines.forEach((line, i) => g.fillText(line, padL, top + (i + 0.5) * q.px * 1.21, 930))
  }
  if (st) {
    const top = t + gap * 0.557
    g.fillStyle = accent
    g.font = '750 ' + (extra ? 36 : 31) + 'px ' + face
    g.fillText(firstLabel, padL, top + 27)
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
  cardBrand(g, foot, fg, accent)
  if(s.reviewDate){
    g.save()
    g.fillStyle=accent
    g.textAlign='center'
    g.textBaseline='middle'
    g.font='650 31px '+face
    g.fillText(words().reviewStamp+'  '+s.reviewDate.replaceAll('-','.'),519,foot,322)
    g.restore()
  }
  if (s.name.trim()) {
    g.save()
    g.translate(994, foot)
    g.rotate(-0.04)
    fitText(
      g,
      s.name.trim(),
      s.reviewDate?284:617,
      extra ? 81 : small ? 61 : 71,
      700,
      '"Bradley Hand","Kaiti TC","STKaiti","Segoe Print",' + face,
    )
    g.textAlign = 'right'
    g.fillText(s.name.trim(), 0, 0, s.reviewDate?284:615)
    g.restore()
  }
  g.restore()
}
function cardBrand(g, foot, fg, accent) {
  drawStarling(g, 73, foot - 30, 67)
  g.fillStyle = fg
  g.font = '800 35px ' + face
  g.textAlign = 'left'
  g.textBaseline = 'middle'
  g.fillText('DD365', 152, foot + 2)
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
          if (Math.hypot(px + t * vx - dx, py + t * vy - dy) < stroke.size / 2 + (gutter * 1080) / l.w) return true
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
  const scale = Math.hypot(g.getTransform().a, g.getTransform().b)
  g.shadowOffsetY = 5 * scale
  g.shadowBlur = 10 * scale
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
export function drawCard(c, s, only = null, miniWidth = 0) {
  const h = H(s)
  const w = miniWidth || 1080,
    height = Math.round((h * w) / 1080)
  if (c.width !== w) c.width = w
  if (c.height !== height) c.height = height
  const g = brush(c)
  g.save()
  g.imageSmoothingQuality = 'high'
  if (miniWidth) {
    g.scale(w / 1080, height / h)
    paintBackground(s, g, h, true)
  } else if (!only) background(s, g, h)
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
