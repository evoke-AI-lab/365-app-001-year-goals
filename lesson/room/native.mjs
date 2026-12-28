// A shortcut on a toolbar button belongs to the open activity. Keep browser
// shortcuts, composition, text editing and the teaching drawer independent.
export function historyKey(e) {
  if (e.defaultPrevented || e.isComposing || e.altKey || !(e.ctrlKey || e.metaKey)) return null
  const path = e.composedPath()
  if (!path.some(n => n?.localName === 'button') ||
      path.some(n => typeof n?.matches === 'function' && n.matches('input,textarea,select,[contenteditable]'))) return null
  const key = e.key.toLowerCase()
  if (key === 'z') return e.shiftKey ? 'redo' : 'undo'
  return key === 'y' && e.ctrlKey && !e.metaKey && !e.shiftKey ? 'redo' : null
}

// Only selectors declared by the author can call the original application. No strings from URLs or files here.
const keys = { w: 'w', a: 'act', d: 'do', b: 'book', k: 'key', f: 'file' }
const selector = (op) => (keys[op[0]] && op[1] === ':' ? '[data-' + keys[op[0]] + '="' + op.slice(2) + '"]' : op)
function target(op) {
  if (!op) return null
  return (
    [...document.querySelectorAll(selector(op.split('>')[0]))].find(
      (b) => !b.closest('[hidden]') && b.matches('button,a,[role=button]')
    ) || null
  )
}
export function nativeFor(spec) {
  const current = () => {
    const mode = [spec.movie, spec.practice, spec.alternate].find((x) => x && document.querySelector(x.when))
    return mode ? { ...spec, ...mode } : spec
  }
  async function fire(path) {
    if (!path) return false
    for (const part of path.split('>')) {
      let el = target(part)
      // The music editor changes views via an async dispatcher. Keep the user's activation
      // through that short chain, without an arbitrary timeout or a second synthetic click.
      for (let i = 0; !el && i < 8; i++) {
        await Promise.resolve()
        el = target(part)
      }
      if (!el || el.disabled) return false
      el.click()
    }
    return true
  }
  function tabs(c = current()) {
    return c.nav.flatMap((route) => {
      const el = target(route)
      if (!el) return []
      const active =
        (el.hasAttribute('aria-current') && el.getAttribute('aria-current') !== 'false') ||
        el.getAttribute('aria-pressed') === 'true' ||
        el.classList.contains('active')
      const label =
        route === 'd:home'
          ? 'Wordbound'
          : el.textContent.trim() || el.title || el.ariaLabel || el.getAttribute('aria-label')
      return label ? [{ label, active, route, disabled: el.disabled, sound: route === 'd:sound' }] : []
    })
  }
  return {
    current,
    fire,
    tabs,
    has: (route) => !!target(route),
    can: (route) => {
      const b = target(route)
      return !!b && !b.disabled
    },
  }
}
