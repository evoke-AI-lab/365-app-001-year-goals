// The prompt reflows independently of the board when a display is rotated.
// Keep one-line annotations attached to their text. Free sketches in space
// still use the full board. Read layout once per stroke, never on pointermove.
export function markWords(layer, points) {
  const question = layer.parentNode.querySelector('.script h2')?.firstChild
  if (!question?.data || points.length < 2) return
  const frame = layer.getBoundingClientRect()
  if (!frame.width || !frame.height) return
  const xs = points.map(([x]) => frame.left + x * frame.width / 1000)
  const ys = points.map(([, y]) => frame.top + y * frame.height / 600)
  const left = Math.min(...xs), right = Math.max(...xs)
  const top = Math.min(...ys), bottom = Math.max(...ys)
  const middle = (top + bottom) / 2
  const range = question.ownerDocument.createRange()
  const hits = []
  let cursor = 0
  for (const character of question.data) {
    const start = cursor
    cursor += character.length
    range.setStart(question, start)
    range.setEnd(question, cursor)
    const r = range.getBoundingClientRect()
    if (!r.height || !r.width || bottom - top > r.height * 1.65) continue
    const overlap = Math.min(right, r.right) - Math.max(left, r.left)
    if (overlap < Math.min(r.width, right - left) * 0.4) continue
    // CJK font boxes can extend into the next row even when the glyphs
    // do not. Compare an underline to the lower edge, not the line centre.
    const underline = bottom - top < r.height * 0.26 && right - left > r.height * 0.37
    const distance = Math.abs(r.top + r.height * (underline ? 0.9 : 0.5) - middle)
    if (distance < 0.76 * r.height) hits.push({ start, end: cursor, distance })
  }
  if (!hits.length) return
  const closest = Math.min(...hits.map(hit => hit.distance))
  const line = hits.filter(hit => hit.distance <= closest + 1)
  const start = line[0].start, end = line.at(-1).end
  range.setStart(question, start)
  range.setEnd(question, end)
  const original = range.getBoundingClientRect()
  if (!original.width || !original.height || right - left > original.width + original.height * 1.5) return
  const relative = xs.map((x, i) => [
    (x - original.left) / original.width,
    (ys[i] - original.top) / original.height,
  ])

  // Rebuild from the authored points, so repeated resizing never adds drift.
  // An underline across a new line break follows both fragments separately.
  return (nextLayer) => {
    const node = nextLayer.parentNode.querySelector('.script h2')?.firstChild
    const box = nextLayer.getBoundingClientRect()
    if (!node?.data || end > node.length || !box.width || !box.height) return [points]
    const selection = node.ownerDocument.createRange()
    selection.setStart(node, start)
    selection.setEnd(node, end)
    const rows = [...selection.getClientRects()].filter(r => r.width && r.height)
    if (!rows.length) return [points]
    return rows.map(r => relative.map(([x, y]) => [
      Math.round(1000 * (r.left - box.left + x * r.width) / box.width),
      Math.round(600 * (r.top - box.top + y * r.height) / box.height),
    ]))
  }
}
