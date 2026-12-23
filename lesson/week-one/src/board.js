// icons: PenLine Undo2 Eraser Expand Shrink Minimize PanelRightOpen PanelRightClose MousePointer2 Palette Highlighter
import { id, $, $$, btn, icon, on, tell } from './dom.js'
const target = {
  ridge: [
    ['[data-do=reveal]', '揭曉', 'Eye'],
    ['[data-do=guess]', '再試', 'RotateCcw'],
  ],
  puppet: [['[data-do=watch]', '播放全片', 'Play']],
  rain: [['[data-act=places]', '選地點', 'MapPin']],
  figures: [
    ['[data-w=mathSee]', '看解法', 'Eye'],
    ['[data-w=mathTry]', '再試', 'RotateCcw'],
  ],
  goals: [],
  blocks: [['[data-w=proof]', '看砌法', 'Lightbulb']],
  found: [
    ['[data-w=mPresent]', '估物件', 'Eye'],
    ['[data-w=mExport]', '看發明圖', 'Presentation'],
    ['.mPitch [data-w=mGather]', '拍照收集', 'Camera'],
  ],
}
const hues = [
  ['黃', '#ffce41'],
  ['粉紅', '#fc517e'],
  ['白', '#faffff'],
]
export function classroom(extra) {
  const can = () => !extra?.canShow || extra.canShow()
  const hasFocus = ['ridge', 'rain', 'puppet', 'figures', 'blocks'].includes(id)
  let switched = false,
    rail,
    ink,
    pen,
    g,
    color = 0,
    lines = [],
    writing = null,
    width = 0,
    height = 0,
    active = false,
    focus,
    returnY,
    previous,
    full = false,
    resizeId,
    watch
  const button = (k) => $('[data-w="' + k + '"]', rail)
  function commands() {
    if (!active || !rail) return
    const b = button('chalkAct')
    const task = target[id]?.find(([sel]) => {
      const x = $(sel)
      return x && !x.hidden && !x.disabled && !x.closest('[hidden]')
    })
    if (task && b.dataset.v !== task[0]) {
      b.dataset.v = task[0]
      b.title = task[1]
      b.setAttribute('aria-label', task[1])
      b.innerHTML = icon(task[2]) + '<span>' + task[1] + '</span>'
    }
    b.hidden = !task || pen || (id === 'rain' && focus) || (id === 'figures' && !focus)
  }
  function refresh() {
    if (!active) return
    const c = button('chalkFocus'),
      label = focus ? '顯示控制' : '只看主畫面'
    c.hidden = !hasFocus || pen
    c.setAttribute('aria-label', label)
    c.title = label
    c.innerHTML = icon(focus ? 'PanelRightOpen' : 'PanelRightClose') + '<span>' + label + '</span>'
    document.body.classList.toggle('wfocus', focus)
    commands()
  }
  function bestView() {
    return (
      ['ridge', 'rain', 'puppet', 'figures'].includes(id) && !$('#lab.quiz') && innerWidth >= innerHeight * 0.93
    )
  }
  function enter() {
    if (active || !can() || $('dialog[open]') || $('#app')?.inert) return
    previous = document.activeElement
    returnY = window.scrollY
    extra?.prepare?.()
    active = true
    switched = false
    focus = bestView()
    rail = document.createElement('div')
    rail.id = 'wRail'
    rail.className = 'wrail'
    rail.role = 'group'
    rail.setAttribute('aria-label', '電子黑板')
    rail.innerHTML =
      btn('chalkAct', '操作', 'Eye', 'ghost') +
      btn('chalkFocus', '顯示控制', 'PanelRightOpen', 'ghost') +
      btn('chalkPen', '畫筆', 'PenLine', 'ghost', '', 'aria-keyshortcuts="p" aria-pressed="false"') +
      btn('chalkHue', '轉顏色', 'Palette', 'only ghost') +
      btn('chalkUndo', '上一筆', 'Undo2', 'only ghost') +
      btn('chalkClear', '清除筆跡', 'Eraser', 'only ghost') +
      btn('chalkFull', '全螢幕', 'Expand', 'only ghost') +
      btn('chalkExit', '離開示範', 'Minimize', 'ghost', '', 'aria-keyshortcuts="Escape"')
    ink = document.createElement('canvas')
    ink.className = 'wInk'
    ink.setAttribute('aria-hidden', 'true')
    document.body.append(ink, rail)
    document.body.classList.add('wstage')
    g = ink.getContext('2d')
    watch = new MutationObserver(() => {
      if (!can()) exit()
      else if (!$('#mathLab')?.hidden) commands()
      if (id === 'figures' && $('#mathLab')?.hidden) exit()
    })
    watch.observe($('#app'), { childList: true, subtree: true, attributeFilter: ['hidden', 'disabled'] })
    ink.onpointerdown = start
    ink.onpointermove = next
    ink.onpointerup = ink.onpointercancel = ink.onlostpointercapture = finish
    ink.onwheel = (e) => {
      if (pen) e.preventDefault()
    }
    window.addEventListener('resize', scaled)
    document.addEventListener('fullscreenchange', sizeMode)
    window.addEventListener('scroll', moved, { passive: true })
    setPen(false)
    refresh()
    sizeMode()
    window.scrollTo({ top: 0, behavior: 'instant' })
    button('chalkPen').focus({ preventScroll: true })
    requestAnimationFrame(resize)
  }
  function exit() {
    if (!active) return
    active = false
    watch?.disconnect()
    clearTimeout(resizeId)
    window.removeEventListener('resize', scaled)
    window.removeEventListener('scroll', moved)
    document.removeEventListener('fullscreenchange', sizeMode)
    writing = null
    pen = false
    lines = []
    rail.remove()
    ink.remove()
    ink = rail = g = null
    document.body.classList.remove('wstage', 'wfocus')
    extra?.leave?.()
    if (full && document.fullscreenElement === document.documentElement)
      document.exitFullscreen?.().catch(() => {})
    full = false
    window.scrollTo({ top: returnY, behavior: 'instant' })
    if (previous?.isConnected) previous.focus({ preventScroll: true })
  }
  function sizeMode() {
    if (!active) return
    const b = button('chalkFull')
    b.hidden = !document.fullscreenEnabled || pen
    const out = !!document.fullscreenElement
    b.innerHTML = icon(out ? 'Shrink' : 'Expand')
    b.title = out ? '返回視窗' : '全螢幕'
    b.setAttribute('aria-label', b.title)
  }
  function moved() {
    if (active && !pen && lines.length) clear()
  }
  function scaled() {
    clearTimeout(resizeId)
    resizeId = setTimeout(resize, 100)
  }
  function resize() {
    if (!active) return
    if (!switched && focus !== bestView()) {
      focus = bestView()
      refresh()
    }
    const w = ink.clientWidth,
      h = ink.clientHeight
    if (width === w && height === h && ink.width > 300) return
    if (lines.length || writing) clear()
    width = w
    height = h
    const d = Math.min(2.5, Math.max(devicePixelRatio || 1, 1.25), 3900 / w, 2500 / h)
    ink.width = Math.round(w * d)
    ink.height = Math.round(h * d)
    g.setTransform(d, 0, 0, d, 0, 0)
  }
  function segment(v, last = false) {
    const a = v.pts,
      k = last ? Math.max(a.length - 2, 0) : 0
    g.save()
    g.lineCap = g.lineJoin = 'round'
    g.beginPath()
    g.moveTo(...a[k])
    if (k === a.length - 1) g.lineTo(a[k][0] + 0.01, a[k][1])
    for (let j = k + 1; j < a.length; j++) g.lineTo(...a[j])
    const s = Math.min(8, Math.max(3.7, width / 275))
    g.strokeStyle = '#0a1a34b3'
    g.lineWidth = s + 2.8
    g.stroke()
    g.strokeStyle = hues[v.color][1]
    g.lineWidth = s
    g.stroke()
    g.restore()
  }
  function repaint() {
    if (!active) return
    g.clearRect(0, 0, width + 1, height + 1)
    for (const v of lines) segment(v)
    if (writing) segment(writing)
    button('chalkUndo').disabled = button('chalkClear').disabled = !lines.length && !writing
  }
  function start(e) {
    if (!ink || !pen || !e.isPrimary || e.button !== 0) return
    e.preventDefault()
    resize()
    ink.setPointerCapture(e.pointerId)
    writing = { color, id: e.pointerId, pts: [[e.clientX, e.clientY]] }
    segment(writing, true)
  }
  function next(e) {
    if (!writing || writing.id !== e.pointerId || !pen) return
    const [x, y] = writing.pts.at(-1)
    if (Math.hypot(e.clientX - x, e.clientY - y) < 1.6 || writing.pts.length >= 12000) return
    writing.pts.push([e.clientX, e.clientY])
    segment(writing, true)
  }
  function finish(e) {
    if (!writing || (e && writing.id !== e.pointerId)) return
    lines.push(writing)
    if (lines.length > 120) lines.shift()
    writing = null
    repaint()
  }
  function clear() {
    writing = null
    lines = []
    repaint()
  }
  function setPen(value) {
    if (!active) return
    pen = value
    finish()
    const b = button('chalkPen')
    b.setAttribute('aria-pressed', String(pen))
    b.setAttribute('aria-label', pen ? '收筆' : '畫筆')
    b.innerHTML = icon(pen ? 'MousePointer2' : 'PenLine') + '<span>' + (pen ? '收筆' : '畫筆') + '</span>'
    ink.classList.toggle('ready', pen)
    for (const key of ['chalkHue', 'chalkClear', 'chalkUndo']) button(key).hidden = !pen
    updateColor()
    repaint()
    refresh()
    sizeMode()
    if (!pen && lines.length) tell('下次操作畫面時會清走筆跡。')
  }
  function updateColor() {
    const b = button('chalkHue')
    b.style.color = hues[color][1]
    b.title = '轉畫筆顏色 · 目前是' + hues[color][0] + '色'
    b.setAttribute('aria-label', b.title)
  }
  on({
    stage: () => (active ? exit() : enter()),
    chalkExit: exit,
    chalkAct: (sel) => {
      if (active) {
        const x = $(sel)
        if (x && !x.disabled) {
          clear()
          x.click()
          commands()
        }
      }
    },
    chalkFocus: () => {
      if (active) {
        clear()
        switched = true
        focus = !focus
        refresh()
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
    },
    chalkPen: () => setPen(!pen),
    chalkUndo: () => {
      lines.pop()
      repaint()
    },
    chalkClear: clear,
    chalkHue: () => {
      color = (color + 1) % hues.length
      updateColor()
    },
    chalkFull: async () => {
      if (!active) return
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else {
          await document.documentElement.requestFullscreen()
          full = true
        }
      } catch {
        tell('已放大示範。這部裝置未能切換全螢幕。')
      }
    },
  })
  document.addEventListener('wk:private', exit)
  window.addEventListener('pagehide', exit)
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (active && !pen && lines.length && !rail.contains(e.target)) clear()
    },
    true,
  )
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        e.repeat ||
        e.isComposing ||
        (e.target.matches?.('input,select,textarea,[contenteditable=true]') && e.key !== 'Escape') ||
        $('dialog[open]')
      )
        return
      const key = e.key.toLowerCase()
      if (e.altKey || ((e.metaKey || e.ctrlKey) && !(key === 'z' && active && pen))) return
      if (key === 'f' && can()) {
        e.preventDefault()
        e.stopImmediatePropagation()
        active ? exit() : enter()
        return
      }
      if (!active) return
      if (key === 'escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        pen ? setPen(false) : exit()
        return
      }
      if (key === 'p') {
        e.preventDefault()
        e.stopImmediatePropagation()
        setPen(!pen)
        return
      }
      if (pen) {
        if (key === 'z') {
          lines.pop()
          repaint()
        }
        if (key === 'backspace' || key === 'delete') clear()
        if ((!rail.contains(e.target) && key !== 'tab') || ['z', 'delete', 'backspace'].includes(key)) {
          e.preventDefault()
          e.stopImmediatePropagation()
        }
      } else if (lines.length && !['shift', 'alt', 'control', 'meta', 'tab'].includes(key)) clear()
    },
    true,
  )
  return { exit, active: () => active }
}
