import qrcode from 'qrcode-generator'

// Only advertise a link to this static page. A file path, loopback URL,
// signed query or previous fragment must never be pasted onto a projector.
export function lessonLink(href, code) {
  const u = new URL(href)
  const host = u.hostname.toLowerCase().replace(/\.$/, '')
  if (
    !['https:', 'http:'].includes(u.protocol) ||
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    /^(?:127|0)\./.test(host) ||
    ['[::1]', '[::]'].includes(host) ||
    u.search ||
    u.username ||
    u.password ||
    !/^[MAB][0-9A-Z-]{3,17}$/.test(code)
  )
    return ''
  u.hash = code
  return u.href.length <= 360 ? u.href : ''
}

// The URL serializer has already escaped non-ASCII bytes. Keep four blank
// modules on each side so that the code survives a classroom projection.
export function matrix(link) {
  const qr = qrcode(0, 'M')
  qr.addData(link, 'Byte')
  qr.make()
  const n = qr.getModuleCount()
  return {
    count: n + 8,
    dark: (x, y) => x >= 4 && y >= 4 && x < n + 4 && y < n + 4 && qr.isDark(y - 4, x - 4),
  }
}
