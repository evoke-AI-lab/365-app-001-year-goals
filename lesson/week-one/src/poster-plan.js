// Physical A4 points. The same geometry places print ink and touch targets.
// Weekly marks have one index whether they are printed on one or two sheets.
import { pagesFor, weekList } from './stamp-year.js'

export const posterStyles = ['card', 'sky', 'seasons', 'train', 'orbit', 'garden', 'outline']
export const pageWidth = 595,
  pageHeight = 842
const mid = pageWidth / 2
const fullWeeks = [{ mode: 'week', index: 0, whole: true, cells: weekList }]
export const posterPages = (mode, largeWeeks = false) => (mode === 'week' && !largeWeeks ? fullWeeks : pagesFor(mode))

function fitCard(aspect, top, width, height) {
  const w = Math.min(width, height * aspect),
    h = w / aspect
  return { x: mid - w / 2, y: top + (height - h) / 2, w, h }
}
// Mount the complete face on the left. Longer months get the extra row they
// need without shrinking the spaces below the size of a classroom stamp.
function header(aspect, bottom) {
  const depth = bottom - 26
  const card = fitCard(aspect, 44, 288, depth - 36)
  card.x = 48 + Math.max(0, (217 - card.w) / 2)
  return { card, bottom }
}

function datedPlan(aspect, page) {
  const day = page.mode === 'day'
  const cells = [],
    groups = []
  const left = 26,
    width = pageWidth - 2 * left
  const rows = day ? page.cells.at(-1).row + 1 : 6
  const top = day ? [0, 0, 0, 0, 421, 399, 351][rows] : page.whole ? 340 : 288
  const gap = 4
  const dy = ((day ? 815 : 797) - top + gap) / rows
  const dx = (width + gap) / 7
  if (day) {
    for (const c of page.cells) {
      const x = left + c.column * dx,
        y = top + c.row * dy
      const w = dx - gap,
        h = dy - gap,
        r = rows === 6 ? 31 : 32
      // Reserve the top left corner for the day number, even after stamping.
      cells.push({
        x,
        y,
        w,
        h,
        cx: x + w / 2 + 3,
        cy: y + h - r - (rows === 6 ? 3 : Math.max(3, (h - 2 * r - 12) / 2)),
        r,
        m: c.index,
        slot: c,
        type: 'day',
      })
    }
  } else {
    const columns = page.whole ? 2 : 1
    const block = (width - (columns - 1) * 9) / columns
    for (let i = 0; i < rows * columns; i++) {
      const month = i + page.index * 6
      const line = page.cells.filter((c) => c.month === month)
      const x = left + (i % columns) * (block + 9),
        y = top + Math.floor(i / columns) * dy
      const h = dy - gap,
        labelW = page.whole ? 36 : 55
      const span = (block - labelW - 2) / line.length
      groups.push({ month, x, y, w: block, h, labelW })
      for (const c of line) {
        const a = x + labelW + c.column * span
        cells.push({
          x: a,
          y,
          w: span,
          h,
          cx: a + span / 2,
          cy: y + (h + 13) / 2,
          r: page.whole ? 22 : 31,
          m: c.index,
          slot: c,
          type: page.whole ? 'compact' : 'week',
        })
      }
    }
  }
  return { ...header(aspect, top - (day ? 38 : 10)), top, dx, groups, cells }
}

export function posterPlan(style, aspect, page = pagesFor('month')[0]) {
  if (!posterStyles.includes(style)) throw Error('Unknown poster design')
  if (page.mode !== 'month') return datedPlan(aspect, page)
  const cells = []
  function grid(first, cols, rows, x, y, width, height, gap, radius, type = 'wide') {
    const w = (width - gap * (cols - 1)) / cols,
      h = (height - gap * (rows - 1)) / rows
    for (let j = 0; j < cols * rows; j++) {
      const left = x + (j % cols) * (w + gap),
        top = y + Math.floor(j / cols) * (h + gap)
      const tall = type === 'tall'
      const cx = tall ? left + w / 2 : left + w - radius - (type === 'ticket' ? 12 : 9)
      const cy = tall ? top + h - radius - 10 : top + h / 2
      cells.push({ m: first + j, x: left, y: top, w, h, cx, cy, r: radius, type })
    }
  }
  let card
  switch (style) {
    case 'card':
      grid(0, 4, 3, 26, 474, 543, 341, 8, 32)
      return { ...header(aspect, 461), cells }
    case 'sky':
      card = fitCard(aspect, 88, 380, 374)
      grid(0, 4, 3, 30, 505, 535, 303, 9, 31)
      break
    case 'seasons':
      card = fitCard(aspect, 138, 312, 464)
      for (let k = 0; k < 4; k++) grid(k * 3, 1, 3, k < 2 ? 30 : 471, k % 2 ? 427 : 32, 94, 383, 7, 32, 'tall')
      break
    case 'train':
      card = fitCard(aspect, 193, 310, 352)
      grid(0, 4, 1, 30, 81, 535, 86, 7, 31, 'ticket')
      grid(4, 4, 2, 30, 624, 535, 184, 7, 31, 'ticket')
      break
    case 'orbit':
      card = fitCard(aspect, 93, 327, 401)
      grid(0, 6, 2, 29, 545, 537, 263, 7, 31, 'tall')
      break
    case 'garden':
      card = fitCard(aspect, 88, 312, 360)
      grid(0, 3, 4, 30, 480, 535, 329, 7, 31, 'flower')
      break
    case 'outline':
      card = fitCard(aspect, 215, 318, 447)
      grid(0, 3, 1, 30, 76, 535, 106, 9, 35)
      grid(3, 1, 3, 30, 194, 92, 490, 10, 34, 'tall')
      grid(6, 1, 3, 473, 194, 92, 490, 10, 34, 'tall')
      grid(9, 3, 1, 30, 696, 535, 112, 9, 35)
      break
  }
  return { card, cells }
}
