// Only teacher-selected presets travel in a link. Never copy the open location, arbitrary hashes or a project state.
export const text = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[k]
  )
export function pressUrl(href, base, a, step) {
  if (![0, 1, 2].includes(step) || !['', '/' + a.slug].includes(base) || !/^[a-z0-9-]+$/.test(a.slug)) return ''
  const url = new URL(href)
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    /^(?:127\.|0\.0\.0\.0|\[::1?\]$)|(^|\.)localhost\.?$/i.test(url.hostname)
  )
    return ''
  if (!/^(?:\?view=tuner)?(?:#[A-Za-z0-9-]{1,25})?$/.test(a.start)) return ''
  const path = base || '/'
  const known = new URL(path + a.start, url.origin)
  if (known.origin !== url.origin || known.pathname !== path || !/^#[A-Za-z0-9-]{1,25}$|^$/.test(known.hash))
    return ''
  known.search = a.view === 'tuner' ? '?view=tuner' : ''
  known.searchParams.set('ddstep', String(step + 1))
  return known.href
}
export function readStep(search) {
  const q = new URLSearchParams(search).getAll('ddstep')
  return q.length === 1 && /^[123]$/.test(q[0]) ? Number(q[0]) - 1 : -1
}
export function prepTime(search) {
  const [time, ...rest] = new URLSearchParams(search).getAll('prepare')
  if (rest.length || !['1', '5', '10', '20'].includes(time)) return 0
  return time === '1' ? 10 : Number(time)
}
export function mins(n) {
  if (n === 5) return [1, 3, 1]
  if (n === 10) return [2, 6, 2]
  if (n === 20) return [3, 13, 4]
  throw new Error('Unknown lesson duration')
}
export const card = (a, answers) =>
  JSON.stringify({ format: 'DD365-Response', version: 1, id: a.id, view: a.view, answers })
export const maxCard = 10000
export const maxGroup = 50
export function readCard(a, s) {
  if (typeof s !== 'string' || s.length > maxCard) throw new Error('Invalid size')
  const k = JSON.parse(s)
  if (
    !k ||
    Object.keys(k).sort().join('/') !== 'answers/format/id/version/view' ||
    k.format !== 'DD365-Response' ||
    k.version !== 1 ||
    k.id !== a.id ||
    k.view !== a.view ||
    !Array.isArray(k.answers) ||
    k.answers.length !== 3 ||
    !k.answers.every(
      (x) =>
        typeof x === 'string' &&
        x.length <= 240 &&
        !/[\u0000-\u0008\u000b-\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069]/.test(x)
    ) ||
    !k.answers.some((x) => x.trim())
  )
    throw new Error('Wrong activity or response')
  return k.answers.slice()
}
export function mergeCards(a, previous, incoming) {
  const list = previous.slice(0, maxGroup)
  let skipped = 0
  for (const s of incoming) {
    if (list.length >= maxGroup) {
      skipped++
      continue
    }
    try {
      list.push(readCard(a, s))
    } catch {
      skipped++
    }
  }
  return { list, skipped }
}
export const clockValue = (seconds) =>
  String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
