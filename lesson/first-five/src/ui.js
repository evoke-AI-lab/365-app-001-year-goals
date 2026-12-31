import { nameOf } from '../../week-one/src/lineup.js'
import { downloadReceipt } from './download-receipt.js'
const progressReceipt=downloadReceipt('project')
// icons: ChevronLeft ChevronRight X Check CheckCheck Undo2 Redo2 FolderOpen Download Upload FileDown FileUp Image Save Printer Menu CircleHelp CircleAlert RefreshCcw RotateCcw Trash2 Plus Minus Play Pause ArrowRight ArrowLeft ChevronDown MoreHorizontal BookOpen FilePlus2 ExternalLink Expand Shrink Copy Pencil Settings2 Eye Info
const paths = __ICONS__
export const app = __APP__,
  brand = __BRAND__,
  meta = nameOf(app)
export const $ = (s, el = document) => el.querySelector(s)
export const $$ = (s, el = document) => [...el.querySelectorAll(s)]
export const clamp = (n, min, max) => Math.max(min, Math.min(n, max))
export const esc = (x) =>
  String(x ?? '').replace(
    /[<>"'&]/g,
    (x) => ({ '<': '&lt;', '>': '&gt;', "'": '&#39;', '&': '&amp;', '"': '&quot;' })[x],
  )
export const round = (n, d = 2) => Number(n.toFixed(d))
export const ic = (name, size = 20) => {
  if (!paths[name]) throw Error('Missing icon ' + name)
  return `<svg class="ic" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
}
export function btn(id, label, icon = '', cls = '', attrs = '') {
  return `<button type="button" data-do="${id}" class="${cls}" aria-label="${esc(label)}" ${cls.includes('sq') ? 'title="' + esc(label) + '"' : ''} ${attrs}>${icon ? ic(icon) : ''}${cls.includes('sq') ? '' : '<span>' + esc(label) + '</span>'}</button>`
}
export function mark() {
  return `<span class="wordmark">${brand} Open Starling 365</span>`
}
let undoKey,
  saveKey,
  dirty = false,
  help,
  documentActions
export function frame({ body, tools = '', more = '', instructions, extra = '', nav = true }) {
  help = instructions
  documentActions = more
  const returnable = false
  $('#app').innerHTML = `<header class="mast"><div class="mastrow">
   ${nav && returnable ? '<a class="logo" href="./index.html" aria-label="返回應用目錄" title="返回應用目錄">' + brand + '</a>' : '<span class="logo">' + brand + '</span>'}
   <div class="mastname"><h1>${meta.name}</h1><span>Open Starling 365 &nbsp; / &nbsp; ${meta.no}</span></div>
   <div class="tools" id="tools">${tools}</div>
   ${instructions ? btn('help', '使用方法', 'CircleHelp', 'sq flat') : ''}
   ${more ? btn('files', '檔案及更多', 'Menu', 'sq flat') : ''}
 </div></header><main>${body}</main>${extra}`
}
export function onActions(routes, root = document) {
  const handler = async (e) => {
    const el = e.target.closest?.('[data-do]')
    if (!el || el.disabled) return
    const key = el.dataset.do
    if (!Object.hasOwn(routes, key)) return
    try {
      await routes[key](el, e)
    } catch (err) {
      fault(err)
    }
  }
  root.addEventListener('click', handler)
  return () => root.removeEventListener('click', handler)
}
onActions({
  close: (el) => el.closest('dialog')?.close(),
  help: () => dialog('使用方法', typeof help === 'function' ? help() : help),
  files: () =>
    dialog(
      '檔案及更多',
      `<div class="menu-list">${typeof documentActions === 'function' ? documentActions() : documentActions}</div><p class="fine">只在本頁處理。離開前請另存工作檔。</p>`,
      {
        cls: 'narrow',
        bind: (d) =>
          $('.menu-list', d).addEventListener('click', (e) => {
            if (e.target.closest('[data-do]')) d.close()
          }),
      },
    ),
})
export function tips(pairs) {
  return (
    '<ol class="steps">' +
    pairs.map(([a, b]) => `<li><b>${esc(a)}</b><p>${esc(b)}</p></li>`).join('') +
    '</ol>'
  )
}
export function dialog(title, content, { foot = '', cls = '', bind, closed, locked = false } = {}) {
  const d = document.createElement('dialog')
  d.className = cls
  d.setAttribute('aria-label', title)
  d.innerHTML = `<header><h2>${esc(title)}</h2>${locked ? '' : btn('close', '關閉', 'X', 'sq flat')}</header><div class="sheet">${content}</div>${foot ? '<footer>' + foot + '</footer>' : ''}`
  document.body.append(d)
  d.addEventListener(
    'close',
    () => {
      closed?.(d.returnValue)
      d.remove()
    },
    { once: true },
  )
  if (locked) d.oncancel = (e) => e.preventDefault()
  else
    d.addEventListener('click', (e) => {
      if (e.target === d) {
        const r = d.getBoundingClientRect()
        if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom) d.close()
      }
    })
  d.showModal()
  bind?.(d)
  return d
}
export function confirmAction(title, text, ok = '確定', warn = false) {
  return new Promise((resolve) => {
    dialog(title, '<p>' + esc(text) + '</p>', {
      cls: 'narrow',
      foot: btn('close', '取消') + btn('yes', ok, '', warn ? 'warn' : 'primary'),
      bind: (d) => ($('[data-do=yes]', d).onclick = () => d.close('yes')),
      closed: (v) => resolve(v === 'yes'),
    })
  })
}
let timer
export function say(message, duration = 3200) {
  const t = $('#notice')
  t.textContent = message
  t.classList.add('show')
  clearTimeout(timer)
  timer = setTimeout(() => t.classList.remove('show'), duration)
}
export function fault(e) {
  console.error(e)
  const d = $('dialog[open]:last-of-type .sheet')
  const text = e?.userMsg || '未能完成，請檢查檔案或瀏覽器支援。'
  if (d) {
    let p = $('.fault', d) || document.createElement('p')
    p.className = 'fault'
    p.textContent = text
    d.prepend(p)
    d.scrollTop = 0
  } else say(text, 5000)
}
export const fail = (msg) => {
  throw Object.assign(Error(msg), { userMsg: msg })
}
export function ensure(v, msg = '檔案內容有誤，請選擇這款應用匯出的工作檔。') {
  if (!v) fail(msg)
  return v
}
export function touch(v = true) {
  dirty = v
  progressReceipt.change(dirty)
}
export const isDirty = () => dirty
export const mayLeave = () => !dirty || confirmAction('離開目前工作？', '未儲存的修改將會遺失。', '繼續', true)
window.addEventListener('beforeunload', (e) => {
  if (dirty) {
    e.preventDefault()
    e.returnValue = ''
  }
})
export function shortcuts({ save, undo }) {
  saveKey = save
  undoKey = undo
}
document.addEventListener('keydown', (e) => {
  if (app === 'ridge' && !$('#terrain')) return
  if (!(e.metaKey || e.ctrlKey) || document.querySelector('dialog[open]')) return
  if (e.key.toLowerCase() === 's' && saveKey) {
    e.preventDefault()
    saveKey()
  }
  if (e.key.toLowerCase() === 'z' && undoKey && !e.target.matches('input,textarea,select')) {
    e.preventDefault()
    undoKey(e.shiftKey)
  }
})
export function download(name, value, type = 'application/octet-stream') {
  const blob = value instanceof Blob ? value : new Blob([value], { type })
  if (!blob.size) fail('未能匯出空白檔案。')
  const url = URL.createObjectURL(blob),
    a = document.createElement('a')
  a.download = name.replace(/[/:\\*?"<>|]/g, '-')
  a.href = url
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 90000)
}
export const dated = () => {
  const d = new Date()
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
export function saveWork(state, name = meta.name, kind = app, reset = true) {
  download(
    name + '-' + dated() + '.json',
    JSON.stringify({ app: kind, version: 1, state }),
    'application/json',
  )
  if (reset && dirty) progressReceipt.request(()=>touch(false))
  say('已要求下載，請核對檔案。')
}
export async function openWork(read, { kind = app, max = 40, ask = true } = {}) {
  const f = await pick('.json,application/json')
  if (!f) return
  ensure(f.size <= max * 1048576, '檔案太大。上限 ' + max + ' MB。')
  let data
  try {
    data = JSON.parse(await f.text())
  } catch {
    fail('請選擇先前以「儲存進度」下載的作品檔。')
  }
  ensure(
    data?.version === 1 && data.app === kind && data.state,
    '請開啟「' + meta.name + '」匯出的正確版本。',
  )
  if (ask && !(await mayLeave())) return
  await read(data.state)
  touch(false)
  say('已開啟工作檔')
}
export function pick(accept = 'image/png,image/jpeg,image/webp,image/heic,image/heif', capture = false) {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.hidden = true
    if (capture) input.setAttribute('capture', 'environment')
    let done = false
    function finish(file) {
      if (done) return
      done = true
      input.remove()
      window.removeEventListener('focus', focus)
      resolve(file)
    }
    function focus() {
      setTimeout(() => !done && !input.files.length && finish(null), 1500)
    }
    input.onchange = () => finish(input.files[0])
    input.oncancel = () => finish(null)
    document.body.append(input)
    window.addEventListener('focus', focus)
    input.click()
  })
}
export function imageOf(url) {
  return new Promise((resolve, reject) => {
    const im = new Image()
    im.onload = () => resolve(im)
    im.onerror = () =>
      reject(Object.assign(Error('image'), { userMsg: '無法讀取圖片，請用相機相片、PNG 或 JPEG。' }))
    im.src = url
  })
}
export async function photo(f, max = 1200) {
  ensure(
    f && f.size <= 25 * 1048576 && (!f.type || /^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(f.type)),
    '請用 25 MB 以內的一般相片。',
  )
  const url = URL.createObjectURL(f)
  try {
    const im = await imageOf(url)
    const s = Math.min(1, max / Math.max(im.width, im.height))
    const c = canvas(im.width * s, im.height * s)
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
    return c
  } finally {
    URL.revokeObjectURL(url)
  }
}
export function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  return c
}
export function point(e, c, w = c.width, h = c.height) {
  const r = c.getBoundingClientRect()
  return { x: ((e.clientX - r.left) / r.width) * w, y: ((e.clientY - r.top) / r.height) * h }
}
export function dataBytes(url) {
  return Uint8Array.from(atob(url.split(',')[1]), (x) => x.charCodeAt(0))
}
export function asBlob(c, type = 'image/png', quality = 0.94) {
  return new Promise((ok, reject) => {
    c.toBlob((b) => (b ? ok(b) : reject(Error('toBlob'))), type, quality)
  })
}
export function printHTML(content) {
  $('#paper').innerHTML = content
  window.addEventListener(
    'afterprint',
    () => {
      $('#paper').replaceChildren()
    },
    { once: true },
  )
  window.print()
}
export function ledger(initial, limit = 60) {
  let now = structuredClone(initial),
    past = [],
    future = []
  return {
    get value() {
      return now
    },
    get back() {
      return past.length > 0
    },
    get forward() {
      return future.length > 0
    },
    set(next) {
      if (JSON.stringify(next) === JSON.stringify(now)) return false
      past.push(now)
      if (past.length > limit) past.shift()
      future = []
      now = structuredClone(next)
      touch()
      return true
    },
    reset(next) {
      now = structuredClone(next)
      past = []
      future = []
    },
    step(redo = false) {
      const a = redo ? future : past,
        b = redo ? past : future
      if (!a.length) return false
      b.push(now)
      now = a.pop()
      touch()
      return true
    },
  }
}
// Shared, ink-light heading for the apps' own classroom printouts.
export function worksheetHead(label, teacher = false) {
  return `<div class="lessonHeader"><strong>${brand} Open Starling 365 <span> /　${esc(meta.name)}</span></strong><span>${teacher ? '教師參考' : esc(label)}</span></div>`
}
export const worksheetName = '<span class="nameLine">姓名 ____________________　　 班別 ________</span>'
