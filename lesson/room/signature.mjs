// Keep the printed emblem sharp at every export size. No network or image decoding.
const folds = [
  ['#2963d6', 'M25 10 57 14 66 32 47 42Z'],
  ['#174f7f', 'M25 10 53 24 66 32 49 44Z'],
  ['#174f7f', 'M1 45 54 55 32 68 20 65Z'],
  ['#102f50', 'M10 90 43 54 62 60 41 76Z'],
  ['#102f50', 'M39 60 66 30Q76 19 88 32L92 37 83 40 72 57Q66 66 54 69L25 76ZM81 33a3 3 0 1 0-6 0a3 3 0 1 0 6 0Z'],
  ['#067c85', 'M4 5 44 18 64 34 41 59 25 44Z'],
  ['#18b7a2', 'M4 5 44 18 64 34 41 32Z'],
  ['#0c9094', 'M4 5 41 32 41 59 25 44Z'],
  ['#154e72', 'M4 5 25 44 41 59 30 37Z'],
  ['#174f7f', 'M41 59 66 30 54 54 10 90Z'],
  ['#ffb21c', 'M86 31 100 35 84 41Z'],
]
let paper
export function drawStarling(context, x, y, width) {
  if (!paper) paper = folds.map(([colour, d]) => [colour, new Path2D(d)])
  context.save()
  context.translate(x, y)
  context.scale(width / 100, width / 100)
  for (const [colour, shape] of paper) {
    context.fillStyle = colour
    context.fill(shape, 'evenodd')
  }
  context.restore()
}
