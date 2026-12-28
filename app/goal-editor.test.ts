import { afterEach, describe, expect, it, vi } from 'vitest'
import { goalCardTexts } from '@/lib/i18n'

const load = (name: string) => import('../lesson/week-one/src/' + name + '.js')
afterEach(() => vi.unstubAllGlobals())

describe('Goal card editor', () => {
  it('switches controls with the classroom bar, without changing the project', async () => {
    const bar = { lang: 'zh-HK' }
    vi.stubGlobal('document', {
      querySelector: (selector: string) => selector === 'dd365-bar' ? bar : null,
      documentElement: { lang: 'zh-HK' },
    })
    const { editor } = await load('goal-words')
    const { scene } = await load('intent')
    const { chooseGoal } = await load('goal-path')
    const card = chooseGoal(scene(0), 3, 'zh-HK')
    const before = structuredClone(card)
    expect(editor().tabs).toEqual(['寫目標', '貼紙', '畫畫', '圖層'])
    bar.lang = 'en'
    expect(editor().tabs).toEqual(['Goal', 'Stickers', 'Draw', 'Layers'])
    expect(editor().templates).toBe('Templates')
    expect(editor().share).toContain('Export')
    expect(editor().start).toBe('First step')
    bar.lang = 'zh-HK'
    expect(editor().start).toBe('第一步')
    expect(card).toEqual(before)
  })

  it('names every sticker, format, tool and journal option in both languages', async () => {
    const { names, ratios, colors, presets, collections } = await load('intent')
    const zh = goalCardTexts['zh-HK'].editor
    const en = goalCardTexts.en.editor
    expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort())
    expect(zh.stickerNames).toEqual(names)
    expect(zh.groups).toEqual(collections)
    for (const t of [zh, en]) {
      expect(t.stickerNames).toHaveLength(80)
      expect(t.ratios).toHaveLength(ratios.length)
      expect(t.colours).toHaveLength(colors.length)
      expect(t.groups).toHaveLength(collections.length)
      expect(t.sampleNames).toHaveLength(presets.length)
      expect(t.captions).toHaveLength(presets.length)
      expect(t.brushes).toHaveLength(4)
      expect(t.status).toHaveLength(4)
      expect(t.shortStatus).toHaveLength(4)
      expect(t.stageActions).toHaveLength(3)
    }
    for (const text of Object.values(en).flat()) {
      expect(text.trim()).not.toHaveLength(0)
      expect(text).not.toMatch(/\p{Script=Han}/u)
    }
  })
})
