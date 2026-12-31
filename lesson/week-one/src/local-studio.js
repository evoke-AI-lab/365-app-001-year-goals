import { editor } from './goal-words.js'
// icons: Aperture Images RotateCw Square Crop RefreshCw SwitchCamera FolderOpen ImagePlus Timer LockKeyhole
import { $, $$, on, btn, icon, brand, panel, esc, tell, dl, clamp, id, confirmBox } from './dom.js'
import { page } from './lineup.js'
import { speech, recorder } from '../../first-five/src/sound.js'
export const face = '-apple-system, BlinkMacSystemFont, "PingFang HK","Microsoft JhengHei",sans-serif'
export function studioHead(tools) {
  return `<header class="mast localHead"><div class="mastrow">${false ? '<a href="./index.html" class="logo" aria-label="返回第一週">' + brand + '</a>' : '<span class="logo">' + brand + '</span>'}<div class="mastname"><span>Open Starling 365</span><h1>${esc(page(id).name)}</h1></div><div class="wtools">${tools}</div></div></header>`
}
export function pad(w, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
export const brush = (c) => c.getContext('2d')
export function photoOf(src) {
  const im = new Image()
  return new Promise((ok, no) => {
    im.onload = () => {
      if (!im.naturalWidth || im.naturalWidth * im.naturalHeight > 85000000) return no(Error('size'))
      ok(im)
    }
    im.onerror = () => no(Error('image'))
    im.src = src
  })
}
export function mediaCheck(url, type) {
  if (
    typeof url !== 'string' ||
    url.length > 1.65e6 ||
    !(
      type === 'photo'
        ? /^data:image\/jpeg;base64,\/9j\/[0-9a-zA-Z+/=]+$/
        : /^data:audio\/wav;base64,UklGR[0-9a-zA-Z+/=]+$/
    ).test(url)
  )
    throw Error('無效媒體')
  const v = Uint8Array.from(atob(url.split(',')[1]), (x) => x.charCodeAt(0))
  if (type === 'photo') {
    // Check dimensions before passing the file to a decoder.
    let pos = 2
    while (pos + 9 < v.length && v[pos] === 255) {
      const tag = v[pos + 1],
        size = v[pos + 2] * 256 + v[pos + 3]
      if (tag === 192 || tag === 194) {
        if (v[pos + 5] * 256 + v[pos + 6] <= 1280 && v[pos + 7] * 256 + v[pos + 8] <= 1280) return url
        break
      }
      if (size < 2) break
      pos += size + 2
    }
    throw Error('相片太大')
  }
  const view = new DataView(v.buffer)
  if (
    v.length > 44 &&
    v.length <= 44 + 20 * 48000 &&
    view.getUint32(8) === 0x57415645 &&
    view.getUint32(24, true) === 24000 &&
    view.getUint16(22, true) === 1 &&
    view.getUint16(20, true) === 1 &&
    view.getUint16(34, true) === 16 &&
    view.getUint32(40, true) === v.length - 44
  )
    return url
  throw Error('錄音不合格式')
}
export async function checkPhotos(arr) {
  for (const url of new Set(arr.filter(Boolean))) {
    const i = await photoOf(url)
    if (i.naturalWidth > 1280 || i.naturalHeight > 1280) throw Error('格式有誤')
  }
}
// Each of 24 items may have a photo and a 20s recording, with one more photo as evidence.
const projectLimit = (id === 'found' ? 80 : 32) * 1048576
export const workValue = (value) => ({ dd365: id, version: 3, value })
export function writeProject(value, title) {
  const data = JSON.stringify(workValue(value))
  if (new Blob([data]).size > projectLimit) {
    tell(editor().fileLarge)
    return false
  }
  dl('OpenStarling365-' + title + '.json', data, 'application/json;charset=utf-8')
  return true
}
export function filePicker(accept, receive, capture = false, multiple = false) {
  const f = document.createElement('input')
  f.type = 'file'
  f.accept = accept
  f.multiple = multiple
  if (capture) f.setAttribute('capture', 'environment')
  f.addEventListener('change', async () => {
    if (!f.files?.length) return
    try {
      await receive(multiple ? [...f.files] : f.files[0])
    } catch {
      tell(editor().cannotRead)
    }
  })
  f.click()
}
export function readProject(validate, apply) {
  filePicker('.json,application/json', async (file) => {
    let v
    try {
      if (!file.size || file.size > projectLimit) throw Error('size')
      const d = JSON.parse(await file.text())
      if (d.dd365 !== id || d.version !== 3) throw Error('格式有誤')
      v = await validate(d.value, mediaCheck)
    } catch {
      tell(editor().invalidProject)
      return
    }
    await apply(v)
  })
}
// The same document may be opened again with another classroom code. Preserve
// unsaved work and an open editor if the pupil declines the switch.
export function followCode(codes, current, apply) {
  let switching = false
  const restore = () => {
    try {
      history.replaceState(null, '', '#' + current())
    } catch {}
  }
  window.addEventListener('hashchange', async () => {
    const to = location.hash.slice(1).toUpperCase() || codes[0]
    if (to === current()) return
    if (
      switching ||
      !codes.includes(to) ||
      document.querySelector('dialog[open]') ||
      document.body.classList.contains('wstage')
    ) {
      restore()
      return
    }
    switching = true
    try {
      await apply(codes.indexOf(to))
    } finally {
      switching = false
      restore()
    }
  })
}
// Keep a bounded trail of immutable states. Photos and sound are strings shared by reference.
export function timeline(initial, changed) {
  let value = initial,
    saved = value,
    undo = [],
    redo = [],
    stamp = '',
    last = 0,
    checkpoint = () => value
  let onDevice = false, writing = false
  const dirty = () => writing || value !== saved
  // The browser owns the leave dialog and may suppress it. Only request it
  // for outstanding edits, including an undo/redo away from the saved state.
  function warnOnLeave(e) {
    if (!dirty()) return
    e.preventDefault()
    e.returnValue = true
  }
  function emit(cause) {
    // Undo can revisit the last committed object while a newer write is
    // still in flight. Keep protecting the page until the queue is drained.
    if (onDevice && ['edit','history','reset','recover'].includes(cause)) writing = true
    if (dirty()) window.addEventListener('beforeunload', warnOnLeave)
    else window.removeEventListener('beforeunload', warnOnLeave)
    changed?.(value, cause)
  }
  function commit(v, key = '') {
    if (v === value) return
    const now = performance.now()
    if (!key || key !== stamp || now - last > 850) undo = [...undo.slice(-47), value]
    stamp = key
    last = now
    value = v
    redo = []
    emit('edit')
  }
  function go(next = false) {
    const [from, to] = next ? [redo, undo] : [undo, redo]
    if (!from.length) return
    to.push(value)
    value = from.pop()
    stamp = ''
    emit('history')
  }
  function reset(v, restored = false, recovering = false) {
    value = saved = v
    stamp = ''
    undo = []
    redo = []
    writing = false
    emit(recovering ? 'recover' : restored ? 'restored' : 'reset')
  }
  return {
    read: checkpoint,
    device: (enabled) => { onDevice = enabled },
    // Ink and poster selections belong in the snapshot but are not drawing
    // actions. They must not replace the child's last undoable edit.
    saveOptions: () => { if (onDevice) emit('edit') },
    persisted: (which) => {
      if (!onDevice || which !== value) return
      writing = false
      saved = which
      emit('stored')
    },
    commit,
    go,
    reset,
    dirty,
    saved: () => {
      stamp = ''
      saved = value
      emit('saved')
    },
    back: () => undo.length > 0,
    forward: () => redo.length > 0,
    mayLeave: () =>
      !dirty() ||
      confirmBox(editor().replace, editor().loseChanges, editor().proceed),
  }
}
export function mapPoint(e, c) {
  const r = c.getBoundingClientRect()
  return [((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height]
}
export function cover(c, img, x, y, w, h, rect, ax = 0.5, ay = 0.5) {
  const [u, v, a, b] = rect || [0, 0, img.naturalWidth || img.width, img.naturalHeight || img.height]
  const k = Math.min(a / w, b / h)
  c.drawImage(img, u + (a - w * k) * ax, v + (b - h * k) * ay, w * k, h * k, x, y, w, h)
}
export function box(g, x, y, w, h, r, fill, border, line = 1) {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (border) {
    g.strokeStyle = border
    g.lineWidth = line
    g.stroke()
  }
}
export function fitText(g, txt, max, size, weight = 700, font = face) {
  let scale = size
  g.font = weight + ' ' + size + 'px ' + font
  if (g.measureText(txt).width > max) scale = Math.max(5, Math.floor((size * max) / g.measureText(txt).width))
  g.font = weight + ' ' + scale + 'px ' + font
  return scale
}
export function linesOf(g, txt, m) {
  const lines = []
  for (const t of txt.split(/\r?\n/)) {
    let line = ''
    const push = (w) => {
      if (line && g.measureText(line + w).width > m && !/^[。！？、…，.?!）]/.test(w)) {
        lines.push(line.trimEnd())
        line = ''
      }
      line += line || w.trim() ? w : ''
    }
    for (const token of t.match(/[a-zA-Z0-9'’-]+(?: [a-zA-Z]+)?|./gu) || []) {
      if (g.measureText(token).width > m) for (const c of token) push(c)
      else push(token)
    }
    lines.push(line.trimEnd())
  }
  return lines
}
export function wrap(g, text, x, top, w, h, size, weight = 700, font = face, leading = 1.28, align = 'left') {
  const clean = text.trim().replace(/\n\s*\n+/g, '\n')
  let lines,
    px = size
  for (; px > 5; px--) {
    g.font = weight + ' ' + px + 'px ' + font
    lines = linesOf(g, clean, w - 10)
    if (px * lines.length * leading <= h && lines.every((l) => g.measureText(l).width <= w)) break
  }
  g.textAlign = align
  g.textBaseline = 'middle'
  lines.forEach((s, i) => g.fillText(s, x, top + (i + 0.5) * px * leading, w))
  return { height: px * lines.length * leading, px, lines }
}
const stopStream = (s) => s?.getTracks().forEach((t) => t.stop())
export function takePhoto(use, opts = {}) {
  let stream,
    video,
    shot,
    flip = 0,
    marks = [],
    mark = null,
    crop = false,
    rot = 0,
    ticket = 0
  const snap = btn('lcTake', editor().take, 'Aperture', 'fill'),
    again = btn('lcNew', editor().retake, 'Camera'),
    gallery = btn('lcAlbum', editor().gallery, 'Images'),
    fromPhone = btn('lcNative', editor().nativeCamera, 'Camera')
  const d = panel(
    opts.title || editor().capture,
    `<div class="lcLens"><video muted autoplay playsinline hidden></video><canvas hidden></canvas>
 <p class="lcStatus" role="status">${icon('Camera', 36)}<span>${editor().cameraWait}</span></p></div>
 <div class="lcActions"></div>
 <p class="lcHint">${editor().cameraHint}</p>`,
    'lcPhoto',
    gallery + fromPhone,
  )
  const status = $('.lcStatus', d),
    c = $('canvas', d),
    tools = $('.lcActions', d),
    foot = $('.wfoot', d)
  video = $('video', d)
  function msg(txt) {
    status.hidden = !txt
    $('span', status).textContent = txt
  }
  function stop() {
    ++ticket
    stopStream(stream)
    stream = null
    video.srcObject = null
    video.hidden = true
  }
  function fail(label) {
    stop()
    msg(label)
    c.hidden = true
    tools.innerHTML = again
    foot.innerHTML = gallery + fromPhone
  }
  async function camera() {
    stop()
    shot = null
    c.hidden = true
    msg(editor().cameraWait)
    tools.innerHTML = ''
    foot.innerHTML = gallery + fromPhone
    const run = ticket
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: flip ? 'user' : 'environment' },
          width: { ideal: 1600 },
          height: { ideal: 1200 },
        },
        audio: false,
      })
      if (!d.open || ticket !== run) {
        stopStream(media)
        return
      }
      stream = media
      video.srcObject = media
      video.muted = true
      video.hidden = false
      await video.play()
      if (!d.open || ticket !== run) return
      msg('')
      tools.innerHTML = btn('lcFlip', editor().flipCamera, 'SwitchCamera', 'ghost') + snap
    } catch {
      if (d.open && ticket === run) fail(editor().cameraError)
    }
  }
  function preview() {
    if (!shot) return
    const w = rot % 2 ? shot.height : shot.width,
      h = rot % 2 ? shot.width : shot.height
    c.width = crop ? Math.min(w, h) : w
    c.height = crop ? c.width : h
    const g = brush(c)
    g.save()
    g.translate(c.width / 2, c.height / 2)
    g.rotate((rot * Math.PI) / 2)
    g.drawImage(shot, -shot.width / 2, -shot.height / 2)
    g.restore()
    for (const [x, y, X, Y] of mark ? [...marks, mark] : marks) {
      g.fillStyle = '#143152'
      g.fillRect(x, y, X - x, Y - y)
    }
    const b = $('[data-w=lcUndo]', d)
    if (b) b.disabled = !marks.length
  }
  function stage(img) {
    const w = img.naturalWidth || img.videoWidth,
      h = img.naturalHeight || img.videoHeight
    if (!w || !h) return tell(editor().focus)
    const k = Math.min(1, 1160 / Math.max(w, h))
    shot = pad(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)))
    const g = brush(shot)
    g.fillStyle = '#fff'
    g.fillRect(0, 0, shot.width, shot.height)
    g.drawImage(img, 0, 0, shot.width, shot.height)
    stop()
    msg('')
    c.hidden = false
    marks = []
    mark = null
    rot = 0
    crop = false
    tools.innerHTML =
      btn('lcRotate', editor().rotate, 'RotateCw', 'ghost') +
      btn('lcCrop', editor().crop, 'Crop', 'ghost', '', 'aria-pressed="false"') +
      btn('lcUndo', editor().undoMask, 'Undo2', 'ghost')
    foot.innerHTML = again + gallery + btn('lcUse', opts.confirm || editor().usePhoto, 'Check', 'fill')
    $('.lcHint', d).textContent = editor().maskHint
    preview()
  }
  function choose(native) {
    filePicker(
      'image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif',
      async (file) => {
        if (!file.size || file.size > 32 * 1048576) {
          tell(editor().limitPhoto)
          return
        }
        const url = URL.createObjectURL(file)
        try {
          const img = await photoOf(url)
          if (d.open) stage(img)
        } catch {
          tell(editor().badPhoto)
        } finally {
          URL.revokeObjectURL(url)
        }
      },
      native,
    )
  }
  c.onpointerdown = (e) => {
    if (!e.isPrimary) return
    e.preventDefault()
    c.setPointerCapture(e.pointerId)
    const [x, y] = mapPoint(e, c)
    mark = [x, y, x, y]
  }
  c.onpointermove = (e) => {
    if (!e.isPrimary || !mark) return
    mark.splice(2, 2, ...mapPoint(e, c))
    preview()
  }
  c.onpointerup = (e) => {
    if (!e.isPrimary || !mark) return
    c.onpointermove(e)
    if (Math.abs(mark[0] - mark[2]) > 2 && Math.abs(mark[1] - mark[3]) > 2) marks.push(mark)
    mark = null
    preview()
  }
  c.onpointercancel = () => {
    mark = null
    preview()
  }
  function transform(f) {
    if (marks.length) {
      tell(editor().maskFirst)
      return
    }
    f()
    preview()
  }
  on(
    {
      lcFlip: () => {
        flip = 1 - flip
        return camera()
      },
      lcTake: () => stage(video),
      lcAlbum: () => choose(false),
      lcNative: () => choose(true),
      lcNew: () => camera(),
      lcCrop: (_, b) =>
        transform(() => {
          crop = !crop
          b.setAttribute('aria-pressed', crop)
          $('span', b).textContent = crop ? editor().restore : editor().crop
        }),
      lcRotate: () => transform(() => (rot = (rot + 1) % 4)),
      lcUndo: () => {
        marks.pop()
        preview()
      },
      lcUse: () => {
        let url = c.toDataURL('image/jpeg', 0.83)
        if (url.length > 1.62e6) url = c.toDataURL('image/jpeg', 0.66)
        try {
          mediaCheck(url, 'photo')
        } catch {
          tell(editor().cropFirst)
          return
        }
        d.close()
        use(url)
      },
    },
    d,
  )
  const dispose = () => {
    stop()
    window.removeEventListener('pagehide', dispose)
  }
  window.addEventListener('pagehide', dispose)
  d.addEventListener('close', dispose, { once: true })
  if (opts.album) {
    msg(editor().selectPhoto)
    tools.innerHTML = btn('lcNew', editor().openCamera, 'Camera')
    choose(false)
  } else camera()
  return d
}

