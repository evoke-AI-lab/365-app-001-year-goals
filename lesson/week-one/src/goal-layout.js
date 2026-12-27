import { presets, codes, ratios } from './intent.js'

// Every rectangle is [x, y, width, height] on the 1080-wide card. One plan is used
// for text, taps, sticker anchors, photo adjustment, miniatures and PNG export.
// The numbers are saved in v3 working files. Keep the original layout at zero.
export const layoutsByName = {
  classic: 0,
  reverse: 1,
  left: 2,
  arch: 3,
  poster: 4,
  medal: 5,
  instant: 6,
  note: 7,
}
export const seam = (h) => (h === 1080 ? 447 : h === 1350 ? 590 : 890)

export function cardPlan(s) {
  const h = ratios[s.ratio][2],
    zone = (x, y, w, depth) => [x, y * h, w, depth * h]
  const regular = {
    h,
    layout: s.layout || 0,
    foot: zone(77, 0.881, 926, 0.089),
    year: zone(68, 0.028, 343, 0.094),
    angle: 0,
  }
  switch (regular.layout) {
    case layoutsByName.reverse:
      return {
        ...regular,
        picture: zone(0, 0.452, 1080, 0.548),
        edge: h * 0.474,
        tag: zone(76, 0.055, 580, 0.055),
        year: zone(702, 0.034, 291, 0.095),
        goal: zone(74, 0.129, 932, 0.178),
        step: zone(76, 0.324, 928, 0.097),
        spots: [
          [905, 0.505, 185],
          [170, 0.784, 130],
          [169, 0.492, 155],
        ],
      }
    case layoutsByName.left:
      return {
        ...regular,
        picture: [0, 0, 455, h],
        edge: 426,
        year: zone(506, 0.066, 475, 0.133),
        tag: zone(507, 0.247, 513, 0.05),
        goal: zone(502, 0.32, 513, 0.297),
        step: zone(505, 0.653, 508, 0.178),
        foot: zone(506, 0.869, 504, 0.107),
        spots: [
          [364, 0.15, 181],
          [117, 0.835, 130],
          [124, 0.283, 155],
        ],
      }
    case layoutsByName.arch:
      return {
        ...regular,
        picture: zone(583, 0.083, 414, 0.723),
        year: zone(77, 0.077, 436, 0.114),
        tag: zone(77, 0.243, 448, 0.047),
        goal: zone(75, 0.304, 451, 0.283),
        step: zone(76, 0.624, 444, 0.186),
        spots: [
          [659, 0.771, 162],
          [913, 0.14, 121],
          [890, 0.67, 143],
        ],
      }
    case layoutsByName.poster:
      return {
        ...regular,
        picture: zone(0, 0, 1080, 0.54),
        edge: 0.736 * h,
        year: zone(66, 0.031, 417, 0.117),
        tag: zone(73, 0.385, 782, 0.052),
        goal: zone(67, 0.445, 945, 0.242),
        step: zone(76, 0.78, 928, 0.092),
        foot: zone(76, 0.9, 928, 0.078),
        spots: [
          [153, 0.27, 172],
          [954, 0.098, 115],
          [912, 0.302, 148],
        ],
        free: [
          [0.5, 0.46],
          [0.78, 0.47],
          [0.59, 0.24],
          [0.38, 0.53],
        ],
      }
    case layoutsByName.medal: {
      const size = Math.min(666, h * 0.377)
      return {
        ...regular,
        picture: [(1080 - size) / 2, h * 0.318 - size / 2, size, size],
        year: zone(362, 0.043, 356, 0.073),
        tag: zone(253, 0.49, 574, 0.059),
        goal: zone(73, 0.579, 934, 0.153),
        step: zone(90, 0.748, 900, 0.105),
        center: true,
        spots: [
          [889, 0.439, 166],
          [166, 0.214, 136],
          [153, 0.439, 154],
        ],
      }
    }
    case layoutsByName.instant:
      return {
        ...regular,
        picture: zone(139, 0.353, 802, 0.298),
        angle: -0.044,
        year: zone(714, 0.044, 289, 0.091),
        tag: zone(80, 0.062, 593, 0.052),
        goal: zone(73, 0.14, 934, 0.146),
        step: zone(87, 0.756, 906, 0.097),
        center: true,
        spots: [
          [902, 0.663, 188],
          [152, 0.405, 138],
          [791, 0.353, 141],
        ],
      }
    case layoutsByName.note:
      return {
        ...regular,
        picture: zone(0, 0, 1080, 0.438),
        panel: zone(96, 0.336, 888, 0.565),
        year: zone(71, 0.049, 354, 0.102),
        tag: zone(178, 0.392, 670, 0.049),
        goal: zone(162, 0.453, 756, 0.184),
        step: zone(162, 0.654, 756, 0.111),
        foot: zone(165, 0.782, 750, 0.088),
        center: true,
        spots: [
          [924, 0.343, 180],
          [148, 0.91, 134],
          [868, 0.887, 157],
        ],
        free: [
          [0.5, 0.43],
          [0.8, 0.35],
          [0.19, 0.66],
          [0.62, 0.58],
        ],
      }
    default: {
      const t = seam(h),
        gap = h - t
      return {
        ...regular,
        picture: [0, 0, 1080, t + 26],
        edge: t,
        tag: [76, t + gap * 0.055, 714, gap * 0.083],
        goal: [76, t + gap * 0.145, 928, gap * 0.38],
        step: [76, t + gap * 0.534, 928, gap * 0.25],
        foot: [76, t + gap * 0.839, 928, gap * 0.131],
      }
    }
  }
}

// Leave real student work where the pupil put it. Only untouched preset stickers
// follow a new composition. Relative widths preserve each set's original proportions.
export function presetSpot(s, id) {
  const original = presets[codes.indexOf(s.code)]?.layers[id - 2]
  if (!original) return null
  const [item, x, y, w, r] = original
  const spot = cardPlan(s).spots?.[id - 2]
  if (!spot) return { item, x, y, w, r }
  return { item, x: spot[0], y: spot[1], w: Math.round((spot[2] * w) / [203, 135, 166][id - 2]), r }
}
export function atPreset(s, layer) {
  if (layer.kind !== 'sticker' || layer.locked) return false
  const spot = presetSpot(s, layer.id)
  return !!spot && ['x', 'y', 'w', 'r'].every((key) => spot[key] === layer[key])
}
export function withLayout(s, layout) {
  if (s.layout === layout) return s
  const next = { ...s, layout }
  next.layers = s.layers.map((l) => {
    if (!atPreset(s, l)) return l
    const { x, y, w } = presetSpot(next, l.id)
    return { ...l, x, y, w }
  })
  return next
}
export function fieldAt(s, [x, y]) {
  if (!s.layers.find((l) => l.kind === 'title')?.show) return null
  const p = cardPlan(s)
  for (const key of ['year', 'tag', 'goal', 'step', 'foot']) {
    const [u, v, w, h] = p[key]
    if (x >= u - 24 && x <= u + w + 24 && y >= v - 12 && y <= v + h + 12) {
      if (key === 'foot') return x >= u + (w < 590 ? 158 : 216) ? 'name' : null
      return key
    }
  }
  return null
}
