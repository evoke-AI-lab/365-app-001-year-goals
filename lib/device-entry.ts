// Only an independent top-level site may host the 001 personal notebook. A path
// on the portal is not an origin boundary. Never build a URL from request data.
export type DeviceSite = { kind: 'files' } | { kind: 'local' } | { kind: 'link'; url: string }

const loopback = (u: URL) => ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)

export function deviceSite(mode: string, portal: string | null, target?: string): DeviceSite {
  if (mode === 'standalone') return { kind: 'local' }
  if (mode === 'portal' && portal && target?.trim()) {
    try {
      const from = new URL(portal),
        site = new URL(target.trim())
      const dev = loopback(from) && loopback(site)
      if (
        site.origin !== from.origin &&
        (site.protocol === 'https:' || (dev && site.protocol === 'http:')) &&
        (dev || !loopback(site)) &&
        !site.username &&
        !site.password &&
        site.href === site.origin + '/'
      ) {
        return { kind: 'link', url: site.origin }
      }
    } catch {
      /* Invalid configuration must leave shared lessons usable. */
    }
  }
  return { kind: 'files' }
}
