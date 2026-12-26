// A policy only for activities that already provide an alternate renderer with the same engine.
export const modeFor = (id) => ['009', '010', '011', '013', '014'].includes(id)
export function graphicsURL(s, mode) {
  if (!['light', 'full'].includes(mode)) return ''
  const url = new URL(s)
  if (!['file:', 'http:', 'https:'].includes(url.protocol)) return ''
  url.search = '?render=' + mode
  if (!/^#[A-Za-z0-9-]{1,25}$/.test(url.hash)) url.hash = ''
  return url.href
}
