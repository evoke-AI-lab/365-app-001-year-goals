// All screen text comes from the same language switch as the goals editor.
import { esc, icon, brand } from './dom.js'
import { backdrop } from './card-painter.js'
import { stampIcon } from './stamp-ink.js'
import { sampleFor } from './goal-path.js'
import { dayState } from './day-check.js'
import { dailyWords } from '../../../lib/i18n.ts'
import { cardLanguage, words } from './goal-words.js'

export const copy = () => dailyWords[cardLanguage()]
export const incomplete = (card) => !!sampleFor(card) || !card.goal.trim() || !card.step.trim()
const button = (key, label, symbol, cls = '', more = '') =>
  `<button type="button" data-day="${key}" class="${cls}" ${more}>${icon(symbol, 20)}<span>${esc(label)}</span></button>`
const quiet = (key, label, symbol) => button(key, label, symbol, 'dyQuiet')
const primary = (key, label, symbol) => button(key, label, symbol, 'dyMain')
const back = () => quiet('back', copy().back, 'ArrowLeft')
const heading = (title, body = '') =>
  `<h2 id="dyTitle" tabindex="-1">${esc(title)}</h2>` + (body ? `<p>${esc(body)}</p>` : '')
const star = (n) => `<img src="${stampIcon(n)}" alt="" draggable="false">`
export const deviceStatus = () => '<span class="dyStatus" data-dystatus role="status" aria-live="polite"></span>'
const err = '<p role="alert" class="dyError" hidden></p>'
const alertBox = (message) => `<div class="dyNote">${icon('Info')}<span>${esc(message)}</span></div>`
const warning = () => '<div class="dyWarning" hidden></div>'
const banner = () => `<header class="dyHead"><b>${brand} <i>001</i></b>
  ${quiet('language', cardLanguage() === 'en' ? '繁中' : 'EN', '')}</header>`
