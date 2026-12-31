import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dd365Lessons, dd365Texts } from '@/lib/i18n'
import { manifest } from '@/lib/config'

const lesson = dd365Lessons.main
const load = async (name: string) => {
  const file = '../lesson/room/' + name + '.mjs'
  return import(file)
}

describe('Independent practice and local teaching', () => {
  it('uses the publication day in print without renaming the registered app or its files', async () => {
    const slot = JSON.parse(readFileSync('lesson/release.json','utf8'))
    expect(slot).toMatchObject({
      day: '001', date: '2027-01-01', time: '07:00', zone: 'Asia/Hong_Kong',
      key: '001', slug: 'year-goals', preset: 'G01',
    })
    expect(lesson).toMatchObject({ day: slot.day, id:slot.key, slug: slot.slug })
    expect(manifest.slug).toBe(slot.slug)
    expect(manifest.repoUrl).toBe('https://github.com/evoke-AI-lab/365-app-001-year-goals')
    const { lessonAt, prepTime, mins } = await load('model')
    const { pageHTML } = await load('records')
    const active = lessonAt(lesson, slot.preset)
    expect(active.code).toBe(slot.preset)
    expect(prepTime('?ddstep=2')).toBe(0)
    for (const minutes of [5, 10, 20]) {
      expect(prepTime('?prepare=' + minutes)).toBe(minutes)
      const plan = mins(minutes)
      expect(plan.reduce((a: number, b: number) => a + b, 0)).toBe(minutes)
      for (const lang of ['zh-HK', 'en'] as const) {
        const t = dd365Texts[lang]
        const page = pageHTML({ a: active, t, lang, plan, brand: '', icon: '' })
        expect(page).toContain('Open Starling 365 ' + slot.day)
        expect(page).toContain(t.lessonPlan)
        expect(page).not.toMatch(/ddstep|DD365-Response|<a |<form |<input |交回|派題|功課/)
      }
    }
  })
})
