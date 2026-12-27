// Six original rubber stamps. Both the touch grid and the print layout use the same masters.
import { pad, brush } from './local-studio.js'
const inks = ['#b26503', '#ce3955', '#087875', '#9551a0', '#235ca7', '#d05b27']
const stamps = [],
  urls = []
function master(n, mono) {
  const c = pad(330),
    g = brush(c),
    ink = mono ? '#222222' : inks[n - 1]
  g.scale(3, 3)
  g.translate(55, 55)
  g.rotate([-0.18, 0.14, 0.08, -0.12, 0.16, -0.15][n - 1])
  g.fillStyle = ink
  g.strokeStyle = ink
  g.lineCap = g.lineJoin = 'round'
  const oval = (x, y, r, ry = r, angle = 0, color = ink) => {
    g.beginPath()
    g.ellipse(x, y, r, ry, angle, 0, Math.PI * 2)
    g.fillStyle = color
    g.fill()
  }
  const stroke = (d, w = 4, color = ink) => {
    g.strokeStyle = color
    g.lineWidth = w
    g.stroke(new Path2D(d))
  }
  const shape = (d, color = ink) => {
    g.fillStyle = color
    g.fill(new Path2D(d))
  }
  oval(0, 0, 51, 51, 0, mono ? '#ffffff' : '#fffef9')
  oval(0, 0, 50, 50, 0, ink + '11')
  for (const [r, w] of [
    [50, 4.25],
    [43, 1.65],
  ]) {
    g.beginPath()
    g.arc(0, 0, r, 0, Math.PI * 2)
    g.strokeStyle = ink
    g.lineWidth = w
    g.stroke()
  }
  const sparkle = (x, y, s = 1) => {
    g.save()
    g.translate(x, y)
    g.scale(s, s)
    shape('M0 -7 Q1 -1 6 0 Q1 1 0 7 Q-1 1 -6 0 Q-1 -1 0 -7')
    g.restore()
  }
  const w = mono ? '#ffffff' : '#fffdf5'
  if (n === 1) {
    const star = 'M0 -29 L9 -10 L30 -8 L14 6 L19 27 L0 16 L-19 27 L-14 6 L-30 -8 L-9 -10 Z'
    stroke(star, 7)
    shape(star)
    oval(-7, 0, 2, 3, 0, w)
    oval(7, 0, 2, 3, 0, w)
    stroke('M-4 6 Q0 10 4 6', 2.4, w)
    sparkle(-20, -23, 0.77)
    sparkle(25, -19, 0.88)
  } else if (n === 2) {
    shape('M0 -14 C-17 -38 -47 -13 -23 11 Q-10 23 0 30 Q14 20 23 11 C47 -13 17 -38 0 -14 Z')
    stroke('M-21 -5 Q-21 -12 -14 -12', 4, w)
    sparkle(23, 21, 0.65)
    sparkle(2, -29, 0.8)
  } else if (n === 3) {
    g.beginPath()
    g.arc(0, 0, 29, 0, Math.PI * 2)
    g.strokeStyle = ink
    g.lineWidth = 4.5
    g.stroke()
    oval(-10, -7, 3.6, 6)
    oval(10, -7, 3.6, 6)
    stroke('M-15 7 Q0 25 15 7', 4.5)
    sparkle(25, -24, 0.7)
    sparkle(-28, 21, 0.6)
  } else if (n === 4) {
    for (let i = 0; i < 6; i++) {
      oval(0, -20, 11, 14)
      g.rotate(Math.PI / 3)
    }
    oval(0, 0, 13, 13, 0, w)
    oval(0, 0, 8)
    for (let i = 0; i < 6; i++) {
      oval(0, -5, 1.2, 1.2, 0, w)
      g.rotate(Math.PI / 3)
    }
  } else if (n === 5) {
    oval(-24, -7, 7, 10, -0.5)
    oval(-9, -21, 7.6, 11, -0.18)
    oval(9, -21, 7.6, 11, 0.18)
    oval(24, -7, 7, 10, 0.5)
    shape('M0 -6 C-9 -6 -26 13 -23 21 Q-20 31 -6 25 Q0 22 6 25 Q20 31 23 21 C26 13 9 -6 0 -6')
    stroke('M-10 11 Q-6 16 0 12 Q6 16 10 11', 2.8, w)
  } else {
    g.rotate(0.61)
    shape('M-14 12 C-18 -8 -13 -24 0 -36 C13 -24 18 -8 14 12 L6 18 L-6 18 Z')
    shape('M-17 0 Q-29 6 -23 24 L-15 15 Z M17 0 Q29 6 23 24 L15 15 Z M-7 21 Q-5 28 0 35 Q6 28 7 21 Z')
    oval(0, -9, 9, 9, 0, w)
    oval(0, -9, 5)
    sparkle(-24, -12, 0.89)
    sparkle(21, -19, 0.7)
  }
  // A deterministic dry edge gives the larger print stamps the texture of ink.
  let seed = 326 + n
  g.save()
  g.globalCompositeOperation = 'destination-out'
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  for (let j = 0; j < 1460; j++) {
    const x = random() * 106 - 53,
      y = random() * 106 - 53
    g.globalAlpha = 0.15 + random() * 0.5
    g.fillRect(x, y, 0.3 + random() * 0.7, 0.2 + random() * 0.5)
  }
  g.restore()
  return c
}
export const stampInk = (n, mono = false) => {
  const id = n + (mono ? 6 : 0)
  return stamps[id] ?? (stamps[id] = master(n, mono))
}
export const stampIcon = (n) => urls[n] ?? (urls[n] = stampInk(n).toDataURL())
