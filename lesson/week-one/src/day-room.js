import { codePad } from './day-pad.js'
import { $, $$, esc, icon, confirmBox, tell } from './dom.js'
import { cardLanguage } from './goal-words.js'
import { dayState, markToday, entryForDevice } from './day-check.js'
import { stamped } from './stamp-year.js'
import { drawCard } from './card-painter.js'
import { deviceQueue } from './day-queue.js'
import {
  copy,
  credentials,
  incomplete,
  welcome,
  todayPage,
  loading,
  options,
  otherPage,
  failing,
} from './day-screen.js'

const statusText = (t, status, small) =>
  small && status === 'failure'
    ? t.shortFail
    : small && status === 'conflict'
      ? t.outdated
      : small && status === 'saved'
        ? t.savedChip
        : t[status]
const dateKey = () => new Date().toDateString()

export function attachDaily({ project, pack, decode, start, save, resume, book, week, entry, ink }) {
  const host = $('[data-dd365-work]')?.goalDevice
  if (!host || host.kind === 'files' || window.top !== window || host.url === location.origin) return
  const personal = host.kind === 'local'
  // Capture the initial link before the teacher toolbar consumes one-off
  // tour and preparation flags while the card artwork is loading.
  const initial = entryForDevice(entry, location.hash)
  if (initial === 'lesson') return
  const pad = codePad()
  let selectedLanguage = entry.get('ui')
  function applyLanguage(value) {
    if (['zh-HK', 'en'].includes(value) && value !== cardLanguage()) {
      $('dd365-bar')?.shadowRoot?.querySelector('[data-kit=language]')?.click()
    }
  }
  applyLanguage(selectedLanguage)
  const dialog = document.createElement('dialog')
  dialog.className = 'dyDialog'
  dialog.setAttribute('aria-labelledby', 'dyTitle')
  document.body.append(dialog)
  const badge = $('[data-w=gDaily]')
  const read = project.read
  let vault,
    queue,
    state = 'saved',
    page = '',
    busy = false,
    practice = false,
    shownDate,
    broken = false,
    hiddenAt
  let midnight = 0
  const active = () => !!queue
  const error = () => state === 'failure' || state === 'conflict'
  const visible = () => dialog.open
  const close = () => {
    if (visible()) dialog.close()
    clearTimeout(midnight)
    dialog.replaceChildren()
    pad.reset()
    page = ''
  }
  function update() {
    const t = copy()
    const label = queue ? t.daily : t.sharedPill
    const note = queue ? statusText(t, state, true) : t.noStorage
    const message = queue ? t[state] : t.sharedInfo
    if (!badge.hidden || queue) {
      badge.hidden = false
      badge.classList.toggle('dyFault', error())
      badge.title = message
      badge.setAttribute('aria-label', label + ' · ' + message)
      badge.innerHTML =
        icon(error() ? 'CircleAlert' : queue ? 'Star' : 'Users') +
        '<span>' +
        esc(label) +
        '</span>' +
        (queue ? '<small>' + esc(note) + '</small>' : '')
    }
    if (!queue) return
    document.body.dataset.dySave = state
    for (const el of $$('[data-dystatus]')) {
      el.classList.toggle('dyFault', error())
      el.textContent = message
    }
    for (const el of $$('.dyWarning', dialog)) {
      el.hidden = !error()
      el.innerHTML = error() ? failing(state) : ''
    }
    const notePanel = $('.gWorkNotice')
    notePanel.hidden = !error()
    if (error()) notePanel.innerHTML = failing(state)
  }
  function status(next) {
    state = next
    update()
  }
  function problem(text) {
    const note = $('.dyError', dialog)
    if (note) {
      note.hidden = false
      note.textContent = text
      note.scrollIntoView({ block: 'nearest' })
    } else tell(text)
  }
  function render(next, pop = false) {
    const wasOpen = visible()
    if (next !== 'codes') pad.reset()
    page = next
    clearTimeout(midnight)
    dialog.dataset.page = page
    dialog.lang = cardLanguage()
    if (page === 'today') {
      const now = new Date()
      shownDate = now.toDateString()
      dialog.innerHTML = todayPage(read(), practice, pop, now)
      drawCard($('canvas', dialog), read(), null, 520)
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      midnight = setTimeout(
        () => {
          if (page === 'today') render('today')
        },
        tomorrow - now + 80
      )
    } else if (page === 'welcome' || page === 'denied') dialog.innerHTML = welcome(!personal, page === 'denied')
    else if (page === 'codes') {
      dialog.dataset.stage = vault.existing ? 'unlock' : pad.progress().again ? 'again' : 'setup'
      dialog.innerHTML = credentials(vault.existing, pad.progress().again)
      paintPad()
    } else if (page === 'loading') dialog.innerHTML = loading()
    else if (page === 'settings') dialog.innerHTML = options(vault.dates(), broken)
    else dialog.innerHTML = otherPage(page)
    update()
    if (!wasOpen) dialog.showModal()
    dialog.scrollTop = 0
    const target = $('#dyTitle', dialog)
    target?.focus({ preventScroll: true })
  }
  const today = () => render('today')
  function url(flag) {
    // A bookmark can skip the device picker, but never the unlock step.
    try {
      history.replaceState(
        history.state,
        '',
        location.pathname + '?' + (flag === 'choose' ? '' : flag + '=1&') + 'ui=' + cardLanguage()
      )
    } catch {}
  }
  function leave(flag) {
    vault?.close()
    url(flag)
    // A full navigation drops the key, undo stack, photos and decoded works.
    location.reload()
  }
  function enable() {
    url('mine')
    document.body.classList.add('dyPersonal')
    project.device(true)
    queue = deviceQueue({
      write: (v, keep) => vault.write(pack(v), keep),
      status,
      persisted: (v) => project.persisted(v),
    })
    status('saved')
  }
  async function enter() {
    if (!personal) {
      // This is a clean navigation, not a transfer of the child's work or the SSO session.
      const link = document.createElement('a')
      link.href = host.url + '/?mine=1&ui=' + cardLanguage()
      link.referrerPolicy = 'no-referrer'
      link.rel = 'noreferrer noopener'
      link.click()
      return
    }
    render('loading')
    try {
      vault = await host.connect()
      render('codes')
    } catch {
      render('denied')
    }
  }
  function paintPad(key) {
    if (key) {
      pad.key(key)
      $('.dyError', dialog).hidden = true
    }
    const { n } = pad.progress()
    const dots = $('.dyDots', dialog)
    dots.innerHTML =
      '<span>' +
      esc(copy().typed.replace('{n}', String(n))) +
      '</span>' +
      Array.from(
        { length: Math.max(6, n) },
        (_, i) => '<i aria-hidden="true" class="' + (i < n ? 'dyFilled' : '') + '"></i>'
      ).join('')
    $('[data-day=submit]', dialog).disabled = n < 6
  }
  async function submit() {
    if (pad.progress().n < 6) return
    const t = copy(),
      result = pad.submit(vault.existing)
    if (result.key !== 'ok') {
      render('codes')
      if (result.key !== 'again') problem(t[result.key])
      return
    }
    const code = result.value
    const submit = $('[data-day=submit]', dialog)
    submit.disabled = true
    $('span', submit).textContent = t.working
    if (!vault.existing) {
      try {
        await vault.create(code, pack(read()))
      } catch {
        render('denied')
        return
      }
      enable()
      close()
      resume(read(), true)
      return
    }
    try {
      await vault.unlock(code)
    } catch {
      render('codes')
      problem(t.wrong)
      return
    }
    let card
    try {
      const snapshot = await vault.read()
      card = await decode(snapshot)
      if (!selectedLanguage) applyLanguage(JSON.parse(snapshot).locale)
    } catch {
      // A good key does not mean the current card is intact. Never autosave
      // the sample over damaged data. Offer prior encrypted revisions first.
      broken = true
      render('settings')
      return
    }
    await start(card, true)
    enable()
    if (incomplete(card)) {
      close()
      resume(card, true)
    } else today()
  }
  function shared() {
    vault?.close()
    vault = undefined
    url('shared')
    close()
    badge.hidden = false
    update()
  }
  function back() {
    if (page === 'codes' && pad.progress().again) {
      pad.reset()
      return render('codes')
    }
    if (page === 'codes' || page === 'denied') {
      vault?.close()
      vault = undefined
      render('welcome')
    } else if (page === 'forgot') render('codes')
    else if (page === 'settings') {
      if (!broken) today()
      else leave('mine')
    } else if (page === 'erase') render(queue || broken ? 'settings' : 'forgot')
    else if (page === 'welcome') shared()
    else close()
  }
  async function finish() {
    if (!queue || (await queue.finish())) return true
    render('settings')
    return false
  }
  async function lock(flag) {
    if (!(await finish())) {
      const t = copy()
      if (!(await confirmBox(t.shortFail, t.pause, t.lockAnyway))) return
      // This is an explicit discard. Don't reuse a protected dirty session.
      project.device(false)
      project.reset(read(), true)
    }
    leave(flag)
  }
  function revise(kind) {
    // If a suspended tab woke after midnight, show the new date before
    // applying a tap meant for yesterday. Never toggle a completed day.
    if (dateKey() !== shownDate) return today()
    const card = read(),
      date = new Date(),
      { index, done } = dayState(card, date)
    if (kind === 'practice') practice = true
    else if (kind === 'stamp' && !done) project.commit(markToday(card, date, ink()))
    else if (kind === 'undo' && done) project.commit(stamped(card, 'day', index, card.stamps.day[index]))
    render('today', kind !== 'undo')
  }
  async function restore(index) {
    const t = copy()
    if (!(await finish())) return
    if (!(await confirmBox(t.restoreAsk, t.restoreInfo, t.restore))) return
    let card
    try {
      card = await decode(await vault.read(index))
    } catch {
      return problem(t.unreadable)
    }
    if (broken) {
      broken = false
      enable()
    }
    await start(card, true, true)
    today()
  }
  async function handle(action, b) {
    const t = copy()
    switch (action) {
      case 'language':
        selectedLanguage = cardLanguage() === 'en' ? 'zh-HK' : 'en'
        applyLanguage(selectedLanguage)
        render(page)
        break
      case 'key':
        return paintPad(b.dataset.key)
      case 'mine':
        return enter()
      case 'shared':
        return shared()
      case 'submit':
        return submit()
      case 'forgot':
        return render('forgot')
      case 'back':
        return back()
      case 'restart':
        if (project.dirty()) return problem(t.newShared)
        return leave('choose')
      case 'settings':
        if (queue) await queue.finish()
        return render('settings')
      case 'lock':
        return lock('mine')
      case 'switch':
        return lock('shared')
      case 'resume':
      case 'edit':
        close()
        return resume(read(), action === 'resume')
      case 'book':
        close()
        return book()
      case 'week':
        close()
        return week()
      case 'stamp':
      case 'practice':
      case 'undo':
        return revise(action)
      case 'backup':
        if (!queue) close()
        save()
        if (page === 'settings') problem(t.localBackup)
        break
      case 'retry':
        return queue.finish(true)
      case 'restore':
        return restore(+b.dataset.index)
      case 'erase':
        if (await finish()) render('erase')
        break
      case 'remove':
        if ($('#dy-confirm', dialog)?.value !== '2027') return
        try {
          await vault.erase()
        } catch {
          return problem(t.eraseError)
        }
        leave('choose')
        break
    }
  }
  async function act(action, control) {
    if (busy || !action) return
    busy = true
    try {
      await handle(action, control)
    } catch {
      problem(copy().failure)
    } finally {
      busy = false
    }
  }
  function click(e) {
    const b = e.target.closest('[data-day]')
    if (b && !b.disabled) act(b.dataset.day, b)
  }
  dialog.addEventListener('click', click)
  $('.gWorkNotice').addEventListener('click', click)
  dialog.addEventListener('keydown', (e) => {
    if (page !== 'codes' || busy || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return
    if (/^[0-9]$/.test(e.key) || e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault()
      paintPad(e.key === 'Backspace' || e.key === 'Delete' ? 'delete' : e.key)
      $('#dyTitle', dialog).focus({ preventScroll: true })
    } else if (e.key === 'Enter' && !e.repeat && e.target.tagName !== 'BUTTON') {
      e.preventDefault()
      act('submit')
    }
  })
  dialog.addEventListener('input', (e) => {
    if (e.target.id === 'dy-confirm') $('[data-day=remove]', dialog).disabled = e.target.value !== '2027'
  })
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault()
    if (!busy) back()
  })
  window.addEventListener('pagehide', () => {
    if (queue) {
      document.body.classList.add('dyObscured')
      if (!project.dirty()) vault.close()
    }
  })
  window.addEventListener('pageshow', (e) => {
    if (queue && e.persisted) {
      if (!project.dirty()) leave('mine')
      else document.body.classList.remove('dyObscured')
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (!queue) return
    if (document.hidden) {
      hiddenAt = Date.now()
      document.body.classList.add('dyObscured')
    } else {
      if (hiddenAt && Date.now() - hiddenAt >= 180000 && !project.dirty()) return leave('mine')
      hiddenAt = 0
      document.body.classList.remove('dyObscured')
      if (page === 'today' && shownDate !== dateKey()) today()
    }
  })
  if (initial === 'shared') {
    badge.hidden = false
    update()
  } else if (personal && initial === 'mine') act('mine')
  else render('welcome')
  return {
    active,
    update,
    today,
    languageChanged() {
      if (queue) url('mine')
      update()
    },
    open: () => (queue ? today() : render('sharedInfo')),
    changed(value, cause) {
      if (queue && ['edit', 'reset', 'history', 'recover'].includes(cause))
        queue.changed(value, cause === 'reset' || cause === 'recover')
    },
    async allowReplace() {
      if (!queue) return true
      if (!(await queue.finish())) {
        tell(copy().pause)
        return false
      }
      const t = copy()
      return confirmBox(t.replace, t.replaceInfo, t.replaceOK)
    },
  }
}
