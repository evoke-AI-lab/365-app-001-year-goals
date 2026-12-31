import { $, $$, btn, panel, on, dl, tell, icon, esc, pngFile, clamp, confirmBox } from './dom.js'
import { pad } from './local-studio.js'
import { drawCard, H } from './card-painter.js'
import { sampleFor } from './goal-path.js'
import { downloadCheck } from './goal-start.js'
import { posterStyles, posterPages, posterPlan, pageWidth, pageHeight } from './poster-plan.js'
import { paintPoster, writingLines } from './poster-art.js'
import { posterStock } from './poster-calendar.js'
import { bookPDF, jpeg, printSheets, stickersPDF } from './stamp-print.js'
import { stampIcon } from './stamp-ink.js'
import { exportBook, paging, pill, refocus, sheetCount } from './stamp-book.js'
import { modes, countStamps, pagesFor, stamped, clearPage, slotName, pageName } from './stamp-year.js'
import { swipePages } from './goal-swipe.js'

const total = posterStyles.length
const wrap = (i) => (i + total) % total
function fileStem(style, page, all) {
  const stem = 'OpenStarling365-2027-A4-' + style
  if (page.mode === 'month') return stem
  if (page.whole) return stem + '-week-year'
  const suffix = all ? 'year' : String(page.index + 1).padStart(2, '0')
  return stem + (page.mode === 'day' ? '-day-' : '-week-large-') + suffix
}
function initChoices(b, s) {
  const last = s.stamps.last
  const now = new Date()
  b.mode ??= last?.mode || 'month'
  b.day ??= last?.mode === 'day' ? last.page : now.getFullYear() === 2027 ? now.getMonth() : 0
  b.week ??= last?.mode === 'week' ? last.page : Math.floor(b.day / 6)
  b.ink ??= last?.ink || 1
  b.design ??= 0
  b.large ??= false
  b.name ??= true
  b.guide ??= true
  b.marks ??= true
}
function studioMarkup(t, b, canName, blank) {
  const a = t.posterCalendar
  const toggle = (name, label) =>
    `<label><input type="checkbox" data-gp="${name}" ${b[name] ? 'checked' : ''}><span>${esc(label)}</span></label>`
  const pages = t.posterStyles
    .map(
      (n, i) =>
        `<button type="button" data-w="gpPage" data-v="${i}" class="gpPage" aria-label="${esc(n)}"><canvas aria-hidden="true"></canvas></button>`,
    )
    .join('')
  const choices = t.posterStyles
    .map(
      (n, i) =>
        `<button type="button" class="gpThumb" data-w="gpPick" data-v="${i}" aria-label="${esc(n)}">
    <i><canvas width="150" height="212" aria-hidden="true"></canvas><b>${icon('Check', 13)}</b></i><span>${esc(n)}</span></button>`,
    )
    .join('')
  const inks = t.markNames
    .map((name, i) =>
      pill('sbInk', i + 1, name, b.ink === i + 1, `<img src="${stampIcon(i + 1)}" alt=""><span>${name}</span>`),
    )
    .join('')
  return `<section class="gpGallery" aria-label="${esc(t.posterBoth)}">
    <canvas class="gpMaster" hidden aria-hidden="true"></canvas>
    <div class="gpStage">
      <div class="gpStrip">${pages}<div class="gpPad" role="group"></div></div>
      ${btn('gpTurn', t.posterPrev, 'ChevronLeft', 'only gpPrev', -1)}
      ${btn('gpTurn', t.posterNext, 'ChevronRight', 'only gpNext', 1)}
    </div>
    <div class="gpCaption">
      <div class="sbPage"></div>
      <output aria-live="polite" aria-atomic="true"><span></span><b></b></output>
      ${btn('gpZoom', t.posterZoom, 'Maximize2', 'ghost')}
    </div>
  </section>
  <section class="gpTools" aria-label="${esc(a.options)}">
    <div class="gpModes">
      <div class="sbChoices" role="group" aria-label="${t.modeGroup}">
        ${modes.map((m) => pill('sbMode', m, t.modes[m], b.mode === m)).join('')}
      </div>
    </div>
    <div class="gpEditor">
      <div class="gpInkSettings">
        <h3>${a.ink}</h3>
        <p class="gpHint">${a.help}</p>
        <div class="sbPalette" role="group" aria-label="${t.inkTitle}">${inks}</div>
        <div class="sbTotal"><div><span>${t.yearProgress}</span><strong></strong></div><progress aria-label="${t.yearProgress}"></progress></div>
        <p class="gpWeekNote"></p>
        <div class="gpFileLinks">${btn('sbResume', t.stampOpen, 'FolderOpen', 'ghost')}${btn('sbClear', t.emptyPage, 'RotateCcw', 'ghost')}</div>
        <p class="gpRemember">${t.saveTip}</p>
      </div>
      <div class="gpFooter">
        <p class="gpSaveNote" role="status">${t.device?'<span data-dystatus>'+esc(t.stampHint)+'</span>':'<span>'+esc(t.stampHint)+'</span><strong>'+esc(t.stampDirty)+'</strong>'}</p>
        ${downloadCheck(t)}
        <div class="gpSave">${btn('sbSave', t.stampSave, 'Save', '', '', 'title="' + esc(t.saveTitle) + '"')}${btn('gpToPrint', a.preview, 'Printer', 'fill')}</div>
      </div>
    </div>
    <div class="gpPrintPanel">
      <div class="gpSettings">
        <div class="gpWeekSize sbChoices" role="group" aria-label="${a.pages}">
          ${pill('gpWeeks', 0, a.compact, !b.large)}${pill('gpWeeks', 1, a.large, b.large)}
        </div>
        <h3>${t.posterChoose}</h3>
        <p class="gpHint">${a.printTip}</p>
        <div class="gpRail" role="group" aria-label="${esc(t.posterChoose)}">${choices}</div>
        <div class="gpFlags">
          ${canName ? toggle('name', t.posterName) : ''}
          ${blank ? toggle('guide', t.posterGuide) : ''}
          ${toggle('marks', t.posterMarks)}
        </div>
        <p class="gpPrivacy">${icon('ShieldCheck', 17)}<span></span></p>
        <div class="gExportSave"><span>${esc(t.exportTip)}</span>${downloadCheck(t)}${btn('gSaveNow', t.stampSave, 'Save', 'ghost')}</div>
        <div class="gpExtras">${btn('sbOutput', a.record, 'FileText', 'ghost')}${btn('gpCuts', a.cuts, 'Download', 'ghost')}</div>
      </div>
      <div class="gpFooter gpPrintFoot">
        <div class="gpRange sbChoices" role="group" aria-label="${t.sheets}">${pill('gpRange', 0, a.printPage, true)}${pill('gpRange', 1, a.printYear, false)}</div>
        <div class="gpActions">
          ${btn('gpImage', t.savePage, 'ImageDown', 'ghost', '', 'title="' + esc(t.savePage) + '"')}
          ${btn('gpPrint', t.printNow, 'Printer')}
          ${btn('gpPDF', t.savePDF, 'FileDown', 'fill')}
        </div>
        <output class="gpProgress" aria-live="polite" hidden></output>
      </div>
    </div>
  </section>`
}

