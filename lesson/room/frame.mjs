import { createTour } from './tour.mjs'
import { text, mins, clockValue, prepTime, lessonAt } from './model.mjs'
import { historyKey, nativeFor } from './native.mjs'
import { entryLocale, toolbarKeys } from './boundary.mjs'
import { download, pageHTML, printPreview, teacherNotes } from './records.mjs'
import { sheetPDF } from './sheet-pdf.mjs'
import { boardSession } from './board.mjs'
import { glyph } from './glyphs.mjs'
import { graphicsURL, modeFor } from './graphics.mjs'
import { dd365Texts, dd365Lessons, dailyWords } from '../../lib/i18n.ts'
import { skin, light, night, icon } from './skin.mjs'

const stepKey = ['ask', 'doIt', 'explain']
const esc = text
const $ = (root, sel) => root.querySelector(sel)
const resolveRoute = (root, id) => [...root.querySelectorAll('[data-kit]')].find((b) => b.dataset.kit === id)
export function mount(view, spec) {
  const localSteps = new Map()
  let a = dd365Lessons[view]
  const stage = document.querySelector('[data-dd365-work]')
  if (!stage || !a || document.querySelector('dd365-desk')) return
  const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
  const review = document.documentElement.hasAttribute('data-dd365-review')
  const native = nativeFor(spec)
  const loc = entryLocale === 'en' ? 'en' : 'zh-HK'
  let lang = loc,
    t = dd365Texts[lang]
  let duration = 10,
    step = 0,
    panel = '',
    returnFocus = '',
    last = '',
    currentNav = [],
    toastClock
  const rootLesson = dd365Lessons[view]
  let displayed = '',
    currentSource = null,
    currentCode = ''
  const projects = new Map()
  const unsaved = () => projects.size > 0
  const incomingCase = (source) => {
    const hash = location.hash.slice(1)
    if (source.id === '004') return document.querySelector('.mIsland[open]') ? 'L01' : hash.toUpperCase()
    if (source.id === '003')
      return (document.querySelector('.blockstage')?.dataset.exercise) || hash.toUpperCase()
    if (source.id === '005')
      return document.body.classList.contains('mvEdit')
        ? 'movie'
        : (document.querySelector('.pScenes')?.dataset.exercise) || hash.toUpperCase()
    if (source.id === '006') {
      const selector = source.view === 'rain' ? '.terrain[data-exercise]' : '#mapPane[data-exercise]'
      return (document.querySelector(selector)?.dataset.exercise) || hash.toUpperCase()
    }
    if (source.id === '007') {
      if (document.body.classList.contains('examOpen'))
        return (
          document.querySelector('#examLab')?.dataset.exercise ||
          document.querySelector('#examLab')?.dataset.code ||
          hash.toUpperCase()
        )
      if (document.body.classList.contains('exploring') && document.querySelector('#mathLab')?.dataset.exercise)
        return document.querySelector('#mathLab').dataset.exercise
      const family = document.querySelector('#mathLab')?.dataset.kind
      return { circle: 'F01', graph: 'F02', triangle: 'F03', ray: 'F04', force: 'F05' }[family] || hash.toUpperCase()
    }
    return source.code
  }
  let cast = null,
    other = null,
    mirror = null,
    printing = null
  const host = document.createElement('dd365-bar')
  const rail = host.attachShadow({ mode: 'open' })
  const overlay = document.createElement('dd365-desk'),
    root = overlay.attachShadow({ mode: 'open' })
  const attr = 'data-dd365-v2'
  const button = (k, label, sym, css = '', more = '') =>
    `<button type="button" data-kit="${esc(k)}" class="${css}" ${more}>${glyph(sym)}<span>${esc(label)}</span></button>`
  const ib = (k, label, sym, css = '', more = '') =>
    `<button type="button" data-kit="${esc(k)}" aria-label="${esc(label)}" title="${esc(label)}" class="ix ${css}" ${more}>${glyph(sym, 21)}</button>`
  const row = (k, title, sym, sub = '', cl = '') =>
    `<button type="button" class="row ${cl}" data-kit="${k}"><i>${glyph(sym, 21)}</i><strong>${esc(title)}${sub ? ' <small>' + esc(sub) + '</small>' : ''}</strong>${glyph('go', 16)}</button>`
  const caption = (x) => esc(x[lang])
  const img = (cls = '') => `<img src="${icon}" alt="" class="icon ${cls}">`
  const mark = (dark = false) => `<img src="${dark ? night : light}" class="logo" alt="Open Starling 365">`
  const dots = (x, i) => `<span class="tag ${i ? 'alt' : ''}">${x}</span>`
  const pageURL = () =>
    review || location.protocol === 'file:'
      ? new URL(location.pathname + (a.start.includes('#') ? '#' + a.start.split('#')[1] : ''), location.href).href
      : location.origin + (base || '/') + a.start
  // Only the local activity and teaching step determine the displayed plan.
  const planKey = () => JSON.stringify([a.view, currentCode, step, duration, lang])
  const modeClass = a.dark ? 'dark' : 'light'
  const short = matchMedia('(max-width: 760px) and (max-height: 670px), (max-width: 580px) and (max-height: 740px)')
  const style = `<style>${skin}</style>`
  rail.innerHTML = style + '<div class="strip ' + modeClass + '"></div>'
  root.innerHTML =
    style +
    `<dialog id="desk" class="drawer" aria-labelledby="dd365-dialog-title"></dialog><aside class="workReceipt" hidden role="status"></aside><div class="toast" hidden role="status" aria-live="polite"></div>`
  const box = $(root, 'dialog'),
    toast = $(root, '.toast')
  const tour = createTour({
    root, rail, box,
    language: () => lang,
    nav: () => currentNav,
    presenting: () => Boolean(cast && !other),
  })
  const receipt = $(root, '.workReceipt')
  const projectName = (channel) =>
    a.id === '005'
      ? (channel === 'movie' ? t.filmName : t.storyName) + ' · '
      : a.id === '007'
        ? (channel === 'practice' ? t.notebookName : t.bookName) + ' · '
        : ''
  function paintReceipt() {
    const active = [...projects.values()].find((item) => item.confirm && !item.later)
    receipt.hidden = !active
    if (!active) {
      receipt.replaceChildren()
      return
    }
    receipt.innerHTML =
      '<div><b>' +
      projectName(active.channel) +
      t.stillWorking +
      '</b><p>' +
      t.checkProject +
      '</p></div><div class="pair">' +
      button('defer.' + active.channel, t.again, '', 'quiet') +
      button('confirmed.' + active.channel, t.confirmed, 'ok', 'primary') +
      '</div>'
  }
  window.addEventListener('dd365:project', (e) => {
    const item = e.detail
    if (!item || !['project', 'movie', 'goal', 'practice'].includes(item.channel)) return
    e.preventDefault()
    if (item.dirty) projects.set(item.channel, item)
    else projects.delete(item.channel)
    paintReceipt()
    schedule()
  })
  const bar = $(rail, '.strip')
  for (const el of [host, overlay]) {
    el.style.setProperty('--day', a.accent)
    el.lang = lang
  }
  document.body.append(overlay)
  function tell(msg) {
    clearTimeout(toastClock)
    const el = (box.open && $(box, '.feedback')) || toast
    el.hidden = false
    el.textContent = msg
    toastClock = setTimeout(() => {
      el.textContent = ''
      el.hidden = true
    }, 4200)
  }
  function hide() {
    endPrint()
    if (panel === 'invalidTask') {
      try {
        const url = new URL(location.href)
        if (url.hash && !spec.validQuestionCode(url.hash.slice(1))) {
          url.hash = ''
          history.replaceState(history.state, '', url)
        }
      } catch { /* A file viewer can restrict history changes. */ }
    }
    const which = returnFocus
    if (box.open) box.close()
    overlay.removeAttribute('open')
    panel = ''
    box.replaceChildren()
    if (which) resolveRoute(rail, which)?.focus({ preventScroll: true })
  }
  async function act(route) {
    hide()
    if (!(await native.fire(route))) tell(t.error)
    requestAnimationFrame(sync)
  }
  function options() {
    const key = native.current()
    return (key.files || []).filter((r) => native.has(r.action))
  }
  // Only a subject's own bounded numeric decoder can promote a custom exercise.
  // The local lesson follows only the exercise currently on screen.
  function resolveLesson(source, code) {
    const custom = spec.activity?.(code)
    if (!custom || custom.code !== code || !/^[-A-Za-z0-9]{1,25}$/.test(code)) return lessonAt(source, code)
    const baseLesson = lessonAt(source, custom.base)
    if (baseLesson.code !== custom.base) return source
    const next = {
      ...baseLesson,
      code,
      start: '#' + code,
      numeric: true,
      limit: { 'zh-HK': dd365Texts['zh-HK'].customActivity, en: dd365Texts.en.customActivity },
    }
    if (custom.ask) next.ask = custom.ask
    if (custom.doIt) next.doIt = custom.doIt
    if (custom.teacher) next.coach = [custom.teacher[0], next.coach[1], custom.teacher[1]]
    if (custom.data)
      next.ask = { 'zh-HK': custom.data + '。' + next.ask['zh-HK'], en: custom.data + '. ' + next.ask.en }
    return next
  }
  // Only visible teacher tools follow a change of exercise. Repaint once per
  // transition, keep the same step and restore focus and scroll position.
  function refreshOpen() {
    if (!box.open || !['plan', 'lab', 'printing'].includes(panel) || displayed === planKey()) return
    const key = root.activeElement?.dataset.kit || ''
    const y = $(box, '.body')?.scrollTop || 0
    if (panel === 'printing') printPage()
    else if (panel === 'lab') lab()
    else teacher(key, true)
    if (key) resolveRoute(box, key)?.focus({ preventScroll: true })
    if ($(box, '.body')) $(box, '.body').scrollTop = y
  }

  function sync() {
    tour.schedule()
    bar.lang = lang
    const source = rootLesson.rain && document.body.classList.contains('rain') ? rootLesson.rain : rootLesson
    const code = incomingCase(source)
    // Keep the projected example steady during a demonstration.
    if (!cast && (currentSource !== source || code !== currentCode)) {
      const next = resolveLesson(source, code)
      if (a.view !== next.view) {
        localSteps.set(a.view, step)
        if (!['plan', 'lab', 'printing'].includes(panel)) step = localSteps.get(next.view) ?? 0
      }
      currentSource = source
      currentCode = code
      a = next
      last = ''
      refreshOpen()
    }
    const cfg = native.current()
    const head = [...stage.querySelectorAll(cfg.head)].find((x) => !x.closest('[hidden]'))
    if (!head) return
    if (head !== host.parentElement) {
      if (host.parentElement) host.parentElement.removeAttribute(attr)
      head.append(host)
      head.setAttribute(attr, a.id)
    }
    const nav = native.tabs(cfg)
    const canUndo = native.has(cfg.undo),
      undoEnabled = native.can(cfg.undo),
      redo = native.can(cfg.redo)
    for (const item of nav) {
      if (a.id === '026' && item.route === 'd:home') item.label = t.chapters
      if (a.id === '012' && document.body.dataset.view === 'live' && item.route.includes('nav:editor'))
        item.active = false
    }
    const dirty = unsaved()
    const fileLabel = t.files + (dirty ? ' · ' + t.stillWorking : '')
    // Preserve focus and scroll position when the first edit enables Undo.
    // Replacing the whole header can shift a short WebKit window by a full row.
    const key = JSON.stringify([lang, nav, canUndo, !!other, short.matches])
    if (key === last) {
      if (canUndo) resolveRoute(rail, 'undo').disabled = !undoEnabled
      resolveRoute(rail, 'redo').hidden = !redo
      const files = resolveRoute(rail, 'files')
      files.classList.toggle('needsSave', dirty)
      if (files.title !== fileLabel) {
        files.title = fileLabel
        files.setAttribute('aria-label', fileLabel)
      }
      return
    }
    last = key
    const focussed = rail.activeElement?.dataset.kit
    currentNav = nav
    const undo = canUndo
      ? ib('undo', t.undo, 'undo', '', undoEnabled ? '' : 'disabled')
      : ib('restart', t.restart, 'again')
    const quick = a.type === 'lab'
      ? button('lab', t.lab, 'card', 'quick', 'aria-haspopup="dialog" title="' + t.lab + '" aria-label="' + t.lab + '"')
      : ''
    const control = `<div role="group" class="global" aria-label="${t.common}">${undo}${ib('redo', t.redo, 'redo', 'redo', redo ? '' : 'hidden')}${quick}${button('files', t.files, 'file', 'tool' + (dirty ? ' needsSave' : ''), 'aria-haspopup="dialog" title="' + fileLabel + '" aria-label="' + fileLabel + '"')}${button('tour', t.tutorial, 'tour', 'tool teacher tourButton', 'aria-haspopup="dialog" aria-pressed="false" title="' + esc(t.tutorial) + '" aria-label="' + esc(t.tutorial) + '"')}<button type="button" data-kit="language" title="${t.lang}" aria-label="${t.language} · ${t.lang}" class="lang">${t.language}</button></div>`
    bar.innerHTML = `<div class="line ${nav.length ? '' : 'noStageNav'}" data-count="${nav.length}">
   <div class="lockup">${review ? `<a class="logolink" href="../../index.html#day-${a.day}" target="_blank" rel="noopener noreferrer" aria-label="${t.back}">${mark(a.dark)}</a>` : `<span class="logolink">${mark(a.dark)}</span>`}
    <button type="button" class="name" data-kit="about" title="${t.about}" aria-description="${t.about}" aria-haspopup="dialog">${img()}<span><small>${a.day} <i></i> ${caption(a.subject)}</small><b>${caption(a.title)}</b></span>${glyph('down', 15)}</button></div>
   ${nav.length ? `<nav aria-label="${t.actions}">${nav.map((n, i) => `<button type="button" data-kit="subject.${i}" ${n.active ? 'aria-pressed="true"' : ''} ${n.disabled ? 'disabled' : ''} title="${esc(n.label)}" aria-label="${esc(n.label)}">${n.sound ? glyph('sound') : esc(n.label)}</button>`).join('')}</nav>` : ''}${control}</div>`
    if (short.matches && nav.length && !(['004', '005'].includes(a.id) && innerHeight >= 500)) {
      $(bar, 'nav').hidden = true
      const name = $(bar, '.name')
      name.classList.add('opensMenu')
      name.querySelector('small').textContent = a.day + '　/　' + t.actions
      name.title = t.actions
      name.setAttribute('aria-description', t.actions)
    }
    if (focussed) resolveRoute(rail, focussed)?.focus({ preventScroll: true })
  }
  // Reattach only when the subject replaces its own header. A shadow root prevents the subject's
  // delegated handlers and general button selectors from binding to any common control.
  let frame = 0
  function schedule() {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        sync()
      })
  }
  const watch = new MutationObserver((changes) => {
    if (
      changes.some(
        (m) =>
          (m.type === 'childList' &&
            m.target.nodeType === 1 &&
            (m.target.closest('header') ||
              [...m.addedNodes].some(
                (n) => n.nodeType === 1 && n.matches('header, #app, #root, #studio, #w4, .fs-work, main')
              ))) ||
          (m.type === 'attributes' &&
            (m.attributeName === 'data-exercise' ||
              m.target.nodeName === 'BUTTON' ||
              m.target.matches('body,#app,#root,#w4,header,#studio,#screen')))
      )
    )
      schedule()
  })
  watch.observe(stage, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['disabled', 'aria-pressed', 'aria-current', 'hidden', 'class', 'data-exercise'],
  })
  watch.observe(document.body, { attributes: true, attributeFilter: ['class'] })
  document.addEventListener('click', schedule, true)
  window.addEventListener('hashchange', (event) => {
    if (event.newURL && event.newURL !== location.href) return
    schedule()
    warnInvalidCode()
  })
  window.addEventListener('pageshow', schedule)
  short.addEventListener('change', schedule)
  function present(title, body, type = '', focus = '', preserve = false) {
    endPrint()
    displayed = planKey()
    box.removeAttribute('aria-label')
    const y = preserve ? $(box, '.body')?.scrollTop || 0 : 0
    box.className = 'drawer ' + type
    box.innerHTML = `<div class="inner">
   <div class="head"><div class="hd">${img()}<div><small>${a.day}　/　${caption(a.title)}</small><h2 id="dd365-dialog-title">${esc(title)}</h2></div></div>${ib('close', t.close, 'x', 'close')}</div>
   ${body}<div role="status" aria-live="polite" hidden class="feedback"></div></div>`
    if (!box.open) {
      box.showModal()
      overlay.setAttribute('open', '')
    }
    const el = (focus && resolveRoute(box, focus)) || resolveRoute(box, 'close')
    el?.focus({ preventScroll: true })
    if ($(box, '.body')) $(box, '.body').scrollTop = y
    box.scrollTop = 0
  }
  const main = (x) => `<div class="body">${x}</div>`
  const foot = (x) => `<div class="foot">${x}</div>`
  const hint = (s, ico = 'info') => `<div class="hint">${glyph(ico, 17)}<span>${esc(s)}</span></div>`
  const title = (s) => `<h3>${esc(s)}</h3>`
  const tags = () => `<div class="tags">${dots(t['team' + a.team])}${dots(caption(a.subject), true)}</div>`
  function showFiles() {
    panel = 'files'
    const cfg = native.current()
    const tools = options()
    const canSave = cfg.save && native.has(cfg.save)
    const device = a.id==='001' && document.body.classList.contains('dyPersonal') ? dailyWords[lang] : null
    const receipts = [...projects.values()]
      .filter((item) => item.confirm)
      .map(
        (item) =>
          hint(projectName(item.channel) + t.checkProject) +
          button('confirmed.' + item.channel, t.confirmed, 'ok', 'soft wide')
      )
      .join('')
    const channel =
      a.id === '005' && document.body.classList.contains('mvEdit')
        ? 'movie'
        : a.id === '007' && document.body.classList.contains('examOpen')
          ? 'practice'
          : 'project'
    const otherStudio = a.id === '005' && (channel === 'movie' ? 'project' : 'movie')
    present(
      t.filesTitle,
      main(
        (canSave
          ? title(projectName(channel) + t.continue) +
            '<div class="pair">' +
            button('save', device ? device.backup : t.save, 'save', projects.size ? 'primary' : 'soft') +
            button('open', t.open, 'open', 'soft') +
            '</div>' +
            hint(device ? device.privateHint : t.noAuto, 'lock') +
            (device ? row('daily',device.daily,'lock',device.settings) : '')
          : '') +
          (otherStudio
            ? hint(t.storySeparate) +
              (projects.has(otherStudio)
                ? row('otherStudio', projectName(otherStudio) + t.stillWorking, 'undo', t.alsoOpen)
                : '')
            : '') +
          (a.id === '007'
            ? hint(t.practiceHint) +
              [...projects.keys()]
                .filter((k) => !canSave || k !== channel)
                .map((k) => row('openWork.' + k, projectName(k) + t.stillWorking, 'go'))
                .join('')
            : '') +
          receipts +
          (tools.length
            ? title(t.work) +
              tools
                .filter((file) => !canSave || a.id !== '001' || !cfg.save.startsWith(file.action + '>'))
                .map((file) => row('output.' + tools.indexOf(file), file.caption[lang], 'image'))
                .join('')
            : '') +
          (native.can(cfg.redo) ? row('redo', t.redo, 'redo') : '') +
          hint(device ? device.bookmark : canSave ? t.fileHint : t.tip, 'lock')
      ),
      'compact'
    )
  }
  function alternative() {
    const current = document.documentElement.dataset.dd365Graphics
    if (!modeFor(a.id) || !current) return ''
    const lightView = current === 'light'
    const next = graphicsURL(pageURL(), lightView ? 'full' : 'light')
    return (
      title(t.graphics) +
      (lightView ? hint(t.flatOn) : '') +
      '<a class="soft wide" href="' +
      esc(next) +
      '" target="_blank" rel="noopener noreferrer">' +
      glyph('second') +
      (lightView ? t.depth : t.flat) +
      '</a>' +
      hint(t.alternate)
    )
  }
  function about() {
    panel = 'about'
    const shortcuts =
      $(bar, 'nav')?.hidden && currentNav.length
        ? title(t.actions) +
          currentNav.map((n, i) => row('subject.' + i, n.label, n.sound ? 'sound' : 'play')).join('') +
          title(t.about)
        : ''
    present(
      t.about,
      main(
        shortcuts +
          `<div class="identity">${tags()}<h3>${caption(a.ask)}</h3><p>${caption(a.expect)}</p></div>` +
          row('desk', t.room, 'teach', other ? t.status : t.planForTeachers) +
          row('files', t.filesTitle, 'file') +
          (native.has(native.current().demo) ? row('demo', t.demo, 'expand', t.showWorkHint) : '') +
          row('restart', t.restart, 'again') +
          alternative() +
          hint(t.shortcuts)
      ),
      'compact'
    )
  }
  function startOver() {
    panel = 'restart'
    const reset = native.current().reset
    present(
      t.restart,
      main(
        `<p>${t.retryBody}</p><a class="primary wide" href="${esc(pageURL())}" rel="noopener noreferrer" target="_blank">${glyph('second')}${t.fresh}</a>` +
          (reset ? row('reset', t.retry, 'again') : '') +
          row('files', t.filesTitle, 'file')
      ),
      'compact'
    )
  }
  function preset(withScope = true) {
    if (!a.topic) return ''
    const category = t['type' + a.type[0].toUpperCase() + a.type.slice(1)]
    const heading = [category, a.topic[lang]].join('　/　')
    return '<div class="preset"><b>' + esc(heading) + '</b>' + (withScope ? esc(t.localHint) : '') + '</div>'
  }
  function lab() {
    panel = 'lab'
    present(
      t.labTitle,
      main(
        preset(false) +
          '<div class="steps">' +
          stepKey
            .map(
              (k, i) =>
                '<button class="step" data-kit="inquire.' +
                i +
                '" aria-pressed="' +
                (step === i) +
                '"><span class="number">' +
                (i + 1) +
                '</span><strong><small>' +
                t['step' + i] +
                '</small>' +
                caption(a[k]) +
                '</strong>' +
                glyph(step === i ? 'ok' : 'go', 16) +
                '</button>'
            )
            .join('') +
          '</div>' +
          (a.id === '007' && /^F0[1-5](?:-|$)/.test(a.code) && native.has('w:mathCompare')
            ? row('runTrial', t.overlayTrial, 'play')
            : '') +
          hint(t.exploreHint, 'info')
      ) + foot(button('close', t.startHere, 'play', 'primary wide')),
      'teacherPane'
    )
  }
  function prep() {
    const guidance = teacherNotes(a, t, lang, duration)
    return `<div class="chooser"><div><strong>${t.length}</strong><small>${t['team' + a.team]}</small></div><div class="seg">${[5, 10, 20].map((n) => button('time.' + n, n + ' ' + t.minutes, '', '', 'aria-pressed="' + (duration === n) + '"')).join('')}</div></div>
   <div class="steps">${stepKey.map((k, i) => `<button class="step" data-kit="step.${i}" aria-pressed="${step === i}"><span class="number">${i + 1}</span><strong><small>${t['step' + i]} <em>${mins(duration)[i]} ${t.minutes}</em></small>${caption(a[k])}</strong>${glyph(step === i ? 'ok' : 'go', 16)}</button>`).join('')}</div>
   <div class="result">${glyph('star')}<div><b>${t.expected}</b>${caption(a.expect)}</div></div>
   ${a.coach ? '<section class="coaching"><b>' + esc(t.coaching) + ' · ' + t['step' + step] + '</b><p>' + caption(a.coach[step]) + '</p></section>' + row('planPrint', t.planPrint, 'print') : ''}
   ${guidance.length ? '<details class="teacherTips"><summary>' + t.planExtra + glyph('down', 18) + '</summary>' + guidance.map(([head, copy]) => '<p><b>' + esc(head) + '</b><br>' + esc(copy) + '</p>').join('') + '</details>' : ''}
   <details><summary>${t.more}${glyph('down', 18)}</summary><p><b>${t.check}</b>　${caption(a.limit)}</p>${native.has(native.current().guide) ? row('guide', t.nativeGuide, 'book') : ''}${native.has(native.current().demo) ? row('demo', t.demo, 'expand', t.showWorkHint) : ''}${hint(t.shortcuts, 'info')}</details>
   ${hint(t.presentHint, 'board')}`
  }
  function boardButtons() {
    return other
      ? `<div class="casting"><div><b>${t.status}</b> <span class="now"></span>${ib('focus', t.focus, 'second', 'quiet')}${button('moveHere', t.moveHere, 'board', 'soft', 'title="' + t.moveHint + '"')}</div><div class="boardKeys">${ib('remote.prev', t.prev, 'back')}${ib('remote.next', t.next, 'go')}${ib('remote.timer', t.start, 'play')}${ib('remote.hide', t.hide, 'hide')}${button('remote.stop', t.end, 'x', 'soft')}</div></div>`
      : `<div class="boardButtons">${button('other', t.second, 'second', 'soft')}${button('board', t.board, 'board', 'primary', 'title="' + t.boardNow + '"')}</div>`
  }
  function teacher(focus = '', preserve = false) {
    panel = 'plan'
    present(t.room, main(preset() + prep()) + foot(boardButtons()), 'teacherPane', focus, preserve)
    if (other && mirror) showRemote(mirror)
  }

  function endPrint() {
    printing?.close()
    printing = null
  }
  function printPage() {
    const html = pageHTML({ a, lang, t, icon, brand: light, plan: mins(duration) })
    panel = 'printing'
    present(
      t.previewTitle,
      main('<div class="printNote">' + hint(t.printHint) + button('savePrint', t.saveHTML, 'save', 'quiet') +
        '</div><dd365-paper></dd365-paper>') +
        foot(button('printBack', t.printBack, 'back', 'quiet') + button('printAgain', t.systemPrint, 'print', 'soft') +
          button('savePDF', t.savePDF, 'save', 'primary')),
      'printPane', 'printBack'
    )
    const preview = printPreview($(box, 'dd365-paper'), html, () => tell(t.noPrint))
    printing = { ...preview, html, name: 'OpenStarling365-' + a.day + '-teacher-' + duration + 'min' }
  }
  async function savePDF(b) {
    const shot = printing
    if (!shot || b.disabled) return
    b.disabled = true
    try {
      const pdf = await sheetPDF(shot.paper, a.accent, lang)
      if (printing !== shot) return
      download(shot.name + '.pdf', pdf, 'application/pdf')
      tell(t.ready)
    } catch {
      if (printing === shot) tell(t.pdfError)
    } finally {
      b.disabled = false
    }
  }

  function showRemote(state) {
    mirror = state
    if (step !== state.position) {
      step = state.position
      refreshOpen()
    }
    const label = $(box, '.now')
    if (!label) return
    const coaching = $(box, '.coaching')
    if (coaching && a.coach) {
      $(coaching, 'b').textContent = t.coaching + ' · ' + t['step' + step]
      $(coaching, 'p').textContent = a.coach[step][lang]
    }
    const time = t['step' + step] + ' · ' + clockValue(state.remaining)
    if (label.textContent !== time) label.textContent = time
    function set(key, tip, icon, disabled = false) {
      const btn = resolveRoute(box, 'remote.' + key)
      if (!btn) return
      if (btn.getAttribute('aria-label') !== tip) {
        btn.setAttribute('aria-label', tip)
        btn.title = tip
        btn.innerHTML = glyph(icon)
      }
      btn.disabled = disabled
    }
    set('prev', t.prev, 'back', step === 0 || state.covered)
    set('next', t.next, 'go', step === 2 || state.covered)
    set('hide', state.covered ? t.reveal : t.hide, state.covered ? 'eye' : 'hide')
    set('timer', state.running ? t.pause : t.start, state.running ? 'pause' : 'play')
    for (const [i, btn] of [...box.querySelectorAll('.step')].entries()) {
      const active = i === step
      if (btn.getAttribute('aria-pressed') !== String(active)) {
        btn.setAttribute('aria-pressed', String(active))
        btn.querySelector('svg').outerHTML = glyph(active ? 'ok' : 'go', 16)
      }
    }
    for (const b of box.querySelectorAll('.chooser button')) b.disabled = true
  }
  function beginBoard(separate) {
    if (other && !other.closed) {
      other.focus()
      return
    }
    if (separate) {
      try {
        other = window.open('about:blank', '_blank', 'popup,width=1152,height=720')
        if (!other || other.closed) throw Error()
        other.opener = null
        if (!other.document.body) throw Error()
      } catch {
        other?.close()
        other = null
        return tell(t.blocked)
      }
    }
    const leave = (position) => {
      step = position
      cast = null
      mirror = null
      const wasSeparate = !!other
      other = null
      sync()
      if (!wasSeparate) teacher('step.' + step)
      else if (panel === 'plan') teacher('', true)
    }
    cast = boardSession({
      a,
      t,
      lang,
      icon,
      brand: night,
      duration,
      step,
      leave,
      notify: (state) => {
        if (other) showRemote(state)
      },
    })
    if (separate) {
      const doc = other.document
      doc.title = 'Open Starling 365 · ' + a.title[lang]
      doc.documentElement.lang = lang
      doc.body.style.cssText = 'background:#0e2443;margin:0'
      const el = doc.createElement('dd365-board')
      doc.body.append(el)
      const receiver = el.attachShadow({ mode: 'open' })
      receiver.innerHTML = style + '<div class="receiver"></div>'
      teacher()
      cast.attach($(receiver, '.receiver'), other)
      tell(t.otherWindow)
      sync()
    } else showBoard(false)
  }
  function showBoard(move) {
    if (!cast) return
    panel = 'screen'
    box.className = 'project'
    box.setAttribute('aria-label', t.board)
    box.innerHTML = '<div class="receiver"></div>'
    if (move) {
      other = null
      mirror = null
      cast.moveHere($(box, '.receiver'))
      sync()
    } else cast.attach($(box, '.receiver'))
    box.focus({ preventScroll: true })
  }
  function switchLanguage() {
    const op = native.current().lang
    if (cast) cast.stop()
    lang = lang === 'en' ? 'zh-HK' : 'en'
    host.lang = lang
    overlay.lang = lang
    t = dd365Texts[lang]
    if (op && stage.lang !== lang && native.has(op)) native.fire(op)
    paintReceipt()
    sync()
    if (!op && !stage.querySelector('[data-dd365-follow-language]')) tell(t.frameOnly)
  }
  function handle(e) {
    if (e.currentTarget === root && ['plan', 'printing', 'lab'].includes(panel)) {
      sync()
      refreshOpen()
      if (!e.target.isConnected) return e.preventDefault()
    }
    const b = e.target.closest('[data-kit]')
    if (!b || b.disabled) return
    e.stopPropagation()
    const k = b.dataset.kit
    if (rail.contains(b)) {
      returnFocus = k
      sync()
    }
    const [key, arg] = k.split('.')
    const cfg = native.current()
    switch (key) {
      case 'about':
        about()
        break
      case 'files':
        showFiles()
        break
      case 'lab':
        lab()
        break
      case 'runTrial':
        if (a.id === '007') act('w:mathCompare')
        break
      case 'inquire':
        step = Number(arg)
        lab()
        resolveRoute(box, k)?.focus()
        break
      case 'defer': {
        const item = projects.get(arg)
        if (item) item.later = true
        paintReceipt()
        break
      }
      case 'confirmed': {
        const item = projects.get(arg)
        if (item?.confirm?.()) {
          if (panel === 'files') showFiles()
          tell(t.checked)
        }
        break
      }
      case 'otherStudio':
        if (a.id === '005') act(document.body.classList.contains('mvEdit') ? '[data-m=toLegacy]' : '[data-m=toMovie]')
        break
      case 'openWork':
        if (a.id === '007')
          act(
            arg === 'practice'
              ? document.body.classList.contains('exploring')
                ? 'w:mathDse'
                : 'w:mathExplore>w:mathDse'
              : document.body.classList.contains('examOpen')
                ? 'w:exLeave>w:mathBook'
                : 'w:mathBook'
          )
        break
      case 'daily':
        act('w:gDaily')
        break
      case 'undo':
      case 'redo':
      case 'reset':
      case 'demo':
      case 'save':
      case 'open':
      case 'guide':
        act(cfg[key])
        break
      case 'restart':
        startOver()
        break
      case 'subject':
        act(currentNav[Number(arg)]?.route)
        break
      case 'output':
        act(options()[Number(arg)]?.action)
        break
      case 'tour':
        tour.start()
        break
      case 'desk':
        tour.close(false)
        teacher()
        break
      case 'close':
        hide()
        break
      case 'language':
        switchLanguage()
        break
      case 'time':
        duration = Number(arg)
        teacher(k, true)
        break
      case 'step':
        if (other) cast.act(arg)
        else {
          step = Number(arg)
          teacher(k, true)
        }
        break
      case 'board':
        beginBoard(false)
        break
      case 'other':
        beginBoard(true)
        break
      case 'moveHere':
        showBoard(true)
        break
      case 'remote':
        cast?.act(arg)
        break
      case 'focus':
        other?.focus()
        break
      case 'planPrint':
        printPage()
        break
      case 'printAgain':
        printing?.request()
        break
      case 'savePDF':
        savePDF(b)
        break
      case 'savePrint':
        if (printing) download(printing.name + '.html', printing.html, 'text/html;charset=utf-8')
        break
      case 'printBack':
        teacher('planPrint')
        break
    }
  }
  for (const owner of [rail, root]) {
    owner.addEventListener('click', handle)
    // Subject-specific keyboard and pencil handlers apply to the stage only.
    for (const type of [
      'keydown',
      'keyup',
      'keypress',
      'pointerdown',
      'pointermove',
      'pointerup',
      'input',
      'change',
      'wheel',
    ])
      owner.addEventListener(type, (e) => e.stopPropagation())
  }
  box.addEventListener('cancel', (e) => {
    e.preventDefault()
    if (panel === 'screen') cast?.stop()
    else hide()
  })
  box.addEventListener('click', (e) => {
    if (e.target !== box || panel === 'screen') return
    const r = box.getBoundingClientRect()
    if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom) hide()
  })
  window.addEventListener('pagehide', () => {
    tour.close(false)
    cast?.stop()
  })
  function projectionKey(e) {
    if (
      e.isComposing ||
      e.repeat ||
      box.open ||
      e.defaultPrevented ||
      e.target.closest?.('dialog,input,textarea,select,[contenteditable=true]') ||
      document.querySelector('dialog[open]')
    )
      return
    if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key.toLowerCase() === 'p' || e.code === 'KeyP')) {
      e.preventDefault()
      returnFocus = 'about'
      teacher()
      beginBoard(false)
    }
  }
  toolbarKeys(e => {
    if (box.open || document.querySelector('dialog[open]')) return
    const action = historyKey(e)
    if (!action) return projectionKey(e)
    if (e.repeat) return e.preventDefault()
    const route = native.current()[action]
    if (!native.can(route)) return
    e.preventDefault()
    void native.fire(route)
  })
  document.addEventListener('keydown', projectionKey)
  // Legacy classroom URLs have no special mode. A valid local example can
  // still open, without locking a step or asking for any personal details.
  function warnInvalidCode() {
    if (!spec.validQuestionCode) return false
    const code = location.hash.slice(1)
    if (panel === 'invalidTask') hide()
    if (!code || spec.validQuestionCode(code)) return false
    if (box.open) {
      tell(t.invalidTaskHelp)
      return true
    }
    panel = 'invalidTask'
    present(t.invalidTask, main(hint(t.invalidTaskHelp)) +
      foot(button('close', t.exploreInstead, 'play', 'primary wide')), 'compact')
    return true
  }
  sync()
  const prepMinutes = prepTime(location.search)
  const invalid = warnInvalidCode()
  if (!invalid && prepMinutes) {
    duration = prepMinutes
    returnFocus = 'about'
    teacher()
  } else if (!invalid && new URLSearchParams(location.search).get('tour') === '1') {
    // Use a one-time local entry. Refreshing or changing an exercise must
    // never restart the tutorial halfway through someone's work.
    try {
      const url = new URL(location.href)
      url.searchParams.delete('tour')
      history.replaceState(history.state, '', url)
    } catch { /* File previews may restrict history operations. */ }
    requestAnimationFrame(() => tour.start())
  }
}
