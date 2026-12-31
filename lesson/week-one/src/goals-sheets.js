// icons: NotebookTabs MessageCircle CheckCheck ShieldCheck Heart CalendarDays Footprints ImageDown CircleCheckBig CloudMoon
import { $, $$, on, panel, btn, esc, icon, dl, pngFile, tell } from './dom.js'
import { scene, codes, ratios, presets, dayISO, dayOK } from './intent.js'
import { textField, watchFields } from './goal-fields.js'
import { downloadCheck, words } from './goal-start.js'
import { takePhoto, takeVoice } from './local-studio.js'
import { drawCard, cardThumb } from './card-painter.js'

const gallery = []
export function templateBook(s, apply, browse) {
  const t = words()
  const d = panel(
    t.editor.chooseTemplate,
    `<button type="button" data-w="gBrowseLooks" class="gAllLooks">${icon('LayoutGrid',21)}<strong>${esc(t.gallery.button)}</strong>${icon('ArrowRight',18)}</button><div class="gBooklist">${presets
      .map((_, i) => {
        gallery[i] ??= cardThumb(scene(i), 388)
        return `<button type="button" data-w="gSelectT" data-v="${i}" aria-pressed="${codes[i] === s.code}"><div><img alt="" src="${gallery[i]}">${i === 4 ? icon('Plus', 42) : ''}</div><b>${t.editor.sampleNames[i]}</b><span>${t.editor.captions[i]}</span></button>`
      })
      .join('')}</div><p class="wminor">${t.editor.templatesHint}</p>`,
    'gTemplates',
  )
  on(
    {
      gBrowseLooks: () => {
        d.addEventListener('close',browse,{once:true})
        d.close()
      },
      gSelectT: async (v) => {
        if (await apply(+v)) d.close()
      },
    },
    d,
  )
}
export function shareCard(s, change, t, poster) {
  const d = panel(
    t.editor.share,
    `<div class="gExport"><canvas aria-label="${t.editor.preview}"></canvas>
 <div><h3>${t.editor.imageShape}</h3>
 <div class="gRatios">${ratios.map(([, aspect, h], i) => `<button data-w="gOutRatio" data-v="${i}" type="button"><i style="aspect-ratio:1080/${h}"></i>${t.editor.ratios[i]}<span>${aspect}</span></button>`).join('')}</div>
 <p class="gSizeNote"></p>
 <div class="gAssure">${icon('ShieldCheck', 20)}<span>${t.editor.onlyFront}</span></div>
 <p class="wminor">${t.editor.checkPrivacy}</p>
 <div class="gOutDo">${btn('gPNG', t.editor.png, 'ImageDown', 'fill') + btn('gNative', t.editor.shareImage, 'Share2', 'pale')}</div>
 <div class="gExportSave"><span>${esc(t.exportTip)}</span>${downloadCheck(t)}${btn('gSaveNow', t.stampSave, 'Save', 'ghost')}</div>
 <button type="button" class="gpVia" data-w="gOutPoster" aria-haspopup="dialog">${icon('LayoutGrid', 23)}<span><b>${t.poster}</b><small>${t.posterBoth}</small></span>${icon('ChevronRight')}</button>
 <p class="wminor gHow" role="status"></p></div></div>`,
    'gShareDialog',
  )
  let gen = 0,
    file,
    name,
    can = false,
    current = s.ratio
  const c = $('canvas', d),
    download = $('[data-w=gPNG]', d),
    send = $('[data-w=gNative]', d),
    hint = $('.gHow', d)
  const b = $('.gSizeNote', d)
  async function update() {
    const run = ++gen
    $$('[data-w=gOutRatio]', d).forEach((el, i) => el.setAttribute('aria-pressed', i === current))
    file = null
    can = false
    send.hidden = true
    download.disabled = true
    hint.textContent = t.editor.preparing
    const out = change(current) || s
    drawCard(c, out)
    b.textContent = 'PNG　·　1080 × ' + c.height + ' px'
    try {
      const blob = await pngFile(c)
      if (!d.open || run !== gen) return
      name = 'OpenStarling365-目標卡-' + c.width + 'x' + c.height + '.png'
      file = new File([blob], name, { type: 'image/png' })
      download.disabled = false
      try {
        can = typeof navigator.share === 'function' && !!navigator.canShare?.({ files: [file] })
      } catch {}
      send.hidden = !can
      hint.textContent = can
        ? t.editor.shareMenu
        : t.editor.downloadMenu
    } catch {
      hint.textContent = t.editor.failedExport
    }
  }
  on(
    {
      gOutPoster: () => poster(change(current) || s, t, c),
      gOutRatio: (v) => {
        current = +v
        return update()
      },
      gPNG: () => {
        if (file) dl(name, file)
      },
      gNative: async () => {
        if (!file || !can) return
        try {
          await navigator.share({ files: [file] })
        } catch (e) {
          if (e.name !== 'AbortError') hint.textContent = t.editor.noShare
        }
      },
    },
    d,
  )
  update()
}
function noon(date) {
  return new Date(date + 'T12:00:00')
}
function shift(iso, n) {
  const d = noon(iso)
  d.setDate(d.getDate() + n)
  return dayISO(d)
}
function short(iso) {
  const d = noon(iso)
  return d.getMonth() + 1 + '/' + d.getDate()
}
export function weekBook(project, save, t) {
  const read = () => project.read().week
  const update = (v, key = '') => {
    const s = project.read()
    project.commit({ ...s, week: { ...s.week, ...v } }, key)
  }
  function input(k, title, ph, more = false) {
    return textField(k, title, ph, read()[k], more ? 2 : 0, 'week')
  }
  const d = panel(
    t.editor.journal,
    `<div class="gPrivate">${icon('LockKeyhole', 17)} ${t.device?'<span data-dystatus role="status">'+esc(t.stampHint)+'</span>':esc(t.journalTip)}</div>
 <div class="gEntry">${icon('Target', 26)}<div><b>${esc(project.read().goal || t.editor.myAim)}</b><p>${esc(project.read().step || t.editor.smallStep)}</p></div></div>
 <div class="gStages" role="group" aria-label="${t.editor.sevenDays}">${t.editor.stages.map((n, i) => btn('gwTab', n, '', 'ghost', i)).join('')}</div>
 <div class="gPage"></div>`,
    'gWeek',
    btn('gwSave', t.editor.save, 'Save') + btn('gwNext', t.editor.stageActions[0], 'ArrowRight', 'fill'),
  )
  $('.wfoot', d).insertAdjacentHTML('beforebegin', downloadCheck(t))
  const area = $('.gPage', d),
    next = $('[data-w=gwNext] span', d)
  watchFields(area)
  let stage = read().days.some((v) => v) ? 1 : 0,
    day = -1
  function show(i = stage) {
    stage = +i
    const w = read(),
      date = w.start || dayISO()
    for (const [j, t] of $$('[data-w=gwTab]', d).entries()) t.setAttribute('aria-pressed', j === stage)
    next.textContent = t.editor.stageActions[stage]
    next.parentElement.setAttribute('aria-label', next.textContent)
    $('audio', area)?.pause()
    if (stage === 0)
      area.innerHTML = `<div class="gFields"><label class="gText"><span>${t.editor.beginDay}</span><input aria-label="${t.editor.startDate}" type="date" min="1900-01-01" max="9998-12-31" value="${date}"></label>
  ${input('when', t.editor.when, t.editor.whenHint)}
  ${input('then', t.editor.then, t.editor.thenHint)}
  ${input('support', t.editor.support, t.editor.supportHint)}</div>`
    else if (stage === 1) {
      area.innerHTML = `<h3>${t.editor.today}</h3><div class="gDays">${w.days.map((v, k) => `<button data-w="gwDay" data-v="${k}" type="button" aria-pressed="${k === day}" data-stat="${v}"><span>${short(shift(date, k))}</span>${icon(['Circle', 'CircleCheck', 'Heart', 'CloudMoon'][v], 23)}<small>${t.editor.shortStatus[v]}</small></button>`).join('')}</div>
   ${day < 0 ? '<p class="wminor">' + t.editor.chooseDate + '</p>' : `<div class="gStatus"><b>${short(shift(date, day))}</b>${t.editor.status.map((n, j) => btn('gwMark', n, '', j === w.days[day] ? 'pale' : 'ghost', j)).join('')}</div>`}
   <div class="gProof"><h3>${t.editor.progress}</h3><div class="wline">${btn('gwPhoto', w.photo ? t.editor.changePhoto : t.editor.take, 'Camera') + btn('gwVoice', w.audio ? t.editor.rerecord : t.editor.voice, 'Mic')}</div>
   ${w.photo ? `<figure><img alt="${t.editor.photoAlt}" src="${w.photo}">${btn('gwDelete', t.editor.deletePhoto, 'Trash2', 'only ghost', 'photo')}</figure>` : ''}
   ${w.audio ? `<figure><audio controls src="${w.audio}"></audio>${btn('gwDelete', t.editor.deleteAudio, 'Trash2', 'only ghost', 'audio')}</figure>` : ''}</div>`
    } else
      area.innerHTML = `<div class="gReflection"><b>${short(date)}${t.editor.to}${short(shift(date, 6))}</b><p>${w.days.filter((v) => v === 1).length}${t.editor.tried}　·　${w.days.filter((v) => v === 2).length}${t.editor.help}　·　${w.days.filter((v) => v === 3).length}${t.editor.rest}</p></div>
   <div class="gFields">${input('review', t.editor.review, t.editor.reviewHint, true)}
   ${input('next', t.editor.next, t.editor.nextHint, true)}</div>
   <p class="wminor">${t.editor.saveJournal}</p>`
  }
  function commitDate() {
    if (!read().start) update({ start: dayISO() })
  }
  area.addEventListener('input', (e) => {
    const k = e.target.dataset.week
    if (k) update({ [k]: e.target.value }, 'week-' + k)
  })
  area.addEventListener('change', (e) => {
    if (e.target.type === 'date' && dayOK(e.target.value) && e.target.value) update({ start: e.target.value })
  })
  on(
    {
      gwTab: (v) => show(+v),
      gwNext: () => {
        commitDate()
        if (stage < 2) show(stage + 1)
        else d.close()
      },
      gwDay: (v) => {
        day = +v
        show()
      },
      gwMark: (v) => {
        const days = [...read().days]
        days[day] = +v
        update({ days, start: read().start || dayISO() })
        show()
      },
      gwVoice: () =>
        takeVoice(t.editor.voice, t.editor.recall, 15, (audio) => {
          commitDate()
          update({ audio })
          show()
        }),
      gwPhoto: () =>
        takePhoto(
          (photo) => {
            commitDate()
            update({ photo })
            show()
          },
          { title: t.editor.progress },
        ),
      gwDelete: (k) => {
        update({ [k]: '' })
        show()
      },
      gwSave: () => {
        commitDate()
        save()
      },
    },
    d,
  )
  show()
}