function sheetTargets(surface, t, page, plan, marks, palette) {
  const label = pageName(t, page)
  surface.setAttribute('aria-label', t.modes[page.mode] + ' · ' + label)
  surface.style.setProperty('--stock', palette.bg)
  surface.style.setProperty('--letter', palette.ink)
  surface.style.setProperty('--weekend', palette.accent)
  const rect = (c) =>
    'left:' +
    (100 * c.x) / pageWidth +
    '%;top:' +
    (100 * c.y) / pageHeight +
    '%;width:' +
    (100 * c.w) / pageWidth +
    '%;height:' +
    (100 * c.h) / pageHeight +
    '%'
  surface.innerHTML = plan.cells
    .map((cell, i) => {
      const slot = page.cells[i],
        val = marks[slot.index]
      const text = slotLabel(t, page.mode, slot, val)
      // Bigger numbers on narrow touch screens, without enlarging the paper
      // or taking space away from a physical stamp in the PDF.
      const day = page.mode === 'day'
      const number = day
        ? slot.day
        : page.mode === 'week'
          ? slot.start.day +
            '–' +
            (slot.start.month === slot.end.month ? '' : slot.end.month + 1 + '/') +
            slot.end.day
          : ''
      const numberTag = number
        ? `<span aria-hidden="true" class="${day ? (slot.column >= 5 ? 'gpDate rest' : 'gpDate') : 'gpDates'}">${number}</span>`
        : ''
      return pill('sbCell', slot.index, text, !!val, numberTag, `title="${esc(text)}" style="${rect(cell)}"`)
    })
    .join('')
}
const slotLabel = (t, mode, c, mark) => slotName(t, mode, c) + ' · ' + (mark ? t.markNames[mark - 1] : t.emptyStamp)
const checkOnly = (root, key, v) => {
  for (const b of $$('[data-w=' + key + ']', root)) b.setAttribute('aria-pressed', String(b.dataset.v === String(v)))
}
const usableBlank = (s) =>
  s.code === 'G05' &&
  s.theme === 4 &&
  !s.coverImage &&
  !s.layout &&
  !s.ratio &&
  !s.goal.trim() &&
  !s.step.trim() &&
  !s.name.trim() &&
  !s.tag.trim().replace(/^給未來的我$/, '') &&
  (!s.year.trim() || s.year === '2027') &&
  s.layers.length === 1 &&
  s.layers[0].show &&
  s.layers[0].kind === 'title'

