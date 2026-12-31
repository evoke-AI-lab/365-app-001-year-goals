import { dayList, stampYear, stamped } from './stamp-year.js'

// Read the device's civil date, not the UTC date and not "24 hours since
// last stamp". A school day in Hong Kong starts at local midnight.
export function dayState(card, date = new Date()) {
  const y = date.getFullYear(),
    m = date.getMonth(),
    d = date.getDate()
  const index = y === stampYear ? (Date.UTC(y, m, d) - Date.UTC(y, 0, 1)) / 86400000 : -1
  const days = card.stamps.day
  const done = index >= 0 && !!days[index]
  const end = index >= 0 ? index : y > stampYear ? dayList.length - 1 : -1
  const count = days.slice(0, end + 1).filter(Boolean).length
  let streak = 0
  if (index >= 0) {
    for (let i = done ? index : index - 1; i >= 0 && days[i]; i--) streak++
  }
  const monday = index - ((date.getDay() + 6) % 7)
  return {
    index,
    done,
    count,
    streak,
    before: y < stampYear,
    week: index < 0 ? [] : Array.from({ length: 7 }, (_, n) => dayList[monday + n] || null),
  }
}
export function markToday(card, date = new Date(), ink) {
  const { index, done } = dayState(card, date)
  if (index < 0 || done) return card
  return stamped(card, 'day', index, ink || card.stamps.last?.ink || 1)
}

// Decide from the original page request. The classroom toolbar can consume
// the one-time tour parameter while the illustrated paper is loading.
export function entryForDevice(q, hash) {
  if (
    ['prepare', 'tour', 'task', 'step', 'edit', 'studio', 'view', 'present', 'project', 'lesson'].some((k) => q.has(k))
  )
    return 'lesson'
  if (q.has('shared')) return 'shared'
  if (hash && hash !== '#G01') return 'lesson'
  return q.get('mine') === '1' ? 'mine' : 'choose'
}
