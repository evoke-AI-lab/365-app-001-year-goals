import { editor } from './goal-words.js'
// icons: ArrowLeft ArrowRight ArrowUpRight ChevronRight ChevronLeft ChevronDown ChevronUp Library Copy Clipboard ListChecks NotebookPen Pencil X BookOpen Telescope Maximize2 Minimize2 Maximize Minimize Undo2 RotateCcw Play Pause Volume2 Plus Minus FolderOpen Download Upload Save Trash2 Share2 Printer Ellipsis Check CheckCheck CircleCheck CircleHelp CircleAlert Settings2 Info Search SlidersHorizontal Layers3 Move MoveRight ArrowDownUp Star Sparkles Eye EyeOff ScanEye Image MapPin Map Target Clock3 Clock FlipHorizontal2 ChartNoAxesCombined Navigation ArrowLeftRight Plane Mic Radio Gauge Music2 GalleryHorizontalEnd Lightbulb ListFilter AudioLines Grid2X2 MousePointer2 Sparkle Waypoints Compass QrCode FileDown Users GraduationCap Hand PanelTopOpen Send Link Link2 ArrowUp ArrowDown FileText Shrink Expand Ticket BookMarked Bookmark BookmarkCheck Folders MoveUpRight NotebookText Puzzle School Move3D LocateFixed Rewind Video MapPinned Landmark LockKeyhole LockKeyholeOpen ShieldCheck Boxes Tag Eraser Undo Redo Focus LayoutGrid ScanLine Building2 TicketCheck Film Film Camera Route Landmark AlignLeft Grid3X3 CircleDot Circle
export const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => Array.from(r.querySelectorAll(s))
export const icon = (n, size = 19) =>
  !n
    ? ''
    : `<svg aria-hidden="true" class="wicon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${__ICONS__[n]}</svg>`
export const esc = (v) =>
  String(v ?? '').replace(
    /[&<>'"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[c],
  )
export const id = __APP__,
  brand = __BRAND__
export const btn = (act, label, ic = '', cl = '', val = '', attrs = '') =>
  `<button type="button" class="wbutton ${cl}" data-w="${act}" data-v="${esc(val)}" aria-label="${esc(label)}" ${attrs} ${cl.includes('only') ? 'title="' + esc(label) + '"' : ''}>${icon(ic)}<span>${esc(label)}</span></button>`
export const on = (routes, root = document) =>
  root.addEventListener('click', async (e) => {
    const b = e.target.closest?.('[data-w]')
    if (!b || b.disabled || !Object.hasOwn(routes, b.dataset.w)) return
    try {
      await routes[b.dataset.w](b.dataset.v, b, e)
    } catch (err) {
      console.error(err)
      tell(editor().error)
    }
  })
let last = 0
export function tell(label) {
  let n = $('#wAlert')
  if (!n) {
    n = document.createElement('div')
    n.id = 'wAlert'
    n.role = 'status'
    document.body.append(n)
  }
  const dlg = $('dialog[open]:last-of-type')
  if (n.parentElement !== (dlg || document.body)) (dlg || document.body).append(n)
  n.textContent = label
  n.hidden = false
  clearTimeout(last)
  last = setTimeout(() => (n.hidden = true), 3000)
}
export function panel(name, body, cls = '', foot = '', closed) {
  const d = document.createElement('dialog')
  d.setAttribute('aria-label', name)
  d.className = 'wpanel ' + cls
  d.innerHTML = `<div class="whead"><h2>${esc(name)}</h2>${btn('wDismiss', editor().dismiss, 'X', 'only ghost')}</div><div class="wbody">${body}</div>${foot ? '<div class="wfoot">' + foot + '</div>' : ''}`
  document.body.append(d)
  d.addEventListener(
    'close',
    () => {
      d.remove()
      closed?.(d.returnValue)
    },
    { once: true },
  )
  $('[data-w=wDismiss]', d).onclick = () => d.close()
  d.addEventListener('click', (e) => {
    if (e.target !== d) return
    const r = d.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close()
  })
  d.showModal()
  return d
}
export const confirmBox = (title, msg, action) =>
  new Promise((ok) => {
    const d = panel(
      title,
      `<p>${esc(msg)}</p>`,
      'wconfirm',
      btn('no', editor().cancel) + btn('yes', action, '', 'fill'),
      (v) => ok(v === 'yes'),
    )
    on({ yes: () => d.close('yes'), no: () => d.close('no') }, d)
  })
export const dl = (name, body, type = 'application/octet-stream') => {
  const u = URL.createObjectURL(body instanceof Blob ? body : new Blob([body], { type }))
  const a = document.createElement('a')
  a.href = u
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(u), 60000)
}
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
export const mix = (a, b, f) => a + (b - a) * f
export const reduced = () => matchMedia('(prefers-reduced-motion:reduce)').matches
export function goTop() {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
}
export function printPaper(markup) {
  const p = $('#paper')
  p.innerHTML = markup
  document.body.classList.add('wPrinting')
  window.addEventListener(
    'afterprint',
    () => {
      document.body.classList.remove('wPrinting')
      p.innerHTML = ''
    },
    { once: true },
  )
  window.print()
}

// Hidden HTML canvases may wait indefinitely for a browser idle frame when encoding a large PNG.
// A detached encoder with the same pixel dimensions keeps downloads independent of page animation.
export async function pngFile(c) {
  if (typeof OffscreenCanvas === 'function' && OffscreenCanvas.prototype.convertToBlob) {
    try {
      const o = new OffscreenCanvas(c.width, c.height)
      o.getContext('2d').drawImage(c, 0, 0)
      // Some WebKit and Chromium canvas encoders don't settle while the GPU
      // changes layers. Bound the wait and use the exact same pixels synchronously.
      let timer
      const b = await Promise.race([
        o.convertToBlob({ type: 'image/png' }),
        new Promise((resolve) => {
          timer = setTimeout(() => resolve(null), 1200)
        }),
      ]).finally(() => clearTimeout(timer))
      if (b?.size) return b
    } catch {}
  }
  const data = c.toDataURL('image/png').split(',')[1]
  if (!data) throw Error('圖片尺寸太大')
  const bin = atob(data),
    bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type: 'image/png' })
}
