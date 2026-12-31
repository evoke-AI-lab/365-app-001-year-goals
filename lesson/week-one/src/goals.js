// icons: Sticker Paintbrush Palette Type WandSparkles Highlighter PenTool RotateCcw RotateCw CopyPlus CirclePlus CircleMinus Redo2 CalendarDays FolderHeart FilePlus2 PenLine EllipsisVertical MoveDiagonal CornerUpRight Trash FileImage
import { $, $$, btn, esc, icon, on, clamp, panel, confirmBox, tell } from './dom.js'
import {
  followCode,
  studioHead,
  timeline,
  filePicker,
  takePhoto,
  readProject,
  writeProject,
  workValue,
  mediaCheck,
  checkPhotos,
  mapPoint,
  pad,
  brush,
} from './local-studio.js'
import {
  colors,
  names,
  codes,
  scene,
  ratios,
  papers,
  counts,
  parseScene,
  dayOK,
  maxLayers,
  maxStrokes,
  maxDots,
} from './intent.js'
import {
  painterReady,
  drawCard,
  photoReady,
  keepCover,
  coverOf,
  wallpaper,
  H,
  loadPhotos,
  clearArt,
  hit,
  frame,
  toLayer,
  toCard,
  traceBounds,
  layerSize,
} from './card-painter.js'
import { stickerIcon } from './sticker-book.js'
import { shareCard, weekBook, templateBook } from './goals-sheets.js'
import { cardLanguage, words, guidePage, ribbon, footer, paperPicker, downloadCheck } from './goal-start.js'
import { chooseGoal, matchChoice, sampleFor, personalise, groupFor, groups } from './goal-path.js'
import { looks, applyLook, maySuggest, entryLook, entryTopic, startTopic } from './goal-looks.js'
import { cardPlan, fieldAt, withLayout } from './goal-layout.js'
import { coverPhoto, adjustCover } from './cover-photo.js'
import { posterStudio } from './goal-poster.js'
import { swipePages } from './goal-swipe.js'
import { textField, watchFields } from './goal-fields.js'
import { reviewDate } from './goal-start.js'
import { attachDaily } from './day-room.js'
import { copy as dailyCopy } from './day-screen.js'
const editor = () => words().editor
const tabs = ['PenLine', 'Sticker', 'Paintbrush', 'Layers3']
const tools = () =>
  [
    ['pen', 'PenLine'],
    ['marker', 'Highlighter'],
    ['rainbow', 'Sparkles'],
    ['eraser', 'Eraser'],
  ].map(([id, icon], i) => [id, editor().brushes[i], icon])
const round = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n
const tap = (a, v, name, html, active = false, attrs = '') =>
  `<button type="button" data-w="${a}" data-v="${esc(v)}" aria-label="${esc(name)}" aria-pressed="${active}" title="${esc(name)}" ${attrs}>${html}</button>`
const openCode = () => Math.max(0, codes.indexOf(location.hash.slice(1).toUpperCase()))
// Explicit template links still open their original example.
const entry = new URLSearchParams(location.search)
const studio = ['prepare', 'task', 'step', 'edit'].some((k) => entry.has(k)) ? null : entry.get('studio') || ''
// A local gallery link can start a fresh example only. It never opens or
// replaces a personal workspace, a teaching link, or a saved legacy template.
const galleryId = studio === 'gallery' && openCode() === 0 ? entryLook(entry.get('look')) : null
const initialTopic = studio === 'goals' && openCode() === 0 ? entryTopic(entry.get('topic')) : null
// Browsing a category is local to the chooser. It must not mark a card dirty.
let topicView = null
let phase = galleryId !== null || initialTopic !== null ? 1 : openCode() === 0 && studio !== null ? 0 : -1
let paperTab = studio === 'layouts' ? 2 : 0,
  photoTicket = 0
// Keep print choices through edits of one card, with no
// carry-over when someone starts a new card or opens another pupil's work.
let posterChoices =
  studio === 'stamps' || studio === 'poster'
    ? {
        mode: ['day', 'week', 'month'].find((m) => entry.get('period') === m),
        day: /^(?:[1-9]|1[0-2])$/.test(entry.get('month')) ? Number(entry.get('month')) - 1 : undefined,
        large: entry.get('size') === 'large',
      }
    : {}
const guiding = () => phase >= 0
// An anchor click only requests a download. Safari can still cancel it.
// Only the pupil can confirm the copy, and only for this exact revision.
let pendingDownload = null
let daily
const initialCard = initialTopic !== null ? startTopic(scene(0), initialTopic, cardLanguage())
  : galleryId === null ? scene(openCode()) : applyLook(scene(0), galleryId, cardLanguage())
const project = timeline(initialCard, (value, cause) => {
  daily?.changed(value,cause)
  window.dispatchEvent(new CustomEvent('dd365:project',{detail:{channel:'goal',dirty:project.dirty()}}))
  sync()
  if (cause === 'history' || cause === 'reset') {
    topicView = null
    reload()
  }
})
let tab = 0,
  collection = 0,
  selected = 0,
  tool = 'pen',
  ink = 0,
  line = 14,
  action = null,
  ready = false,
  resize,
  paintQueued = false,
  loading = 0,
  precision = 0
const read = project.read,
  focusLayer = () => read().layers.find((l) => l.id === selected),
  drawing = () => tab === 2
const titleOf = (l) =>
  l.kind === 'title'
    ? editor().textLayer
    : l.kind === 'sticker'
      ? editor().stickerNames[l.item]
      : l.kind === 'ink'
        ? editor().drawingLayer +
          (read()
            .layers.filter((j) => j.kind === 'ink')
            .indexOf(l) +
            1)
        : l.kind === 'photo'
          ? editor().photo
          : l.label
const icons = { photo: 'Image', title: 'NotebookPen', ink: 'Paintbrush', sticker: 'Sticker', label: 'Type' }
const texture = [],
  thumb = new Map(),
  mini = (i) => {
    if (!thumb.has(i)) thumb.set(i, stickerIcon(i, 148))
    return thumb.get(i)
  }
