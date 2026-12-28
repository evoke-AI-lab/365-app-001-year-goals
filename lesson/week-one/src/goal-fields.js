import { esc } from './dom.js'
import { limits } from './intent.js'
import { words } from './goal-start.js'

// The v3 reader and native maxlength both count UTF-16 code units. Keep the
// number on screen in sync with the browser, including newlines and emoji.
const description = (used, limit) => words().limitOf.replace('{n}', used).replace('{limit}', limit)
function feedback(text, limit) {
  if (text.length >= limit) return words().limitFull
  return text.length !== Array.from(text).length ? words().limitUnits : ''
}
export function textField(key, label, placeholder, value, rows = 0, group = 'gfield') {
  const max = limits[key]
  const used = value.length
  const id = group + '-' + key
  const attrs = `data-${group}="${key}" maxlength="${max}" autocomplete="off" placeholder="${esc(placeholder)}" aria-labelledby="${id}-label" aria-describedby="${id}-count ${id}-help"`
  return `<label class="gText" data-full="${used >= max}">
    <span class="gFieldTitle"><span id="${id}-label">${esc(label)}</span>
      <small class="gFieldCount" id="${id}-count"><span aria-hidden="true">${used} / ${max}</span><span class="gFieldSpoken">${esc(description(used, max))}</span></small></span>
    ${rows ? `<textarea rows="${rows}" ${attrs}>${esc(value)}</textarea>` : `<input ${attrs} value="${esc(value)}">`}
    <small class="gFieldHelp" role="status" id="${id}-help">${esc(feedback(value, max))}</small>
  </label>`
}

function refresh(input, warning = '') {
  const label = input.closest('.gText')
  const used = input.value.length
  const max = input.maxLength
  label.dataset.full = String(used >= max)
  label.querySelector('.gFieldCount span').textContent = used + ' / ' + max
  label.querySelector('.gFieldSpoken').textContent = description(used, max)
  const help = label.querySelector('.gFieldHelp')
  const message = warning || feedback(input.value, max)
  if (message !== help.textContent) help.textContent = message
}

export function watchFields(root) {
  const isField = (input) => input.matches('[data-gfield], [data-week]')
  root.addEventListener('input', ({ target }) => {
    if (isField(target)) refresh(target)
  })
  // Do not let an overlong paste silently replace a selection with a
  // partial sentence. Leave typing, IME composition and undo to the browser.
  root.addEventListener('paste', (event) => {
    const input = event.target
    if (!isField(input) || !event.clipboardData) return
    const text = event.clipboardData
      .getData('text/plain')
      .replace(/\r\n?|\n/g, input.tagName === 'TEXTAREA' ? '\n' : '')
    const available = input.maxLength - input.value.length + input.selectionEnd - input.selectionStart
    if (text.length <= available) return
    event.preventDefault()
    refresh(input, words().limitPaste)
  })
}
