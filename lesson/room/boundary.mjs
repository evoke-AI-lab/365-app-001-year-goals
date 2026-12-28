// Install before the subject. Native canvas shortcuts must not process the desk's keyboard input,
// including when an existing activity installs capture listeners directly on window.
let presenter = null
let toolbarShortcut = null
let tutorialKeys = null
export function tourKeys(listener) {
  tutorialKeys = listener
}
export function toolbarKeys(listener) {
  toolbarShortcut = listener
}
export const entryLocale = document.documentElement.lang
export function boardKeys(listener) {
  presenter = listener
}
for (const kind of ['keydown', 'keyup', 'keypress']) {
  window.addEventListener(
    kind,
    (event) => {
      if(kind === 'keydown' && !presenter && tutorialKeys?.(event)) {
        event.preventDefault()
        event.stopImmediatePropagation()
        return
      }
      const owned = event.composedPath().some((n) => n?.localName === 'dd365-desk' || n?.localName === 'dd365-bar')
      if (!owned && !presenter) return
      if (kind === 'keydown' && presenter) presenter(event)
      if (kind === 'keydown' && !presenter && event.composedPath().some(n => n?.localName === 'dd365-bar'))
        toolbarShortcut?.(event)
      // Leave native tabbing, text editing, button activation and dialog dismissal to the browser.
      event.stopImmediatePropagation()
    },
    true
  )
}
