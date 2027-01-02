import { readFileSync as sourceText } from 'node:fs'
import { describe, expect, it, vi, afterEach } from 'vitest'
import { deviceSite } from '../lib/device-entry'
import { newVault, unlock, saveVersion, openVersion, checkHead } from '../lib/device-vault'
import { dailyWords } from '../lib/i18n'
afterEach(() => vi.unstubAllGlobals())
const load = (name: string) => import('../lesson/week-one/src/' + name + '.js')

describe('001 private device', () => {
  it('offers a separate origin only and fails closed when the portal has none', () => {
    const site = (url?: string) => deviceSite('portal', 'https://school.example', url)
    for (const invalid of [
      '',
      'http://other.example',
      'https://school.example/',
      'https://school.example/goals',
      'https://private.example/?x=1',
      'https://private.example/#a',
      'https://u@private.example',
      'javascript:alert(1)',
      'https://private.example/abc',
      'http://localhost:3651',
    ])
      expect(site(invalid)).toEqual({ kind: 'files' })
    expect(site('https://goals.example/')).toEqual({ kind: 'link', url: 'https://goals.example' })
    expect(deviceSite('standalone', null)).toEqual({ kind: 'local' })
    expect(deviceSite('misconfigured', null)).toEqual({ kind: 'files' })
    expect(deviceSite('portal', 'http://localhost:1234', 'http://localhost:1235')).toEqual({
      kind: 'link',
      url: 'http://localhost:1235',
    })
  })

  it('locks identifiable content and retains separate authenticated, recoverable versions', async () => {
    const pin = '746951',
      card = '這是本機測試的筆記'
    const session = await newVault(pin, card, 1)
    const a = session.record
    expect(JSON.stringify(a)).not.toContain(card)
    expect(session.key.extractable).toBe(false)
    await expect(unlock(a, '555888')).rejects.toThrow()
    const { key } = await unlock(a, pin)
    expect(await openVersion(a, key, 0)).toBe(card)
    const b = await saveVersion(session, 'second', 2, true)
    expect(b.id).not.toEqual(a.id)
    expect(b.items[0].iv).not.toEqual(a.items[0].iv)
    expect(await openVersion(b, key, 1)).toEqual(card)
    expect(await openVersion(b, key, 0)).toEqual('second')
    const c = await saveVersion({ ...session, record: b }, 'third', 3, false)
    expect(await openVersion(c, key, 1)).toEqual(card)
    const d = await saveVersion({ ...session, record: c }, 'fourth', 4, true)
    const e = await saveVersion({ ...session, record: d }, 'fifth', 5, true)
    expect(e.items.length).toBe(3)
    const broken = structuredClone(e)
    new Uint8Array(broken.items[0].cipher)[0] ^= 1
    await expect(openVersion(broken, key, 0)).rejects.toThrow()
    expect(await openVersion(broken, key, 1)).toEqual('fourth')
    expect(() => checkHead(undefined, a.id)).toThrow('conflict')
    expect(() => checkHead(b, a.id)).toThrow('conflict')
    expect(() => checkHead(b, undefined)).toThrow('conflict')
    expect(() => checkHead(b, b.id)).not.toThrow()
  })

  it('uses the date of this device, counts only daily stamps and never double-stamps or crosses years', async () => {
    const { dayState, markToday } = await load('day-check')
    const { scene } = await load('intent')
    const { stamped } = await load('stamp-year')
    const state = scene(0)
    const day = (m: number, d: number) => new Date(2027, m - 1, d, 0, 0, 1)
    for (const when of [day(1, 0), day(12, 32)]) {
      expect(dayState(state, when).index).toBe(-1)
      expect(markToday(state, when)).toBe(state)
    }
    const a = markToday(state, day(1, 1))
    expect(a.stamps.day[0]).toBe(1)
    expect(markToday(state, day(1, 1), 6).stamps.day[0]).toBe(6)
    expect(markToday(a, day(1, 1))).toBe(a)
    const b = markToday(a, day(1, 2))
    const c = stamped(stamped(b, 'month', 0, 2), 'week', 0, 1)
    expect(dayState(c, day(1, 3))).toMatchObject({ index: 2, count: 2, streak: 2, done: false })
    expect(dayState(c, day(1, 4)).streak).toBe(0)
    const end = markToday(c, day(12, 31))
    expect(dayState(end, day(12, 31))).toMatchObject({ index: 364, count: 3, streak: 1, done: true })
    expect(dayState(end, day(1, 3)).count).toBe(2)
    expect(dayState(markToday(markToday(c, day(2, 28)), day(3, 1)), day(3, 1))).toMatchObject({ index: 59, streak: 2 })
    for (let i = 0; i < 365; i++) expect(dayState(c, day(1, 1 + i)).index).toBe(i)
  })
  it('does not clear the leave guard for an old write or an undo still waiting to reach disk', async () => {
    vi.stubGlobal('window', new EventTarget())
    vi.stubGlobal('__APP__', 'goals')
    vi.stubGlobal('__BRAND__', '')
    vi.stubGlobal('__ICONS__', {})
    vi.stubGlobal('document', new EventTarget())
    const { timeline } = await load('local-studio')
    const original = {},
      a = {},
      b = {}
    const progress = timeline(original)
    progress.device(true)
    progress.commit(a)
    progress.commit(b)
    progress.persisted(a)
    expect(progress.dirty()).toBe(true)
    progress.persisted(b)
    expect(progress.dirty()).toBe(false)
    progress.go()
    progress.go(true)
    expect(progress.dirty()).toBe(true)
    progress.persisted(b)
    expect(progress.dirty()).toBe(false)
    progress.reset(original)
    expect(progress.dirty()).toBe(true)
    progress.persisted(original)
    progress.saveOptions()
    expect(progress.dirty()).toBe(true)
    expect(progress.back()).toBe(false)
    progress.persisted(original)
    expect(progress.dirty()).toBe(false)
  })
  it('serialises fast edits and reports only a complete transaction for the newest revision', async () => {
    const { deviceQueue } = await load('day-queue')
    const writes: number[] = [],
      done: number[] = [],
      labels: string[] = []
    let go = () => {}
    const q = deviceQueue({
      write: async (n: number) => {
        writes.push(n)
        if (n === 1)
          await new Promise<void>((resolve) => {
            go = resolve
          })
      },
      status: (s: string) => labels.push(s),
      persisted: (n: number) => done.push(n),
    })
    q.changed(1)
    q.changed(2)
    q.changed(3)
    expect(done).toEqual([])
    go()
    expect(await q.finish()).toBe(true)
    expect(writes).toEqual([1, 3])
    expect(done).toEqual([3])
    expect(labels).toEqual(['saving', 'saved'])
  })
  it('does not cover shared, print, tutorial or preparation links with a device picker', async () => {
    const { entryForDevice } = await load('day-check')
    const enter = (s: string, hash = '#G01') => entryForDevice(new URLSearchParams(s), hash)
    expect(enter('')).toBe('choose')
    expect(enter('', '')).toBe('choose')
    expect(enter('?mine=1&ui=zh-HK')).toBe('mine')
    expect(enter('?mine=1&shared=1')).toBe('shared')
    expect(enter('?shared=1')).toBe('shared')
    for (const q of [
      '?tour=1',
      '?prepare=20',
      '?task=1',
      '?studio=poster',
      '?step=2',
      '?view=main',
      '?mine=1&studio=stamps',
    ])
      expect(enter(q)).toBe('lesson')
    expect(enter('', '#G03')).toBe('lesson')
  })
  it('keeps the newest edit on quota failure and forbids retrying stale writes', async () => {
    const { deviceQueue } = await load('day-queue')
    const success = vi.fn(),
      write = vi
        .fn()
        .mockRejectedValueOnce(Error('quota'))
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(Error('conflict'))
    const q = deviceQueue({ write, status: vi.fn(), persisted: success })
    q.changed(1)
    expect(await q.finish()).toBe(false)
    expect(success).not.toHaveBeenCalled()
    q.changed(2)
    expect(await q.finish(true)).toBe(true)
    expect(success).toHaveBeenCalledWith(2)
    q.changed(3)
    expect(await q.finish()).toBe(false)
    expect(await q.finish(true)).toBe(false)
    expect(write).toHaveBeenCalledTimes(3)
  })
  it('uses a local keypad for both setup steps and never displays the actual code', async () => {
    const { codePad } = await load('day-pad')
    const pad = codePad()
    const tap = (n: string) => Array.from(n).forEach((char) => pad.key(char))
    tap('000000')
    expect(pad.submit(false).key).toBe('weak')
    tap('123456')
    expect(pad.submit(false).key).toBe('weak')
    tap('748362')
    expect(pad.submit(false).key).toBe('again')
    tap('7483621')
    expect(pad.submit(false).key).toBe('mismatch')
    expect(pad.progress()).toEqual({ n: 0, again: true })
    tap('7483622')
    pad.key('delete')
    expect(pad.submit(false)).toEqual({ key: 'ok', value: '748362' })
    expect(pad.progress()).toEqual({ n: 0, again: false })
    tap('0123456790021!')
    expect(pad.progress().n).toBe(12)
    pad.key('clear')
    tap('029571')
    expect(pad.submit(true)).toEqual({ key: 'ok', value: '029571' })
  })
  it('uses the same controls in both languages', () => {
    expect(Object.keys(dailyWords.en).sort()).toEqual(Object.keys(dailyWords['zh-HK']).sort())
    expect(Object.keys(dailyWords.en).length).toBeGreaterThan(25)
    for (const text of Object.values(dailyWords.en)) expect(String(text)).not.toMatch(/\p{Script=Han}/u)
  })
})

it('keeps private notebooks outside the shared template stores', () => {
  const lesson = sourceText('public/work/main.js', 'utf8')
  expect(lesson).not.toMatch(/indexedDB|api\/store\/|x-365-place/)
  const entry = sourceText('app/Classroom.tsx', 'utf8')
  expect(entry).toContain("device.kind === 'local' && !process.env.NEXT_PUBLIC_BASE_PATH")
  expect(entry).not.toMatch(/browserShelf|portalShelf|keepWork/)
})