export function takeVoice(title, prompt, seconds, use) {
  let stream,
    finish,
    tick,
    elapsed = 0,
    generation = 0,
    url = ''
  const d = panel(
    title,
    `<p class="lcPrompt">${esc(prompt)}</p><div class="lcVoice"><div class="lcTimer">${seconds}</div>
 <p role="status">${editor().recordLimit.replace('{seconds}', seconds)}</p><audio controls hidden></audio></div>`,
    'lcRecord',
    btn('lcFile', editor().chooseAudio, 'Upload') + btn('lcStart', editor().record, 'Mic', 'fill'),
  )
  const state = $('.lcVoice p', d),
    t = $('.lcTimer', d),
    audio = $('audio', d),
    foot = $('.wfoot', d)
  function stop() {
    stopStream(stream)
    stream = null
    finish = null
    clearInterval(tick)
    d.classList.remove('rec')
  }
  function fail(msg) {
    stop()
    if (!d.open) return
    state.textContent = msg
    foot.innerHTML = btn('lcFile', editor().chooseAudio, 'Upload') + btn('lcStart', editor().retry, 'Mic', 'fill')
  }
  async function mix(blob, run) {
    if (!d.open || run !== generation) return
    state.textContent = editor().processing
    foot.innerHTML = ''
    try {
      const data = await speech(blob, seconds)
      if (!d.open || run !== generation) return
      url = mediaCheck(data, 'audio')
      audio.src = url
      audio.hidden = false
      t.hidden = true
      state.textContent = editor().listen
      foot.innerHTML =
        btn('lcStart', editor().again, 'Mic') +
        btn('lcFile', editor().chooseAudio, 'Upload') +
        btn('lcVoiceOK', editor().useAudio, 'Check', 'fill')
    } catch {
      fail(editor().badAudio)
    }
  }
  async function end() {
    if (!finish) return
    const complete = finish,
      run = generation
    finish = null
    clearInterval(tick)
    foot.innerHTML = ''
    state.textContent = editor().wait
    try {
      const blob = await complete()
      stop()
      await mix(blob, run)
    } catch {
      fail(editor().noAudio)
    }
  }
  async function start() {
    const run = ++generation
    audio.pause()
    audio.hidden = true
    t.hidden = false
    t.textContent = seconds
    state.textContent = editor().micWait
    foot.innerHTML = btn('lcFile', editor().chooseAudio, 'Upload')
    try {
      if (!window.MediaRecorder) throw Error()
      const s = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      if (!d.open || run !== generation) {
        stopStream(s)
        return
      }
      stream = s
      finish = recorder(stream, 'audio')
      d.classList.add('rec')
      state.textContent = editor().recording
      foot.innerHTML = btn('lcEnd', editor().stop, 'Square', 'fill')
      const now = performance.now()
      tick = setInterval(() => {
        elapsed = (performance.now() - now) / 1000
        t.textContent = Math.max(0, seconds - Math.floor(elapsed))
        if (elapsed >= seconds) end()
      }, 100)
    } catch {
      if (run === generation) fail(editor().micError)
    }
  }
  on(
    {
      lcEnd: end,
      lcStart: start,
      lcVoiceOK: () => {
        d.close()
        use(url)
      },
      lcFile: () =>
        filePicker('audio/*', (f) => {
          if (d.open) {
            stop()
            audio.pause()
            mix(f, ++generation)
          }
        }),
    },
    d,
  )
  const dispose = () => {
    ++generation
    finish?.()?.catch(() => {})
    stop()
    audio.pause()
    window.removeEventListener('pagehide', dispose)
  }
  d.addEventListener('close', dispose, { once: true })
  window.addEventListener('pagehide', dispose)
  return d
}
