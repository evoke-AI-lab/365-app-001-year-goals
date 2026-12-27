// Painted in card coordinates, including on the small stock samples in the picker.
// The protected writing area is x 76–1004, y seam + 0.06h through the signature.
import { papers, paperTints } from './intent.js'
import { pad, brush } from './local-studio.js'

export function stock(s) {
  const [, ink, accent, paper] = papers[s.theme]
  return paperTints[s.paperTint] || [paper, ink, accent]
}
function circle(g, x, y, r, color) {
  g.beginPath()
  g.arc(x, y, r, 0, 2 * Math.PI)
  g.fillStyle = color
  g.fill()
}
function star(g, x, y, r, color) {
  g.beginPath()
  for (let i = 0; i < 8; i++) {
    const v = (i * Math.PI) / 4
    const d = i % 2 ? r * 0.29 : r
    g.lineTo(x + Math.cos(v) * d, y + Math.sin(v) * d)
  }
  g.closePath()
  g.fillStyle = color
  g.fill()
}
function flower(g, x, y, r, c) {
  for (let i = 0; i < 5; i++) {
    const a = (2 * i * Math.PI) / 5 - 1.5
    circle(g, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.43, c)
  }
  circle(g, x, y, r * 0.32, '#ffcb51')
}
function edge(g, style, t) {
  g.beginPath()
  g.moveTo(0, t)
  if (style === 0) {
    let seed = 60703
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let x = 0; x <= 1090; x += 2)
      g.lineTo(x, t + Math.sin(x / 44) * 4 + Math.sin(x / 108) * 7 + Math.sin(x / 12) * 1.6 + random() * 5)
  } else if (style === 2) {
    for (let x = 0; x < 1080; x += 36) {
      g.lineTo(x + 7, t)
      g.arc(x + 18, t, 11, Math.PI, 0, true)
    }
  } else if (style === 3) {
    for (let x = 0; x < 1080; x += 60) g.arc(x + 30, t, 30, Math.PI, Math.PI * 2)
  } else if (style === 4) {
    g.bezierCurveTo(282, t - 110, 512, t + 101, 812, t - 12)
    g.quadraticCurveTo(968, t - 74, 1080, t - 36)
  } else g.lineTo(1080, t)
  g.lineTo(1080, 2100)
  g.lineTo(0, 2100)
  g.closePath()
}
function sprinkles(g, t, h, ink, accent) {
  for (const x of [34, 1046]) {
    g.strokeStyle = accent + '6a'
    g.lineWidth = 2.5
    g.setLineDash([5, 9])
    g.beginPath()
    let i = 0
    for (let y = t + 50; y < h - 45; y += 93) {
      g.lineTo(x + Math.sin(i * 2) * 12, y)
      i++
    }
    g.stroke()
    g.setLineDash([])
    i = 0
    for (let y = t + 50; y < h - 45; y += 93) {
      const c = x + Math.sin(i * 2) * 12
      if (i % 2 === 0) star(g, c, y, 15 + (i % 5), [accent, ink, '#e9a721'][i % 3])
      else circle(g, c, y, 5, accent + 'a9')
      i++
    }
  }
  for (let x = 50; x < 1070; x += 84) {
    const y = t - 6 - Math.cos(x / 145) * 14
    star(g, x, y, x % 3 === 0 ? 19 : 10, x % 3 === 0 ? '#ffc241' : accent)
    circle(g, x + 19, y + 5, 3.5, '#fff8d9')
  }
}
function airmail(g, t, h, ink) {
  const pair = ['#d6483e', '#21639a']
  for (let x = 0, j = 0; x < 1110; x += 45, j++) {
    for (const y of [t + 22, h - 23]) {
      g.fillStyle = pair[j % 2]
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + 25, y)
      g.lineTo(x + 14, y + 15)
      g.lineTo(x - 11, y + 15)
      g.fill()
    }
  }
  for (let y = t + 42, j = 0; y < h - 39; y += 45, j++) {
    for (const x of [8, 1057]) {
      g.fillStyle = pair[j % 2]
      g.beginPath()
      g.moveTo(x, y + 12)
      g.lineTo(x + 15, y)
      g.lineTo(x + 15, y + 25)
      g.lineTo(x, y + 37)
      g.fill()
    }
  }
  g.strokeStyle = ink + '44'
  g.lineWidth = 2
  g.strokeRect(31, t + 45, 1018, h - t - 76)
}
function grid(g, t, h, ink) {
  g.strokeStyle = '#438cb526'
  g.lineWidth = 1.5
  g.beginPath()
  for (let x = 0; x <= 1080; x += 36) {
    g.moveTo(x, t)
    g.lineTo(x, h)
  }
  for (let y = t; y < h; y += 36) {
    g.moveTo(0, y)
    g.lineTo(1080, y)
  }
  g.stroke()
  g.fillStyle = '#e47c8588'
  g.fillRect(53, t, 2.1, h - t)
  for (let x = 36; x < 1080; x += 72) {
    circle(g, x, t + 14, 9.6, ink + '77')
    g.lineCap = 'round'
    for (const [dx, color, w] of [
      [2, ink + 'ab', 9],
      [-1, '#f7ede0', 6],
    ]) {
      g.beginPath()
      g.moveTo(x + dx, t + 14)
      g.bezierCurveTo(x + dx + 11, t - 39, x + dx - 9, t - 44, x + dx - 9, t - 15)
      g.strokeStyle = color
      g.lineWidth = w
      g.stroke()
    }
  }
}
export function layPaper(g, s, t, h, hasPicture) {
  const [paper, ink, accent] = stock(s),
    style = s.paperStyle || 0
  g.save()
  if (hasPicture || style) {
    if (style === 4) {
      g.fillStyle = '#ffda71'
      edge(g, 4, t - 13)
      g.fill()
    }
    edge(g, style, t)
    g.save()
    g.shadowColor = '#2e130452'
    g.shadowBlur = 10
    g.shadowOffsetY = -6
    g.fillStyle = paper
    g.fill()
    g.restore()
  }
  if (style === 1) grid(g, t, h, ink)
  if (style === 2) airmail(g, t, h, ink)
  if (style === 3) {
    g.strokeStyle = accent + '66'
    g.lineWidth = 2.5
    g.setLineDash([7, 8])
    g.beginPath()
    for (let x = 0; x < 1080; x += 60) g.arc(x + 30, t + 3, 23, Math.PI, Math.PI * 2)
    g.stroke()
    g.setLineDash([])
    for (let y = t + 50, i = 0; y < h - 23; y += 73, i++) {
      for (const x of [31, 1049]) {
        if (i % 2) flower(g, x, y, 16, '#e98e94')
        else {
          g.fillStyle = '#6dad8a'
          g.beginPath()
          g.ellipse(x, y, 5, 12, x < 100 ? 0.7 : -0.7, 0, Math.PI * 2)
          g.fill()
          g.beginPath()
          g.ellipse(x, y + 15, 4, 10, x > 100 ? 0.7 : -0.7, 0, Math.PI * 2)
          g.fill()
        }
      }
    }
    for (let x = 44; x < 1080; x += 40) circle(g, x, h - 18, 4, accent + '62')
  }
  if (style === 4) sprinkles(g, t, h, ink, accent)
  g.restore()
}

export function stockSample(style, tint, theme) {
  const c = pad(192, 130),
    g = brush(c)
  g.scale(0.42, 0.42)
  g.fillStyle = '#87b8c7'
  g.fillRect(0, 0, 500, 310)
  g.fillStyle = '#c8e5e5'
  g.beginPath()
  g.moveTo(0, 58)
  g.lineTo(135, 7)
  g.lineTo(235, 43)
  g.lineTo(416, 4)
  g.lineTo(475, 60)
  g.lineTo(475, 170)
  g.lineTo(0, 170)
  g.fill()
  layPaper(g, { theme, paperStyle: style, paperTint: tint }, 87, 332, true)
  const src = c.toDataURL('image/png')
  c.width = c.height = 1
  return src
}
