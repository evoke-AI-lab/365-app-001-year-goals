import { dataBytes, ensure } from './ui.js'
let ac
const decoded = new Map()
export function audioContext() {
  if (!ac) ac = new AudioContext()
  if (ac.state === 'suspended') ac.resume().catch(() => {})
  return ac
}
// Store one short mono PCM track per take. Replacing the track never edits
// key frames. A fixed 24 kHz rate keeps project files cross-browser.
export async function speech(blob, length) {
  ensure(blob.size > 0 && blob.size <= 22 * 1048576, '請用 22 MB 以內的非空白錄音。')
  const ctx = audioContext(),
    audio = await ctx.decodeAudioData(await blob.arrayBuffer())
  const sr = 24000,
    count = Math.round(Math.min(audio.duration, length) * sr)
  ensure(count >= sr * 0.12, '錄音太短，請再試。')
  const mix = new OfflineAudioContext(1, count, sr),
    src = mix.createBufferSource()
  src.buffer = audio
  src.connect(mix.destination)
  src.start()
  const pcm = (await mix.startRendering()).getChannelData(0)
  const buf = new ArrayBuffer(44 + count * 2),
    v = new DataView(buf)
  function chars(k, s) {
    for (const z of s) v.setUint8(k++, z.charCodeAt(0))
  }
  function i(k, n) {
    v.setUint32(k, n, true)
  }
  function u(k, n) {
    v.setUint16(k, n, true)
  }
  chars(0, 'RIFF')
  i(4, 36 + 2 * count)
  chars(8, 'WAVEfmt ')
  i(16, 16)
  u(20, 1)
  u(22, 1)
  i(24, sr)
  i(28, sr * 2)
  u(32, 2)
  u(34, 16)
  chars(36, 'data')
  i(40, count * 2)
  for (let j = 0; j < count; j++) {
    const amp = Math.min(1, j / 110, (count - 1 - j) / 140)
    v.setInt16(44 + j * 2, Math.round(Math.max(-1, Math.min(1, pcm[j])) * amp * 32767), true)
  }
  const url = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(new Blob([buf], { type: 'audio/wav' }))
  })
  return url
}
export async function prepareAudio(shots) {
  const ids = new Set(shots.map((s) => s.audio).filter(Boolean))
  for (const url of decoded.keys()) if (!ids.has(url)) decoded.delete(url)
  if (!ids.size) return
  const c = audioContext()
  await c.resume()
  for (const url of ids)
    if (!decoded.has(url)) decoded.set(url, await c.decodeAudioData(dataBytes(url).buffer))
}
export function playingAudio(shots, dest) {
  const sources = []
  if (shots.some((s) => s.audio)) {
    const ctx = audioContext()
    let when = ctx.currentTime
    for (const s of shots) {
      if (s.audio) {
        const q = ctx.createBufferSource()
        q.buffer = decoded.get(s.audio)
        q.connect(dest || ctx.destination)
        q.start(when, 0, Math.min(q.buffer.duration, s.duration))
        sources.push(q)
      }
      when += s.duration
    }
  }
  return () =>
    sources.forEach((q) => {
      try {
        q.stop()
        q.disconnect()
      } catch {}
    })
}
export const codec = (type) => {
  if (!window.MediaRecorder) return ''
  const types =
    type === 'video'
      ? [
          'video/mp4;codecs=avc1.42E01F,mp4a.40.2',
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm',
          'video/mp4',
        ]
      : ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm']
  return types.find((mime) => MediaRecorder.isTypeSupported(mime)) || ''
}
export function recorder(stream, kind) {
  const type = codec(kind)
  ensure(type, '瀏覽器尚未支援這種錄製方式。可以試用另一個瀏覽器或下載劇照。')
  const chunks = []
  const r = new MediaRecorder(stream, {
    mimeType: type,
    ...(kind === 'video' ? { videoBitsPerSecond: 5500000 } : {}),
  })
  const result = new Promise((resolve, reject) => {
    r.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    r.onstop = () => resolve(new Blob(chunks, { type: r.mimeType || type }))
    r.onerror = (e) => reject(e.error || Error('recorder'))
  })
  result.catch(() => {})
  r.start()
  return async () => {
    if (r.state !== 'inactive') r.stop()
    return result
  }
}
export function waveform(g, url) {
  if (!url) return
  const b = dataBytes(url),
    s = new DataView(b.buffer),
    n = (b.length - 44) / 2
  const w = g.canvas.width,
    h = g.canvas.height
  g.fillStyle = '#087362'
  for (let x = 0; x < w; x += 5) {
    const a = Math.floor((n * x) / w),
      z = Math.floor((n * (x + 5)) / w)
    let m = 0
    for (let j = a; j < Math.min(n, z); j += 2)
      m = Math.max(m, Math.abs(s.getInt16(44 + 2 * j, true) / 32767))
    const amp = Math.max(2, Math.min(h, Math.sqrt(m) * h * 1.3))
    g.fillRect(x, (h - amp) / 2, 3, amp)
  }
}
