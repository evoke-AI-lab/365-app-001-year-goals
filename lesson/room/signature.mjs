// Use the portal's actual vector artwork at every size, including print and offline.
import art from './logo.svg' with { type: 'text' }

let paths
function outline() {
  const root = new DOMParser().parseFromString(art,'image/svg+xml')
  return Array.from(root.querySelectorAll('path'), (node) => {
    const {a,b,c,d,e,f} = node.transform.baseVal.consolidate().matrix
    return {
      matrix: [a,b,c,d,e,f],
      shape: new Path2D(node.getAttribute('d')),
      fill: node.getAttribute('fill'),
      stroke: node.getAttribute('stroke'),
      weight: Number(node.getAttribute('stroke-width')),
    }
  })
}
export function drawStarling(context, x, y, width, mono = false) {
  paths ??= outline()
  context.save()
  context.translate(x, y)
  context.scale(width / 440, width / 440)
  context.lineCap = context.lineJoin = 'round'
  for (const { matrix, shape, fill, stroke, weight } of paths) {
    context.save()
    context.transform(...matrix)
    if (fill !== 'none') {
      context.fillStyle = mono ? '#17202b' : fill
      context.fill(shape, 'evenodd')
    }
    if (stroke) {
      context.lineWidth = weight
      context.strokeStyle = mono ? '#17202b' : stroke
      context.stroke(shape)
    }
    context.restore()
  }
  context.restore()
}
