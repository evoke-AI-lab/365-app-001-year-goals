import { describe, expect, it } from 'vitest'
const load = async (name: string) => {
  const file = '../lesson/room/' + name + '.mjs'
  return import(file)
}

describe('Local toolbar and projection', () => {
  it('routes one undo or redo from a toolbar button without taking over text editing', async () => {
    const { historyKey } = await load('native')
    const key = { key:'z', metaKey:true, composedPath:()=>[{localName:'button'}, {localName:'dd365-bar'}] }
    expect(historyKey(key)).toBe('undo')
    expect(historyKey({...key,shiftKey:true})).toBe('redo')
    expect(historyKey({...key,key:'Y',metaKey:false,ctrlKey:true})).toBe('redo')
    expect(historyKey({...key,key:'y'})).toBe(null)
    for (const change of [{key:'x'}, {metaKey:false}, {altKey:true}, {defaultPrevented:true}, {isComposing:true}])
      expect(historyKey({...key,...change})).toBe(null)
    for (const localName of ['input','select','textarea','dd365-desk'])
      expect(historyKey({...key,composedPath:()=>[{localName}]})).toBe(null)
    const matches = () => true
    expect(historyKey({...key,composedPath:()=>[{matches},...key.composedPath()]})).toBe(null)
  })

  it('ignores the score element exposed as window.matches in the toolbar event path', async () => {
    const { historyKey } = await load('native')
    const path = [{localName:'button'}, {localName:'dd365-bar'}, {matches:{localName:'span',id:'matches'}}]
    const event = {key:'z', metaKey:true, composedPath:()=>path}
    expect(historyKey(event)).toBe('undo')
    expect(historyKey({...event,shiftKey:true})).toBe('redo')
  })

  it('keeps an underline on its words after wrapping and leaves margin sketches alone', async () => {
    const { markWords } = await load('ink-anchor')
    const screen = (wrap = false) => {
      let from = 0, to = 0
      const rect = (left: number, top: number, width: number) => ({left, top, right:left+width, width, height:20})
      const rows = () => wrap && from===1 && to===3 ? [rect(95,5,20),rect(5,35,20)] : [rect(from*20,5,(to-from)*20)]
      const text = {data:'看心情', length:3, ownerDocument:{createRange:()=>({
        setStart(_: unknown, n: number) { from=n },
        setEnd(_: unknown, n: number) { to=n },
        getBoundingClientRect:()=>rows()[0], getClientRects:rows,
      })}}
      return {parentNode:{querySelector:()=>({firstChild:text})},getBoundingClientRect:()=>({left:0,top:0,width:1000,height:600})}
    }
    const points = [[20,27],[60,27]]
    const project = markWords(screen(),points)
    expect(project(screen(true))).toEqual([[[95,27],[115,27]],[[5,57],[25,57]]])
    expect(project(screen())).toEqual([points])
    expect(markWords(screen(),[[620,50],[800,75]])).toBeUndefined()
  })
})
