import { esc, icon, btn } from './dom.js'
import { paperTints, ratios } from './intent.js'
import { cardLanguage, words } from './goal-words.js'
import { stock, stockSample } from './paper-art.js'
import { groups, matchChoice, sampleFor, topicStickers } from './goal-path.js'

export { cardLanguage, words }
export const downloadCheck = (t) =>
  `<div class="gDownloadCheck"><span role="status">${esc(t.checkDownload)}</span>${btn('gConfirmDownload', t.confirmDownload, 'Check', 'ghost')}</div>`
const check = () => '<i class="gChecked">' + icon('Check', 15) + '</i>'
const tab = (action, id, name, isSelected, symbol) =>
  `<button type="button" data-w="${action}" data-v="${id}" aria-pressed="${isSelected}">${icon(symbol, 17)}<span>${name}</span></button>`
const swatches = new Map()
const sample = (style, tint, theme) => {
  const key = style + '-' + tint + '-' + (tint ? 0 : theme)
  if (!swatches.has(key)) swatches.set(key, stockSample(style, tint, theme))
  return swatches.get(key)
}
export function paperPicker(s, texture, mode, heading = false) {
  const t = words()
  const picked = s.coverImage
  const tiles = [0, 5, 6, 7, 8, 9, 10, 1, 2, 3, 4]
  const layouts =
    () => `<div class="gLayouts" role="group" aria-label="${t.layout}" style="--card-ratio:${1080 / ratios[s.ratio][2]}">
    ${t.layouts
      .map(
        (name, i) => `<button type="button" data-w="gLayout" data-v="${i}" aria-pressed="${i === s.layout}">
      <canvas width="216" height="${ratios[s.ratio][2] / 5}" aria-hidden="true"></canvas><span>${name}</span>${check()}</button>`,
      )
      .join('')}
    </div>
    ${picked ? '<div class="gReframe">' + btn('gAdjust', t.adjust, 'Crop', 'pale') + '</div>' : ''}
    <p class="gSmallPrint">${heading ? t.layoutTip : t.layoutHint}</p>`
  const stockOptions = () => `<div class="gStylePanel">
    <h3>${t.pattern}</h3>
    <div class="gStocks" role="group" aria-label="${t.pattern}">
    ${t.styles
      .map(
        (
          name,
          i,
        ) => `<button type="button" data-w="gPaperStyle" data-v="${i}" aria-pressed="${i === s.paperStyle}">
      <img src="${sample(i, s.paperTint, s.theme)}" alt=""><span>${name}</span>${i === s.paperStyle ? check() : ''}</button>`,
      )
      .join('')}</div>
    <h3>${t.tint}</h3>
    <div class="gTints" role="group" aria-label="${t.tint}">
    ${t.tints
      .map(
        (name, i) => `<button type="button" data-w="gPaperTint" data-v="${i}" aria-pressed="${i === s.paperTint}">
      <i style="background:${(paperTints[i] || stock({ ...s, paperTint: 0 }))[0]}">${i === s.paperTint ? icon('Check', 19) : ''}</i>${name}</button>`,
      )
      .join('')}</div>
    <p class="gSmallPrint">${t.styleHint}</p></div>`
  const pictures =
    () => `${picked ? `<div class="gMyPhoto">${btn('gAdjust', t.adjust, 'Crop', 'pale')}${btn('gUpload', t.replace, 'Images', 'ghost')}${btn('gNoCover', t.remove, 'Trash2', 'ghost')}</div>` : ''}
    <div class="gPictures" role="group" aria-label="${t.paper}">
      <button type="button" class="gAddPaper" data-w="${picked ? 'gAdjust' : 'gUpload'}" aria-label="${picked ? t.adjust : t.upload}" aria-pressed="${!!picked}">
      ${picked ? `<img alt="" src="${picked.photo}">${check()}` : '<i>' + icon('ImagePlus', 29) + '</i>'}<span>${picked ? t.custom : t.upload}</span></button>
    ${tiles.map((i) => `<button type="button" data-w="gPaper" data-v="${i}" aria-label="${t.papers[i]}" aria-pressed="${!picked && s.theme === i}"><img alt="" src="${texture[i]}" draggable="false"><span>${t.papers[i]}</span>${!picked && s.theme === i ? check() : ''}</button>`).join('')}
    </div>
    <p class="gSmallPrint">${icon('LockKeyhole', 15)}<span>${t.privacy} ${t.formats}</span></p>`
  return `<section class="gChooser">${heading ? '<h2>' + t.paper + '</h2>' : ''}
    <button class="gAllLooks" type="button" data-w="gGallery" aria-haspopup="dialog">
      <span aria-hidden="true">${[6,8,7].map(i => `<img alt="" src="${texture[i]}">`).join('')}</span>
      <strong>${t.gallery.button}</strong>${icon('ArrowRight',18)}
    </button>
    <div class="gPaperMode" role="group" aria-label="${t.paper}">
      ${tab('gWallMode', 0, t.art, mode === 0, 'Images')}${tab('gWallMode', 2, t.layout, mode === 2, 'LayoutGrid')}${tab('gWallMode', 1, t.design, mode === 1, 'Palette')}
    </div>
    ${mode === 2 ? layouts() : mode === 1 ? stockOptions() : pictures()}</section>`
}
export function ribbon(phase, s) {
  const t = words()
  return `<nav class="gJourney" aria-label="${t.path}">${t.steps.map((item, i) => `<button type="button" data-w="gPhase" data-v="${i}" ${phase === i ? 'aria-current="step"' : ''} ${i === 2 && (!s.goal.trim() || sampleFor(s)) ? 'disabled' : ''}><i>${i < phase ? icon('Check', 16) : i + 1}</i>${item}</button>`).join('')}</nav>`
}
export function footer(phase, s) {
  const t = words()
  const cta = phase === 2 ? t.finish : t.next[phase]
  return `${phase ? btn('gPhase', t.prev, 'ChevronLeft', 'ghost', phase - 1) : btn('gDirect', t.skip, 'PenLine', 'ghost')}
    <button type="button" class="wbutton fill" data-w="gNext" ${(phase === 1 && (!s.goal.trim() || sampleFor(s))) || (phase === 2 && !s.step.trim()) ? 'disabled' : ''}><span>${cta}</span>${icon(phase === 2 ? 'Check' : 'ArrowRight', 21)}</button>`
}
export function reviewDate(s){
 return `<label class="gText gReviewDate"><span>${words().reviewDate}</span><input type="date" data-review-date min="1900-01-01" max="9998-12-31" value="${esc(s.reviewDate||'')}"></label>`
}
export function guidePage(phase, s, mini, field, showPapers, group) {
  const t = words(),
    chosen = matchChoice(s.goal, cardLanguage()),
    sample = sampleFor(s)
  const goals = () => `
    <div class="gPaperMode gGoalGroups" role="group" aria-label="${esc(t.topicCategory)}">
      ${t.topicGroups.map((name,i) => `<button type="button" data-w="gGoalGroup" data-v="${i}"
        aria-pressed="${i === group}">${esc(name)}</button>`).join('')}
    </div>
    <div class="gTopics" role="group" aria-label="${esc(t.topicGroups[group])}">
      ${groups[group].map(i => {
        const { label, goal } = t.choices[i]
        return `<button type="button" data-w="gTopic" data-v="${i}" aria-pressed="${chosen === i}">
          <img src="${mini(topicStickers[i])}" alt=""><strong>${esc(label)}</strong><span>${esc(goal)}</span>${chosen === i ? check() : ''}</button>`
      }).join('')}
    </div>${field('goal', t.words, t.goalHint, 2, sample ? '' : s.goal)}`
  const actions = () => `<div class="gMyAim">${icon('Target', 22)}<strong>${esc(s.goal)}</strong></div>
   <div class="gActions" role="group" aria-label="${t.titles[2]}">
    ${(t.choices[chosen]?.steps || t.starters)
      .map(
        (item, i) => `<button type="button" data-w="gFirst" data-v="${i}" aria-pressed="${s.step === item}">
      <i>${s.step === item ? icon('Check', 18) : String.fromCharCode(65 + i)}</i><span>${item}</span></button>`,
      )
      .join('')}
   </div>${field('step', t.first, t.actionHint, 2)}${field('name', t.name, t.nameHint)}${reviewDate(s)}`
  return `<div class="gLead"><h2 tabindex="-1">${t.titles[phase]}</h2>${phase ? btn('gDirect', t.skip, '', 'ghost') : btn('gResume', t.stampOpen, 'FolderOpen', 'ghost', '', 'title="' + esc(t.openTitle) + '"')}</div>
    ${phase === 0 ? showPapers() : phase === 1 ? goals() : actions()}`
}
