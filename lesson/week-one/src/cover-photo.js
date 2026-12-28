import { $, $$, btn, clamp, esc, on, panel } from './dom.js'
import { pad, brush, photoOf, mediaCheck } from './local-studio.js'
import { drawCard, H } from './card-painter.js'
import { cardPlan } from './goal-layout.js'
import { photoWindow } from './goal-path.js'

// Re-encode instead of saving the supplied file, its name, EXIF coordinates or embedded thumbnails.
// The result is subject to exactly the same decoder limits as a restored v3 photograph.
export async function coverPhoto(file, t) {
  if (!file.size || file.size > 20 * 1024 * 1024) throw Error(t.tooBig)
  const header = new Uint8Array(await file.slice(0, 16).arrayBuffer())
  const starts = (bytes, at = 0) => bytes.every((b, i) => header[at + i] === b)
  const jpg = starts([255, 216, 255])
  const png = starts([137, 80, 78, 71, 13, 10, 26, 10])
  const webp = starts([82, 73, 70, 70]) && starts([87, 69, 66, 80], 8)
  if (!jpg && !png && !webp) throw Error(t.wrong)
  const url = URL.createObjectURL(file)
  let c
  try {
    const img = await photoOf(url)
    const iw = img.naturalWidth,
      ih = img.naturalHeight
    const k = Math.min(1, 1280 / Math.max(iw, ih))
    c = pad(Math.max(1, Math.round(iw * k)), Math.max(1, Math.round(ih * k)))
    const g = brush(c)
    g.fillStyle = '#fffdf8'
    g.fillRect(0, 0, c.width, c.height)
    g.imageSmoothingQuality = 'high'
    g.drawImage(img, 0, 0, c.width, c.height)
    for (const quality of [0.91, 0.8, 0.68, 0.53]) {
      const photo = c.toDataURL('image/jpeg', quality)
      if (photo.length > 1.65e6) continue
      mediaCheck(photo, 'photo')
      const image = await photoOf(photo)
      return {
        image,
        coverImage: { photo, fit: iw / ih < 1.45 || iw / ih > 2.6 ? 'fit' : 'fill', x: 0.5, y: 0.5, zoom: 1 },
      }
    }
    throw Error(t.failed)
  } catch {
    throw Error(t.failed)
  } finally {
    URL.revokeObjectURL(url)
    if (c) c.width = c.height = 1
  }
}

export function adjustCover(s, img, t, apply) {
  const value = { ...s.coverImage }
  const plan = cardPlan(s)
  const [, , w, h] = plan.picture
  const previewHeight = s.layout ? H(s) : h
  const cos = Math.cos(plan.angle),
    sin = Math.sin(plan.angle),
    iw = img.naturalWidth,
    ih = img.naturalHeight
  const d = panel(
    t.adjust,
    `<canvas class="gCropView" width="1080" height="${previewHeight}" style="--crop-aspect:${1080 / previewHeight}" tabindex="0" aria-label="${esc(t.drag)}"></canvas>
    <div class="gCropTools"><div role="group" aria-label="${esc(t.adjust)}">
      ${btn('gcFit', t.contain, 'Maximize', '', 'fit') + btn('gcFit', t.cover, 'Crop', '', 'fill')}
    </div>${btn('gcReset', t.reset, 'RotateCcw', 'ghost')}</div>
    <label class="gZoom"><span>${t.zoom}</span><input type="range" min="1" max="3" step=".05" value="${value.zoom}"><output></output></label>
    <p class="wminor" data-crop-hint>${t.drag}</p>`,
    'gCrop',
    btn('gcNo', t.cancel, '', 'ghost') + btn('gcApply', t.pick, 'Check', 'fill'),
    () => {
      cancelAnimationFrame(raf)
      buf.width = buf.height = c.width = c.height = 1
    },
  )
  const c = $('canvas', d),
    buf = pad(1080, H(s)),
    slider = $('input', d)
  let raf = 0,
    origin = null
  function draw() {
    raf = 0
    if (!d.open) return
    drawCard(buf, { ...s, coverImage: { ...value } })
    brush(c).drawImage(buf, 0, 0)
  }
  const refresh = () => {
    const full = value.fit === 'fill'
    $$('[data-w=gcFit]', d).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === value.fit)))
    c.classList.toggle('gCanDrag', full)
    $('.gZoom', d).hidden = $('[data-crop-hint]', d).hidden = !full
    $('[data-w=gcReset]', d).disabled = !full
    slider.value = value.zoom
    $('output', d).value = Math.round(value.zoom * 100) + '%'
    if (!raf) raf = requestAnimationFrame(draw)
  }
  slider.oninput = () => {
    value.zoom = Number(slider.value)
    refresh()
  }
  c.onpointerdown = (e) => {
    if (value.fit !== 'fill' || !e.isPrimary || e.button !== 0) return
    const [, , sw, sh] = photoWindow(iw, ih, w, h, value)
    const scale = c.getBoundingClientRect().width / 1080
    origin = {
      id: e.pointerId,
      x: value.x,
      y: value.y,
      px: e.clientX,
      py: e.clientY,
      sx: iw - sw > 0.01 ? sw / (iw - sw) / (w * scale) : 0,
      sy: ih - sh > 0.01 ? sh / (ih - sh) / (h * scale) : 0,
    }
    c.setPointerCapture(e.pointerId)
  }
  c.onpointermove = (e) => {
    if (origin?.id !== e.pointerId) return
    const dx = e.clientX - origin.px,
      dy = e.clientY - origin.py
    value.x = clamp(origin.x - (cos * dx + sin * dy) * origin.sx, 0, 1)
    value.y = clamp(origin.y - (cos * dy - sin * dx) * origin.sy, 0, 1)
    refresh()
  }
  c.onlostpointercapture =
    c.onpointerup =
    c.onpointercancel =
      () => {
        origin = null
      }
  c.onkeydown = (e) => {
    const dir = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]
    if (value.fit !== 'fill' || !dir) return
    e.preventDefault()
    value.x = clamp(value.x + dir[0] * 0.05, 0, 1)
    value.y = clamp(value.y + dir[1] * 0.05, 0, 1)
    refresh()
  }
  on(
    {
      gcFit: (mode) => {
        value.fit = mode
        refresh()
      },
      gcReset: () => {
        Object.assign(value, { x: 0.5, y: 0.5, zoom: 1 })
        refresh()
      },
      gcNo: () => d.close(),
      gcApply: () => {
        d.close()
        apply(value)
      },
    },
    d,
  )
  refresh()
}
