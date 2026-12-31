import { $, $$, btn, icon, panel, on, esc, dl, tell, pngFile } from './dom.js'
import { pagesFor, countStamps, pageName } from './stamp-year.js'
import { sampleFor } from './goal-path.js'
import { swipePages } from './goal-swipe.js'
import { baseName, forSheet, paintSheet, stampSheets, printSheets, bookPDF, stickersPDF } from './stamp-print.js'

// Optional faceless sheets for handing out to a class. This renderer never receives card pixels.
export const pill = (code, value, label, active, content = esc(label), extra = '') =>
  `<button type="button" data-w="${code}" data-v="${value}" aria-label="${esc(label)}" aria-pressed="${active}" ${extra}>${content}</button>`
const defaultLook = (s) => (s.coverImage || s.theme === 4 ? 'outline' : 'art')
export const sheetCount = (t, n) => n + ' ' + (t.pageUnit === 'pages' && n === 1 ? 'page' : t.pageUnit)
// Both download buttons use the same print renderer. A closed dialog cancels the
// batch before a file is delivered. Keep the close button available throughout.
async function outputSheets(d, t, data, range, print, progress) {
  if (d.hasAttribute('aria-busy')) return
  const controls = $$(
    '[data-w=sbResume]:enabled,.wbody button:enabled,.wbody input:enabled,.wbody select:enabled,.wfoot button:enabled',
    d,
  )
  d.setAttribute('aria-busy', 'true')
  for (const el of controls) el.disabled = true
  try {
    const blobs = await stampSheets(data, range, t, (n, total) => {
      if (!d.open) return false
      progress(n + ' / ' + total)
      return true
    })
    if (!blobs || !d.open) return
    if (print) await printSheets(blobs)
    else {
      const first = range[0]
      const name =
        range.length === 1 && first.mode !== 'month' ? baseName(first) : 'OpenStarling365-2027-' + first.mode + '-year'
      dl(name + '.pdf', bookPDF(blobs))
    }
    return true
  } catch {
    if (d.open) tell(t.errorPage)
    return false
  } finally {
    d.removeAttribute('aria-busy')
    for (const el of controls) el.disabled = false
  }
}
export function paging(t, page) {
  const pages = pagesFor(page.mode)
  if (pages.length === 1) return '<b>' + t.year + '</b>'
  return (
    btn('sbTurn', t.prior, 'ChevronLeft', 'ghost only', -1, !page.index ? 'disabled' : '') +
    `<label><select aria-label="${t.pageChoice}">${pages.map((p) => `<option value="${p.index}" ${page.index === p.index ? 'selected' : ''}>${pageName(t, p)}</option>`).join('')}</select>${icon('ChevronDown', 16)}</label>` +
    btn('sbTurn', t.later, 'ChevronRight', 'ghost only', 1, page.index === pages.length - 1 ? 'disabled' : '')
  )
}
function connectPages(dialog, t, get, update) {
  on({ sbTurn: (v) => update(get().index + Number(v), v) }, dialog)
  dialog.addEventListener('change', (e) => {
    if (e.target.matches('.sbPage select')) update(+e.target.value)
  })
}
export function refocus(d, v) {
  const control = v ? $('.sbPage [data-v="' + v + '"]:enabled', d) : null
  ;(control || $('.sbPage select', d))?.focus({ preventScroll: true })
}
export function exportBook(t, s, start) {
  const mode = start.mode,
    pages = pagesFor(mode),
    hasWords = !!(s.goal.trim() || s.step.trim())
  let page = start,
    all = true,
    renderID = 0,
    png,
    design = defaultLook(s)
  const toggle = (k, label, checked, off = false) =>
    `<label><input type="checkbox" data-sb="${k}" ${checked ? 'checked' : ''} ${off ? 'disabled' : ''}><span>${label}</span></label>`
  const fileShare = typeof navigator.share === 'function' && typeof navigator.canShare === 'function'
  const d = panel(
    t.exportTitle,
    `<div class="sbOut">
       <div class="sbPreview"><div class="sbPage"></div><button class="sbCanvas" type="button" data-w="sbZoom" aria-haspopup="dialog" aria-label="${t.zoomPreview}">${icon('Maximize2', 18)}</button></div>
       <section class="sbOptions">
         <h3>${t.modes[mode]} · ${t.gridTypes[mode]}</h3>
         <div class="sbChoices sbLooks" role="group" aria-label="${t.look}">
         ${Object.keys(t.paperLooks)
           .map((key) => pill('sbLook', key, t.paperLooks[key], key === design))
           .join('')}
         </div>
         <div class="sbToggles">
         ${toggle('words', sampleFor(s) ? t.printSample : t.showWords, hasWords && !sampleFor(s), !hasWords)}
         ${toggle('marks', t.showMarks, !!countStamps(s, mode), !countStamps(s, mode))}
         </div>
         <div class="sbPrivacy">${icon('LockKeyhole', 17)}<span>${t.shareWarning}</span></div>
         <div class="sbPictures">${btn('sbPNG', t.savePage, 'FileImage', 'pale') + (fileShare ? btn('sbSend', t.sharePage, 'Share2', 'pale') : '')}</div>
         <p>${t.imageHint}</p>
         ${
           pages.length > 1
             ? `<h3>${t.sheets}</h3>
           <div class="sbChoices" role="group" aria-label="${t.sheets}">
             ${pill('sbRange', 0, t.sheet, false)}
             ${pill('sbRange', 1, t.allSheets + ' · ' + pages.length + ' ' + t.pageUnit, true)}
           </div>`
             : ''
         }
         <p class="sbHelp" role="status">${t.downloadHint}</p>
         <div class="sbCuts">${t.noStamp}${btn('sbCuts', t.cutFile, 'Download', 'ghost')}</div>
       </section>
     </div>`,
    'gStampOutput',
    btn('sbPrint', t.printNow, 'Printer') + btn('sbPDF', t.savePDF, 'FileDown', 'fill'),
    () => {
      ++renderID
      free()
      png = null
    },
  )
  const read = () =>
    forSheet(s, { design, ...Object.fromEntries($$('[data-sb]', d).map((el) => [el.dataset.sb, el.checked])) })
  const rangeLabel = () => {
    const el = $('[data-w=sbPrint]', d)
    const count = all ? pages.length : 1
    const label = t.printNow + (pages.length === 1 ? '' : ' · ' + sheetCount(t, count))
    $('span', el).textContent = label
    el.setAttribute('aria-label', label)
  }
  function free() {
    const prev = $('canvas', d)
    if (prev) {
      prev.width = prev.height = 1
      prev.remove()
    }
  }
  function preview() {
    $('.sbPage', d).innerHTML = paging(t, page)
    $('.sbCanvas', d).setAttribute(
      'aria-label',
      t.zoomPreview + ' · ' + pageName(t, page) + ' · ' + t.paperLooks[design],
    )
    free()
    const version = ++renderID,
      c = paintSheet(read(), page, t, 2)
    $('.sbCanvas', d).append(c)
    png = null
    for (const b of $$('.sbPictures button', d)) b.disabled = true
    pngFile(c)
      .then((blob) => {
        if (version !== renderID || !d.open) return
        png = new File([blob], baseName(page) + '.png', { type: 'image/png' })
        for (const b of $$('.sbPictures button', d)) b.disabled = false
        const share = $('[data-w=sbSend]', d)
        if (share) {
          try {
            share.hidden = !navigator.canShare({ files: [png] })
          } catch {
            share.hidden = true
          }
        }
      })
      .catch(() => {
        if (version === renderID) tell(t.errorPage)
      })
  }
  const saveImage = () => {
    if (png) dl(png.name, png)
  }
  function zoom() {
    const source = $('.sbCanvas canvas', d)
    const modal = panel(
      t.preview,
      `<p class="wminor">${t.tapZoom}</p><button type="button" data-w="sbLarger" aria-label="${t.zoomPreview}" aria-pressed="false"><img alt="${t.preview}" src="${source.toDataURL()}"></button>`,
      'sbLoupe',
    )
    on(
      {
        sbLarger: (_, button) =>
          button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true')),
      },
      modal,
    )
  }
  async function send() {
    if (!png) return
    try {
      await navigator.share({ files: [png], title: t.book })
    } catch (e) {
      if (e.name !== 'AbortError') {
        saveImage()
        tell(t.imageFallback)
      }
    }
  }
  const hint = $('.sbHelp', d)
  async function exportPages(print) {
    const range = all ? pages : [page]
    const pdf = $('[data-w=sbPDF] span', d),
      label = pdf.textContent
    const done = await outputSheets(d, t, read(), range, print, (progress) => {
      hint.textContent = (print ? t.printWait : t.working) + ' ' + progress
      pdf.textContent = progress
    })
    pdf.textContent = label
    hint.textContent = done === false ? t.errorPage : t.downloadHint
  }
  d.addEventListener('change', (e) => {
    if (e.target.dataset.sb) preview()
  })
  function turnTo(index, v) {
    page = pages[index]
    preview()
    refocus(d, v)
  }
  connectPages(d, t, () => page, turnTo)
  function browse(step) {
    if (d.hasAttribute('aria-busy')) return
    if (pages.length === 1) {
      const choices = $$('[data-w=sbLook]', d)
      const current = choices.findIndex((b) => b.dataset.v === design)
      choices[(current + step + choices.length) % choices.length].click()
    } else if (pages[page.index + step]) {
      page = pages[page.index + step]
      preview()
    }
  }
  const sheet = $('.sbCanvas', d)
  swipePages(sheet, browse)
  sheet.addEventListener('keydown', (e) => {
    if (!e.metaKey && !e.altKey && !e.ctrlKey && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      browse(e.key === 'ArrowLeft' ? -1 : 1)
    }
  })
  on(
    {
      sbPNG: saveImage,
      sbSend: send,
      sbZoom: zoom,
      sbCuts: () =>
        dl('OpenStarling365-2027-stickers-' + (design === 'art' ? 'color' : 'mono') + '.pdf', stickersPDF(t, design !== 'art')),
      sbLook: (v, b) => {
        design = v
        $$('[data-w=sbLook]', d).forEach((el) => el.setAttribute('aria-pressed', String(b === el)))
        preview()
      },
      sbRange: (v, b) => {
        all = v === '1'
        $$('[data-w=sbRange]', d).forEach((el) => el.setAttribute('aria-pressed', String(b === el)))
        rangeLabel()
      },
      sbPDF: () => exportPages(false),
      sbPrint: () => exportPages(true),
    },
    d,
  )
  rangeLabel()
  preview()
}
