// A notebook code is not a website login. Native buttons and physical
// number keys work without triggering a password-manager prompt on Safari.
// Only counters reach the view. Never place the digits in a field or URL.
const strong = (value) =>
  /^[0-9]{6,12}$/.test(value) &&
  !/^([0-9])\1+$/.test(value) &&
  !'01234567890123456789'.includes(value) &&
  !'98765432109876543210'.includes(value)

export function codePad() {
  let input = '',
    first = ''
  function reset() {
    input = first = ''
  }
  return {
    reset,
    progress: () => ({ n: input.length, again: !!first }),
    key(k) {
      if (k === 'delete') input = input.slice(0, -1)
      else if (k === 'clear') input = ''
      else if (/^[0-9]$/.test(k) && input.length < 12) input += k
    },
    submit(existing) {
      const value = input
      input = ''
      if (first && first !== value) return { key: 'mismatch' }
      if (!existing && !strong(value)) return { key: 'weak' }
      if (!existing && !first) {
        first = value
        return { key: 'again' }
      }
      reset()
      return { key: 'ok', value }
    },
  }
}