const opt = (a, q, ic, cl = '', val = '', attrs = '') => btn(a, q, ic, 'only ' + cl, val, attrs)
const disabled = (v) => (v ? 'disabled' : '')
const chosen = (l = focusLayer()) => l && l.show && !l.locked && l.kind !== 'title'
const target = (id, changes, s = read()) => ({
  ...s,
  layers: s.layers.map((l) => (l.id === id ? { ...l, ...changes } : l)),
})
const setLayer = (changes, key = '') => project.commit(target(selected, changes), key)
function focusBy(id) {
  selected = read().layers.some((l) => l.id === id) ? id : 0
}
$('#app').innerHTML =
  studioHead(
    btn('gTemplates', editor().templates, 'GalleryHorizontalEnd', 'ghost') +
      btn('gFile', editor().files, 'FolderOpen', 'ghost') +
      btn('gShare', editor().share, 'Share2', 'fill btnWide'),
  ) +
  `<main class="gMain" data-dd365-follow-language aria-label="${editor().main}">
 <div class="gBoard">
 <div class="gTop"><div class="gUndo">${opt('gUndo', editor().undo, 'Undo2', 'ghost', '', 'disabled')}${opt('gRedo', editor().redo, 'Redo2', 'ghost', '', 'disabled')}</div>
 <button type="button" class="dyBadge" data-w="gDaily" aria-haspopup="dialog" hidden></button>
 <button data-w="gFormat" class="gRatio" aria-label="${editor().changeSize}"></button>
 ${btn('gView', editor().expand, 'Maximize2', 'ghost')}</div>
 <div id="gFrame">
 <div class="gFlip" hidden></div>
 <div class="gSurface">
 <canvas id="gArt" tabindex="0" width="1080" height="1350" aria-label="${editor().card}"></canvas>
 <div class="gSelect" hidden><span class="gsCorner"></span><span class="gsCorner"></span>
 <button type="button" data-w="gRemove" aria-label="${editor().removeSelected}">${icon('X', 19)}</button>
 <button type="button" data-handle="spin" title="${editor().rotateTip}" aria-label="${editor().rotateSelected}">${icon('RotateCw', 18)}</button>
 <button type="button" data-handle="size" aria-label="${editor().resizeSelected}" title="${editor().resizeTip}">${icon('MoveDiagonal', 18)}</button></div>
 </div>
 </div>
 <div class="gShelf" aria-live="polite"></div></div>
 <section class="gRight" aria-label="${editor().controls}">
 <div class="gPath" hidden></div>
 <div class="gTabs" role="group" aria-label="${editor().selectTool}">${tabs.map((i, n) => tap('gTab', n, editor().tabs[n], icon(i, 21) + '<span>' + editor().tabs[n] + '</span>', n === tab)).join('')}</div>
 <div class="gTray" id="gTray"><p>${editor().loading}</p></div>
 <div class="gWorkNotice" hidden></div><div class="gFoot" hidden></div>
 </section></main>`
const art = $('#gArt'),
  surface = $('.gSurface'),
  tray = $('.gTray'),
  outline = $('.gSelect')
