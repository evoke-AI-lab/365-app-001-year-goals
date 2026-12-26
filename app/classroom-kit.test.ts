import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { course } from '@/lib/lesson'
import { manifest } from '@/lib/config'
import * as messages from '@/lib/i18n'

type Lesson = { id: string; slug: string; view: string; start: string } & Record<
  'title' | 'subject' | 'ask' | 'doIt' | 'explain' | 'expect' | 'limit',
  Record<'zh-HK' | 'en', string>
>
type Methods = {
  pressUrl(href: string, base: string, lesson: Lesson, step: number): string
  readStep(search: string): number
  card(lesson: Lesson, answers: string[]): string
  readCard(lesson: Lesson, file: string): string[]
  mergeCards(lesson: Lesson, previous: string[][], incoming: string[]): { list: string[][]; skipped: number }
}
const { dd365Lessons, dd365Texts, dd365Files } = messages as typeof messages & {
  dd365Files: Record<string, Record<'zh-HK' | 'en', string>>
  dd365Lessons: Record<string, Lesson>
  dd365Texts: Record<'zh-HK' | 'en', Record<string, string>>
}

it('registers one bilingual teaching sequence per activity', () => {
  expect(dd365Lessons).toBeDefined()
  expect(Object.keys(dd365Texts.en)).toEqual(Object.keys(dd365Texts['zh-HK']))
  expect(Object.keys(dd365Files).length).toBeGreaterThan(0)
  for (const caption of Object.values(dd365Files)) {
    expect(caption.en.trim()).toBeTruthy()
    expect(caption['zh-HK'].trim()).toBeTruthy()
  }
  expect(Object.keys(dd365Lessons)).toEqual(course.views.map((view) => view.key))
  for (const lesson of Object.values(dd365Lessons)) {
    expect(lesson.slug).toBe(manifest.slug)
    for (const item of [
      lesson.title,
      lesson.subject,
      lesson.ask,
      lesson.doIt,
      lesson.explain,
      lesson.expect,
      lesson.limit,
    ]) {
      expect(item.en.trim()).toBeTruthy()
      expect(item['zh-HK'].trim()).toBeTruthy()
    }
  }
})

it('builds the activity icon and its compact tab variant from local vectors', () => {
  const mark = readFileSync('public/work/mark.svg', 'utf8')
  expect(mark).toContain('data-variant="compact"')
  const icon = readFileSync('public/work/resources/app-icon.svg', 'utf8')
  for (const svg of [mark, icon]) {
    expect(svg).toContain('data-day="' + dd365Lessons.main.id + '"')
    expect(svg).not.toMatch(/<script|<image|<foreignObject|href=|onload=/i)
  }
  expect(icon).toContain('data-variant="full"')
})

for (const view of course.views) {
  it(view.key + ' starts the subject and its desk together', () => {
    expect(view.entry).toBe('room/' + view.key + '-boot.mjs')
    expect(view.styles).toContain('room/host.css')
    const built = readFileSync('public/work/' + view.key + '.js', 'utf8')
    expect(built).toContain('DD365-Response')
    expect(built).toContain('dd365-desk')
    expect(built).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie/)
  })

  it(view.key + ' only shares a known step, never the open URL or the pupil’s work', async () => {
    const { pressUrl, readStep } = await vi.importActual<Methods>('@/lesson/room/model.mjs')
    const lesson = dd365Lessons[view.key]
    for (const base of ['', '/' + manifest.slug]) {
      const address = 'https://school.invalid/private?class=hidden&draft=unsaved#pupil-answer'
      const link = new URL(pressUrl(address, base, lesson, 1))
      expect(link.origin).toBe('https://school.invalid')
      expect(link.pathname).toBe(base || '/')
      expect([...link.searchParams.keys()].sort()).toEqual(view.key === 'tuner' ? ['ddstep', 'view'] : ['ddstep'])
      expect(readStep(link.search)).toBe(1)
      expect(link.hash).toBe(new URL(lesson.start, 'https://school.invalid/').hash)
      expect(pressUrl(address, base, lesson, 3)).toBe('')
      expect(pressUrl('file:///work/index.html', base, lesson, 1)).toBe('')
    }
    expect(readStep('?ddstep=1&ddstep=2')).toBe(-1)
  })

  it(view.key + ' reads only matching response cards and limits batches to 50', async () => {
    const { card, readCard, mergeCards } = await vi.importActual<Methods>('@/lesson/room/model.mjs')
    const lesson = dd365Lessons[view.key]
    const answers = ['預測', '試一試', '解釋']
    const good = card(lesson, answers)
    expect(readCard(lesson, good)).toEqual(answers)
    const other = card({ ...lesson, id: '000' }, answers)
    const tooLong = card(lesson, ['x'.repeat(241), '', ''])
    const extra = JSON.stringify({ ...JSON.parse(good), profile: 'unrequested' })
    const inputs = [other, tooLong, extra, '{', ...Array(51).fill(good)]
    const batch = mergeCards(lesson, [], inputs)
    expect(batch.list).toHaveLength(50)
    expect(batch.skipped).toBe(5)
    expect(batch.list.every((row) => row.join() === answers.join())).toBe(true)
  })
}
