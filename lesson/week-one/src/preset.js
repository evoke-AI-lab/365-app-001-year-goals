// Version-one payloads are bounded numbers only. There is one check digit
// to help people copying an exercise off the board. This is not encryption.
import { initial, families, validFigure, critical } from '../../first-five/src/relations.js'
import { WEST, EAST, SOUTH, NORTH, ASPECT, study, dist, validStudy } from '../../first-five/src/elevation.js'

const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const check = (s) => alphabet[[...s].reduce((a, c) => (a * 13 + alphabet.indexOf(c)) % 32, 5)]
function pack(prefix, ranges, values) {
  let n = 1n
  for (let i = 0; i < ranges.length; i++) {
    const v = values[i]
    if (!Number.isSafeInteger(v) || v < 0 || v >= ranges[i]) return ''
    n = n * BigInt(ranges[i]) + BigInt(v)
  }
  let str = ''
  while (n > 0n) {
    str = alphabet[Number(n % 32n)] + str
    n /= 32n
  }
  str += check(prefix + str)
  return prefix + '-' + str.match(/.{1,4}/g).join('-')
}
function unpack(code, prefix, ranges) {
  if (!code.startsWith(prefix + '-') || code.length > 34) return null
  const t = code.slice(prefix.length + 1).replaceAll('-', '')
  const s = t.slice(0, -1)
  if (!s || s[0] === '0' || ![...s].every((c) => alphabet.includes(c)) || check(prefix + s) !== t.at(-1))
    return null
  let n = 0n
  for (const c of s) n = n * 32n + BigInt(alphabet.indexOf(c))
  const data = []
  for (let j = ranges.length - 1; j >= 0; j--) {
    data.unshift(Number(n % BigInt(ranges[j])))
    n /= BigInt(ranges[j])
  }
  return n === 1n ? data : null
}
const kinds = ['circle', 'graph', 'triangle', 'ray', 'force']
function family(kind) {
  const fields = families[kind].fields
  return { fields, ranges: fields.map((t) => 1 + Math.round((t.max - t.min) * 100) + (t.id === 'i' ? 1 : 0)) }
}
export function diagramCode(f) {
  if (!validFigure(f)) return ''
  const { fields, ranges } = family(f.kind)
  const tag = 'F0' + (kinds.indexOf(f.kind) + 1)
  if (fields.every((t) => f.p[t.id] === t.init)) return tag
  return pack(
    tag,
    ranges,
    fields.map((field, i) => {
      const z = f.p[field.id]
      if (field.id === 'i' && f.p.n1 > f.p.n2 && Math.abs(z - critical(f.p)) < 1e-9) return ranges[i] - 1
      return Math.round((z - field.min) * 100)
    }),
  )
}
export function diagramFrom(raw) {
  const code = String(raw).toUpperCase().replace(/^#/, '')
  const m = /^F0([1-5])(?:-|$)/.exec(code)
  if (!m) return null
  const q = initial(kinds[+m[1] - 1])
  if (code.length === 3) return q
  const { fields, ranges } = family(q.kind)
  const a = unpack(code, code.slice(0, 3), ranges)
  if (!a) return null
  for (const [i, t] of fields.entries()) {
    q.p[t.id] = t.id === 'i' && a[i] === ranges[i] - 1 ? critical(q.p) : (a[i] + Math.round(100 * t.min)) / 100
  }
  return validFigure(q) ? q : null
}
const contours = [10, 20, 50, 100]
const limits = [EAST - WEST + 1, NORTH - SOUTH + 1, EAST - WEST + 1, NORTH - SOUTH + 1, 10000, 10000, 4]
export function mappedCode(s) {
  if (!validStudy(s)) return ''
  return pack('R', limits, [
    Math.round(s.a[0] - WEST),
    Math.round(s.a[1] - SOUTH),
    Math.round(s.b[0] - WEST),
    Math.round(s.b[1] - SOUTH),
    Math.round(s.eyeA * 10) - 1,
    Math.round(s.eyeB * 10) - 1,
    contours.indexOf(s.contour),
  ])
}
export function mappedFrom(raw) {
  const nums = unpack(String(raw).replace(/^#/, '').toUpperCase(), 'R', limits)
  if (!nums) return null
  const [x, y, i, j, h, k, z] = nums,
    a = [x + WEST, y + SOUTH],
    b = [i + WEST, j + SOUTH]
  if (dist(a, b) < 75) return null
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const width = Math.min(
    EAST - WEST,
    Math.ceil(Math.max(Math.abs(i - x) * 1.34, Math.abs(j - y) * ASPECT * 1.34, 900)),
  )
  const q = study('自訂地形題', mid, width, a, b, contours[z])
  q.eyeA = (h + 1) / 10
  q.eyeB = (k + 1) / 10
  return validStudy(q) ? q : null
}