watchFields(tray)
function progressNotice() {
  const dirty = project.dirty()
  if (!dirty || pendingDownload !== read()) pendingDownload = null
  document.body.classList.toggle('gPendingDownload', !!pendingDownload)
  const note = $('.gWorkNotice')
  if (daily?.active()) {
    document.body.classList.remove('gUnsaved')
    daily.update()
    return
  }
  note.hidden = !dirty
  const t = words()
  if (dirty && note.lang !== cardLanguage()) {
    note.lang = cardLanguage()
    note.innerHTML = `<span role="status"><b>${esc(t.unsaved)}</b> ${esc(t.saveBefore)}</span>
      ${downloadCheck(t)}
      ${btn('gSaveNow', t.stampSave, 'Save', 'ghost', '', 'title="' + esc(t.saveTitle) + '"')}`
  }
  document.body.classList.toggle('gUnsaved', dirty)
}
// Keep canvas, history and the student's words in place when the host switches language.
function localiseTools() {
  const t = editor()
  const label = (node, value, hint = value) => {
    node.setAttribute('aria-label', value)
    if (node.hasAttribute('title')) node.title = hint
    const text = $('span', node)
    if (node.matches('button') && text) text.textContent = value
  }
  $('.gMain').lang = cardLanguage()
  label($('.gMain'), t.main)
  label($('.gRight'), t.controls)
  label($('.gTabs'), t.selectTool)
  $$('.gTabs button').forEach((button, i) => label(button, t.tabs[i]))
  label($('header [data-w=gTemplates]'), t.templates)
  label($('header [data-w=gFile]'), t.files)
  label($('header [data-w=gShare]'), t.share)
  label($('[data-w=gUndo]'), t.undo)
  label($('[data-w=gRedo]'), t.redo)
  label($('[data-w=gFormat]'), t.changeSize)
  label($('[data-w=gView]'), document.body.classList.contains('gExpand') ? t.collapse : t.expand)
  label($('.gSelect [data-w=gRemove]'), t.removeSelected)
  label($('[data-handle=spin]'), t.rotateSelected, t.rotateTip)
  label($('[data-handle=size]'), t.resizeSelected, t.resizeTip)
}
function sync() {
  progressNotice()
  $('[data-w=gUndo]').disabled = !project.back()
  $('[data-w=gRedo]').disabled = !project.forward()
  const [, format] = ratios[read().ratio],
    label = editor().ratios[read().ratio]
  $('.gRatio').innerHTML = icon('Grid2X2', 16) + esc(label) + '　' + format + icon('ChevronDown', 15)
  const l = focusLayer()
  if (!l) selected = 0
  art.setAttribute(
    'aria-label',
    read().layers.find((l) => l.id === 1)?.show
      ? [editor().card, read().goal || editor().blank, read().step].filter(Boolean).join(' · ')
      : editor().custom,
  )
}
function screen(s = read()) {
  if (!ready || !photoReady(s)) return
  drawCard(art, s)
  surface.style.setProperty('--ratio', String(1080 / H(s)))
  bounds(s)
}
let miniatureFrame = 0
function queueMiniatures() {
  if (miniatureFrame || paperTab !== 2 || !$('.gLayouts', tray)) return
  miniatureFrame = requestAnimationFrame(() => {
    miniatureFrame = 0
    const s = read()
    if (!ready || !photoReady(s)) return
    for (const c of $$('.gLayouts canvas', tray)) {
      drawCard(c, withLayout(s, +c.parentElement.dataset.v), null, 216)
    }
  })
}
function schedule() {
  if (paintQueued) return
  paintQueued = true
  requestAnimationFrame(() => {
    paintQueued = false
    if (!action) {
      screen()
      queueMiniatures()
    }
  })
}
function bounds(s = read()) {
  const l = s.layers.find((l) => l.id === selected),
    f = l && frame(l, H(s))
  outline.hidden = !(f && chosen(l) && !drawing()) || document.body.classList.contains('gShow')
  if (outline.hidden) return
  const [x, y, w, b] = f,
    m = art.clientWidth / 1080
  outline.style.cssText = `left:${x * m}px;top:${y * m}px;width:${Math.max(44, w * m + 8)}px;height:${Math.max(44, b * m + 8)}px;transform:translate(-50%,-50%) rotate(${l.r}deg)`
}
function scaleBoard() {
  const box = $('#gFrame'),
    w = box.clientWidth - ($('.gFlip').hidden ? 0 : 94),
    h = box.clientHeight
  if (w < 1 || h < 1) return
  const r = 1080 / H(read())
  surface.style.width = Math.floor(Math.min(w, h * r)) + 'px'
  box.style.setProperty('--card-width', surface.style.width)
  surface.style.height = Math.floor(Math.min(w / r, h)) + 'px'
  bounds()
}
function flipLayout(step) {
  const options = $$('[data-w=gLayout]', tray)
  if (!options.length) return
  const b = options[(read().layout + Number(step) + options.length) % options.length]
  b.click()
  b.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
const browsing = () => phase === 0 && paperTab === 2 && !document.body.classList.contains('gShow')
swipePages(art, flipLayout, browsing)
const printTools = (t) =>
  '<div class="gOneBook" role="group" aria-label="' +
  t.book +
  '">' +
  btn('gStamps', t.book, 'CalendarDays', 'gStampLink', '', 'aria-haspopup="dialog"') +
  btn('gPoster', t.posterCalendar.print, 'Printer', 'gStampLink gPosterLink', '', 'aria-haspopup="dialog"') +
  '</div>'
function shelf() {
  const l = focusLayer(),
    el = $('.gShelf'),
    t = words()
  if (guiding() && !chosen(l)) {
    const hint = phase === 0 ? (sampleFor(read()) ? t.examples : t.choose) : phase === 1 ? t.chooseOwn : t.learn
    el.innerHTML = '<span>' + hint + '</span>' + printTools(t)
    return
  }
  if (drawing() && document.body.classList.contains('gExpand')) {
    el.innerHTML =
      tools().map(([id, n, ic]) => opt('gTool', n, ic, tool === id ? 'pale' : 'ghost', id)).join('') +
      opt('gFullColor', editor().nextColour, 'Palette', 'ghost') +
      '<i class="fullSwatch" style="background:' +
      colors[ink] +
      '"></i>'
    return
  }
  if (chosen(l) && !drawing()) {
    el.innerHTML =
      `<div class="gSelectedName">${icon(icons[l.kind])}<span>${esc(titleOf(l))}</span></div>` +
      opt('gShrink', editor().shrink, 'Minus', 'ghost') +
      opt('gGrow', editor().grow, 'Plus', 'ghost') +
      opt('gTurn', editor().turn, 'RotateCw', 'ghost') +
      opt('gClone', editor().clone, 'CopyPlus', 'ghost') +
      (l.kind === 'label' ? opt('gEditLabel', editor().editLabel, 'Type', 'ghost') : '') +
      opt('gRemove', editor().remove, 'Trash2', 'ghost') +
      opt('gDeselect', editor().placed, 'Check', 'pale')
  } else if (drawing()) {
    el.innerHTML =
      icon('Paintbrush') +
      '<span>' +
      esc(l?.kind === 'ink' ? titleOf(l) + '　·　' : '') +
      (tool === 'eraser' ? editor().eraseHint : editor().drawHint) +
      '</span>'
  } else
    el.innerHTML =
      icon('Hand', 17) +
      '<span>' +
      (tab === 3
        ? editor().layersHint
        : tab === 1
          ? editor().stickersHint
          : editor().editHint) +
      '</span>' +
      printTools(t)
}
function field(k, caption, ph, rows = 0, value = read()[k]) {
  return textField(k, caption, ph, value, rows)
}
function writing() {
  const s = read(),
    i = codes.indexOf(s.code),
    t = words()
  if (guiding()) return guidePage(phase, s, mini, field, () => paperPicker(s, texture, paperTab), topicView ?? groupFor(s.goal, cardLanguage()))
  return `<div class="gEditTools">${btn('gGuide', t.begin, 'Sparkles', 'pale')}${btn('gToPaper', t.editPaper, 'Palette')}</div>
 <button class="gPick" data-w="gTemplates"><span class="gPic"><img alt="" src="${s.coverImage?.photo || texture[s.theme]}"></span>
 <span><small>${editor().template}</small><b>${sampleFor(s) ? editor().sampleNames[i] + (i === 0 ? editor().project : '') : t.myCard}</b></span>
 <em>${editor().templates} ${icon('ChevronRight', 16)}</em></button>
 <div class="gFields">
 ${field('goal', editor().goal, editor().goalHint, 2)}
 ${field('step', editor().start, editor().stepHint, 2)}
 <div class="gRow">${field('name', editor().name, t.nameHint)}${field('year', editor().year, '2027')}</div>
 ${reviewDate(s)}
 <details class="gTag" ${precision ? 'open' : ''}><summary>${icon('Tag', 16)}<span>${esc(s.tag || editor().subtitle)}</span>${icon('Pencil', 14)}</summary>
 ${field('tag', editor().subtitleLabel, editor().subtitleHint)}</details>
 </div>
 <button type="button" data-w="gStamps" class="gDiary gTrackLink">${icon('CalendarDays', 26)}<span>${t.book}<small>${t.frequency}</small></span>${icon('ChevronRight', 20)}</button>
 <button type="button" data-w="gBook" class="gDiary">${icon('NotebookPen', 26)}<span>${editor().journal}<small>${editor().journalHint}</small></span>${icon('ChevronRight', 20)}</button>
 ${paperPicker(s, texture, paperTab, true)}`
}
function stickers() {
  return `<div class="gIntro"><h2>${editor().stickerBook}</h2><small>${names.length}${editor().types}</small></div>
 <div class="gTypes">${editor().groups.map((n, i) => tap('gCollection', i, n, n, i === collection)).join('')}</div>
 <div class="gStamps">${Array.from({ length: 16 }, (_, j) => {
   const i = j + collection * 16
   return `<button type="button" data-w="gStick" data-v="${i}" aria-label="${editor().add}${esc(editor().stickerNames[i])}" title="${esc(editor().stickerNames[i])}"><img draggable="false" src="${mini(i)}" alt=""></button>`
 }).join('')}</div>
 <div class="gExtra">${btn('gLabel', editor().textSticker, 'Type') + btn('gPhoto', editor().myPhoto, 'Camera')}</div>`
}
const colorDots = (name, k) =>
  `<div class="gDots" role="group" aria-label="${editor().colour}">${colors.map((c, i) => tap(name, i, editor().colours[i], i === k ? icon('Check', 18) : '', k === i, `style="--swatch:${c};color:${[1, 3, 4].includes(i) ? '#132c42' : 'white'}"`)).join('')}</div>`
function inkPad() {
  const l = focusLayer()
  const sheets = read().layers.filter((x) => x.kind === 'ink')
  return `<div class="gIntro"><h2>${editor().draw}</h2>${btn('gNewInk', editor().addLayer, 'Plus', 'pale')}</div>
 <div class="gBrushes">${tools().map(([id, n, ic]) => tap('gTool', id, n, icon(ic, 26) + '<span>' + n + '</span>', tool === id)).join('')}</div>
 ${colorDots('gColor', ink)}
 <label class="gLine">${editor().width} <input type="range" min="3" max="85" value="${line}" data-gsize="true"><span><i style="background:${colors[ink]};width:${line * 0.51 + 2}px"></i></span></label>
 <div class="gInkTray"><div><h3>${editor().whichLayer}</h3><span>${editor().eraserTip}</span></div>
 ${
   sheets.length
     ? sheets
         .map((q) =>
           tap(
             'gInkPick',
             q.id,
             titleOf(q),
             icon(q.locked ? 'LockKeyhole' : q.show ? 'PenLine' : 'EyeOff') +
               '<b>' +
               titleOf(q) +
               '</b><small>' +
               q.strokes.filter((f) => f.tool !== 'eraser').length +
               editor().strokes + '</small>' +
               icon(q === l ? 'Check' : 'ChevronRight', 16),
             l === q,
           ),
         )
         .reverse()
         .join('')
     : '<p>' + editor().inkHint + '</p>'
 }
 </div>
 <div class="gExtra">${btn('gInkMove', editor().move, 'Move', '', '', disabled(!l?.strokes?.length)) + btn('gInkClear', editor().clearLayer, 'Eraser', '', '', disabled(!l?.strokes?.length))}</div>`
}
function layerThumb(l) {
  if (l.kind === 'sticker') return '<img alt="" src="' + mini(l.item) + '">'
  if (l.kind === 'photo') return '<img alt="" src="' + l.photo + '">'
  if (l.kind === 'ink' && l.strokes.length) {
    const a = pad(74, 74),
      ctx = brush(a),
      tmp = drawCard(pad(1080, H(read())), read(), l.id)
    ctx.drawImage(tmp, 0, 0, 74, 74)
    tmp.width = tmp.height = 1
    return '<img alt="" src="' + a.toDataURL() + '">'
  }
  return icon(icons[l.kind], 23)
}
function layers() {
  const s = read(),
    l = focusLayer()
  return `<div class="gIntro"><h2>${editor().order}</h2>${btn('gNewInk', editor().newDrawing, 'Plus', 'pale')}</div>
 <div class="gStack">
 ${[...s.layers]
   .reverse()
   .map((q, i) => {
     const name = titleOf(q)
     return `<div class="gLayer ${q.id === selected ? 'current' : ''} ${q.show ? '' : 'quiet'}"><button type="button" data-w="gChoose" data-v="${q.id}" aria-pressed="${q.id === selected}"><i>${layerThumb(q)}</i><span>${esc(name)}</span></button>
 ${opt('gShow', (q.show ? editor().hide : editor().show) + name, q.show ? 'Eye' : 'EyeOff', 'ghost', q.id)}
 ${q.kind === 'title' ? opt('gWrite', editor().edit, 'Pencil', 'ghost') : opt('gLock', (q.locked ? editor().unlock : editor().lock) + name, q.locked ? 'LockKeyhole' : 'LockKeyholeOpen', 'ghost', q.id)}
 ${opt('gRaise', editor().raise + name, 'ArrowUp', 'ghost', q.id, disabled(!i))}
 ${opt('gLower', editor().lower + name, 'ArrowDown', 'ghost', q.id, disabled(i === s.layers.length - 1))}</div>`
   })
   .join('')}
 <div class="gLayer gBase"><button type="button" data-w="gToPaper"><i><img src="${s.coverImage?.photo || texture[s.theme]}" alt=""></i>${s.coverImage ? words().custom : words().papers[s.theme]}</button><span>${editor().base}</span>${icon('LockKeyhole', 16)}</div></div>
 ${l?.kind === 'ink' ? btn('gInkPick', editor().keepDrawing, 'Paintbrush', 'pale', l.id) : ''}
 ${l && l.locked && l.kind !== 'title' ? '<p class="wminor">' + editor().locked + '</p>' : ''}
 <p class="wminor">${editor().layersTip}</p>`
}
function render(keep = false) {
  progressNotice()
  if (phase === 2 && (sampleFor(read()) || !read().goal.trim())) phase = 1
  const top = keep ? tray.scrollTop : 0
  const path = $('.gPath'),
    foot = $('.gFoot')
  $('.gMain').classList.toggle('gGuiding', guiding())
  path.hidden = foot.hidden = !guiding()
  $('.gTabs').hidden = guiding()
  path.innerHTML = guiding() ? ribbon(phase, read()) : ''
  foot.innerHTML = guiding() ? footer(phase, read()) : ''
  $$('.gTabs button').forEach((b, i) => b.setAttribute('aria-pressed', i === tab))
  tray.innerHTML = [writing, stickers, inkPad, layers][tab]()
  tray.scrollTop = top
  art.classList.toggle('gDraw', drawing())
  const flip = $('.gFlip'),
    t = words()
  flip.hidden = !browsing()
  flip.innerHTML = flip.hidden
    ? ''
    : btn('gFlip', t.layoutPrev, 'ChevronLeft', 'only', -1) + btn('gFlip', t.layoutNext, 'ChevronRight', 'only', 1)
  shelf()
  screen()
  scaleBoard()
  queueMiniatures()
}
async function reload() {
  if (!ready) return
  const current = ++loading
  await loadPhotos(read())
  if (current === loading) render(true)
}
function pickTab(v, id = selected) {
  if (document.body.classList.contains('gExpand')) view()
  phase = -1
  tab = +v
  if (drawing()) {
    const l = read().layers.find((k) => k.id === id)
    if (l?.kind !== 'ink' || !chosen(l))
      id =
        read()
          .layers.filter((k) => k.kind === 'ink' && chosen(k))
          .at(-1)?.id || 0
  }
  focusBy(id)
  render()
}
function newId() {
  return Math.max(...read().layers.map((l) => l.id)) + 1
}
function free(kind) {
  const s = read()
  if (s.layers.length >= maxLayers) {
    tell(editor().tooManyLayers)
    return false
  }
  if (kind === 'photo' && counts(s).pics >= 10) {
    tell(editor().tooManyPhotos)
    return false
  }
  return true
}
function nextSpot() {
  const s = read()
  const {
    picture: [left, top, width, height],
    free: anchors,
  } = cardPlan(s)
  const h = H(s)
  const places = s.layout
    ? (
        anchors || [
          [0.29, 0.34],
          [0.7, 0.58],
          [0.48, 0.46],
          [0.64, 0.28],
          [0.4, 0.69],
        ]
      ).map(([u, v]) => [clamp(left + width * u, 142, 938), clamp(top + height * v, 142, h - 142) / h])
    : [
        [300, 0.28],
        [810, 0.24],
        [505, 0.355],
        [180, 0.41],
        [766, 0.38],
        [520, 0.17],
        [918, 0.62],
        [544, 0.882],
        [140, 0.56],
        [260, 0.75],
        [688, 0.725],
      ]
  const layer = read().layers
  const [x, y] =
    places.find(([x, y]) =>
      layer.every(
        (l) => !l.show || ['title', 'ink'].includes(l.kind) || Math.hypot(l.x - x, (l.y - y) * H(read())) > 166,
      ),
    ) || places[layer.length % places.length]
  return { x, y }
}
function appendLayer(o) {
  if (!free(o.kind)) return
  const layer = { ...nextSpot(), locked: false, show: true, r: 0, w: 230, ...o, id: newId() }
  selected = layer.id
  project.commit({ ...read(), layers: [...read().layers, layer] })
  if (o.photo) reload()
  else render(true)
}
function freshInk() {
  return { kind: 'ink', id: newId(), x: 540, y: 0.5, w: 1080, r: 0, show: true, locked: false, strokes: [] }
}
function editLabel(old) {
  let hue = old ? Math.max(0, colors.indexOf(old.color)) : ink
  const d = panel(
    editor().letter,
    `<input id="gLetter" maxlength="18" autocomplete="off" aria-label="${editor().letterName}" placeholder="${editor().letterHint}" value="${esc(old?.label || '')}"><div class="gLetterPreview"></div><div class="gChooseColor">${colorDots('gHue', hue)}</div>`,
    'gLetterPanel',
    btn('gOK', old ? editor().update : editor().insert, 'Check', 'fill'),
  )
  const x = $('#gLetter', d),
    sample = $('.gLetterPreview', d)
  function refresh() {
    sample.style.color = colors[hue]
    sample.textContent = x.value || editor().example
    $('[data-w=gOK]', d).disabled = !x.value.trim()
  }
  x.oninput = refresh
  x.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) $('[data-w=gOK]', d).click()
  }
  on(
    {
      gHue: (i) => {
        hue = +i
        $('.gChooseColor', d).innerHTML = colorDots('gHue', hue)
        refresh()
      },
      gOK: () => {
        const opts = { label: x.value.trim(), color: colors[hue] }
        if (!opts.label) return
        d.close()
        if (old) {
          setLayer(opts)
          render(true)
        } else appendLayer({ kind: 'label', ...opts, w: clamp([...opts.label].length * 88, 150, 634) })
      },
    },
    d,
  )
  refresh()
  x.focus()
}

