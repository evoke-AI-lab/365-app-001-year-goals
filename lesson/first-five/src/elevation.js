// X increases east; Y increases north. The first DTM cell is centred at
// (800000, 848000), not at the lower-left corner of the ArcInfo file.
import { inflateSync } from 'fflate'
export const WEST = 800000,
  EAST = 863750,
  NORTH = 848000,
  SOUTH = 800000,
  STEP = 15
export const COLS = (EAST - WEST) / STEP + 1,
  ROWS = (NORTH - SOUTH) / STEP + 1,
  NODATA = -9999
export const credit =
  '原始高程及地名資料源自香港特別行政區政府地政總署，經 DATA.GOV.HK 及空間數據共享平台提供。相關知識產權屬政府及有關機構。'
export const caution = '15 米抽樣 · 香港主水平基準 · 僅供讀圖練習，請勿用作導航。'
export const clip = (v, a, b) => (v < a ? a : v > b ? b : v)
export function unpack(data) {
  const raw = inflateSync(data),
    v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength)
  const h = new Int16Array(COLS * ROWS)
  let p = 0
  for (let i = 0; i < h.length; i++) {
    let d = v.getInt8(p++)
    if (d === -128) {
      d = v.getInt16(p, true)
      p += 2
    }
    h[i] =
      d +
      (i % COLS ? h[i - 1] : 0) +
      (i >= COLS ? h[i - COLS] : 0) -
      (i >= COLS && i % COLS ? h[i - COLS - 1] : 0)
  }
  if (p !== raw.length) throw Error('Unexpected DTM length')
  return h
}
export function surface(heights) {
  function at(e, n) {
    if (e < WEST - 1e-5 || e > EAST + 1e-5 || n < SOUTH - 1e-5 || n > NORTH + 1e-5) return NaN
    const col = clip((e - WEST) / STEP, 0, COLS - 1),
      row = clip((NORTH - n) / STEP, 0, ROWS - 1)
    const x = Math.min(col | 0, COLS - 2),
      y = Math.min(row | 0, ROWS - 2),
      i = y * COLS + x
    const a = heights[i],
      b = heights[i + 1],
      c = heights[i + COLS],
      d = heights[i + COLS + 1]
    if (a === NODATA || b === NODATA || c === NODATA || d === NODATA) return NaN
    const f = col - x,
      g = row - y
    return (a + (b - a) * f) * (1 - g) + (c + (d - c) * f) * g
  }
  return at
}
export function decodePlaces(data) {
  const records = JSON.parse(new TextDecoder().decode(inflateSync(data)))
  return records.map(([cn, en, x, y, type, district, aliases], i) => ({
    id: i,
    cn,
    en,
    x,
    y,
    type,
    district,
    name: cn || en,
    key: keyFor(cn + ' ' + en + ' ' + aliases),
  }))
}
const keyFor = (s) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’' \-.,]/g, '')
export function findPlaces(list, query) {
  const needle = keyFor(query)
  if (!needle) return []
  const matches = []
  for (const p of list) {
    const n = p.key.indexOf(needle)
    if (n >= 0) matches.push({ p, n: p.cn === query || keyFor(p.en) === needle ? -1 : n })
  }
  return matches.sort((a, b) => a.n - b.n || a.p.name.length - b.p.name.length).map((x) => x.p)
}
export const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
export const between = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
export function profile(at, a, b, aboveA = 1.6, aboveB = 1.6) {
  const length = dist(a, b)
  if (!(length >= 1)) throw Error('剖面線太短')
  const start = at(...a) + aboveA,
    end = at(...b) + aboveB
  if (!Number.isFinite(start + end)) throw Error('所選位置超出地形範圍')
  const z = (t) => at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
  const shot = (t) => start + (end - start) * t
  const residual = (t) => z(t) - shot(t)
  const cross = (t) => ({ t, dist: length * t, z: z(t), line: shot(t), diff: residual(t) })
  // Between consecutive grid crossings the bilinear height restricted to
  // the line is quadratic. Evaluate its stationary point as well as the
  // edges, so a thin ridge cannot disappear between profile samples.
  const boundaries = [0, 1]
  for (const j of [0, 1]) {
    const lo = Math.min(a[j], b[j]),
      hi = Math.max(a[j], b[j])
    for (let x = WEST + (Math.floor((lo - WEST) / STEP) + 1) * STEP; x < hi; x += STEP) {
      boundaries.push((x - a[j]) / (b[j] - a[j]))
    }
  }
  boundaries.sort((x, y) => x - y)
  const ts = [0]
  let last = 0
  for (const t of boundaries.slice(1)) {
    if (t - last < 1e-10) continue
    const f = residual(last),
      g = residual((last + t) / 2),
      h = residual(t)
    const A = 2 * (h + f - 2 * g),
      B = h - f - A
    if (Math.abs(A) > 1e-9) {
      const vertex = -B / (2 * A)
      if (vertex > 0 && vertex < 1) ts.push(last + vertex * (t - last))
      const high = -(B + (end - start) * (t - last)) / (2 * A)
      if (high > 0 && high < 1 && Math.abs(high - vertex) > 1e-9) ts.push(last + high * (t - last))
    }
    ts.push(t)
    last = t
  }
  ts.sort((x, y) => x - y)
  let first = null,
    worst = cross(0),
    peak = cross(0),
    lowest = peak,
    previous = worst
  for (const t of ts) {
    const r = cross(t)
    if (!Number.isFinite(r.z)) throw Error('地形缺值')
    if (r.z > peak.z) peak = r
    if (r.z < lowest.z) lowest = r
    if (r.diff > worst.diff) worst = r
    if (!first && r.diff > 1e-6) {
      let lo = previous.t,
        hi = t
      for (let s = 0; s < 24; s++) {
        const m = (lo + hi) / 2
        if (residual(m) > 1e-6) hi = m
        else lo = m
      }
      first = cross((hi + lo) / 2)
    }
    previous = r
  }
  const samples = Math.max(256, Math.ceil(length / (STEP / 2)))
  const path = Array.from({ length: samples + 1 }, (_, i) => cross(i / samples))
  function read(t) {
    t = clip(t, 0, 1)
    const [x, y] = between(a, b, t),
      d = Math.min(0.5, STEP / length)
    const l = Math.max(0, t - d),
      r = Math.min(1, t + d)
    const slope = (Math.atan2(z(r) - z(l), (r - l) * length) * 180) / Math.PI
    return { ...cross(t), x, y, slope }
  }
  return {
    a,
    b,
    aboveA,
    aboveB,
    first,
    worst,
    peak,
    lowest,
    blocked: !!first,
    start,
    end,
    length,
    path,
    read,
  }
}
export const ASPECT = 1.68
export function windowAt(x, y, width) {
  const w = clip(Math.round(width), 900, EAST - WEST),
    h = w / ASPECT
  return { x: clip(x, WEST + w / 2, EAST - w / 2), y: clip(y, SOUTH + h / 2, NORTH - h / 2), w, h }
}
export const screen = (view, p) => [(p[0] - view.x) / view.w + 0.5, (view.y - p[1]) / view.h + 0.5]
export const world = (view, u, v) => [view.x + (u - 0.5) * view.w, view.y + (0.5 - v) * view.h]
export const inside = (view, p, margin = 0) => screen(view, p).every((t) => t >= margin && t <= 1 - margin)
const finite = (n, l, r) => Number.isFinite(n) && n >= l && n <= r
export function validStudy(s) {
  const validPoint = (p) =>
    Array.isArray(p) && p.length === 2 && finite(p[0], WEST, EAST) && finite(p[1], SOUTH, NORTH)
  return (
    !!s &&
    validPoint(s.a) &&
    validPoint(s.b) &&
    dist(s.a, s.b) >= 75 &&
    finite(s.eyeA, 0.1, 1000) &&
    finite(s.eyeB, 0.1, 1000) &&
    finite(s.width, 900, EAST - WEST) &&
    validPoint(s.center) &&
    typeof s.title === 'string' &&
    s.title.length <= 72 &&
    [10, 20, 50, 100].includes(s.contour) &&
    [1, 1.5, 2, 3].includes(s.lift) &&
    Array.isArray(s.guess) &&
    s.guess.length === 145 &&
    s.guess.every((x) => x === null || finite(x, -100, 2100)) &&
    ['', 'clear', 'blocked'].includes(s.prediction) &&
    typeof s.reveal === 'boolean' &&
    typeof s.relief === 'boolean' &&
    typeof s.labels === 'boolean' &&
    finite(s.bearing, -360, 360) &&
    finite(s.tilt, 25, 77)
  )
}
export function study(title, center, width, a, b, contour = 50) {
  return {
    title,
    center,
    width,
    a,
    b,
    eyeA: 1.6,
    eyeB: 1.6,
    contour,
    lift: 1.5,
    guess: Array(145).fill(null),
    prediction: '',
    reveal: false,
    relief: false,
    labels: true,
    bearing: 0,
    tilt: 61,
  }
}
