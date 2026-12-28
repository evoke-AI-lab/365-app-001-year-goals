export const text = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[k]
  )
export function prepTime(search) {
  const [time, ...rest] = new URLSearchParams(search).getAll('prepare')
  if (rest.length || !['1', '5', '10', '20'].includes(time)) return 0
  return time === '1' ? 10 : Number(time)
}
export function lessonAt(source, code) {
  if (!source.choices || !Object.hasOwn(source.choices, code)) return source
  return { ...source, ...source.choices[code] }
}
export function mins(n) {
  if (n === 5) return [1, 3, 1]
  if (n === 10) return [2, 6, 2]
  if (n === 20) return [3, 13, 4]
  throw new Error('Unknown lesson duration')
}
export const clockValue = (seconds) =>
  String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
