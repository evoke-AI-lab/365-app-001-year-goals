import { diagramFrom, mappedFrom } from './preset.js'
import { matrix } from '../../watershed/src/invite.js'
import { week } from './lineup.js'
// QR links refer only to the stock page and a public exercise. Drop the portal flag,
// never copy a query, a file URL, a previous hash, a server credential or a local path.
const keys = {
  goals: /^G0[1-5]$/,
  ridge: /^R0[1-8]$/,
  blocks: /^B(?:0[1-9]|1[0-9]|2[0-4]|[1-5]-[0-5]{1,5}-[0-5]{1,5}-[0-9A-Z]{1,6})$/,
  found: /^L(?:0[1-9]|1[0-2])$/,
  puppet: /^P0[1-3]$/,
  rain: /^[DMAB][0-9A-HJKMNP-TV-Z-]{3,17}$/,
  figures: /^F0[1-5]$/,
}
export function canLink(id, k) {
  if (typeof k !== 'string') return false
  if (id === 'ridge' && k.startsWith('R-')) return !!mappedFrom(k)
  if (id === 'figures' && k.includes('-')) return /^F0[1-5]-/.test(k) && !!diagramFrom(k)
  return typeof k === 'string' && Object.hasOwn(keys, id) && keys[id].test(k)
}
export function classLink(href, id, k) {
  if (!canLink(id, k)) return ''
  try {
    const u = new URL(href)
    const h = u.hostname.toLowerCase().replace(/\.$/, '')
    if (
      !h ||
      !['http:', 'https:'].includes(u.protocol) ||
      u.username ||
      u.password ||
      (u.search && u.search !== '?week=1')
    )
      return ''
    if (
      h === 'localhost' ||
      h.endsWith('.localhost') ||
      /^(?:127|0)\./.test(h) ||
      ['[::1]', '[::]'].includes(h) ||
      h.startsWith('[::ffff:')
    )
      return ''
    if (!u.pathname.endsWith('/' + id + '.html') || !week.some((w) => w.id === id)) return ''
    u.search = ''
    u.hash = k
    return u.href.length <= 360 ? u.href : ''
  } catch {
    return ''
  }
}
export function paintQR(c, href) {
  const m = matrix(href),
    n = m.count,
    unit = Math.max(5, Math.ceil(540 / n))
  c.width = c.height = n * unit
  const g = c.getContext('2d')
  g.fillStyle = 'white'
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = '#051e29'
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) if (m.dark(i, j)) g.fillRect(i * unit, j * unit, unit, unit)
}
