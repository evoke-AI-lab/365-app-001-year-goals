import type { ReactNode } from 'react'
import { getBalance } from '@/lib/ai'
import { getBrandName, getMode, getPortalUrl, getRepoUrl, getSlug, manifest, TEMPLATE_REPO_URL } from '@/lib/config'
import { t } from '@/lib/i18n'
import type { AppUser } from '@/lib/user'

/**
 * The frame around every page. Under the portal: a way back to it, the app name, the AI credit and the user's name.
 * Standalone: the app name only. Links to the portal are plain <a>: it is another site, so <Link> would not work.
 */
export async function Shell({ user, children }: { user: AppUser; children: ReactNode }) {
  const locale = user.locale
  const portalUrl = getMode() === 'portal' ? getPortalUrl() : null
  const balance = portalUrl && manifest.usesAi ? await getBalance(user) : null
  const brand = getBrandName()
  const repoUrl = manifest.repoUrl === TEMPLATE_REPO_URL ? null : getRepoUrl()

  return (
    <div data-dd365-shell={portalUrl ? 'portal' : 'standalone'}>
      {portalUrl && (
        <div data-dd365-bar="" role="banner">
          <a href={portalUrl} aria-label={t(locale, 'back', { brand })}>
            <span aria-hidden="true">←</span> {brand}
          </a>
          <span data-dd365-name="">{manifest.name[locale]}</span>
          {balance && (
            <a data-dd365-credit="" href={portalUrl + '/credit'}>
              {t(locale, 'credit', { percent: String(balance.leftPercent) })}
            </a>
          )}
          <span data-dd365-user="">{user.name}</span>
        </div>
      )}
      {children}
      {repoUrl && (
        <footer data-dd365-source="">
          <a href={repoUrl} target="_blank" rel="noopener noreferrer">
            {t(locale, 'source')}<span className="sr-only">{t(locale, 'newTab')}</span>
          </a>
        </footer>
      )}
    </div>
  )
}

/** Shown instead of a page when there is no user: under the portal without a valid token, or misconfigured. */
export function Notice() {
  const misconfigured = getMode() === 'misconfigured'
  const brand = getBrandName()
  const href = `${getPortalUrl()}/${getSlug()}`
  const title = (key: 'openFrom' | 'notConfigured') =>
    (['zh-HK', 'en'] as const).map((l) => <h1 key={l} lang={l}>{t(l, key, { brand })}</h1>)
  return misconfigured ? (
    <main className="notice">{title('notConfigured')}</main>
  ) : (
    <main className="notice">
      {title('openFrom')}
      {(['zh-HK', 'en'] as const).map((l) => (
        <p key={l} lang={l}><a href={href}>{t(l, 'openLink', { brand })}</a></p>
      ))}
    </main>
  )
}
