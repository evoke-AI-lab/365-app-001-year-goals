// icons: NotebookTabs MessageCircle CheckCheck ShieldCheck Heart CalendarDays Footprints ImageDown CircleCheckBig CloudMoon
import { $, $$, on, panel, btn, esc, icon, dl, pngFile, tell } from './dom.js'
import { scene, codes, ratios, presets, dayISO, dayOK } from './intent.js'
import { textField, watchFields } from './goal-fields.js'
import { downloadCheck } from './goal-start.js'
import { takePhoto, takeVoice } from './local-studio.js'
import { drawCard, cardThumb } from './card-painter.js'

const gallery = []
export function templateBook(s, apply) {
  const d = panel(
    '想從哪張卡開始？',
    `<div class="gBooklist">${presets
      .map(({ label, caption }, i) => {
        gallery[i] ??= cardThumb(scene(i), 388)
        return `<button type="button" data-w="gSelectT" data-v="${i}" aria-pressed="${codes[i] === s.code}"><div><img alt="" src="${gallery[i]}">${i === 4 ? icon('Plus', 42) : ''}</div><b>${label}</b><span>${caption}</span></button>`
      })
      .join('')}</div><p class="wminor">範本的內容都可以修改。請用暱稱，寫下一件你真心想嘗試的事。</p>`,
    'gTemplates',
  )
  on(
    {
      gSelectT: async (v) => {
        if (await apply(+v)) d.close()
      },
    },
    d,
  )
}
export function shareCard(s, change, t, poster) {
  const d = panel(
    '下載及分享',
    `<div class="gExport"><canvas aria-label="將會分享的卡片預覽"></canvas>
 <div><h3>選擇圖片比例</h3>
 <div class="gRatios">${ratios.map(([n, aspect, h], i) => `<button data-w="gOutRatio" data-v="${i}" type="button"><i style="aspect-ratio:1080/${h}"></i>${n}<span>${aspect}</span></button>`).join('')}</div>
 <p class="gSizeNote"></p>
 <div class="gAssure">${icon('ShieldCheck', 20)}<span>只分享預覽中的卡面。圖片不會包含私人記錄、錄音或隱藏圖層。</span></div>
 <p class="wminor">分享前請檢查卡上的相片、署名和文字，避免公開真名或學校資料。</p>
 <div class="gOutDo">${btn('gPNG', '下載 PNG', 'ImageDown', 'fill') + btn('gNative', '分享圖片', 'Share2', 'pale')}</div>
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
    hint.textContent = '準備圖片…'
    const out = change(current) || s
    drawCard(c, out)
    b.textContent = 'PNG　·　1080 × ' + c.height + ' px'
    try {
      const blob = await pngFile(c)
      if (!d.open || run !== gen) return
      name = 'DD365-目標卡-' + c.width + 'x' + c.height + '.png'
      file = new File([blob], name, { type: 'image/png' })
      download.disabled = false
      try {
        can = typeof navigator.share === 'function' && !!navigator.canShare?.({ files: [file] })
      } catch {}
      send.hidden = !can
      hint.textContent = can
        ? '按「分享圖片」，再從分享選單選擇 WhatsApp 或社交平台。'
        : '下載圖片後，在 WhatsApp、Instagram 或 Threads 選取該圖片。'
    } catch {
      hint.textContent = '圖片未能匯出，請關閉其他分頁再試。'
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
          if (e.name !== 'AbortError') hint.textContent = '這部裝置不支援直接分享，請下載 PNG 再傳送。'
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
const statuses = ['未記錄', '已嘗試', '需要幫助', '休息']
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
    '七日後，再打開',
    `<div class="gPrivate">${icon('LockKeyhole', 17)} ${esc(t.journalTip)}</div>
 <div class="gEntry">${icon('Target', 26)}<div><b>${esc(project.read().goal || '我想做到的事')}</b><p>${esc(project.read().step || '先試一小步。')}</p></div></div>
 <div class="gStages" role="group" aria-label="七日記錄">${['先想一想', '每天嘗試', '回顧'].map((n, i) => btn('gwTab', n, '', 'ghost', i)).join('')}</div>
 <div class="gPage"></div>`,
    'gWeek',
    btn('gwSave', '儲存進度', 'Save') + btn('gwNext', '下一步', 'ArrowRight', 'fill'),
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
    next.textContent = ['開始記錄', '回顧', '完成'][stage]
    $('audio', area)?.pause()
    if (stage === 0)
      area.innerHTML = `<div class="gFields"><label class="gText"><span>哪天開始？</span><input aria-label="開始日期" type="date" min="1900-01-01" max="9998-12-31" value="${date}"></label>
  ${input('when', '如果遇到…', '例如，放學回家後太累')}
  ${input('then', '我就會…', '只畫一條線，明天再繼續。')}
  ${input('support', '誰可以幫忙？', '例如，請家人每晚聽我說一分鐘。')}</div>`
    else if (stage === 1) {
      area.innerHTML = `<h3>今天的進展如何？</h3><div class="gDays">${w.days.map((v, k) => `<button data-w="gwDay" data-v="${k}" type="button" aria-pressed="${k === day}" data-stat="${v}"><span>${short(shift(date, k))}</span>${icon(['Circle', 'CircleCheck', 'Heart', 'CloudMoon'][v], 23)}<small>${['未記', '已嘗試', '求助', '休息'][v]}</small></button>`).join('')}</div>
   ${day < 0 ? '<p class="wminor">選一天，記下自己有沒有嘗試。每天的進度可以不同。</p>' : `<div class="gStatus"><b>${short(shift(date, day))}</b>${statuses.map((n, j) => btn('gwMark', n, '', j === w.days[day] ? 'pale' : 'ghost', j)).join('')}</div>`}
   <div class="gProof"><h3>記錄一點進步</h3><div class="wline">${btn('gwPhoto', w.photo ? '更換相片' : '拍照', 'Camera') + btn('gwVoice', w.audio ? '重新錄音' : '說一句', 'Mic')}</div>
   ${w.photo ? `<figure><img alt="自己的進度相片" src="${w.photo}">${btn('gwDelete', '刪除相片', 'Trash2', 'only ghost', 'photo')}</figure>` : ''}
   ${w.audio ? `<figure><audio controls src="${w.audio}"></audio>${btn('gwDelete', '刪除錄音', 'Trash2', 'only ghost', 'audio')}</figure>` : ''}</div>`
    } else
      area.innerHTML = `<div class="gReflection"><b>${short(date)} 至 ${short(shift(date, 6))}</b><p>${w.days.filter((v) => v === 1).length} 天有嘗試　·　${w.days.filter((v) => v === 2).length} 天需要幫助　·　${w.days.filter((v) => v === 3).length} 天休息</p></div>
   <div class="gFields">${input('review', '哪次嘗試最有用？為甚麼？', '說說你還記得的一點進步。', true)}
   ${input('next', '下一次你會改變甚麼？', '將第一步再細分，或者試另一個方法。', true)}</div>
   <p class="wminor">想在七天後回顧？請按「儲存進度」儲存記錄。下次可在「檔案」中重新開啟。</p>`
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
        takeVoice('說一句', '今天試了甚麼？哪一步最困難？', 15, (audio) => {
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
          { title: '記錄一點進步' },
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