function movable(l) {
  if (!l || l.kind !== 'ink' || !l.strokes.length) return l
  // Keep turns and size changes pinned to the centre of the painted area.
  const raw = traceBounds(l)
  if (!raw) return l
  const [x, y, X, Y] = raw,
    ox = (x + X) / 2,
    oy = (y + Y) / 2,
    h = H(read())
  const [cx, cy] = toCard(l, [(ox * l.w) / 1080, (oy * l.w) / 1080], h)
  if (cx < 0 || cx > 1080 || cy < 0 || cy > h) return l
  if (Math.abs(ox) < 0.01 && Math.abs(oy) < 0.01) return l
  return {
    ...l,
    x: cx,
    y: cy / h,
    strokes: l.strokes.map((s) => ({ ...s, points: s.points.map(([a, b]) => [a - ox, b - oy]) })),
  }
}
const angle = (r) => round((((r % 360) + 540) % 360) - 180, 1)
function place(l, dx = 0, dy = 0, k = 1, r = 0, h = H(read())) {
  const w = clamp(l.w * k, l.kind === 'ink' ? 100 : 62, l.kind === 'ink' ? 2900 : 1020)
  return {
    ...l,
    x: round(clamp(l.x + dx, 0, 1080)),
    y: round(clamp(l.y + dy / h, 0, 1), 6),
    w: round(w),
    r: angle(l.r + r),
  }
}
function fitInside(l, h) {
  if (l.kind === 'title') return l
  const f = frame(l, h)
  if (!f) return l
  const [x, y, w, b] = f,
    r = (l.r * Math.PI) / 180,
    c = Math.abs(Math.cos(r)),
    s = Math.abs(Math.sin(r))
  const u = w * c + b * s,
    v = w * s + b * c
  const k = Math.min(1, 1070 / u, (h - 10) / v),
    dx = clamp(x, (k * u) / 2 + 2, 1078 - (k * u) / 2) - x,
    dy = clamp(y, (k * v) / 2 + 2, h - 2 - (k * v) / 2) - y
  return place(l, dx, dy, k, 0, h)
}
function applyFormat(i) {
  const s = read()
  if (i === s.ratio) return
  const h = ratios[i][2],
    layers = s.layers.map((q) => fitInside(movable(q), h))
  project.commit({ ...s, ratio: i, layers })
  render(true)
}
function change(dx = 0, dy = 0, k = 1, r = 0) {
  const l = focusLayer()
  if (!chosen(l)) return
  setLayer(place(movable(l), dx, dy, k, r), 'move-' + selected)
  screen()
  if (tab === 3) render(true)
}
function duplicate() {
  const item = focusLayer()
  if (!chosen(item)) return
  if (item.kind === 'ink') {
    const c = counts(read())
    if (
      c.lines + item.strokes.length > maxStrokes ||
      c.dots + item.strokes.reduce((a, s) => a + s.points.length, 0) > maxDots
    )
      return tell(editor().inkFull)
  }
  appendLayer(place(item, item.x > 920 ? -91 : 91, item.y > 0.86 ? -75 : 75))
}
function remove() {
  const l = focusLayer()
  if (!chosen(l)) return
  const s = read(),
    id = selected
  selected = 0
  project.commit({ ...s, layers: s.layers.filter((l) => l.id !== id) })
  render(true)
}
function swap(id, dir) {
  const s = read(),
    layers = [...s.layers],
    i = layers.findIndex((q) => q.id === +id)
  if (i < 0 || !layers[i + dir]) return
  ;[layers[i], layers[i + dir]] = [layers[i + dir], layers[i]]
  selected = +id
  project.commit({ ...s, layers })
  render(true)
}
function toggle(id, k) {
  const l = read().layers.find((q) => q.id === +id)
  if (!l || (l.kind === 'title' && k === 'locked')) return
  selected = +id
  setLayer({ [k]: !l[k] })
  render(true)
}
function editField(name) {
  if (document.body.classList.contains('gExpand')) view()
  phase = -1
  if (!read().layers.find((l) => l.kind === 'title').show) toggle(1, 'show')
  tab = 0
  selected = 0
  if (name === 'tag') precision = 1
  render()
  const el = $('[data-gfield="' + name + '"]')
  el?.focus({ preventScroll: true })
  el?.select()
  el?.scrollIntoView({ block: 'nearest' })
}
function markPoint(l, p, s = read()) {
  return toLayer(l, p, H(s)).map((v) => round((v * 1080) / l.w, 2))
}
function pointerDown(e) {
  if (!ready || action || e.button !== 0 || !e.isPrimary || document.body.classList.contains('gShow')) return
  if (guiding()) return
  const handle = e.target.closest('[data-handle]')?.dataset.handle
  if (e.target !== art && !handle) return
  e.preventDefault()
  const p = mapPoint(e, art),
    [x, y] = p,
    s = read(),
    h = H(s)
  let l = focusLayer()
  if (drawing()) {
    const c = counts(s)
    if (c.lines >= maxStrokes || c.dots >= maxDots) {
      tell(editor().canvasFull)
      return
    }
    if (tool === 'eraser' && (!l?.strokes?.length || !chosen(l))) {
      tell(editor().chooseInk)
      return
    }
    if (l?.kind !== 'ink' || !chosen(l)) {
      if (!free('ink')) return
      l = freshInk()
      selected = l.id
    }
    const v = {
      tool,
      color: colors[ink],
      size: round(clamp((line * 1080) / l.w, 1, 180), 2),
      points: [markPoint(l, p)],
    }
    action = { type: 'draw', s, l, stroke: v, max: maxDots - c.dots }
  } else {
    if (!handle) {
      const options = s.layers.filter((q) => hit(q, x, y, h, 13)).reverse()
      l = options.find((k) => k.id === selected) || options[0] || null
    }
    selected = l?.id || 0
    l = l ? movable(l) : null
    action = { type: handle || (l ? 'drag' : 'blank'), s, l }
    if (!l) {
      shelf()
      bounds()
    }
  }
  Object.assign(action, { pointer: e.pointerId, p, latest: p })
  surface.setPointerCapture(e.pointerId)
  if (action.type === 'draw') drawPending()
  else bounds()
}
function drawPending() {
  const { s, l, stroke } = action
  const ink = { ...l, strokes: [...l.strokes, stroke] }
  action.preview = s.layers.some((a) => a.id === l.id) ? target(l.id, ink, s) : { ...s, layers: [...s.layers, ink] }
  drawPendingFrame()
}
let drawTicket = 0
function drawPendingFrame() {
  if (drawTicket) return
  drawTicket = requestAnimationFrame(() => {
    drawTicket = 0
    if (action?.preview) screen(action.preview)
  })
}
function pointerMove(e) {
  if (!action || action.pointer !== e.pointerId) return
  e.preventDefault()
  const { s, l, type, p } = action,
    h = H(s),
    z = mapPoint(e, art)
  const dx = z[0] - p[0],
    dy = z[1] - p[1]
  action.latest = z
  if ((Math.hypot(dx, dy) * art.clientWidth) / 1080 > 3) action.moved = true
  if (type === 'blank') return
  if (type === 'draw') {
    const pts = action.stroke.points
    for (const ev of [...(e.getCoalescedEvents?.() || []), e]) {
      const point = markPoint(l, mapPoint(ev, art))
      if (
        pts.length < action.max &&
        Math.hypot(pts.at(-1)[0] - point[0], pts.at(-1)[1] - point[1]) > (1.25 * 1080) / l.w
      )
        pts.push(point)
    }
    drawPending()
    return
  }
  if (!action.moved) return
  const a = p[0] - l.x,
    b = p[1] - l.y * h
  let next
  if (type === 'size') next = place(l, 0, 0, Math.hypot(a + dx, b + dy) / Math.max(1, Math.hypot(a, b)))
  else if (type === 'spin')
    next = place(l, 0, 0, 1, ((Math.atan2(b + dy, a + dx) - Math.atan2(b, a)) * 180) / Math.PI)
  else next = place(l, dx, dy)
  action.preview = target(l.id, next, s)
  drawPendingFrame()
}
function endPointer(e, cancel = false) {
  if (!action || action.pointer !== e.pointerId) return
  if (!cancel) pointerMove(e)
  const { type, preview, p, moved } = action
  action = null
  if (surface.hasPointerCapture(e.pointerId)) surface.releasePointerCapture(e.pointerId)
  if (cancel) {
    render(true)
    return
  }
  if (preview) project.commit(preview)
  if (!moved && type === 'spin') change(0, 0, 1, 15)
  if (!moved && type === 'size') change(0, 0, 1.14)
  if (!moved && type === 'blank' && tab === 0) {
    const field = fieldAt(read(), p)
    if (field) editField(field)
  }
  if (tab === 3 || drawing()) render(true)
  else {
    shelf()
    screen()
    queueMiniatures()
  }
}
surface.addEventListener('pointerdown', pointerDown)
surface.addEventListener('pointermove', pointerMove)
surface.addEventListener('pointerup', (e) => endPointer(e))
surface.addEventListener('pointercancel', (e) => endPointer(e, true))
surface.addEventListener('lostpointercapture', (e) => endPointer(e, true))
surface.oncontextmenu = (e) => e.preventDefault()
surface.ondblclick = (e) => {
  if (focusLayer()?.kind === 'label' && e.target === art && chosen()) editLabel(focusLayer())
}
for (const b of $$('[data-handle]'))
  b.onclick = (e) => {
    if (e.detail === 0 && e.isTrusted)
      change(0, 0, b.dataset.handle === 'size' ? 1.14 : 1, b.dataset.handle === 'spin' ? 15 : 0)
  }
