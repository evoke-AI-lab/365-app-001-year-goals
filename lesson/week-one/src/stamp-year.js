// One fixed school activity. UTC is used for date arithmetic so the printable calendar
// is identical in Hong Kong, on overseas school trips, and on machines set to other zones.
export const stampYear = 2027
export const modes = ['day', 'week', 'month']
const two = (n) => String(n).padStart(2, '0')
export const dayList = []
export const weekList = []
const calendarPages = { day: [], week: [], month: [{ mode: 'month', index: 0, cells: [] }] }
for (let month = 0; month < 12; month++) {
  const cells = []
  const start = (new Date(Date.UTC(stampYear, month, 1)).getUTCDay() + 6) % 7
  const length = new Date(Date.UTC(stampYear, month + 1, 0)).getUTCDate()
  for (let day = 1; day <= length; day++) {
    const offset = start + day - 1
    const cell = {
      month,
      day,
      index: dayList.length,
      column: offset % 7,
      row: Math.floor(offset / 7),
      key: stampYear + '-' + two(month + 1) + '-' + two(day),
    }
    cells.push(cell)
    dayList.push(cell)
    // Assign a week to the month of its first in-year date, even when it crosses a month.
    if (!weekList.length || cell.column === 0) {
      const prev = weekList.at(-1)
      weekList.push({
        index: weekList.length,
        start: cell,
        month,
        row: month % 6,
        column: prev?.month === month ? prev.column + 1 : 0,
      })
    }
    weekList.at(-1).end = cell
  }
  calendarPages.day.push({ mode: 'day', index: month, cells })
  calendarPages.month[0].cells.push({ month, index: month, row: Math.floor(month / 3), column: month % 3 })
}
for (let index = 0; index < 2; index++)
  calendarPages.week.push({
    mode: 'week',
    index,
    cells: weekList.filter((w) => Math.floor(w.month / 6) === index),
  })
export const pagesFor = (mode) => calendarPages[mode]
export const countStamps = (s, mode) => s.stamps[mode].filter(Boolean).length
export const calendar = () => ({
  year: stampYear,
  day: Array(dayList.length).fill(0),
  week: Array(weekList.length).fill(0),
  month: Array(12).fill(0),
})
export function parseCalendar(value) {
  const result = calendar()
  if (value === undefined) return result
  if (value?.year !== stampYear) throw Error('stamp year')
  for (const mode of modes) {
    const marks = value[mode]
    if (!Array.isArray(marks) || marks.length !== result[mode].length) throw Error('stamp grid')
    for (const [i, v] of marks.entries()) {
      if (!Number.isInteger(v) || v < 0 || v > 6) throw Error('stamp mark')
      result[mode][i] = v
    }
  }
  if (value.last !== undefined) {
    const last = value.last
    if (
      !modes.includes(last?.mode) ||
      !Number.isInteger(last.page) ||
      !pagesFor(last.mode)[last.page] ||
      !Number.isInteger(last.ink) ||
      last.ink < 1 ||
      last.ink > 6
    )
      throw Error('stamp bookmark')
    result.last = { mode: last.mode, page: last.page, ink: last.ink }
  }
  // Optional v3 bookmark. Included in explicit file exports and opted-in local snapshots.
  if (value.book !== undefined) {
    const b = value.book
    const inRange = (n, end) => Number.isInteger(n) && n >= 0 && n < end
    if (
      !modes.includes(b?.mode) ||
      !inRange(b.day, 12) ||
      !inRange(b.week, 2) ||
      !inRange(b.design, 7) ||
      !inRange(b.ink - 1, 6) ||
      !Number.isInteger(b.ink) ||
      ![b.large, b.guide, b.name, b.marks].every((v) => typeof v === 'boolean')
    )
      throw Error('book settings')
    result.book = {
      mode: b.mode,
      day: b.day,
      week: b.week,
      design: b.design,
      ink: b.ink,
      large: b.large,
      guide: b.guide,
      name: b.name,
      marks: b.marks,
    }
  }
  return result
}
export function stamped(s, mode, index, ink) {
  const marks = s.stamps[mode].slice()
  marks[index] = marks[index] === ink ? 0 : ink
  const page = pagesFor(mode).find((p) => p.cells.some((c) => c.index === index)).index
  return {
    ...s,
    stamps: { ...s.stamps, [mode]: marks, last: { mode, page, ink: ink || s.stamps.last?.ink || 1 } },
  }
}
export function clearPage(s, { mode, cells }) {
  const marks = s.stamps[mode].slice()
  for (const cell of cells) marks[cell.index] = 0
  return { ...s, stamps: { ...s.stamps, [mode]: marks } }
}
export function weekLabel(w) {
  const { start: a, end: b } = w
  return a.month + 1 + '/' + a.day + '–' + (a.month === b.month ? '' : b.month + 1 + '/') + b.day
}
export const monthName = (t, i) => t.months[i]
export const pageName = (t, page) =>
  page.mode === 'month' ? t.year : page.mode === 'day' ? monthName(t, page.index) : t.half[page.index]
export const slotName = (t, mode, c) =>
  mode === 'month' ? monthName(t, c.month) : mode === 'week' ? weekLabel(c) : c.month + 1 + '/' + c.day
