import { presets } from './intent.js'
import { goalCardTexts } from './goal-words.js'
import { atPreset } from './goal-layout.js'

export const topicStickers = [11, 8, 39, 37, 9, 40, 14, 46, 10, 45, 44, 69]
// The identifiers of the first six suggestions and old work files do not change.
export const groups = [[0, 6, 5, 8], [1, 4, 10, 11], [2, 3, 9, 7]]
export const groupFor = (goal, lang) => {
  const current = matchChoice(goal, lang)
  return Math.max(0, groups.findIndex(ids => ids.includes(current)))
}
export const matchChoice = (goal, lang) => goalCardTexts[lang].choices.findIndex((c) => c.goal === goal)
export const sampleFor = (s) => presets.find((p) => p.name && p.name === s.name && p.goal === s.goal)
export function personalise(s, lang) {
  const p = sampleFor(s)
  if (!p) return s
  const week = { ...s.week }
  if (week.when === p.when) week.when = ''
  if (week.then === p.then) week.then = ''
  return {
    ...s,
    name: '',
    step: s.step === p.step ? '' : s.step,
    week,
    tag: s.tag === p.tag ? goalCardTexts[lang].title : s.tag,
  }
}
export function chooseGoal(s, index, lang) {
  const { goal, steps } = goalCardTexts[lang].choices[index]
  if (s.goal === goal) return s
  const next = personalise(s, lang)
  const earlier = goalCardTexts[lang].choices.find((c) => c.goal === s.goal)
  // The two printed sample stickers may follow a new topic, never replace a pupil's drawing or its position.
  const sample = sampleFor(s)
  const layers = s.layers.map((l) => {
    if (l.id !== 2 || !l.show || !atPreset(s, l)) return l
    const old = sample?.layers[0]
    if (old?.[0] === l.item || (earlier && l.item === topicStickers[matchChoice(s.goal, lang)]))
      return { ...l, item: topicStickers[index] }
    return l
  })
  return { ...next, layers, goal, step: steps[0] }
}
// x and y describe the fraction of the overflow at the left/top, not screen pixels.
// This keeps the same subject visible after switching between post, story and square.
export function photoWindow(iw, ih, w, h, { x, y, zoom }) {
  const scale = Math.min(iw / w, ih / h) / zoom
  const sw = Math.min(iw, w * scale),
    sh = Math.min(ih, h * scale)
  return [(iw - sw) * x, (ih - sh) * y, sw, sh]
}