// One paper, two tool sets. The same selected sheet remains on the desk when
// switching between the stamp palette and the print/layout controls.
export function posterStudio(s, t, source, b, tools) {
  initChoices(b, s)
  let lastSettings = JSON.stringify(b)
  function remember() {
    if (!t.device) return
    const next = JSON.stringify(b)
    if (next === lastSettings) return
    lastSettings = next
    tools.project.saveOptions()
  }
  const { project } = tools,
    a = t.posterCalendar
  let stamping = tools.stamping,
    all = false,
    busy = false,
    resize
  const hasName = s.name.trim() && s.layers.some((l) => l.show && l.kind === 'title')
  const sample = sampleFor(s),
    blank = usableBlank(s)
  const paper = { theme: s.theme, paperStyle: s.paperStyle, paperTint: s.paperTint, custom: !!s.coverImage }
  const card = pad(1080, H(s))
  // Use the actual visible pixels. Never re-open a user's source image.
  card.getContext('2d').drawImage(source, 0, 0)
  const d = panel(t.book, studioMarkup(t, b, hasName, blank), 'gPoster gStampBook', '', () => {
    resize?.disconnect()
    card.width = card.height = 1
    for (const c of $$('canvas', d)) c.width = c.height = 1
  })
  $('.whead h2', d).insertAdjacentHTML(
    'afterend',
    `<div class="gpViews" role="group" aria-label="${a.options}">
      ${pill('gpView', 'ink', a.stamp, stamping, icon('CalendarDays') + '<span>' + a.stamp + '</span>')}
      ${pill('gpView', 'print', a.print, !stamping, icon('Printer') + '<span>' + a.print + '</span>')}
    </div>
    ${btn('sbGoal', sample || !s.goal.trim() ? t.chooseGoal : t.swapGoal, 'Pencil', 'ghost')}`,
  )
  const close = $('[data-w=wDismiss]', d)
  close.setAttribute('aria-label', a.change)
  close.title = a.change
  const slides = $$('.gpPage', d),
    thumbs = $$('.gpThumb', d),
    strip = $('.gpStrip', d)
  const sheet = $('.gpMaster', d),
    surface = $('.gpPad', d),
    stage = $('.gpStage', d)
  const alternate = pad(card.width, card.height)
  alternate.hidden = true
  d.append(alternate)
  let face = card
  const pages = () => posterPages(b.mode, stamping || b.large)
  const active = () => pages()[pages().length === 1 ? 0 : b[b.mode]]
  const style = () => posterStyles[b.design]
  const values = () => project.read().stamps[b.mode]
  const marks = () => (stamping || b.marks ? values() : null)
  const paint = (c, idx, page, scale) => paintPoster(c, face, posterStyles[idx], t, marks(), scale, page, paper)
  function fitPreview() {
    if (!d.open) return
    const page = slides[b.design],
      c = $('canvas', page)
    const w = clamp(Math.round(page.clientWidth * Math.max(2, window.devicePixelRatio)), 1, sheet.width)
    const h = Math.round((w * sheet.height) / sheet.width)
    if (c.width !== w) c.width = w
    if (c.height !== h) c.height = h
    const ctx = c.getContext('2d', { willReadFrequently: true })
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(sheet, 0, 0, w, h)
  }
  function render(i) {
    const main = i === b.design
    const c = main ? sheet : $('canvas', slides[i])
    paint(c, i, active(), main ? 3 : 0.72)
    if (main) fitPreview()
    if (stamping) return
    const mini = $('canvas', thumbs[i]),
      ctx = mini.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(c, 0, 0, mini.width, mini.height)
  }
  function describe() {
    for (const [i, page] of slides.entries()) {
      const current = i === b.design
      const offset = wrap(i - b.design + Math.floor(total / 2)) - Math.floor(total / 2)
      page.style.setProperty('--offset', offset)
      page.dataset.offset = String(offset)
      page.tabIndex = current && !stamping ? 0 : -1
      page.setAttribute('aria-label', current ? t.posterZoom + ' · ' + t.posterStyles[i] : t.posterStyles[i])
      page.inert = stamping || Math.abs(offset) > 1
      thumbs[i].setAttribute('aria-pressed', String(current))
    }
    d.dataset.poster = style()
    if (!stamping) {
      $('.gpCaption output span', d).textContent = b.design + 1 + ' / ' + total
      $('.gpCaption output b', d).textContent = t.posterStyles[b.design]
    }
  }
  function count() {
    const p = active(),
      data = values(),
      year = countStamps(project.read(), b.mode)
    const here = p.cells.filter((c) => data[c.index]).length
    $('.gpCaption output span', d).textContent = here + ' / ' + p.cells.length
    $('.gpCaption output b', d).textContent = a.markCount
    $('.sbTotal strong', d).textContent = year + ' / ' + data.length
    const meter = $('.sbTotal progress', d)
    meter.max = data.length
    meter.value = year
    $('[data-w=sbClear]', d).disabled = !here
  }
  function rangeLabel() {
    const length = pages().length
    $('.gpRange', d).hidden = length === 1
    checkOnly(d, 'gpRange', +all)
    const full = $('[data-w=gpRange][data-v="1"]', d)
    const title = a.printYear + ' · ' + sheetCount(t, length)
    full.textContent = title
    full.setAttribute('aria-label', title)
    const n = all ? length : 1
    const label = t.savePDF + (length > 1 ? ' · ' + sheetCount(t, n) : '')
    const pdf = $('[data-w=gpPDF]', d)
    $('span', pdf).innerHTML = esc(t.savePDF) + (length > 1 ? '<small> · ' + esc(sheetCount(t, n)) + '</small>' : '')
    pdf.setAttribute('aria-label', label)
    $('[data-w=gpPrint]', d).setAttribute('aria-label', t.printNow + ' · ' + sheetCount(t, n))
  }
  function refresh(position = false) {
    remember()
    const page = active()
    d.dataset.view = stamping ? 'ink' : 'print'
    d.dataset.mode = b.mode
    d.dataset.page = page.index
    d.dataset.whole = !!page.whole
    checkOnly(d, 'sbMode', b.mode)
    checkOnly(d, 'gpView', stamping ? 'ink' : 'print')
    checkOnly(d, 'gpWeeks', +b.large)
    $('.gpEditor', d).hidden = !stamping
    $('.gpPrintPanel', d).hidden = stamping
    $('.gpWeekSize', d).hidden = b.mode !== 'week'
    $('.gpWeekNote', d).hidden = b.mode !== 'week'
    $('.gpWeekNote', d).textContent = (!b.large ? a.smallWeeks + ' ' : '') + t.weeklyRule
    $('.gpPrivacy span', d).textContent = (sample ? t.posterSample + ' ' : '') + a.privacy
    $('.sbPage', d).innerHTML = pages().length > 1 ? paging(t, page) : ''
    $('[data-gp=marks]', d).parentElement.hidden = !values().some(Boolean)
    rangeLabel()
    face = card
    if (hasName && !b.name) face = drawCard(alternate, { ...s, name: '' })
    if (blank && b.guide) {
      alternate.getContext('2d').drawImage(card, 0, 0)
      writingLines(alternate, t)
      face = alternate
    }
    describe()
    let plan
    if (stamping) {
      render(b.design)
      plan = posterPlan(style(), face.width / face.height, page)
      sheetTargets(surface, t, page, plan, values(), posterStock(style(), paper))
      count()
    } else {
      surface.replaceChildren()
      for (let i = 0; i < total; i++) render(i)
    }
    if (position) {
      // On a short phone display keep the weekday strip and the first
      // row reachable without shrinking the tap targets.
      if (plan) {
        const first = plan.top || Math.min(...plan.cells.map((c) => c.y))
        const lead = b.mode === 'day' ? 36 : 8
        stage.scrollTop = surface.offsetTop + ((first - lead) * surface.clientHeight) / pageHeight
      } else stage.scrollTop = 0
      $('.gpSettings', d).scrollTop = 0
    }
  }
  function select(i) {
    const next = wrap(i)
    if (busy || stamping || next === b.design) return
    const old = b.design,
      focused = slides[old] === document.activeElement
    b.design = next
    remember()
    describe()
    render(old)
    render(next)
    if (focused) slides[b.design].focus({ preventScroll: true })
  }
  function pageAt(i, v, focus = false) {
    const p = pages()[i]
    if (busy || !p || active() === p) return
    b[b.mode] = p.index
    refresh(stamping)
    if (focus) refocus(d, v)
  }
  const turn = (by) => select(b.design + Number(by))
  for (const slide of slides)
    swipePages(
      slide,
      turn,
      () => !busy && !stamping,
      (dx, dragging) => {
        strip.classList.toggle('gpDragging', dragging)
        strip.style.setProperty('--drag', clamp(dx, -slide.clientWidth, slide.clientWidth) + 'px')
      },
    )
  swipePages(
    surface,
    (step) => pageAt(active().index + step),
    () => stamping && !busy && pages().length > 1,
  )
  function zoom() {
    const title = t.posterStyles[b.design] + (pages().length > 1 ? ' · ' + pageName(t, active()) : '')
    const modal = panel(
      title,
      `<p class="wminor">${t.tapZoom}</p><button type="button" data-w="sbLarger" aria-label="${t.posterZoom}" aria-pressed="false"><img alt="${esc(t.posterBoth)}" src="${sheet.toDataURL('image/jpeg', 0.96)}"></button>`,
      'sbLoupe gpLoupe',
    )
    on(
      { sbLarger: (_, el) => el.setAttribute('aria-pressed', String(el.getAttribute('aria-pressed') !== 'true')) },
      modal,
    )
  }
  function stamp(i, button) {
    if (!stamping) return
    const slot = active().cells.find((c) => c.index === i)
    if (!slot) return
    project.commit(stamped(project.read(), b.mode, i, b.ink))
    const mark = values()[i]
    button.setAttribute('aria-pressed', String(!!mark))
    button.title = slotLabel(t, b.mode, slot, mark)
    button.setAttribute('aria-label', button.title)
    render(b.design)
    count()
    if (mark) {
      button.classList.remove('gpFresh')
      void button.offsetWidth
      button.classList.add('gpFresh')
    }
  }
  // A single temporary page is reused for a whole year. The shown page is
  // encoded straight from the master. Closing the studio cancels the batch.
  async function output(kind) {
    if (busy || stamping) return
    busy = true
    const progress = $('.gpProgress', d),
      current = active()
    const range = kind === 'image' || !all ? [current] : pages()
    const name = fileStem(style(), current, range.length > 1)
    const blocked = $$('.whead button:enabled:not([data-w=wDismiss]),.wbody :is(button,input,select):enabled', d)
    for (const el of blocked) el.disabled = true
    d.setAttribute('aria-busy', 'true')
    let extra
    try {
      if (kind === 'image') {
        const blob = await pngFile(sheet)
        if (d.open) dl(name + '.png', blob)
        return
      }
      const images = []
      for (const p of range) {
        if (range.length > 1) {
          progress.textContent =
            (kind === 'print' ? t.printWait : t.working) + ' ' + (images.length + 1) + ' / ' + range.length
          progress.hidden = false
          await new Promise((r) => setTimeout(r, 0))
          if (!d.open) return
        }
        if (p === current) images.push(jpeg(sheet))
        else {
          // A detached canvas may resolve system fonts and language
          // differently. Keep the batch page next to the visible master.
          if (!extra) {
            extra = pad(1)
            extra.hidden = true
            sheet.after(extra)
          }
          paint(extra, b.design, p, 3)
          images.push(jpeg(extra))
        }
      }
      if (!d.open) return
      if (kind === 'print') await printSheets(images)
      else dl(name + '.pdf', bookPDF(images))
    } catch {
      if (d.open) tell(t.posterError)
    } finally {
      if (extra) {
        extra.width = extra.height = 1
        extra.remove()
      }
      busy = false
      progress.hidden = true
      d.removeAttribute('aria-busy')
      for (const el of blocked) el.disabled = false
    }
  }
  function toggleView(ink) {
    if (busy || stamping === ink) return
    stamping = ink
    refresh(true)
    if (document.activeElement?.closest('[hidden]')) $('[data-w=gpView][aria-pressed=true]', d).focus()
  }
  on(
    {
      gpView: (v) => toggleView(v === 'ink'),
      gpToPrint: () => toggleView(false),
      gpTurn: turn,
      gpPage: (v) => (+v === b.design ? zoom() : select(+v)),
      gpPick: (v) => select(+v),
      gpZoom: zoom,
      gpImage: () => output('image'),
      gpPrint: () => output('print'),
      gpPDF: () => output('pdf'),
      gpRange: (v) => {
        all = !!+v
        rangeLabel()
      },
      gpWeeks: (v) => {
        b.large = !!+v
        all = false
        refresh(true)
      },
      gpCuts: () =>
        dl(
          'OpenStarling365-2027-stickers-' + (style() === 'outline' ? 'mono' : 'color') + '.pdf',
          stickersPDF(t, style() === 'outline'),
        ),
      sbMode: (v) => {
        if (b.mode !== v) {
          b.mode = v
          all = false
          refresh(true)
        }
      },
      sbInk: (v) => {
        b.ink = +v
        remember()
        checkOnly(d, 'sbInk', b.ink)
      },
      sbCell: (v, el) => stamp(+v, el),
      sbTurn: (v) => pageAt(active().index + Number(v), v, true),
      sbClear: async () => {
        if (await confirmBox(t.eraseTitle, t.eraseText, t.eraseOK)) {
          project.commit(clearPage(project.read(), active()))
          refresh()
        }
      },
      sbGoal: () => {
        d.close()
        $('.gShareDialog[open]')?.close()
        tools.choose()
      },
      sbSave: tools.save,
      sbResume: () => tools.resume(d),
      sbOutput: () => exportBook(t, project.read(), pagesFor(b.mode)[b[b.mode] || 0]),
    },
    d,
  )
  d.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.matches('select,input') || busy) return
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!step) return
    if (stamping) {
      if (pages().length > 1) {
        e.preventDefault()
        pageAt(active().index + step)
      }
      return
    }
    e.preventDefault()
    const focusThumb = thumbs.includes(document.activeElement)
    turn(step)
    if (focusThumb) thumbs[b.design].focus({ preventScroll: true })
  })
  d.addEventListener('change', (e) => {
    if (e.target.matches('[data-gp]')) {
      b[e.target.dataset.gp] = e.target.checked
      refresh()
    }
    if (e.target.matches('.sbPage select')) pageAt(+e.target.value, null, true)
  })
  try {
    refresh(true)
    resize = new ResizeObserver(fitPreview)
    resize.observe(stage)
    d.classList.add('gpReady')
  } catch {
    d.close()
    tell(t.posterError)
  }
}
