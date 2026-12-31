import { id, $, on, panel, btn, icon, brand, esc } from './dom.js'
import { openGuide } from './guide.js'
import { classroom } from './board.js'
import { page } from './lineup.js'
export function mount(extend) {
  let wired = false,
    extra
  const init = () => {
    const host = $('.wtools') || $('.mast .tools')
    if (!host || (id === 'ridge' && !$('#terrain'))) return requestAnimationFrame(init)
    if (host.nextElementSibling?.classList.contains('wstrip')) return
    const item = page(id)
    const details = $('.mastname>span,.mast .brand>span')
    if (details) details.textContent = 'Open Starling 365　/　' + item.no
    const home = $('.mast .logo')
    if (false)
      home.outerHTML = `<a class="logo" href="./index.html" aria-label="返回第一週">${brand}</a>`
    const bar = document.createElement('div')
    bar.className = 'wstrip'
    bar.innerHTML =
      btn('learn', '研究與用法', 'BookOpen', 'only ghost') + btn('stage', '放大示範', 'Maximize', 'only ghost')
    host.after(bar)
    bar.querySelector('[data-w=stage]').setAttribute('aria-keyshortcuts', 'f')
    bar.querySelector('[data-w=learn]').setAttribute('aria-haspopup', 'dialog')
    if (!wired) {
      wired = true
      extra = extend?.()
      classroom(extra)
      on({ learn: () => openGuide(extra) })
    }
  }
  init()
}
