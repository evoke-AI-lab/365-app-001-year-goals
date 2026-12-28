// One-pointer page turning. Keep vertical scrolling and zoom gestures available.
// Capture only on the original touch surface so ordinary button taps still work.
export function swipePages(el, turn, enabled = () => true, move = () => {}) {
  let drag = null,
    skipClick = false
  const reset = () => {
    drag = null
    move(0, false)
  }
  el.addEventListener('pointerdown', (e) => {
    skipClick = false
    if (!e.isPrimary || drag) return reset()
    if (e.button !== 0 || !enabled()) return
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId }
    // The stamp sheet has individual buttons. Keep taps on the original
    // target while their drags bubble to the sheet for page turning.
    const target = e.target.closest('[data-w=sbCell]')
    ;(target || el).setPointerCapture(e.pointerId)
  })
  el.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 12) {
      skipClick = true
      return reset()
    }
    if (Math.abs(dx) > 6) {
      skipClick = true
      move(dx, true)
    }
  })
  el.addEventListener('pointerup', (e) => {
    if (drag?.id !== e.pointerId) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    reset()
    if (
      Math.abs(dx) >= Math.min(48, Math.max(22, el.clientWidth * 0.13)) &&
      Math.abs(dx) > Math.abs(dy) * 1.35 &&
      enabled()
    ) {
      skipClick = true
      turn(dx < 0 ? 1 : -1)
    }
  })
  for (const event of ['pointercancel', 'lostpointercapture'])
    el.addEventListener(event, (e) => {
      if (drag?.id === e.pointerId) reset()
    })
  el.addEventListener(
    'click',
    (e) => {
      if (skipClick && e.detail) {
        e.preventDefault()
        e.stopPropagation()
      }
      skipClick = false
    },
    true,
  )
}
