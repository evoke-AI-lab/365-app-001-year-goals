import { drawStarling } from '../../room/signature.mjs'
import { imagePDF } from '../../room/sheet-pdf.mjs'
import { pad, box, fitText, wrap } from './local-studio.js'
import { backdrop } from './card-painter.js'
import { stock } from './paper-art.js'
import { stampInk } from './stamp-ink.js'
import { monthBadge } from './stamp-months.js'
import { pagesFor, pageName, weekLabel } from './stamp-year.js'

// Author in PDF points. One 595 × 842 artwork powers preview, print, PNG and PDF.
// Only public goal text, built-in art and the selected stamps can reach the renderer.
export function forSheet(s, choices) {
  const normal = (v) => v.replace(/\s+/gu, ' ').trim()
  return {
    theme: s.theme,
    paperTint: s.paperTint,
    design: choices.design,
    goal: choices.words ? normal(s.goal) : '',
    step: choices.words ? normal(s.step) : '',
    marks: choices.marks ? s.stamps : null,
  }
}
export const baseName = (p) => 'OpenStarling365-2027-' + p.mode + '-' + String(p.index + 1).padStart(2, '0')
function drawPage(ctx, data, page, t) {
  const g = ctx,
    { mode, index, cells } = page
  const mono = data.design !== 'art'
  const [paper, ink, pop] = mono ? ['#ffffff', '#171717', '#323232'] : stock(data)
  const line = mono ? '#777777' : '#8c9da5',
    dark = mono ? '#111111' : '#22384d',
    muted = mono ? '#313131' : '#455f70'
  const left = 32,
    right = 563,
    width = right - left
  const text = (value, x, y, size, max = width, color = ink, weight = 700, align = 'left') => {
    fitText(g, String(value), max, size, weight)
    g.fillStyle = color
    g.textAlign = align
    g.textBaseline = 'middle'
    g.fillText(value, x, y, max)
  }
  const rule = (x, y, x2, y2, color = line, w = 0.8, dash = []) => {
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x2, y2)
    g.strokeStyle = color
    g.lineWidth = w
    g.setLineDash(dash)
    g.stroke()
    g.setLineDash([])
  }
  const count = cells.filter((c) => data.marks?.[mode][c.index]).length
  const dot = (x, y, r, color) => {
    g.fillStyle = color
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }
  const mark = (c, x, y, r) => {
    const code = data.marks?.[mode][c.index]
    if (code) {
      g.save()
      g.translate(x, y)
      g.rotate((((c.index * 73) % 30) - 15) * 0.012)
      g.drawImage(stampInk(code, mono), -r, -r, r * 2, r * 2)
      g.restore()
    } else {
      g.beginPath()
      g.arc(x, y, r - 1, 0, Math.PI * 2)
      g.setLineDash([1.65, 2.6])
      g.strokeStyle = mono ? '#696969' : '#758d99'
      g.lineWidth = 0.82
      g.stroke()
      g.setLineDash([])
    }
  }
  g.fillStyle = 'white'
  g.fillRect(0, 0, 595, 842)
  // A postcard header. No user photo, hidden layers or names, even with artwork enabled.
  drawStarling(g, left, 23, 58, mono)
  text('001', left + 66, 34, 10, 30, pop, 850)
  rule(left + 102, 34, left + 318, 34, pop, 0.8, [2, 3])
  text(t.book, left, 62, 29, 306, ink, 850)
  const pill = t.modes[mode] + '   ·   ' + pageName(t, page)
  const label = Math.min(165, Math.max(104, [...pill].length * 8.4 + 22))
  box(g, left, 85, label, 24, 12, paper, ink, 0.9)
  text(pill, left + label / 2, 97, 12.8, label - 14, ink, 760, 'center')
  text(t.rhythms[mode], left + label + 9, 97, 10.7, 341 - label, pop, 650)
  if (data.design !== 'plain') {
    g.save()
    g.translate(477, 68)
    g.rotate(0.046)
    box(g, -81, -41, 162, 82, 3, 'white', pop, 1)
    for (let i = -72; i <= 72; i += 8) {
      dot(i, -41, 1.85, 'white')
      dot(i, 41, 1.85, 'white')
    }
    for (let i = -32; i <= 32; i += 8) {
      dot(-81, i, 1.85, 'white')
      dot(81, i, 1.85, 'white')
    }
    if (mono) {
      const first = mode === 'day' ? index : mode === 'week' ? index * 6 : 0
      monthBadge(g, first, -72, -34, 68, true)
      monthBadge(g, (first + 1) % 12, 3, -34, 68, true)
    } else backdrop(g, data.theme === 4 ? 5 : data.theme, -76, -36, 152, 72)
    g.restore()
  } else {
    g.save()
    g.translate(480, 67)
    g.rotate(-0.045)
    box(g, -76, -35, 152, 70, 6, null, ink, 1)
    box(g, -72, -31, 144, 62, 4, null, pop, 0.75)
    text('2 0 2 7', 0, -4, 31, 129, ink, 850, 'center')
    rule(-51, 17, 51, 17, pop, 1, [3, 3])
    g.restore()
  }
  box(g, left, 123, width, 91, 10, '#ffffff', ink, 1)
  rule(left + 12, 168, right - 12, 168, line, 0.8, [2, 3])
  ;[
    [t.current, data.goal, 126],
    [t.firstLabel, data.step, 171],
  ].forEach(([title, value, y]) => {
    text(title, left + 13, y + 19, 12, 68, pop, 800)
    if (value) {
      g.fillStyle = dark
      const size = value.length <= 24 ? 16 : 13
      const one = fitText(g, value, 426, size, 720)
      if (one >= size - 1) text(value, left + 93, y + 19, size, 426, dark, 720)
      else wrap(g, value, left + 93, y + 2, 426, 35, 13, 720, undefined, 1.23)
    } else rule(left + 93, y + 31, right - 13, y + 31, line, 0.7)
  })
  const gap = 4,
    cTop = mode === 'day' ? 258 : 231,
    cBottom = 681
  const rows = mode === 'day' ? cells.at(-1).row + 1 : mode === 'week' ? 6 : 4
  const cols = mode === 'day' ? 7 : mode === 'week' ? 5 : 3
  const rowH = (cBottom - cTop + gap) / rows
  const gutter = mode === 'week' ? 40 : 0
  const colW = (width + gap - gutter) / cols
  if (mode === 'day') {
    t.days.forEach((day, i) => {
      const x = left + colW * i
      box(g, x, 228, colW - gap, 23, 6, mono ? 'white' : i >= 5 ? paper : '#f0f5f7', mono ? line : null, 0.65)
      text(day, x + (colW - gap) / 2, 239.5, 12, 56, i >= 5 ? pop : ink, 750, 'center')
    })
  }
  if (mode === 'week') {
    for (let i = 0; i < 6; i++) {
      const m = index * 6 + i,
        y = cTop + rowH * i
      box(g, left, y, gutter - gap, rowH - gap, 6, paper, ink, 0.7)
      const label = t.months[m]
      text(
        label.length > 4 ? label.slice(0, 3) : label,
        left + (gutter - gap) / 2,
        y + (rowH - gap) / 2,
        11.5,
        30,
        ink,
        800,
        'center',
      )
      if (cells.filter((c) => c.row === i).length < 5) {
        const cx = left + gutter + colW * 4 + (colW - gap) / 2
        rule(cx - 24, y + rowH / 2, cx + 24, y + rowH / 2, line, 0.65, [1, 3])
      }
    }
  }
  for (const c of cells) {
    const x = left + gutter + c.column * colW,
      y = cTop + c.row * rowH,
      w = colW - gap,
      h = rowH - gap
    const label = mode === 'day' ? c.day : mode === 'week' ? weekLabel(c) : t.months[c.month]
    box(g, x, y, w, h, mode === 'month' ? 10 : 6, null, mono ? '#666666' : '#92a4ad', 0.9)
    if (mode === 'month') {
      box(g, x + 7, y + 7, w - 14, 22, 6, paper)
      text(label, x + w / 2, y + 18.5, 14, w - 20, ink, 800, 'center')
      const decorated = data.design !== 'plain'
      const mid = y + 30 + (h - 30) / 2
      if (decorated) monthBadge(g, c.month, x + 10, mid - 29, 58, mono)
      mark(c, x + w * (decorated ? 0.69 : 0.5), mid, Math.min(40, (h - 35) / 2))
    } else if (mode === 'day') {
      text(label, x + 6.5, y + 11, 11.7, 19, c.column >= 5 ? pop : dark, 760)
      mark(c, x + w / 2 + 5, y + h / 2 + 4, Math.min(30, (h - 13) / 2))
    } else {
      text(label, x + w / 2, y + 10, 11.25, w - 8, ink, 760, 'center')
      mark(c, x + w / 2, y + (h + 15) / 2, Math.min(29, (h - 19) / 2))
    }
  }
  if (mode === 'week') text(t.weeklyRule, left, 694, 9.5, width, muted, 510)
  const y = mode === 'week' ? 712 : 704
  text(t.summary, left, y + 6, 14, 112, ink, 800)
  text(t.reflection, left + 102, y + 6, 11, 238, muted, 540)
  text(t.count, 386, y + 6, 11, 65, ink, 700)
  rule(457, y + 14, 491, y + 14, ink, 1.1)
  if (count) text(count, 474, y + 4, 16, 33, pop, 800, 'center')
  text(t.countEnd, 497, y + 6, 11, 66, ink, 720)
  rule(left, y + 40, right, y + 40, line, 0.7, [2, 2])
  rule(left, y + 69, right, y + 69, line, 0.7, [2, 2])
  text('openstarling.com', left, 805, 9, 136, muted, 720)
  text(t.recordFor, 297.5, 805, 10.4, 258, ink, 660, 'center')
  text(index + 1 + '  /  ' + pagesFor(mode).length, right, 805, 10, 48, pop, 760, 'right')
}
export function paintSheet(data, page, t, scale = 3) {
  const c = pad(595 * scale, 842 * scale)
  // Every sheet is read back (preview PNG or PDF JPEG). Use the same resampler
  // even after editing many layers or restoring a file in a fresh browser tab.
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g) throw Error('canvas')
  g.imageSmoothingQuality = 'high'
  g.scale(scale, scale)
  drawPage(g, data, page, t)
  return c
}
export function jpeg(c) {
  const url = c.toDataURL('image/jpeg', 0.945)
  if (!url.startsWith('data:image/jpeg;base64,')) throw Error('jpeg')
  const binary = atob(url.split(',')[1])
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: 'image/jpeg' })
}
export async function stampSheets(data, pages, t, progress) {
  const out = []
  for (const p of pages) {
    if (progress(out.length + 1, pages.length) === false) return
    // Allow the browser to update the count and release the previous backing store on tablets.
    await new Promise((resolve) => setTimeout(resolve, 0))
    const c = paintSheet(data, p, t)
    try {
      out.push(jpeg(c))
    } finally {
      c.width = c.height = 1
    }
  }
  return out
}
export const bookPDF = (images) => imagePDF(images)
export async function printSheets(images) {
  const root = document.querySelector('#paper')
  const urls = images.map((blob) => URL.createObjectURL(blob))
  const clean = () => {
    window.removeEventListener('afterprint', clean)
    document.body.classList.remove('wPrinting', 'gStampPrinting')
    root.replaceChildren()
    for (const url of urls) URL.revokeObjectURL(url)
  }
  try {
    const sheets = urls.map((url) => {
      const img = new Image()
      img.className = 'gPrintedSheet'
      img.src = url
      return img
    })
    root.replaceChildren(...sheets)
    await Promise.all(sheets.map((img) => img.decode()))
    document.body.classList.add('wPrinting', 'gStampPrinting')
    window.addEventListener('afterprint', clean, { once: true })
    window.print()
  } catch (error) {
    clean()
    throw error
  }
}

