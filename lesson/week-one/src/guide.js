import { id, $, $$, esc, on, btn, panel, icon, tell } from './dom.js'
import { page } from './lineup.js'
import { guides } from './fieldwork.js'
import { classLink, canLink, paintQR } from './school.js'
const tools = [
  ['用法', 'ListChecks'],
  ['研究與限制', 'BookOpen'],
  ['派題', 'QrCode'],
]
const textByLink = ['可用同一部裝置重試，亦可以用另一部裝置掃碼。', '只傳送課題起點，不會傳送輸入內容。']
const helper={goals:'在「檔案」下載工作檔，下次可繼續繪畫。分享圖片只包含預覽中可見的內容。',found:'拍照前，請確保畫面沒有臉孔、姓名或地址。沒有相機也可以使用示例物件。'}
export function openGuide(extra) {
  const t = page(id),
    help = $('[data-do=help],.mast [data-act=help]')
  const raw = extra?.getCode?.(),
    sample = !canLink(id, raw)
  const code = sample ? t.code : raw
  const custom = extra?.custom?.() || ''
  let share = classLink(location.href, id, code)
  const g = guides[id]
  const tip = helper[id]
  const enabled = (!extra?.canShow || extra.canShow()) && document.body.dataset.cq !== 'book'
  let launch = null
  const d = panel(
    t.name,
    `<div class="wgTabs" role="tablist" aria-label="課堂工具">${tools.map(([n, ic], i) => btn('wgTab', n, ic, 'ghost', i, 'role="tab" id="wgTab' + i + '" aria-controls="wgPane' + i + '"')).join('')}</div>
 <section id="wgPane0" role="tabpanel" aria-labelledby="wgTab0" tabindex="0">
 <div class="wgLead"><div>${esc(t.grade)}　/　約 ${t.time} 分鐘　/　${esc(g.launch)}</div>
  <h3>${esc(g.job)}</h3><p>${esc(g.hook)}</p></div>
 <ol class="wgPath">${g.flow.map(([a, b], i) => `<li><em>${i + 1}</em><div><h4>${esc(a)}</h4><p>${esc(b)}</p></div></li>`).join('')}</ol>
 <div class="wgMore"><h4>聆聽學生的解釋</h4><p>${esc(g.observe)}</p>
 <h4>下次再用</h4><p>${esc(g.repeat)}</p></div>
 ${tip ? '<p class="wgSmall">' + esc(tip) + '</p>' : ''}
 <div class="wgKeys" aria-label="電子黑板操作">${icon('Presentation', 17)} <span><kbd>F</kbd> 放大示範</span><span><kbd>P</kbd> 畫筆</span><span><kbd>Esc</kbd> 收筆或離開</span></div>
 </section>
 <section id="wgPane1" role="tabpanel" aria-labelledby="wgTab1" tabindex="0" hidden>
 <div class="wgResearch"><span>設計出發點</span><h3>${esc(g.need)}</h3><p>${esc(g.research)}</p>
 <h4>畫面如何回應</h4><p>${esc(g.design)}</p>
 <h4>設計與資料</h4><p>${esc(g.method)}</p>
 <h4>使用界限</h4><p>${esc(g.limit)}</p></div>
 <h4>課程、研究與來源</h4>
 <ul class="wgSources">${g.refs.map(([x, url]) => `<li><a href="${esc(url)}" target="_blank" rel="noreferrer noopener"><span>${esc(x)}</span>${icon('ArrowUpRight', 16)}</a></li>`).join('')}</ul>
 ${g.data ? '<p class="wgSmall">' + esc(g.data) + '</p>' : ''}
 <p class="wgSmall">以上為設計參考。本版本尚未進行校本成效研究。只有開啟參考連結時才需要連線。</p></section>
 <section id="wgPane2" role="tabpanel" aria-labelledby="wgTab2" tabindex="0" hidden>
 ${custom ? `<label class="wgLocation"><input type="checkbox" id="wgCoordinates"><span><b>用目前的 A、B 和眼高出題</b><small>題碼會包含兩個位置（約至米）、眼高和等高距。只分享適合公開的地點。</small></span></label>` : ''}
 <div class="wgPair">
 <div><span id="wgStatus" class="wgKick">${sample ? '預設示例' : '課題編號'}</span><h3 class="wgCode">${esc(code)}</h3>
 <p id="wgMessage">${sample ? '自選內容只保留在本機。以下題碼只會開啟預設示例。' : ''}${esc(g.share)}</p>
 <p class="wgSmall">${share ? '同學可以掃碼，或在第一週目錄輸入題碼。' : '請同學用同一份第一週目錄，按「輸入題碼」。本機檔案、回環網址和附帶參數的私人連結不會製成 QR 碼。'}</p></div>
 ${share ? '<canvas id="wgQR" aria-label="掃描開啟課題"></canvas>' : '<span class="wgOffline">' + icon('School', 68) + '</span>'}</div>
 <div class="wgCopy"><input id="wgCopy" readonly aria-label="${share ? '課題連結' : '題碼'}" value="${esc(share || code)}">${btn('copyLesson', share ? '複製連結' : '複製題碼', 'Copy', 'pale')}</div>
 <div class="wgMore"><h4>用學校網址開啟</h4><p>學校可以將網頁放上校內網站，經校內網址進入就可以即場產生 QR 碼。同學需要有權連入同一網站。</p>
 <h4>資料存放在哪裏？</h4><p>活動內容只在本頁處理。要保留作品，請自行匯出並妥善保管下載的檔案。網站伺服器仍可能有一般網頁存取紀錄。</p></div>
 </section>`,
    'weeklyGuide',
    (help ? btn('wgHelp', '操作說明', 'CircleHelp', 'ghost') : '') +
      (enabled ? btn('wgEnter', '放大示範', 'Maximize', 'fill') : btn('wgClose', '完成', 'Check', 'fill')),
    () => launch?.click(),
  )
  const tabs = $$('[role=tab]', d),
    pages = $$('[role=tabpanel]', d),
    scroller = $('.wbody', d)
  function show(i, focus = false) {
    for (const [j, b] of tabs.entries()) {
      b.setAttribute('aria-selected', String(i === j))
      b.tabIndex = i === j ? 0 : -1
      pages[j].hidden = j !== i
    }
    if (focus) tabs[i].focus({ preventScroll: true })
    scroller.scrollTop = 0
  }
  on(
    {
      wgTab: (n) => show(+n),
      wgHelp: () => {
        launch = help
        d.close()
      },
      wgEnter: () => {
        launch = $('[data-w=stage]')
        d.close()
      },
      wgClose: () => d.close(),
      copyLesson: async () => {
        const input = $('#wgCopy', d)
        try {
          await navigator.clipboard.writeText(input.value)
          tell(share ? '已複製課題連結。' : '已複製題碼。')
        } catch {
          input.focus()
          input.select()
          input.setSelectionRange(0, input.value.length)
          tell('已選取，請按「複製」。')
        }
      },
    },
    d,
  )
  $('.wgTabs', d).addEventListener('keydown', (e) => {
    const i = tabs.indexOf(e.target)
    if (i < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    show(e.key === 'Home' ? 0 : e.key === 'End' ? 2 : (i + (e.key === 'ArrowLeft' ? 2 : 1)) % 3, true)
  })
  if (share) paintQR($('#wgQR', d), share)
  if (custom) {
    const toggle = $('#wgCoordinates', d),
      desc = $('#wgMessage', d),
      title = $('#wgStatus', d)
    const original = desc.textContent,
      base = title.textContent
    toggle.onchange = () => {
      const next = toggle.checked ? custom : code
      share = classLink(location.href, id, next)
      $('.wgCode', d).textContent = next
      $('.wgCode', d).classList.toggle('long', next.length > 9)
      $('#wgCopy', d).value = share || next
      desc.textContent = toggle.checked
        ? '已包括兩個端點、眼高及等高距。不包括自訂名稱、筆跡、C 點或答案。'
        : original
      title.textContent = toggle.checked ? '自訂地形題' : base
      if (share) paintQR($('#wgQR', d), share)
    }
  }
  if (code.length > 9) $('.wgCode', d).classList.add('long')
  show(0)
}
