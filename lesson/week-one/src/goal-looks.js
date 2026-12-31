import { withLayout } from './goal-layout.js'
import { chooseGoal, sampleFor } from './goal-path.js'

// Each miniature is a recipe for the normal editor. No separate template artwork
// or new save format. The same bilingual prompts also work on other paper designs.
export const looks = [
  {theme:6, layout:4, paperStyle:4, paperTint:5, topic:6},
  {theme:9, layout:1, paperStyle:2, paperTint:1, topic:1},
  {theme:3, layout:0, paperStyle:1, paperTint:0, topic:0},
  {theme:7, layout:5, paperStyle:4, paperTint:2, topic:5},
  {theme:10,layout:6, paperStyle:3, paperTint:3, topic:3},
  {theme:1, layout:2, paperStyle:2, paperTint:1, topic:2},
  {theme:8, layout:7, paperStyle:3, paperTint:4, topic:4},
  {theme:5, layout:3, paperStyle:0, paperTint:3, topic:7},
  {theme:2, layout:6, paperStyle:1, paperTint:2, topic:8},
  {theme:0, layout:4, paperStyle:4, paperTint:1, topic:9},
]

export const entryLook = value =>
  typeof value === 'string' && /^[0-9]$/.test(value) && looks[Number(value)] ? Number(value) : null

export function maySuggest(s) {
  const p = sampleFor(s)
  return !!p && p.step === s.step && p.tag === s.tag && !s.coverImage && !s.reviewDate
    && s.layers.length === p.layers.length + 1 && s.layers.every((l,i) =>
      i === 0 ? l.kind === 'title' && l.show : l.kind === 'sticker' && l.show && !l.locked && l.item === p.layers[i-1][0])
}

export function applyLook(s, i, lang) {
  const { theme, layout, paperStyle, paperTint, topic } = looks[i]
  const next = maySuggest(s) ? chooseGoal(s, topic, lang) : s
  return withLayout({...next, theme, paperStyle, paperTint, coverImage:null}, layout)
}

// The goal-first starter uses a fresh card, never a stored project or a card being edited.
export const entryTopic = value => value === 'own' ? 'own' :
  typeof value === 'string' && /^(?:[0-9]|10|11)$/.test(value) ? Number(value) : null
export function startTopic(s, i, lang) {
  if (!maySuggest(s)) return s
  if (i === 'own') return {...applyLook(s, 9, lang), goal: '', step: '', name: ''}
  const design = looks.findIndex(l => l.topic === i)
  return design >= 0 ? applyLook(s, design, lang) : chooseGoal(applyLook(s, i === 10 ? 5 : 9, lang), i, lang)
}