tray.addEventListener('change', (e)=>{
  if(!e.target.matches('[data-review-date]'))return
  const date=e.target.value
  if(!dayOK(date)||e.target.validity.badInput){e.target.value=read().reviewDate;return}
  if(date!==read().reviewDate){
    project.commit({...read(),reviewDate:date},'reviewDate')
    schedule()
  }
})
tray.addEventListener('input', (e) => {
  const inp = e.target,
    k = inp.dataset.gfield
  if (k) {
    const value = inp.value,
      t = words()
    let state = k === 'goal' && guiding() ? personalise(read(), cardLanguage()) : read()
    if (k === 'goal' && guiding() && value.trim()) {
      const preset = t.choices.find((c) => c.goal === state.goal)
      if (!state.step || preset?.steps.includes(state.step)) state = { ...state, step: t.starters[0] }
    }
    project.commit({ ...state, [k]: value }, 'field-' + k)
    if (guiding()) {
      $('.gFoot').innerHTML = footer(phase, read())
      $('.gPath').innerHTML = ribbon(phase, read())
      const choice = matchChoice(read().goal, cardLanguage())
      const actions = t.choices[choice]?.steps || t.starters
      for (const b of $$('.gTopics button,.gActions button', tray)) {
        const i = Number(b.dataset.v),
          topic = b.dataset.w === 'gTopic'
        const picked = topic ? choice === i : actions[i] === read().step
        b.setAttribute('aria-pressed', String(picked))
        if (topic) {
          b.querySelector('.gChecked')?.remove()
          if (picked) b.insertAdjacentHTML('beforeend', '<i class="gChecked">' + icon('Check', 15) + '</i>')
        } else b.querySelector('i').innerHTML = picked ? icon('Check', 18) : String.fromCharCode(65 + i)
      }
    }
    if (k === 'tag') $('.gTag summary span').textContent = value || editor().subtitle
    schedule()
  } else if (inp.dataset.gsize) {
    line = +inp.value
    $('.gLine i').style.width = line * 0.51 + 2 + 'px'
  }
})
tray.addEventListener(
  'toggle',
  (e) => {
    if (e.target.classList.contains('gTag')) precision = e.target.open
  },
  true,
)
function format() {
  const d = panel(
    editor().size,
    `<div class="gSizes">${ratios.map(([, r, h], i) => tap('gSetFormat', i, editor().ratios[i], `<i style="aspect-ratio:1080/${h}"></i><b>${editor().ratios[i]}</b><span>${r}</span>`, read().ratio === i)).join('')}</div><p class="wminor">${editor().sizeHint}</p>`,
    'gFormatDialog',
  )
  on(
    {
      gSetFormat: (v) => {
        d.close()
        applyFormat(+v)
      },
    },
    d,
  )
}
const withPoster = s => posterChoices.ink ? { ...s, stamps: { ...s.stamps, book: {...posterChoices} } } : s
async function validateCard(value,check) {
  const s = parseScene(value,check)
  await checkPhotos(s.layers.map(l => l.photo).concat(s.week.photo, s.coverImage?.photo))
  return s
}
async function readSnapshot(text) {
  const packet=JSON.parse(text)
  if (packet.dd365!==workValue(null).dd365 || packet.version!==3) throw Error('format')
  return validateCard(packet.value, mediaCheck)
}
function save() {
  const s = read()
  if (!writeProject(withPoster(s), '年度目標設定') || read() !== s) return
  if (daily?.active()) return tell(dailyCopy().localBackup)
  if (!project.dirty()) return tell(words().saved)
  pendingDownload = s
  progressNotice()
}
function confirmDownload() {
  if (!pendingDownload || pendingDownload !== read()) return
  project.saved()
  tell(words().confirmedDownload)
}
async function startCard(s, restored=false, recovering=false) {
  if (!restored && daily?.active() && !(await daily.allowReplace())) return false
  if (!restored && !(await project.mayLeave())) return false
  if (document.body.classList.contains('gExpand')) view()
  phase = -1
  paperTab = 0
  posterChoices = { ...s.stamps.book }
  photoTicket++
  clearArt()
  selected = 0
  tab = 0
  action = null
  precision = 0
  project.reset(s,restored,recovering)
  if (restored) await reload()
  if (daily?.active() || restored) return true
  try {
    history.replaceState(null, '', '#' + s.code)
  } catch {}
  return true
}
function loadCard(d, after) {
  return readProject(
    validateCard,
    async (s) => {
      if ((d && !d.open) || !(await startCard(s))) return
      d?.close()
      after?.()
    },
  )
}
function files() {
  const t = words()
  const d = panel(
    editor().myFiles,
    `<div class="gOps">
 ${btn('gSave', editor().save, 'Save', 'fill') + btn('gOpen', editor().open, 'FolderOpen') + btn('gStart', editor().new, 'FilePlus2') + btn('gReset', editor().reset, 'Trash2', 'ghost')}</div>
 <p class="wminor">${esc(t.fileTip)}</p>
 <p class="wminor">${editor().private}</p>`,
    'gFile',
  )
  on(
    {
      gSave: () => {
        d.close()
        save()
      },
      gOpen: () => loadCard(d),
      gStart: async () => {
        if (await startCard(scene(4))) d.close()
      },
      gReset: async () => {
        if (
          await confirmBox(
            editor().askClear,
            editor().clearWarning,
            editor().clear,
          )
        ) {
          if (!daily?.active()) project.saved()
          if (await startCard(scene(4))) d.close()
        }
      },
    },
    d,
  )
}
function view() {
  const open = document.body.classList.toggle('gExpand')
  const b = $('[data-w=gView]'),
    label = open ? editor().collapse : editor().expand
  b.setAttribute('aria-label', label)
  b.setAttribute('aria-pressed', open)
  b.innerHTML = icon(open ? 'Minimize2' : 'Maximize2') + '<span>' + label + '</span>'
  b.classList.toggle('pale', open)
  b.classList.toggle('ghost', !open)
  shelf()
  scaleBoard()
}
async function sharing() {
  const s = read()
  if (!ready) await painterReady
  if (!photoReady(s)) await loadPhotos(s)
  if (!photoReady(s) || s !== read()) return
  shareCard(
    s,
    (i) => (i === s.ratio ? s : { ...s, ratio: i, layers: s.layers.map((q) => fitInside(movable(q), ratios[i][2])) }),
    words(),
    (card, t, surface) => studioForCard(card, t, surface, false),
  )
}
function studioForCard(card, t, source, stamping) {
  posterStudio(card, t, source, posterChoices, {
    stamping,
    project,
    save,
    choose: () => goPhase(1),
    resume: (d) =>
      loadCard(d, () => {
        $('.gShareDialog[open]')?.close()
        openBook()
      }),
  })
}
async function openPoster(stamping = false) {
  const s = read()
  if (!ready) await painterReady
  if (!photoReady(s)) await loadPhotos(s)
  if (s === read() && photoReady(s) && !$('.gPoster[open]')) {
    // Finish any pending input frame before the child opens the print view.
    screen(s)
    studioForCard(s, words(), art, stamping)
  }
}
function newInk() {
  const l = read().layers.find((q) => q.kind === 'ink' && chosen(q) && !q.strokes.length)
  if (l) return pickTab(2, l.id)
  tab = 2
  tool = tool === 'eraser' ? 'pen' : tool
  appendLayer(freshInk())
}
const chooseTemplate = () => templateBook(read(), (i) => startCard(scene(i)), openGallery)
function goPhase(v) {
  if (document.body.classList.contains('gExpand')) view()
  topicView = null
  phase = +v
  tab = selected = 0
  render()
  $('.gLead h2', tray)?.focus({ preventScroll: true })
}
function changed(control, next) {
  const target = control?.dataset
  if (next) project.commit(next)
  render(true)
  if (target) {
    const selector = '[data-w="' + target.w + '"]' + (target.v !== undefined ? '[data-v="' + target.v + '"]' : '')
    const button = $(selector, tray)
    button?.focus({ preventScroll: true })
    if (button && control.matches('.gAddPaper')) button.scrollIntoView({ block: 'nearest' })
  }
}
function addCover() {
  const t = words()
  filePicker('image/png,image/jpeg,image/webp', async (file) => {
    const ticket = ++photoTicket
    try {
      tell(t.loading)
      const { image, coverImage } = await coverPhoto(file, t)
      if (ticket !== photoTicket) return
      keepCover(coverImage.photo, image)
      project.commit({ ...read(), coverImage })
      paperTab = 0
      await reload()
      $('.gMyPhoto')?.scrollIntoView({ block: 'nearest' })
      tell(t.added)
    } catch (error) {
      if (ticket === photoTicket) tell([t.tooBig, t.wrong].includes(error.message) ? error.message : t.failed)
    }
  })
}
function openGallery() {
  if (!ready || !photoReady(read()) || $('dialog[open]')) return
  const current = read(), lang = cardLanguage(), t = words(), info = t.gallery
  const examples = maySuggest(current)
  const cards = looks.map((_,i) => applyLook(current, i, lang))
  const message = examples ? info.hint : info.keep + (current.coverImage ? ' ' + info.photo : '')
  const body = `<p class="gLookHelp" id="gLookHint">${esc(message)}</p>
    <div class="gLookGrid" style="--lookRatio:1080 / ${H(current)}">
      ${cards.map((s,i) => {
        const title = t.papers[s.theme]
        const active = !current.coverImage && ['layout','theme','paperTint','paperStyle'].every(k => current[k] === s[k])
        return `<button type="button" data-w="gLook" data-v="${i}" aria-pressed="${!!active}"
           aria-label="${esc([info.choose, title, t.layouts[s.layout], ...(examples ? [s.goal] : [])].join(' · '))}">
          <canvas aria-hidden="true"></canvas><span>${esc(title)}</span>${active ? icon('Check',18) : ''}
        </button>`
      }).join('')}
    </div>`
  const dialog = panel(info.title, body, 'gLookSheet')
  dialog.setAttribute('aria-describedby', 'gLookHint')
  for (const [i,c] of $$('.gLookGrid canvas',dialog).entries()) drawCard(c,cards[i],null,432)
  on({gLook:(v) => {
    const card = cards[+v]
    if (!card || current !== read()) return dialog.close()
    photoTicket++
    dialog.close()
    project.commit(card)
    if (current.coverImage) loadPhotos(card)
    paperTab = 0
    if (examples && guiding()) goPhase(1)
    else {
      render(true)
      $('[data-w=gGallery]',tray)?.focus({preventScroll:true})
      tell(info.styled)
    }
  }},dialog)
}
const openBook = () => openPoster(true)
on({
  gUndo: () => project.go(),
  gRedo: () => project.go(true),
  gTab: (v) => pickTab(+v),
  gFile: files,
  gResume: () => loadCard(),
  gSaveNow: save,
  gDaily: () => daily?.open(),
  gConfirmDownload: confirmDownload,
  gFormat: format,
  gView: view,
  gShare: sharing,
  gTemplates: chooseTemplate,
  gPhase: goPhase,
  gGuide: () => goPhase(0),
  gDirect: () => pickTab(0, 0),
  gNext: () => {
    if (phase < 2) return goPhase(phase + 1)
    pickTab(0, 0)
    if (daily?.active()) return daily.today()
    tell(words().continueArt)
    $('[data-w=gTab]')?.focus({ preventScroll: true })
  },
  gGoalGroup: (v,b) => {
    if (!groups[+v] || phase !== 1) return
    topicView = +v
    changed(b, null)
  },
  gTopic: (v, b) => {
    topicView = null
    changed(b, chooseGoal(read(), +v, cardLanguage()))
  },
  gFirst: (v, b) => {
    const t = words(),
      choice = matchChoice(read().goal, cardLanguage())
    const step = (t.choices[choice]?.steps || t.starters)[+v]
    changed(b, step === read().step ? null : { ...read(), step })
  },
  gToPaper: () => {
    pickTab(0, 0)
    const target = $('.gChooser', tray)
    target.scrollIntoView({ block: 'start' })
    $('button', target).focus({ preventScroll: true })
  },
  gWallMode: (v, b) => {
    paperTab = +v
    changed(b)
  },
  gFlip: flipLayout,
  gLayout: (v, b) => {
    const s = read()
    if (s.layout === +v) return
    project.commit(withLayout(s, +v))
    for (const card of $$('[data-w=gLayout]', tray)) card.setAttribute('aria-pressed', String(card === b))
    screen()
  },
  gPaper: (v, b) => {
    photoTicket++
    const s = read()
    changed(b, s.theme !== +v || s.coverImage ? { ...s, theme: +v, coverImage: null } : null)
    if (s.coverImage) loadPhotos(read())
  },
  gPaperStyle: (v, b) => changed(b, +v === read().paperStyle ? null : { ...read(), paperStyle: +v }),
  gPaperTint: (v, b) => changed(b, +v === read().paperTint ? null : { ...read(), paperTint: +v }),
  gGallery: openGallery,
  gUpload: addCover,
  gNoCover: () => {
    photoTicket++
    project.commit({ ...read(), coverImage: null })
    return reload()
  },
  gAdjust: () => {
    const img = coverOf(read())
    if (img) adjustCover(read(), img, words(), (coverImage) => changed(null, { ...read(), coverImage }))
  },
  gStamps: openBook,
  gPoster: () => openPoster(),
  gBook: () => weekBook(project, save, words()),
  gCollection: (v) => {
    collection = +v
    render()
  },
  gStick: (v) => appendLayer({ kind: 'sticker', item: +v, w: +v >= 48 ? 271 : 225 }),
  gLabel: () => editLabel(),
  gEditLabel: () => editLabel(focusLayer()),
  gPhoto: () => {
    if (free('photo'))
      takePhoto((photo) => appendLayer({ kind: 'photo', photo, w: 285, r: -5 }), { title: editor().photoSticker })
  },
  gNewInk: newInk,
  gFullColor: () => {
    ink = (ink + 1) % colors.length
    if (tool === 'eraser' || tool === 'rainbow') tool = 'pen'
    shelf()
  },
  gTool: (v) => {
    tool = v
    render(true)
  },
  gColor: (v) => {
    ink = +v
    if (tool === 'eraser' || tool === 'rainbow') tool = 'pen'
    render(true)
  },
  gInkPick: (v) => {
    const l = read().layers.find((l) => l.id === +v)
    if (!chosen(l)) {
      tell(editor().showLayer)
      return
    }
    pickTab(2, +v)
  },
  gInkMove: () => pickTab(3),
  gInkClear: async () => {
    if (await confirmBox(editor().askInk, editor().inkSafe, editor().clearInk)) {
      setLayer({ strokes: [] })
      render(true)
    }
  },
  gChoose: (v) => {
    selected = +v
    render(true)
  },
  gShow: (v) => toggle(v, 'show'),
  gLock: (v) => toggle(v, 'locked'),
  gWrite: () => editField('goal'),
  gRaise: (v) => swap(v, 1),
  gLower: (v) => swap(v, -1),
  gGrow: () => change(0, 0, 1.15),
  gShrink: () => change(0, 0, 0.87),
  gTurn: () => change(0, 0, 1, 15),
  gClone: duplicate,
  gDeselect: () => {
    selected = 0
    render(true)
  },
  gRemove: remove,
})
document.addEventListener('keydown', (e) => {
  if (action || $('dialog[open]') || document.body.classList.contains('wstage')) return
  const k = e.key.toLowerCase(),
    meta = e.ctrlKey || e.metaKey
  if (meta && k === 's') {
    e.preventDefault()
    save()
    return
  }
  if (e.target.matches('input,textarea,select')) return
  if (browsing() && !meta && !e.altKey && !e.shiftKey && (k === 'arrowleft' || k === 'arrowright')) {
    e.preventDefault()
    flipLayout(k === 'arrowleft' ? -1 : 1)
    if (e.target.matches('[data-w=gLayout]'))
      $('[data-w=gLayout][aria-pressed=true]', tray)?.focus({ preventScroll: true })
    return
  }
  if (meta && k === 'z') {
    e.preventDefault()
    project.go(e.shiftKey)
    return
  }
  if (k === 'escape' && document.body.classList.contains('gExpand')) {
    view()
    return
  }
  if (!chosen() || drawing()) return
  const step = e.shiftKey ? 25 : 6
  const move = { arrowup: [0, -step], arrowdown: [0, step], arrowleft: [-step, 0], arrowright: [step, 0] }
  if (Object.hasOwn(move, k)) {
    e.preventDefault()
    change(...move[k])
  }
  if (k === 'delete' || k === 'backspace') {
    e.preventDefault()
    remove()
  }
  if (k === 'escape') {
    selected = 0
    render(true)
  }
  if (meta && k === 'd') {
    e.preventDefault()
    duplicate()
  }
})
export function extend() {
  let lang = cardLanguage()
  const languageChange = new MutationObserver(() => {
    if (lang !== cardLanguage() && ready) {
      lang = cardLanguage()
      daily?.languageChanged()
      localiseTools()
      sync()
      render(true)
    }
  })
  languageChange.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['lang'] })
  followCode(
    codes,
    () => read().code,
    (i) => startCard(scene(i)),
  )
  // WebKit can deliver an intermediate desktop width while changing to the
  // stacked layout. Resize the card after the grid has settled, not while
  // its parent is still delivering size notifications.
  let resizeFrame = 0
  resize = new ResizeObserver(() => {
    if (resizeFrame) return
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0
      scaleBoard()
    })
  })
  resize.observe($('#gFrame'))
  painterReady.then(() => {
    for (let i = 0; i < papers.length; i++) texture.push(wallpaper(i))
    ready = true
    lang = cardLanguage()
    localiseTools()
    sync()
    render()
    daily=attachDaily({
      project, save, start:startCard, decode:readSnapshot, entry,
      ink:()=>posterChoices.ink,
      pack:value=>JSON.stringify({...workValue(withPoster(value)),locale:cardLanguage()}),
      resume:(card,guide)=>{
        if (!guide) pickTab(0,0)
        else goPhase(sampleFor(card) ? 0 : !card.goal.trim() ? 1 : 2)
      },
      week:()=>weekBook(project,save,words()),
      book:()=>{
        const date=new Date()
        posterChoices.mode='day'
        posterChoices.day=date.getFullYear()===2027?date.getMonth():0
        return openBook()
      },
    })
    document.body.dataset.ready = 'yes'
    if (studio === 'gallery' && openCode() === 0 && galleryId === null) openGallery()
    if (studio === 'stamps') openBook()
    if (studio === 'poster') openPoster()
  })
  return {
    getCode: () => read().code,
    prepare: () => {
      document.body.classList.add('gShow')
      bounds()
    },
    leave: () => {
      document.body.classList.remove('gShow')
      bounds()
    },
  }
}
