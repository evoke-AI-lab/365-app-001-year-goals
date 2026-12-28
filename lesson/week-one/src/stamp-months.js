// Hand-drawn calendar motifs. Keep each shape closed so the same linework
// doubles as a small colouring activity on a monochrome copier.
import { pad, brush } from './local-studio.js'
const icons = []
export function monthBadge(g, month, x, y, size, mono = false) {
  const line = mono ? '#262626' : '#263b50',
    white = '#fffefa',
    gold = '#ffce58',
    coral = '#ff8372',
    red = '#ed6659',
    blue = '#83c3eb',
    teal = '#68cab4',
    violet = '#b3a1ed'
  g.save()
  g.translate(x, y)
  g.scale(size / 100, size / 100)
  g.strokeStyle = line
  g.lineWidth = 3.1
  g.lineJoin = g.lineCap = 'round'
  function paint(path, fill, weight = 3.1) {
    g.lineWidth = weight
    if (fill) {
      g.fillStyle = mono ? 'white' : fill
      g.fill(path)
    }
    g.stroke(path)
  }
  const shape = (d, c, w) => paint(new Path2D(d), c, w)
  function dot(x, y, r, c, ry = r, theta = 0, w) {
    const path = new Path2D()
    path.ellipse(x, y, r, ry, theta, 0, Math.PI * 2)
    paint(path, c, w)
  }
  function face(x, y, scale = 1) {
    g.save()
    g.translate(x, y)
    g.scale(scale, scale)
    g.fillStyle = line
    for (const i of [-1, 1]) {
      g.beginPath()
      g.ellipse(10 * i, 0, 2.3, 3.1, 0, 0, Math.PI * 2)
      g.fill()
      if (!mono) {
        g.beginPath()
        g.ellipse(15 * i, 4, 3.9, 2.3, 0, 0, Math.PI * 2)
        g.fillStyle = '#f68c85'
        g.fill()
        g.fillStyle = line
      }
    }
    shape('M-4 4 Q0 10 4 4', null, 2.4)
    g.restore()
  }
  function spark(a, b, r = 1) {
    g.save()
    g.translate(a, b)
    g.scale(r, r)
    shape('M0 -10 Q1 -2 8 0 Q1 1 0 10 Q-2 1 -8 0 Q-1 -2 0 -10Z', gold, 2.6)
    g.restore()
  }
  switch (month) {
    case 0: // Winter bobble hat
      g.translate(50, 50)
      g.rotate(-0.15)
      g.translate(-50, -50)
      dot(50, 18, 11, gold)
      shape('M16 65 Q22 23 50 24 Q79 22 84 65Z', blue)
      shape('M31 60 Q33 38 42 30 M68 57 Q67 40 58 30 M50 28V59', null, 2.5)
      shape('M14 60 Q14 55 21 55 H79 Q86 55 86 61 V77 Q86 82 78 82 H21 Q14 82 14 76 Z', white)
      face(50, 66, 0.98)
      spark(85, 36, 0.76)
      break
    case 1: // Festival lantern
      shape('M50 7V21 M42 78V90 M50 75V94 M58 78V90')
      shape('M33 15H67V82H33Z', gold)
      dot(50, 48, 37, coral, 27)
      shape('M40 22 C24 33 24 62 40 74 M60 22 C76 34 76 62 60 74', null, 2.45)
      face(50, 46, 1.03)
      spark(84, 16, 0.68)
      break
    case 2: // A kite over the hills
      shape('M40 65 C33 95 74 71 84 90')
      shape('M43 79 L38 68 L30 80 Z M44 78 L51 88 L57 75 Z', red, 2.7)
      shape('M46 7 L85 34 L41 70 L13 28Z', gold)
      shape('M46 7L85 34L43 31Z', coral)
      shape('M13 28L46 7L43 31Z', teal)
      shape('M43 31L41 70L13 28Z', blue)
      face(56, 42, 0.72)
      spark(78, 64, 0.77)
      break
    case 3: // Umbrella
      shape('M50 10V78 Q48 96 35 84 Q32 81 34 76', null, 4)
      shape('M8 56 C13 1 87 1 92 56 Q81 46 69 57 Q50 47 31 57 Q19 46 8 56Z', coral)
      shape('M31 57 Q32 21 50 16 Q68 21 69 57 Q50 47 31 57Z', gold)
      face(50, 39, 0.78)
      for (const [a, b] of [
        [17, 69],
        [80, 72],
        [67, 83],
      ]) {
        g.save()
        g.translate(a, b)
        shape('M0 -7 C-3 -2 -8 6 0 6 C7 6 4 -2 0 -7Z', blue, 2.4)
        g.restore()
      }
      break
    case 4: // May blossom
      shape('M50 54V91 M49 86 Q23 89 21 67 Q41 65 49 86ZM51 84Q77 87 81 64Q59 63 51 84Z', teal)
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3
        dot(50 + 23 * Math.cos(a), 37 + 21 * Math.sin(a), 14, '#ffa1ac', 12, a)
      }
      dot(50, 37, 19, gold)
      face(50, 35, 0.91)
      break
    case 5: // A dragon boat
      shape(
        'M7 51 Q22 50 15 32 L10 23 L25 26 L32 13 L36 26 L45 22 L40 34 L44 50 Q76 55 91 41 Q81 76 38 75 Q16 74 7 51Z',
        teal,
      )
      dot(27, 37, 5, white)
      dot(26, 37, 1.65, line)
      shape('M9 49L26 46 Q35 45 32 55 L14 61Z', gold)
      shape('M48 71L65 47 M65 69L80 48', null, 4)
      shape('M13 80Q22 72 31 80 Q40 88 49 80 Q58 72 67 80 Q76 88 85 80', null, 3.3)
      spark(68, 26)
      break
    case 6: // Sunny day
      for (let j = 0; j < 10; j++) {
        g.save()
        g.translate(50, 50)
        g.rotate((j * Math.PI) / 5)
        shape('M-7 -31L0 -43L7 -31Z', coral, 2.4)
        g.restore()
      }
      dot(50, 50, 26, gold)
      face(50, 48, 1.3)
      break
    case 7: // Ice cream
      shape('M26 46H74L53 90Q50 94 47 90Z', gold)
      shape('M41 55L60 72 M56 54L38 69 M45 81L65 62', null, 2.4)
      shape('M23 41Q15 14 44 9 Q74 4 77 39C94 51 74 61 66 51 C57 65 44 60 40 53 C25 67 8 53 23 41Z', '#ffa7b7')
      shape('M33 22L37 18 M60 22L65 25 M48 17L51 21', null, 2.5)
      face(49, 36, 1.1)
      spark(83, 19, 0.8)
      break
    case 8: // School bag
      shape('M37 23 C37 5 63 5 63 23', null, 4)
      shape('M15 60 H85V80H15Z', gold)
      shape('M21 81V41Q21 20 45 20H55Q79 20 79 41V81Q79 87 70 87H30Q21 87 21 81Z', blue)
      shape('M28 79V67Q28 59 37 59H64Q72 59 72 67V79Z', white)
      shape('M30 68H70 M59 69V74', null, 2.5)
      face(50, 40, 1.1)
      spark(82, 24, 0.72)
      break
    case 9: // Autumn leaf
      shape(
        'M22 78 Q16 56 6 48 L23 43 L17 25 L38 31 L52 8 L63 30 L84 22 L78 44 L94 49 L64 76 L68 84 L48 79 L32 85 L34 76Z',
        '#ffad57',
      )
      shape('M50 68L48 94 M50 72L69 57 M50 72L31 61', null, 3)
      face(49, 46, 1.1)
      break
    case 10: // Hiking tent
      shape('M33 80 L55 22 L91 76 Z', coral)
      shape('M8 80L41 23L70 80Z', gold)
      shape('M27 80L41 52L54 80Z', white)
      shape('M41 25V8L63 14L41 20Z', teal, 2.6)
      shape('M41 52V79', null, 2.6)
      spark(77, 24)
      spark(17, 41, 0.65)
      break
    case 11: // Evergreen
      shape('M42 70H58V92H42Z', gold)
      shape('M50 11L75 42H64L83 60H70L90 80H10L30 60H17L35 42H25Z', teal)
      shape('M50 5L54 13L64 15L57 22L58 31L50 26L41 31L43 21L36 15L46 13Z', gold, 2.5)
      dot(32, 48, 4, red, 4, 0, 2)
      dot(65, 42, 4, gold, 4, 0, 2)
      dot(69, 70, 4, red, 4, 0, 2)
      dot(30, 70, 4, white, 4, 0, 2)
      face(50, 56, 0.96)
      break
  }
  g.restore()
}
export function monthIcon(n) {
  if (!icons[n]) {
    const c = pad(136)
    monthBadge(brush(c), n, 0, 0, 136)
    icons[n] = c.toDataURL()
    c.width = c.height = 1
  }
  return icons[n]
}
