type Area = { l: number; r: number; t: number; b: number; cx: number; cy: number }
type Screen = { x: number; y: number; width: number; height: number; right: number; bottom: number }
type Size = { width: number; height: number }

// The visible viewport can be smaller than the layout viewport after zoom or
// when the on-screen keyboard is up. All coordinates are CSS pixels.
export function placeGuide(v: Screen, focus: Area | null, size: Size, avoid: Area[] = []) {
  const { width, height } = size
  const pad = 8
  const gap = 12
  const left = v.x + pad, right = Math.max(left, v.right - pad - width)
  const top = v.y + pad, bottom = Math.max(top, v.bottom - pad - height)
  const cx = focus?.cx ?? (v.x + v.width / 2), cy = focus?.cy ?? (v.y + v.height / 2)
  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))
  const centreX = clamp(cx - width / 2, left, right), centreY = clamp(cy - height / 2, top, bottom)
  if (!focus) return { x: centreX, y: bottom, side: 'none', overlap: 0 }
  const { l, t, r, b } = focus
  const beside = [[l - gap - width, centreY], [r + gap, centreY]]
  const across = [[centreX, t - gap - height], [centreX, b + gap]]
  if (v.right - r > l - v.x) beside.reverse()
  if (v.bottom - b > t - v.y) across.reverse()
  const choices = v.width >= 780 ? [...beside, ...across] : [...across, ...beside]
  // Dock a wide landscape strip at the edge, leaving the centre for the task.
  if (width > v.width * .76 && height <= 130) {
    const edges = cy > v.y + v.height / 2 ? [top, bottom] : [bottom, top]
    choices.unshift(...edges.map(y => [centreX, y]))
  }
  // An item may have two related targets, for example a part and its outline.
  // Try the edges too, so highlighting one never needlessly hides the other.
  for (const y of [top, bottom]) for (const x of [centreX, left, right]) choices.push([x, y])
  let best = { x: centreX, y: bottom, side: 'none', overlap: Infinity }
  let cost = Infinity
  for (const [a, d] of choices) {
    const x = clamp(a, left, right), y = clamp(d, top, bottom)
    const covered = (box: Area, margin = 0) =>
      Math.max(0, Math.min(x + width, box.r + margin) - Math.max(x, box.l - margin)) *
      Math.max(0, Math.min(y + height, box.b + margin) - Math.max(y, box.t - margin))
    const side = x + width <= l ? 'right' : x >= r ? 'left' : y + height <= t ? 'bottom' : y >= b ? 'top' : 'none'
    const overlap = covered(focus)
    const penalty = overlap * 1000 + covered(focus, 6) + avoid.reduce((n, box) => n + covered(box, 4) * 10, 0)
    if (penalty < cost) {
      best = { x, y, side, overlap }
      cost = penalty
      if (cost === 0) break
    }
  }
  return best
}
