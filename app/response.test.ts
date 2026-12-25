import { NextRequest } from 'next/server'
import { afterEach, it, vi, expect } from 'vitest'
import { proxy } from '@/proxy'

afterEach(() => vi.unstubAllEnvs())
it('protects the lesson with fresh nonces and no outside document, form or upload destination', async () => {
  vi.stubEnv('PORTAL_URL','')
  vi.stubEnv('NEXT_PUBLIC_BASE_PATH','')
  const page = async () => (await proxy(new NextRequest('http://localhost:3651/'))).headers
  const first = await page()
  const csp = first.get('content-security-policy')
  expect(csp).toMatch(/script-src 'self' 'nonce-/)
  expect(csp).not.toEqual((await page()).get('content-security-policy'))
  for(const clause of ["form-action 'none'","object-src 'none'","frame-ancestors 'none'","connect-src 'self'"]) expect(csp).toContain(clause)
  expect(first.get('referrer-policy')).toBe('no-referrer')
})
