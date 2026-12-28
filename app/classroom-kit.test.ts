import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { course } from '@/lib/lesson'
import { manifest } from '@/lib/config'
import * as messages from '@/lib/i18n'

type Lesson = { id: string; slug: string; view: string; start: string } & Record<
  'title' | 'subject' | 'ask' | 'doIt' | 'explain' | 'expect' | 'limit',
  Record<'zh-HK' | 'en', string>
>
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
    expect(built).not.toMatch(/DD365-Response|dd365card|dd365:add-evidence|ddstep|ddlang|data-local-task/)
    expect(built).not.toMatch(/派題|看功課|交功課|放入我的回答|交回這份|投影派題|另開學生頁/)
    expect(built).toContain('dd365:project')
    expect(built).toContain('dd365-desk')
    expect(built).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie/)
  })
}

it('offers a local lesson plan in both languages without a class hand-in flow', () => {
  for (const lang of ['zh-HK', 'en'] as const) {
    const text = dd365Texts[lang]
    expect(text.localHint.length).toBeGreaterThan(0)
    expect(text.planPrint.length).toBeGreaterThan(0)
    for (const key of ['send', 'review', 'collect', 'downloadCard', 'openCard', 'tryLocal', 'join']) {
      expect(text).not.toHaveProperty(key)
    }
  }
})

it('keeps the live tutorial and teacher plan separate in both locales', () => {
  const { dd365Tutorial } = messages
  expect(Object.keys(dd365Tutorial.en.tips)).toEqual(Object.keys(dd365Tutorial['zh-HK'].tips))
  for (const language of ['zh-HK', 'en'] as const) {
    const hints = dd365Tutorial[language]
    expect(hints.name).toBe(dd365Texts[language].tutorial)
    expect(hints.name).not.toBe(dd365Texts[language].room)
    for (const pair of Object.values(hints.tips)) {
      expect(pair).toHaveLength(2)
      for (const sentence of pair) expect(sentence.trim()).toBeTruthy()
    }
  }
  const frame = readFileSync('lesson/room/frame.mjs', 'utf8')
  expect(frame).toContain("button('tour', t.tutorial")
  expect(frame).toContain("row('desk', t.room")
  expect(frame).not.toContain("button('desk',")
  const guide = readFileSync('lesson/room/tour.mjs', 'utf8')
  expect(guide).not.toMatch(/[.]click[(]|[.]dispatchEvent[(]|[.]submit[(]|[.]value\\s*=|localStorage|sessionStorage/)
})

it('keeps a single toolbar and the activity actions in About', () => {
  const frame = readFileSync('lesson/room/frame.mjs', 'utf8')
  const host = readFileSync('lesson/room/host.css', 'utf8')
  for (const key of ['desk', 'files', 'demo', 'restart']) {
    expect(frame).toContain(`row('${key}',`)
  }
  expect(frame).not.toContain("row('native',")
  expect(frame).not.toContain("case 'native':")
  expect(frame + host).not.toContain('data-dd365-original')
  for (const words of Object.values(dd365Texts)) {
    expect(words).not.toHaveProperty('native')
    expect(words).not.toHaveProperty('nativeOff')
    expect(words.error).not.toMatch(/原有工具|original toolbar/i)
  }
})

it('keeps the compact tutorial clear of the answer and its paired controls', async () => {
  const { placeGuide } = await import('../lesson/room/tour-position')
  const view = { x: 0, y: 0, width: 620, height: 415, right: 620, bottom: 415 }
  const box = (l: number, t: number, w: number, h: number) =>
    ({ l, t, r: l + w, b: t + h, cx: l + w / 2, cy: t + h / 2 })
  const slider = box(90, 306, 440, 44)
  const short = {width: 600, height: 93}
  const above = placeGuide(view, slider, short)
  expect(above.y + short.height).toBeLessThan(slider.t)
  const source = box(439, 125, 166, 92)
  const outline = box(117, 215, 159, 53)
  const preview = placeGuide(view, source, {width: 348, height: 180}, [outline])
  expect(preview.x + 348).toBeLessThan(source.l)
  expect(preview.y + 180).toBeLessThan(outline.t)
  const phone = {x: 0, y: 130, width: 320, height: 340, right: 320, bottom: 470}
  const limited = placeGuide(phone, box(6, 128, 306, 410), {width: 300, height: 175})
  expect(limited.x).toBeGreaterThanOrEqual(0)
  expect(limited.y).toBeGreaterThanOrEqual(130)
  expect(limited.y + 175).toBeLessThanOrEqual(phone.bottom)
})
