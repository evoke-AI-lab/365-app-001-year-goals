import {
  text,
  mins,
  clockValue,
  readStep,
  prepTime,
  pressUrl,
  card,
  readCard,
  maxCard,
  maxGroup,
  mergeCards,
} from './model.mjs'
import { nativeFor } from './native.mjs'
import { entryLocale } from './boundary.mjs'
import { download, pageHTML, printHTML } from './records.mjs'
import { boardSession } from './board.mjs'
import { glyph } from './glyphs.mjs'
import { graphicsURL, modeFor } from './graphics.mjs'
import { qrcode } from 'qrcode-generator'
import { dd365Texts, dd365Lessons } from '../../lib/i18n.ts'
import { skin, light, night, icon } from './skin.mjs'

const stepKey = ['ask', 'doIt', 'explain']
const esc = text
const $ = (root, sel) => root.querySelector(sel)
const resolveRoute = (root, id) => [...root.querySelectorAll('[data-kit]')].find((b) => b.dataset.kit === id)
function qrImage(link, label) {
  if (!link) return ''
  const q = qrcode(0, 'M')
  q.addData(link)
  q.make()
  const n = q.getModuleCount(),
    box = n + 8
  let d = ''
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1Z'
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(label)}" viewBox="0 0 ${box} ${box}" width="180" height="180" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${box}v${box}H0z"/><path d="${d}" fill="#101e34"/></svg>`
}

export function mount(view, spec) {
  const a = dd365Lessons[view],
    stage = document.querySelector('[data-dd365-work]')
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
    raw = false,
    last = '',
    currentNav = [],
    toastClock
  let answers = ['', '', ''],
    responses = [],
    chosen = [0, 1],
    pending = null
  let cast = null,
    other = null,
    mirror = null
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
  const mark = (dark = false) => `<img src="${dark ? night : light}" class="logo" alt="DD365">`
  const dots = (x, i) => `<span class="tag ${i ? 'alt' : ''}">${x}</span>`
  const pageURL = () =>
    review || location.protocol === 'file:'
      ? new URL(location.pathname + (a.start.includes('#') ? '#' + a.start.split('#')[1] : ''), location.href).href
      : location.origin + (base || '/') + a.start
  const link = () => (review ? '' : pressUrl(location.href, base, a, step))
  const qr = () => qrImage(link(), t.qr)
  const modeClass = a.dark ? 'dark' : 'light'
  const short = matchMedia('(max-width: 760px) and (max-height: 670px), (max-width: 580px) and (max-height: 740px)')
  const style = `<style>${skin}</style>`
  rail.innerHTML = style + '<div class="strip ' + modeClass + '"></div>'
  root.innerHTML =
    style +
    `<dialog id="desk" class="drawer" aria-labelledby="dd365-dialog-title"></dialog><div class="toast" hidden role="status" aria-live="polite"></div><input type="file" hidden class="reader" accept=".dd365card,application/json">`
  const box = $(root, 'dialog'),
    toast = $(root, '.toast'),
    reader = $(root, 'input')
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
  function sync() {
    const cfg = native.current()
    const head = [...stage.querySelectorAll(cfg.head)].find((x) => !x.closest('[hidden]'))
    if (!head) return
    if (head !== host.parentElement) {
      if (host.parentElement) host.parentElement.removeAttribute(attr)
      head.append(host)
      head.setAttribute(attr, a.id)
    }
    head.toggleAttribute('data-dd365-original', raw)
    const nav = native.tabs(cfg)
    const canUndo = native.has(cfg.undo),
      undoEnabled = native.can(cfg.undo),
      redo = native.can(cfg.redo)
    for (const item of nav) {
      if (a.id === '026' && item.route === 'd:home') item.label = t.chapters
      if (a.id === '012' && document.body.dataset.view === 'live' && item.route.includes('nav:editor'))
        item.active = false
    }
    const key = JSON.stringify([lang, nav, canUndo, undoEnabled, redo, raw, !!other, short.matches])
    if (key === last) return
    last = key
    const focussed = rail.activeElement?.dataset.kit
    currentNav = nav
    const undo = canUndo
      ? ib('undo', t.undo, 'undo', '', undoEnabled ? '' : 'disabled')
      : ib('restart', t.restart, 'again')
    const control = `<div role="group" class="global" aria-label="${t.common}">${undo}${redo ? ib('redo', t.redo, 'redo', 'redo') : ''}${button('files', t.files, 'file', 'tool', 'aria-haspopup="dialog" title="' + t.files + '" aria-label="' + t.files + '"')}${button('desk', other ? t.status : t.desk, 'teach', 'tool teacher', 'aria-haspopup="dialog" title="' + t.desk + '" aria-label="' + t.desk + '"')}<button type="button" data-kit="language" title="${t.lang}" aria-label="${t.lang}" class="lang">${t.language}</button></div>`
    bar.innerHTML = `<div class="line ${nav.length ? '' : 'noStageNav'}" data-count="${nav.length}">
   <div class="lockup">${review ? `<a class="logolink" href="../../index.html#day-${a.id}" target="_blank" rel="noopener noreferrer" aria-label="${t.back}">${mark(a.dark)}</a>` : `<span class="logolink">${mark(a.dark)}</span>`}
    <button type="button" class="name" data-kit="about" aria-label="${t.about} · ${caption(a.title)}" aria-haspopup="dialog">${img()}<span><small>${a.id} <i></i> ${caption(a.subject)}</small><b>${caption(a.title)}</b></span>${glyph('down', 15)}</button></div>
   ${nav.length ? `<nav aria-label="${t.actions}">${nav.map((n, i) => `<button type="button" data-kit="subject.${i}" ${n.active ? 'aria-pressed="true"' : ''} ${n.disabled ? 'disabled' : ''} title="${esc(n.label)}" aria-label="${esc(n.label)}">${n.sound ? glyph('sound') : esc(n.label)}</button>`).join('')}</nav>` : ''}${control}</div>`
    if (short.matches && nav.length) {
      $(bar, 'nav').hidden = true
      const name = $(bar, '.name')
      name.classList.add('opensMenu')
      name.querySelector('small').textContent = a.id + '　/　' + t.actions
      name.setAttribute('aria-label', t.actions + ' · ' + a.title[lang])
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
            (m.target.nodeName === 'BUTTON' || m.target.matches('body,#app,#root,#w4,header,#studio,#screen')))
      )
    )
      schedule()
  })
  watch.observe(stage, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['disabled', 'aria-pressed', 'aria-current', 'hidden', 'class'],
  })
  watch.observe(document.body, { attributes: true, attributeFilter: ['class'] })
  document.addEventListener('click', schedule, true)
  window.addEventListener('hashchange', schedule)
  short.addEventListener('change', schedule)
  function present(title, body, type = '', focus = '', preserve = false) {
    box.removeAttribute('aria-label')
    const y = preserve ? $(box, '.body')?.scrollTop || 0 : 0
    box.className = 'drawer ' + type
    box.innerHTML = `<div class="inner">
   <div class="head"><div class="hd">${img()}<div><small>${a.id}　/　${caption(a.title)}</small><h2 id="dd365-dialog-title">${esc(title)}</h2></div></div>${ib('close', t.close, 'x', 'close')}</div>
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
  const spacer = () => '<div class="space"></div>'
  const tags = () => `<div class="tags">${dots(t['team' + a.team])}${dots(caption(a.subject), true)}</div>`
  function showFiles() {
    panel = 'files'
    const cfg = native.current()
    const tools = options()
    present(
      t.filesTitle,
      main(
        (tools.length
          ? title(t.work) +
            tools.map((file, i) => row('output.' + i, file.caption[lang], i === 0 ? 'image' : 'file')).join('')
          : hint(t.noFile)) +
          (cfg.save && native.has(cfg.save)
            ? title(t.continue) +
              '<div class="pair">' +
              button('save', t.save, 'save', 'soft') +
              button('open', t.open, 'open', 'soft') +
              '</div>'
            : '') +
          title(t.solo) +
          row('card', t.card, 'card', t.cardHint, 'promote') +
          (native.can(cfg.redo) ? row('redo', t.redo, 'redo') : '') +
          hint(t.fileHint, 'lock')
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
      short.matches && currentNav.length
        ? title(t.actions) +
          currentNav.map((n, i) => row('subject.' + i, n.label, n.sound ? 'sound' : 'play')).join('') +
          title(t.about)
        : ''
    present(
      t.about,
      main(
        shortcuts +
          `<div class="identity">${tags()}<h3>${caption(a.ask)}</h3><p>${caption(a.expect)}</p></div>` +
          row('desk', t.room, 'teach') +
          row('files', t.filesTitle, 'file') +
          (native.has(native.current().demo) ? row('demo', t.demo, 'expand', t.showWorkHint) : '') +
          row('restart', t.restart, 'again') +
          row('native', raw ? t.nativeOff : t.native, 'grid') +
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
  function currentPrompt(n) {
    return `<div class="prompt"><span>0${n + 1}　${t['step' + n]}</span><strong>${caption(a[stepKey[n]])}</strong></div>`
  }
  function assigned(preview = false) {
    panel = preview ? 'join' : 'task'
    present(
      t.question,
      main(tags() + currentPrompt(step) + hint(t.taskHint, 'card')) +
        foot(
          button(
            preview ? 'tab.send' : 'close',
            preview ? t.manual : t.openTask,
            preview ? 'back' : 'play',
            'primary wide'
          )
        ),
      'task'
    )
  }
  function prep() {
    return `<div class="chooser"><div><strong>${t.length}</strong><small>${t['team' + a.team]}</small></div><div class="seg">${[5, 10, 20].map((n) => button('time.' + n, n + ' ' + t.minutes, '', '', 'aria-pressed="' + (duration === n) + '"')).join('')}</div></div>
   <div class="steps">${stepKey.map((k, i) => `<button class="step" data-kit="step.${i}" aria-pressed="${step === i}"><span class="number">${i + 1}</span><strong><small>${t['step' + i]} <em>${mins(duration)[i]} ${t.minutes}</em></small>${caption(a[k])}</strong>${glyph(step === i ? 'ok' : 'go', 16)}</button>`).join('')}</div>
   <div class="result">${glyph('star')}<div><b>${t.expected}</b>${caption(a.expect)}</div></div>
   <details><summary>${t.more}${glyph('down', 18)}</summary><p><b>${t.check}</b>　${caption(a.limit)}</p>${native.has(native.current().guide) ? row('guide', t.nativeGuide, 'book') : ''}${native.has(native.current().demo) ? row('demo', t.demo, 'expand', t.showWorkHint) : ''}${hint(t.shortcuts, 'info')}</details>
   ${hint(t.presentHint, 'board')}`
  }
  function send() {
    const url = link()
    return (
      title(t.choose) +
      `<div class="seg stages">${stepKey.map((_, i) => button('pick.' + i, t['step' + i], '', '', 'aria-pressed="' + (step === i) + '"')).join('')}</div>${currentPrompt(step)}
   ${url ? `<div class="qr">${qr()}<p>${t.assignBody}</p><input aria-label="${t.link}" readonly value="${esc(url)}">${button('link', t.link, 'copy', 'soft wide')}</div>${hint(t.noState, 'lock')}` : hint(t.noLink, 'info')}
   ${row('join', t.join, 'eye')}${row('sheet', t.handout, 'save')}${row('printSheet', t.print, 'print')}`
    )
  }
  function reviewCards() {
    if (!responses.length)
      return `<div class="empty"><div class="stack">${[1, 2, 3].map(() => `<i>${glyph('card', 52)}</i>`).join('')}</div><h3>${t.reviewTitle}</h3><p>${t.how}</p>${button('import', t.collect, 'open', 'primary')}${hint(t.accepts, 'lock')}</div>`
    return `<div class="summary"><b>${t.loaded} · ${responses.length}</b>${responses.length < maxGroup ? button('import', t.moreCards, 'open', 'soft') : ''}</div>
    <p>${t.side}</p><div class="compare">${chosen
      .slice(0, Math.min(responses.length, 2))
      .map(
        (
          i,
          j
        ) => `<section><select data-side="${j}" aria-label="${t.response} ${j + 1}">${responses.map((_, k) => `<option value="${k}" ${i === k ? 'selected' : ''}>${t.response} ${k + 1}</option>`).join('')}</select>
    ${responses[i].map((item, h) => `<div><b>${t['a' + h]}</b><p>${text(item || t.blank)}</p></div>`).join('')}</section>`
      )
      .join('')}</div>${hint(t.accepts, 'lock')}${button('clearAsk', t.clearGroup, 'trash', 'quiet danger')}`
  }
  function boardButtons() {
    return other
      ? `<div class="casting"><div><b>${t.status}</b> <span class="now"></span>${button('focus', t.focus, 'second', 'quiet')}</div><div class="boardKeys">${ib('remote.prev', t.prev, 'back')}${ib('remote.next', t.next, 'go')}${ib('remote.timer', t.start, 'play')}${ib('remote.hide', t.hide, 'hide')}${button('remote.stop', t.end, 'x', 'soft')}</div></div>`
      : `<div class="boardButtons">${button('other', t.second, 'second', 'soft')}${button('board', t.board, 'board', 'primary', 'title="' + t.boardNow + '"')}</div>`
  }
  function teacher(tab = 'plan', focus = '', preserve = false) {
    panel = tab
    const nav = `<div class="tabs" role="group" aria-label="${t.room}">${['plan', 'send', 'review'].map((k, i) => button('tab.' + k, t[k], ['book', 'assign', 'compare'][i], '', 'aria-pressed="' + (tab === k) + '"')).join('')}</div>`
    const content = tab === 'plan' ? prep() : tab === 'send' ? send() : reviewCards()
    present(
      t.room,
      nav + main(content) + (tab === 'review' && !other ? '' : foot(boardButtons())),
      tab === 'review' && responses.length ? 'has-cards' : 'teacherPane',
      focus,
      preserve
    )
    if (other && mirror) showRemote(mirror)
  }

  function response() {
    panel = 'card'
    present(
      t.card,
      main(`<div class="cardIntro">${caption(a.ask)}</div>${hint(t.safe, 'lock')}<div class="form">
   ${answers
     .map(
       (x, i) => `<label><span><b>${t['a' + i]}</b><small data-count="${i}">${x.length}/240</small></span>
     <textarea rows="2" maxlength="240" autocomplete="off" spellcheck="false" data-answer="${i}" placeholder="${t['ph' + i]}">${esc(x)}</textarea></label>`
     )
     .join('')}</div>
    <p class="note">${t.tip} ${t.workCard}</p>${button('openCard', t.openCard, 'open', 'quiet')}`) +
        foot(
          `<div class="pair">${button('printCard', t.printCard, 'print', 'soft')}${button('saveCard', t.downloadCard, 'save', 'primary')}</div>`
        ),
      'respond'
    )
  }
  const name = `DD365-${a.id}${a.view === 'main' ? '' : '-' + a.view}`
  function buildSheet(isCard) {
    return pageHTML({
      a,
      lang,
      t,
      index: step,
      icon,
      brand: light,
      answers: isCard ? answers : null,
      qr: isCard ? '' : qr(),
      link: isCard ? '' : link(),
    })
  }
  function saveCard() {
    if (!answers.some((x) => x.trim())) return tell(t.nothing)
    const data = card(a, answers)
    try {
      readCard(a, data)
    } catch {
      return tell(t.wrong)
    }
    download(name + '.dd365card', data, 'application/octet-stream')
    tell(t.ready)
  }
  const choose = (multi) => {
    reader.multiple = multi
    reader.value = ''
    reader.click()
  }
  let readToken = 0
  reader.addEventListener('change', async () => {
    const token = ++readToken
    const multiple = reader.multiple
    const files = Array.from(reader.files || [])
    if (!files.length) return
    const supplied = await Promise.all(
      files.slice(0, multiple ? maxGroup : 1).map((file) => (file.size <= maxCard ? file.text().catch(() => '') : ''))
    )
    reader.value = ''
    if (token !== readToken || !box.open) return
    if (multiple) {
      if (panel !== 'review') return
      const { list, skipped } = mergeCards(a, responses, supplied)
      const bad = skipped + files.length - supplied.length
      responses = list
      teacher('review')
      if (bad) tell(t.omit + ' ' + bad + '　' + t.badGroup)
    } else if (panel === 'card') {
      try {
        pending = readCard(a, supplied[0])
        if (answers.some((x) => x.trim())) {
          panel = 'confirm'
          present(
            t.replace,
            main(`<p>${t.replaceHint}</p>`) +
              foot(
                `<div class="pair">${button('card', t.cancel, '', 'soft')}${button('replace', t.confirm, 'ok', 'primary')}</div>`
              ),
            'compact'
          )
        } else {
          answers = pending
          pending = null
          response()
          tell(t.opened)
        }
      } catch {
        tell(t.wrong)
      }
    }
  })
  function showRemote(state) {
    mirror = state
    step = state.position
    const label = $(box, '.now')
    if (!label) return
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
    const old = panel === 'send' ? 'send' : 'plan'
    if (other && !other.closed) {
      other.focus()
      return
    }
    if (separate) {
      other = window.open('about:blank', '_blank', 'popup,width=1152,height=720')
      if (!other) return tell(t.blocked)
      other.opener = null
    }
    const leave = (position) => {
      step = position
      cast = null
      mirror = null
      if (separate) other = null
      sync()
      if (!separate) teacher(old, 'step.' + step)
      else if (['plan', 'send', 'review'].includes(panel)) teacher(panel, '', true)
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
      notify: separate ? showRemote : null,
    })
    if (separate) {
      const doc = other.document
      doc.title = 'DD365 · ' + a.title[lang]
      doc.documentElement.lang = lang
      doc.body.style.cssText = 'background:#0e2443;margin:0'
      const el = doc.createElement('dd365-board')
      doc.body.append(el)
      const receiver = el.attachShadow({ mode: 'open' })
      receiver.innerHTML = style + '<div class="receiver"></div>'
      teacher(old)
      cast.attach($(receiver, '.receiver'), other)
      tell(t.otherWindow)
      sync()
    } else {
      panel = 'screen'
      box.className = 'project'
      box.setAttribute('aria-label', t.board)
      box.innerHTML = '<div class="receiver"></div>'
      cast.attach($(box, '.receiver'))
      box.focus({ preventScroll: true })
    }
  }
  function switchLanguage() {
    const op = native.current().lang
    if (cast) cast.stop()
    lang = lang === 'en' ? 'zh-HK' : 'en'
    host.lang = lang
    overlay.lang = lang
    t = dd365Texts[lang]
    if (op && stage.lang !== lang && native.has(op)) native.fire(op)
    sync()
    if (!op) tell(t.frameOnly)
  }
  function handle(e) {
    const b = e.target.closest('[data-kit]')
    if (!b || b.disabled) return
    e.stopPropagation()
    const k = b.dataset.kit
    if (rail.contains(b)) returnFocus = k
    const [key, arg] = k.split('.')
    const cfg = native.current()
    switch (key) {
      case 'about':
        about()
        break
      case 'files':
        showFiles()
        break
      case 'native':
        raw = !raw
        hide()
        sync()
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
      case 'desk':
        teacher()
        break
      case 'tab':
        teacher(arg, k)
        break
      case 'close':
        hide()
        break
      case 'language':
        switchLanguage()
        break
      case 'time':
        duration = Number(arg)
        teacher('plan', k, true)
        break
      case 'step':
        if (other) cast.act(arg)
        else {
          step = Number(arg)
          teacher('plan', k, true)
        }
        break
      case 'pick':
        if (other) cast.act(arg)
        else step = Number(arg)
        teacher('send', k, true)
        break
      case 'join':
        assigned(true)
        break
      case 'link': {
        const input = $(box, '.qr input')
        if (!input) return
        const fallback = () => {
          input.focus()
          input.select()
          tell(t.selectLink)
        }
        if (navigator.clipboard?.writeText)
          navigator.clipboard
            .writeText(input.value)
            .then(() => tell(t.copied))
            .catch(fallback)
        else fallback()
        break
      }
      case 'board':
        beginBoard(false)
        break
      case 'other':
        beginBoard(true)
        break
      case 'remote':
        cast?.act(arg)
        break
      case 'focus':
        other?.focus()
        break
      case 'sheet':
        download(name + '-lesson.html', buildSheet(false), 'text/html;charset=utf-8')
        tell(t.ready)
        break
      case 'printSheet':
      case 'printCard':
        if (!printHTML(buildSheet(key === 'printCard'))) tell(t.error)
        break
      case 'card':
        pending = null
        response()
        break
      case 'openCard':
        choose(false)
        break
      case 'replace':
        if (pending) {
          answers = pending
          pending = null
          response()
          tell(t.opened)
        }
        break
      case 'saveCard':
        saveCard()
        break
      case 'import':
        choose(true)
        break
      case 'clearAsk':
        panel = 'clearAsk'
        present(
          t.areYouSure,
          main(`<p>${t.stillThere}</p>`) +
            foot(
              `<div class="pair">${button('tab.review', t.cancel, '', 'soft')}${button('clear', t.clear, 'trash', 'warn')}</div>`
            ),
          'compact'
        )
        break
      case 'clear':
        readToken++
        chosen = [0, 1]
        responses = []
        teacher('review')
        break
    }
  }
  box.addEventListener('input', (e) => {
    const i = e.target.dataset.answer
    if (!['0', '1', '2'].includes(i)) return
    answers[Number(i)] = e.target.value.slice(0, 240)
    $(box, 'small[data-count="' + i + '"]').textContent = answers[i].length + '/240'
  })
  box.addEventListener('change', (e) => {
    const i = e.target.dataset.side
    if (!['0', '1'].includes(i)) return
    const n = Number(e.target.value)
    if (chosen[1 - Number(i)] === n) chosen[1 - Number(i)] = chosen[Number(i)]
    chosen[Number(i)] = n
    teacher('review', '', true)
    $(box, '[data-side="' + i + '"]').focus()
  })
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
    cast?.stop()
  })
  document.addEventListener('keydown', (e) => {
    if (
      e.isComposing ||
      e.repeat ||
      box.open ||
      e.defaultPrevented ||
      e.target.closest?.('dialog,input,textarea,select,[contenteditable=true]') ||
      document.querySelector('dialog[open]')
    )
      return
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'p') {
      e.preventDefault()
      returnFocus = 'desk'
      teacher()
      beginBoard(false)
    }
  })
  sync()
  const entry = readStep(location.search)
  if (entry >= 0) {
    step = entry
    assigned()
  } else if (prepTime(location.search)) {
    duration = prepTime(location.search)
    returnFocus = 'desk'
    teacher()
  }
}