let scene
function landscape() {
  if (!scene) {
    const c = document.createElement('canvas')
    c.width = 1120
    c.height = 346
    backdrop(c.getContext('2d'), 5, 0, 0, c.width, c.height)
    scene = c.toDataURL('image/jpeg', 0.9)
    c.width = c.height = 1
  }
  return `<div class="dyLandscape"><img alt="" src="${scene}"><b>2027</b><i>${star(1)}</i></div>`
}
function choice(key, label, description, symbol) {
  return `<button type="button" class="dyChoice" data-day="${key}"><i>${icon(symbol, 25)}</i><span><strong>${esc(label)}</strong>
    <small>${esc(description)}</small></span>${icon('ChevronRight', 21)}</button>`
}
export function welcome(link, failed = false) {
  const t = copy()
  return (
    banner() +
    landscape() +
    `<div class="dyInner"><p class="dyKicker">${t.title}</p>${heading(t.hello)}
    <div class="dyChoices">${failed ? alertBox(t.manualOnly) : choice('mine', t.own, t.ownInfo, 'LockKeyhole')}
    ${choice('shared', t.shared, t.sharedInfo, 'Users')}</div>
    ${link ? alertBox(t.separate) : ''}${err}</div>`
  )
}
export function credentials(existing, again) {
  const t = copy()
  const title = existing ? t.welcome : again ? t.again : t.chooseCode
  const intro = existing ? t.unlockInfo : again ? t.confirmDigits : t.newCode
  const label = existing ? t.unlock : again ? t.start : t.next
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'delete']
    .map((key) => {
      const remove = key === 'delete'
      const text = remove ? t.deleteDigit : key === 'clear' ? t.clearPad : key
      return `<button type="button" data-day="key" data-key="${key}" aria-label="${esc(text)}">${remove ? icon('ArrowLeft', 23) : esc(text)}</button>`
    })
    .join('')
  return (
    banner() +
    `<div class="dyInner dyKey">
    ${heading(title, intro)}
    <div class="dyDots" role="status" aria-live="polite" aria-atomic="true"></div>
    <div class="dyPad" role="group" aria-label="${esc(t.code)}">${keys}</div>
    ${err}${primary('submit', label, existing ? 'LockKeyholeOpen' : 'ArrowRight')}
    ${existing ? '' : alertBox(again ? t.noRecovery : t.setHint)}
    <div class="dyPair">${back()}${existing ? quiet('forgot', t.forgot, 'CircleHelp') : ''}</div></div>`
  )
}
export function loading() {
  return `<div class="dyInner" role="status">${heading(copy().working)}<progress></progress></div>`
}
const weekday = (card, item, n, index) => {
  const t = copy(),
    ink = item && card.stamps.day[item.index]
  const current = item?.index === index
  return `<li ${current ? 'aria-current="date"' : ''} ${item ? 'aria-label="' + item.key + ' · ' + esc(ink ? t.days : t.emptyWeek) + '"' : 'aria-hidden="true"'}>
    <span>${t.weekdays.split(' ')[n]}</span><b>${ink ? star(ink) : item?.day || '–'}</b></li>`
}
const total = (label, n, t) => `<span>${label} <b>${n}</b> ${n === 1 ? t.single : t.unit}</span>`
export function todayPage(card, practice, popped, date) {
  const t = copy(),
    { week, count, index, done, streak, before } = dayState(card, date)
  const dateLabel = date.toLocaleDateString(cardLanguage(), { weekday: 'long', month: 'long', day: 'numeric' })
  const ready = !incomplete(card)
  const track = week.length
    ? `<ol class="dyWeek" aria-label="${t.myWeek}">${week.map((item, i) => weekday(card, item, i, index)).join('')}</ol>`
    : ''
  let action = primary('resume', t.resume, 'PenLine')
  if (ready && index >= 0) {
    action = done
      ? `<div class="dyAchieved" role="status">${star(card.stamps.day[index])}<b>${t.done}</b></div>
    <div class="dyAfter"><span>${count === 1 ? t.firstBookmark : t.againTomorrow}</span>${quiet('undo', t.undo, 'Undo2')}</div>`
      : primary('stamp', t.stamp, 'Star')
  } else if (ready && before) {
    action = practice
      ? `<div class="dyAchieved" role="status">${star(1)}<b>${t.tried}</b></div>`
      : primary('practice', t.try, 'Star')
  } else if (ready) action = primary('book', t.book, 'CalendarDays')
  return `<div class="dyDaily${popped ? ' dyPop' : ''}">
    <header class="dyHead"><b>${brand}<span>${t.daily}</span></b><div>${quiet('settings', t.settings, 'Settings2')}${quiet('lock', t.lock, 'LockKeyhole')}</div></header>
    <div class="dySpread"><div class="dyArt" aria-hidden="true"><canvas></canvas><i>${star(1)}</i></div>
    <section class="dyBody"><p class="dyKicker">${esc(dateLabel)}</p>
    ${heading(ready ? card.goal : t.title)}
    <div class="dyStep"><b>${icon('Target', 18)}${t.doToday}</b><span>${esc(ready ? card.step : t.startHint)}</span></div>
    ${track}${ready && index >= 0 ? `<div class="dyTotals">${total(t.days, count, t)}${total(t.streak, streak, t)}</div>` : ''}
    ${ready && index < 0 ? alertBox(before ? (practice ? t.firstBookmark : t.preview) : t.yearOver) : ''}
    <div class="dyAction">${action}</div>${deviceStatus()}${warning()}</section></div>
    <nav aria-label="${t.title}">${button('edit', t.edit, 'PenLine')}${button('book', t.book, 'CalendarDays')}${button('week', t.reflection, 'NotebookPen')}</nav></div>`
}
function versions(dates) {
  const t = copy()
  if (dates.length < 2) return ''
  return `<section class="dyHistory"><h3>${t.restoreTitle}</h3>${dates
    .slice(1)
    .map(
      (at, j) =>
        `<button type="button" data-day="restore" data-index="${j + 1}">${icon('RotateCcw', 18)}<span>${esc(new Date(at).toLocaleString(cardLanguage(), { dateStyle: 'medium', timeStyle: 'medium' }))}</span><b>${t.restore}</b></button>`
    )
    .join('')}</section>`
}
export function options(dates, broken = false) {
  const t = copy()
  return `<div class="dyInner dyOptions">
    ${broken ? '' : back()}${heading(t.settings, broken ? t.unreadable : t.autoHint)}
    ${broken ? '' : '<p class="dyBookmark">' + icon('Bookmark', 18) + esc(t.bookmark) + '</p>' + deviceStatus() + warning() + primary('backup', t.backup, 'Download') + alertBox(t.privacy)}
    ${err}${versions(dates)}
    <div class="dyLinks">${button('switch', t.switch, 'Users')}${quiet('erase', t.erase, 'Trash2')}</div></div>`
}
export function otherPage(key) {
  const t = copy()
  const body = {
    sharedInfo:
      heading(t.sharedTitle, t.sharedInfo) +
      alertBox(t.protect) +
      err +
      primary('backup', words().stampSave, 'Download') +
      quiet('restart', t.changeMode, 'ArrowLeftRight'),
    forgot: heading(t.forgot, t.lost) + primary('shared', t.switchShared, 'Users') + quiet('erase', t.erase, 'Trash2'),
    erase:
      heading(t.eraseAsk, t.eraseInfo) +
      `<label for="dy-confirm">${t.eraseLabel}</label>
      <input id="dy-confirm" inputmode="numeric" autocomplete="off" maxlength="4">${err}` +
      button('remove', t.erase, 'Trash2', 'dyDanger', 'disabled'),
  }
  return `<div class="dyInner dyOptions">${back()}${body[key]}</div>`
}
export function failing(reason) {
  const t = copy()
  return `<p role="alert">${esc(t[reason])}</p><div class="dyPair">${reason === 'failure' ? quiet('retry', t.retry, 'RotateCcw') : ''}${quiet('backup', t.backup, 'Download')}</div>`
}
