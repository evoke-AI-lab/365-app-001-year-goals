import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { goalCardTexts } from '../lib/i18n'

const read = (file:string) => readFileSync('lesson/' + file, 'utf8')
const code = async (file: string) => import('../lesson/week-one/src/' + file + '.js')
describe('001 · printed and on-screen designs', () => {
  it('uses the same Open Starling 365 mark on the desk and printed card', () => {
    const svg = read('room/logo.svg')
    expect(svg).toContain('viewBox="0 0 440 160"')
    expect(read('room/signature.mjs')).toContain('./logo.svg')
    for (const file of ['room/frame.mjs', 'room/records.mjs', 'room/board.mjs', 'week-one/src/card-painter.js',
      'week-one/src/day-screen.js','week-one/src/stamp-print.js','week-one/src/goals-sheets.js'])
      expect(read(file).includes('DD365')).toBe(false)
    expect(JSON.stringify(goalCardTexts)).not.toContain('DD365')
  })
  it('keeps previous work readable while refreshing only the original preset label', async () => {
    const {scene,parseScene,presets} = await code('intent')
    const old = {...scene(0), tag:'DD365 計劃'}
    expect(parseScene(old).tag).toBe(presets[0].tag)
    expect(parseScene({...old,goal:'保留我自己的文字'}).tag).toBe(old.tag)
    expect(parseScene({...old,tag:'Student label'}).tag).toBe('Student label')
  })
  it('limits links to a single available choice, and keeps the gallery in the template chooser', async () => {
    const {entryLook} = await code('goal-looks')
    for(const key of [null,'',' 2','-1','00','a','0.5','20','2a']) expect(entryLook(key)).toBe(null)
    expect(entryLook('0')).toBe(0)
    expect(entryLook('9')).toBe(9)
    expect(read('week-one/src/goals-sheets.js')).toContain('gBrowseLooks')
  })
  for (const lang of ['zh-HK', 'en'] as const) {
    it('offers ten real card choices with distinct illustrations and all layouts · '+lang, async () => {
      const { scene, limits } = await code('intent')
      const { looks, applyLook } = await code('goal-looks')
      expect(looks).toHaveLength(10)
      const original = scene(0)
      const cards = looks.map((_:unknown,i:number) => applyLook(original,i,lang))
      expect(new Set(cards.map((x:any) => x.theme)).size).toBe(10)
      expect(new Set(cards.map((x:any) => x.layout)).size).toBe(8)
      expect(new Set(cards.map((x:any) => x.goal)).size).toBe(10)
      for (const c of cards) {
        expect(c.name).toBe('')
        expect(c.goal.length).toBeLessThanOrEqual(limits.goal)
        expect(c.step.length).toBeLessThanOrEqual(limits.step)
        expect(c.step.length).toBeGreaterThan(0)
      }
      expect(original).toEqual(scene(0))
    })
    it('only restyles a pupil’s work, preserving actions, review, stamps and custom layers · '+lang, async () => {
      const { scene } = await code('intent')
      const { looks, applyLook } = await code('goal-looks')
      const s = { ...scene(0), ratio:2, goal:'ABC', step:'first', name:'P', tag:'A', reviewDate:'2027-01-04',
        week:{review:'B'}, stamps:{ day:[2] }, coverImage:{photo:'local'} }
      s.layers.push({id:90,kind:'ink',x:50,y:30})
      s.layers[1].x = 401
      for(let i=0; i<looks.length; i++){
        const n = applyLook(s,i,lang)
        for(const k of ['code','ratio','goal','step','name','tag','week','stamps','reviewDate']) expect(n[k]).toEqual(s[k])
        expect(n.layers[1]).toEqual(s.layers[1])
        expect(n.layers.at(-1)).toEqual(s.layers.at(-1))
        expect(n.coverImage).toBeNull()
      }
      expect(s.coverImage).toEqual({photo:'local'})
      const edited = {...scene(0),step:'My very own first step'}
      expect(applyLook(edited,1,lang).step).toBe(edited.step)
    })
  }
})
