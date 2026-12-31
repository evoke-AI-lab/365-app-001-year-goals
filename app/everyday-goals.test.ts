import { describe, it, expect } from 'vitest'
import { goalCardTexts } from '../lib/i18n'
const code = (file: string) => import('../lesson/week-one/src/' + file + '.js')
describe('001 · One design can support different goals', () => {
 for (const lang of ['zh-HK', 'en'] as const) {
  it(lang + ' has three short sets of choices with concrete actions that fit the editor',async () => {
    const t = goalCardTexts[lang]
    const { limits, names, scene, parseScene } = await code('intent')
    const { groups, chooseGoal, matchChoice, topicStickers, groupFor } = await code('goal-path')
    expect(t.choices).toHaveLength(12)
    expect(t.topicGroups).toHaveLength(3)
    expect(groups.map((p:number[]) => p.length)).toEqual([4,4,4])
    expect(groups.flat().sort((a:number,b:number)=>a-b)).toEqual(t.choices.map((_,i)=>i))
    expect(topicStickers).toHaveLength(t.choices.length)
    for(const [i,item] of t.choices.entries()){
      expect(item.label.trim()).not.toBe('')
      expect(item.goal.length).toBeLessThanOrEqual(limits.goal)
      expect(matchChoice(item.goal,lang)).toBe(i)
      expect(groups[groupFor(item.goal,lang)]).toContain(i)
      expect(names[topicStickers[i]]).toBeTruthy()
      expect(new Set(item.steps).size).toBe(3)
      for(const first of item.steps){
        expect(first.length).toBeGreaterThan(4)
        expect(first.length).toBeLessThanOrEqual(limits.step)
        const card=chooseGoal(scene(0),i,lang)
        expect(card.step).toBe(item.steps[0])
        expect(card.name).toBe('')
        const saved=parseScene(JSON.parse(JSON.stringify({...card,step:first})))
        expect(saved.step).toBe(first)
        expect(saved.goal).toBe(item.goal)
      }
    }
    expect(groupFor('An original goal of mine',lang)).toBe(0)
  })
  it(lang + ' opens the custom entry with a clean, editable card and leaves another pupil’s work alone', async()=>{
    const {scene}=await code('intent')
    const {entryTopic,startTopic}=await code('goal-looks')
    expect(entryTopic('own')).toBe('own')
    for(const bad of [null,'','12','-1','0a','01',' 1',[],1,'__proto__']) expect(entryTopic(bad)).toBeNull()
    const blank=startTopic(scene(0),entryTopic('own'),lang)
    expect([blank.goal,blank.name,blank.step]).toEqual(['','',''])
    const written={...blank,goal:'Practise for 10 minutes',step:'Get my flute',name:'A'}
    for(const v of ['own',0,10,11])expect(startTopic(written,v,lang)).toBe(written)
    for(const [i,c] of goalCardTexts[lang].choices.entries()){
      const card=startTopic(scene(0),entryTopic(String(i)),lang)
      expect(card.goal).toBe(c.goal)
      expect(card.step).toBe(c.steps[0])
    }
  })
  it(lang+' keeps all 10 launch designs consistent with the chosen topic and action',async()=>{
    const {scene}=await code('intent')
    const {matchChoice,chooseGoal}=await code('goal-path')
    const {looks,applyLook}=await code('goal-looks')
    for(const [i,recipe] of looks.entries()){
      const card=applyLook(scene(0),i,lang)
      expect(matchChoice(card.goal,lang)).toBe(recipe.topic)
      expect(goalCardTexts[lang].choices[recipe.topic].steps).toContain(card.step)
      const next=chooseGoal({...card,name:'A',reviewDate:'2027-01-04'},10,lang)
      for(const key of ['layout','paperStyle','theme','paperTint','stamps','week']) expect(next[key]).toEqual(card[key])
      expect(next.name).toBe('A')
      expect(next.reviewDate).toBe('2027-01-04')
      expect(next.layers[1].item).toBe(44)
      const custom={...next,step:'A personalised first step'}
      expect(chooseGoal(custom,10,lang)).toEqual(custom)
    }
  })
 }
})
