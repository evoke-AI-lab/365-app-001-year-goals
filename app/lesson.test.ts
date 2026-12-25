import { isValidElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync, existsSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
const { getUser } = vi.hoisted(() => ({ getUser: vi.fn() }))
vi.mock('@/lib/user', () => ({ getUser }))

import Home from '@/app/page'
import { Notice, Shell } from '@/components/Shell'
import { manifest } from '@/lib/config'
import { selectView, assetUrl, course } from '@/lib/lesson'

const fixture = { id: 'user-test', name: 'Guest', locale: 'zh-HK' as const, userType: 'personal' as const, token: 'never-send-this', schools: [] }
const query = (view?: string | string[]) => ({searchParams: Promise.resolve({view})})
beforeEach(() => {
  getUser.mockReset()
  vi.stubEnv('PORTAL_URL', '')
})
afterEach(() => vi.unstubAllEnvs())

describe('the installed product', () => {
  it('provides a portal-safe identity and a complete bilingual record', () => {
    expect(manifest.slug).toMatch(/^[a-z0-9][a-z0-9-]{0,39}$/)
    expect('api apps admin credit _next login logout media static .well-known auth health settings en demo'.split(' ')).not.toContain(manifest.slug)
    for (const language of ['zh-HK', 'en'] as const) {
      for (const [name, max] of [['name',60],['tagline',140],['description',4000]] as const) {
        const value = manifest[name][language]
        expect(value.trim().length).toBeGreaterThan(0)
        expect(value.length).toBeLessThanOrEqual(max)
      }
    }
    expect(manifest.repoUrl).toMatch(/^https:\/\/github\.com\/[a-z0-9-]+\/[a-z0-9-_.]+$/i)
    for (const [values, valid] of [[manifest.audiences,'teacher student admin'], [manifest.subjects,'chinese english maths stem sen cross'], [manifest.levels,'primary secondary']] as const) {
      expect(values.length).toBeGreaterThan(0)
      for (const x of values) expect(valid.split(' ')).toContain(x)
    }
    expect(manifest.screenshots.length).toBeLessThanOrEqual(10)
    for (const url of manifest.screenshots) expect(url).toMatch(/^https:\/\//)
  })
  it('does not expose a generic AI endpoint or a template demo', () => {
    expect(existsSync('app/api/chat/route.ts')).toBe(false)
    expect(existsSync('app/DemoForm.tsx')).toBe(false)
    expect(existsSync('app/api/coach/route.ts')).toBe(manifest.usesAi)
  })
  it('only allows authored activities and local paths', () => {
    for (const id of [undefined, ['main','../x'], 'constructor', '__proto__', '../../out', 'https://example.org']) {
      expect(selectView(id)).toEqual(course.views[0])
    }
    for (const view of course.views) {
      expect(selectView(view.key)).toEqual(view)
      expect(assetUrl(view.key,'js','')).toBe('/work/'+view.key+'.js')
      expect(assetUrl(view.key,'css','/'+manifest.slug)).toBe('/'+manifest.slug+'/work/'+view.key+'.css')
      expect(view.markup).not.toMatch(/<script|<iframe|onerror=|javascript:/i)
      for (const ext of ['js','css']) {
        const data = readFileSync('public/work/'+view.key+'.'+ext,'utf8')
        expect(data.length).toBeGreaterThan(30)
        expect(data).not.toMatch(/x-365-identity|AI_API_KEY|\.serviceWorker\.register|(?:localStorage|sessionStorage)\.setItem|document\.cookie\s*=/)
      }
    }
  })
  it('checks the page itself, even on a deep link', async () => {
    getUser.mockResolvedValue(null)
    const tree = await Home(query('main'))
    expect(getUser).toHaveBeenCalledOnce()
    expect(tree.type).toBe(Notice)
  })
  it('passes only activity data and locale to the classroom', async () => {
    getUser.mockResolvedValue(fixture)
    const tree = await Home(query())
    expect(isValidElement(tree)).toBe(true)
    const props = JSON.stringify(tree.props)
    expect(props).not.toContain(fixture.token)
    expect(props).not.toContain(fixture.id)
    expect(props).not.toContain(fixture.name)
    expect(props).toContain('"zh-HK"')
    expect(props).toContain('"main"')
  })
  it('never points a school to the starter as if it were this product', async () => {
    vi.stubEnv('PORTAL_URL','https://example.invalid')
    const out = renderToStaticMarkup(await Shell({user: fixture, children:'room'}) as ReactElement)
    expect(out).not.toContain('github.com/evoke-AI-lab/365-app-template')
    expect(out).not.toContain(fixture.token)
    expect(out).toContain('https://example.invalid')
  })
})