// 43 pt squares are about 15 mm at 100%, small enough to fit even a six-row month.
// A child can cut one strip at a time. This resource never accepts the private project.
export function stickersPDF(t, mono) {
  const c = pad(1785, 2526)
  const g = c.getContext('2d', { willReadFrequently: true })
  g.scale(3, 3)
  g.imageSmoothingQuality = 'high'
  const ink = mono ? '#111111' : '#193852',
    accent = mono ? '#272727' : '#05675c'
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 595, 842)
  const line = (str, x, y, w, size, color) => {
    g.fillStyle = color
    fitText(g, str, w, size, 700)
    g.fillText(str, x, y, w)
  }
  drawStarling(g, 39, 22, 60, mono)
  line('001     ·     2 0 2 7', 105, 37, 164, 10, accent)
  line(t.cutTitle, 39, 71, 371, 24, ink)
  line(t.cutTip, 39, 94, 516, 11.5, ink)
  monthBadge(g, 2, 473, 18, 66, mono)
  const draw = (top, rows, blank) => {
    const cell = 43,
      left = 39.5
    g.strokeStyle = '#666666'
    g.lineWidth = 0.7
    g.setLineDash([2.5, 2.5])
    g.beginPath()
    for (let k = 0; k <= 12; k++) {
      g.moveTo(left + k * cell, top)
      g.lineTo(left + k * cell, top + cell * rows)
    }
    for (let j = 0; j <= rows; j++) {
      g.moveTo(left, top + j * cell)
      g.lineTo(left + 12 * cell, top + j * cell)
    }
    g.stroke()
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < 12; col++) {
        const x = left + cell * col,
          y = top + cell * row
        if (!blank) {
          g.drawImage(stampInk(1 + ((col + row) % 6), mono), x + 2, y + 2, cell - 4, cell - 4)
        } else {
          g.beginPath()
          g.arc(x + cell / 2, y + cell / 2, 17.6, 0, Math.PI * 2)
          g.stroke()
        }
      }
    g.setLineDash([])
  }
  draw(110, 12, false)
  line(t.cutOwn, 39.5, 654, 516, 13, accent)
  draw(666, 3, true)
  try {
    return imagePDF([jpeg(c)])
  } finally {
    c.width = c.height = 1
  }
}
