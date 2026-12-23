// Parameters are expressed in mathematical coordinates, never screen pixels.
// The proof, the three illustrations and the document exports share this model.
const field = (id, name, init, min, max, step, unit = '') => ({ id, name, init, min, max, step, unit })
export const families = {
  circle: {
    name: '圓與直線',
    section: '幾何',
    icon: 'CircleDashed',
    drag: '上下拖直線，拉圓邊改半徑。',
    task: '交點、切線及弦長',
    fields: [
      field('r', '半徑', 5, 1, 10, 0.1, 'cm'),
      field('d', '法向偏移', 3, -12, 12, 0.1, 'cm'),
      field('angle', '直線傾角', 12, -80, 80, 1, '°'),
    ],
    quick: [
      ['過圓心', () => ({ d: 0 })],
      ['相切', (p) => ({ d: (p.d < 0 ? -1 : 1) * p.r })],
      ['移出圓外', (p) => ({ d: (p.d < 0 ? -1 : 1) * (p.r + 1) })],
    ],
    hint: '偏移正數向上，負數向下。傾角由水平線逆時針量度。',
  },
  graph: {
    name: '兩條直線',
    section: '坐標',
    icon: 'ChartNoAxesCombined',
    drag: '拖動實線或虛線的兩個控制點。',
    task: '聯立方程、平行及重合',
    fields: [
      field('m', '實線斜率', 1, -4, 4, 0.25),
      field('b', '實線截距', -1, -5, 5, 0.5),
      field('k', '虛線斜率', -0.5, -4, 4, 0.25),
      field('c', '虛線截距', 2, -5, 5, 0.5),
    ],
    quick: [
      ['平行', (p) => ({ k: p.m, c: p.b > 0 ? p.b - 2 : p.b + 2 })],
      ['重合', (p) => ({ k: p.m, c: p.b })],
      [
        '垂直',
        (p) =>
          Math.abs(p.m) === 1 || [0.25, 0.5, 2, 4].includes(Math.abs(p.m))
            ? { k: -1 / p.m }
            : { m: 1, k: -1 },
      ],
    ],
    hint: '近端控制點改截距，遠端改斜率。格距會隨交點調整。垂直例子會按可用斜率配對。',
  },
  triangle: {
    name: '三角形的高',
    section: '幾何',
    icon: 'TriangleRight',
    drag: '拖 A 改頂點，拖 C 改底邊。',
    task: '垂足、延長線及面積',
    fields: [
      field('b', '底邊 BC', 8, 2, 14, 0.1),
      field('x', '頂點 x', 3, -5, 18, 0.1),
      field('h', '頂點 y', 6, 0.5, 12, 0.1),
    ],
    quick: [
      ['垂足在外', (p) => ({ x: p.b + 2 })],
      ['直角', () => ({ x: 0 })],
      ['等腰', (p) => ({ x: p.b / 2 })],
    ],
    hint: 'B 為原點，BC 沿 x 軸。底邊改變時，A 的位置維持不變。',
  },
  ray: {
    name: '光線折射',
    section: '光學',
    icon: 'Spline',
    drag: '拖動入射光線的起點，改變入射角。',
    task: '折射角、臨界角及全內反射',
    fields: [
      field('n1', '上方 n₁', 1.5, 1, 2.5, 0.01),
      field('n2', '下方 n₂', 1, 1, 2.5, 0.01),
      field('i', '入射角', 34, 0, 89, 0.1, '°'),
    ],
    quick: [
      ['空氣入玻璃', () => ({ n1: 1, n2: 1.5, i: 40 })],
      [
        '臨界角',
        (p) => (p.n1 > p.n2 ? { i: critical(p) } : { n1: 1.5, n2: 1, i: critical({ n1: 1.5, n2: 1 }) }),
      ],
      ['全內反射', () => ({ n1: 1.5, n2: 1, i: 56 })],
    ],
    hint: '角度由法線量起。臨界角例子會保留原有高至低折射率，否則用 1.5 至 1。只繪所求光路。',
  },
  force: {
    name: '兩力合成',
    section: '力學',
    icon: 'MoveUpRight',
    drag: '拖兩支箭嘴改力度、夾角。',
    task: '平行四邊形法、合力及方向',
    fields: [
      field('a', '水平力 F₁', 5, 0.5, 12, 0.1, 'N'),
      field('b', '斜力 F₂', 4, 0.5, 12, 0.1, 'N'),
      field('θ', '夾角', 72, 0, 180, 1, '°'),
    ],
    quick: [
      ['互相垂直', () => ({ θ: 90 })],
      ['同向', () => ({ θ: 0 })],
      ['平衡', (p) => ({ b: p.a, θ: 180 })],
    ],
    hint: '以水平向右為 0°，第二道力由第一道力逆時針量度。',
  },
}
export const rad = (x) => (x * Math.PI) / 180,
  deg = (x) => (x * 180) / Math.PI
export const trim = (n, d = 3) => Number(n.toFixed(d))
export const fmt = (n, d = 2) => String(trim(n, d)).replace('-', '−')
const eq = (m, b) =>
  m === 0
    ? fmt(b)
    : (m === 1 ? '' : m === -1 ? '−' : fmt(m)) +
      'x' +
      (b === 0 ? '' : (b > 0 ? ' + ' : ' − ') + fmt(Math.abs(b)))
export function initial(kind = 'circle') {
  const p = Object.fromEntries(families[kind].fields.map((f) => [f.id, f.init]))
  return { kind, p }
}
export function validFigure(f) {
  if (!f || typeof f.kind !== 'string' || !Object.hasOwn(families, f.kind) || typeof f.p !== 'object' || !f.p)
    return false
  const fields = families[f.kind].fields
  return (
    fields.every((x) => {
      const val = f.p[x.id]
      if (!Number.isFinite(val) || val < x.min || val > x.max) return false
      return trim(val, 2) === val || (x.id === 'i' && Math.abs(val - critical(f.p)) < 1e-9)
    }) && Object.keys(f.p).length === fields.length
  )
}
export function validBook(b) {
  return (
    !!b &&
    Number.isInteger(b.at) &&
    b.at >= 0 &&
    Array.isArray(b.figures) &&
    b.at < b.figures.length &&
    b.figures.length <= 32 &&
    b.figures.every(validFigure) &&
    Number.isInteger(b.width) &&
    b.width >= 65 &&
    b.width <= 170 &&
    typeof b.mono === 'boolean' &&
    typeof b.grid === 'boolean' &&
    typeof b.labels === 'boolean'
  )
}
export function critical(p) {
  return p.n1 > p.n2 ? deg(Math.asin(p.n2 / p.n1)) : null
}
const near = (a, b = 0) => Math.abs(a - b) < 1e-9
const tuple = (x, y) => '(' + fmt(x, 3) + ', ' + fmt(y, 3) + ')'
export function solve({ kind, p }) {
  if (kind === 'circle') {
    const r = p.r,
      d = Math.abs(p.d),
      count = d > r ? 0 : d === r ? 1 : 2
    const half = Math.sqrt(Math.max(0, r * r - d * d))
    const result =
      count === 2 ? '兩個交點，弦長 ' + fmt(2 * half, 3) + ' cm' : count === 1 ? '一個切點' : '沒有交點'
    return {
      count,
      r,
      d,
      half,
      result,
      ask:
        '圓心為 O，半徑為 ' +
        fmt(r) +
        ' cm。O 至直線 ℓ 的距離為 ' +
        fmt(d) +
        ' cm。求交點數目。如有兩個交點，求弦長。',
      steps: [
        d ? '由 O 向 ℓ 作垂線，垂距為 ' + fmt(d) + ' cm。' : '直線 ℓ 通過圓心 O，垂距為 0。',
        '比較垂距與半徑，' + fmt(d) + (count === 2 ? ' < ' : count === 1 ? ' = ' : ' > ') + fmt(r) + '。',
        count === 0
          ? '圓上各點至 O 的距離均小於垂距，直線在圓外。'
          : count === 1
            ? 'OT 為半徑且垂直於 ℓ，故 ℓ 是切線。'
            : d
              ? '垂線平分弦，AB = 2√(' +
                fmt(r) +
                '² − ' +
                fmt(d) +
                '²) ' +
                (near(trim(2 * half, 3), 2 * half) ? '= ' : '≈ ') +
                fmt(2 * half, 3) +
                ' cm。'
              : 'AB 是直徑，長度是半徑的兩倍。',
      ],
    }
  }
  if (kind === 'graph') {
    const { m, b, k, c } = p,
      dm = trim(m - k),
      db = trim(c - b),
      same = dm === 0 && db === 0
    const x = dm ? db / dm : null,
      y = dm ? m * x + b : null
    const line1 = 'y = ' + eq(m, b),
      line2 = 'y = ' + eq(k, c)
    const result = dm ? '交點 ' + tuple(x, y) : same ? '重合，無限多組解' : '平行，沒有交點'
    return {
      x,
      y,
      dm,
      db,
      same,
      line1,
      line2,
      result,
      ask: '在同一坐標平面上，判斷直線 ' + line1 + ' 與 ' + line2 + ' 的交點數目。如只有一個交點，求其坐標。',
      steps: [
        '令兩式的 y 值相等，' + eq(m, b) + ' = ' + eq(k, c) + '。',
        '整理後得 ' + fmt(dm) + 'x = ' + fmt(db) + '。',
        dm
          ? '求得 x ' +
            (near(trim(x, 3), x) ? '= ' : '≈ ') +
            fmt(x, 3) +
            '。代入第一式，y ' +
            (near(trim(y, 3), y) ? '= ' : '≈ ') +
            fmt(y, 3) +
            '。'
          : same
            ? '兩式完全相同，直線上的每一點都是解。'
            : '左方是 0，右方不是 0，沒有解。',
      ],
    }
  }
  if (kind === 'triangle') {
    const { b, x, h } = p,
      out = x < 0 || x > b,
      area = (b * h) / 2
    const foot = x === 0 ? 'B' : x === b ? 'C' : 'H',
      pos = out ? '底邊延長線上' : foot === 'H' ? '底邊內' : '頂點 ' + foot
    return {
      out,
      area,
      foot,
      result: '面積 ' + fmt(area, 5) + ' 平方單位',
      ask:
        '已知 A' +
        tuple(x, h) +
        '、B(0, 0) 及 C' +
        tuple(b, 0) +
        '。以 BC 為底，求垂足的坐標及 △ABC 的面積。',
      steps: [
        'BC 在 x 軸上，' + (out ? '先延長 BC，再' : '') + '由 A 作垂線至 x 軸。',
        '垂足為 ' + foot + tuple(x, 0) + '，在' + pos + '。高為 ' + fmt(h) + '。',
        '面積 = ½ × ' + fmt(b) + ' × ' + fmt(h) + ' = ' + fmt(area, 5) + ' 平方單位。',
      ],
    }
  }
  if (kind === 'ray') {
    const { n1, n2, i } = p
    const s = (n1 * Math.sin(rad(i))) / n2
    const edge = near(s, 1),
      tir = s > 1 && !edge,
      t = tir ? null : edge ? 90 : deg(Math.asin(s))
    const crit = critical(p)
    const compare =
      crit === null
        ? '光線由較低或相同折射率一方入射。'
        : '臨界角 c = sin⁻¹(' + fmt(n2) + ' / ' + fmt(n1) + ') ≈ ' + fmt(crit, 3) + '°。'
    return {
      s,
      t,
      edge,
      tir,
      crit,
      result: tir
        ? '全內反射，反射角 ' + fmt(i) + '°'
        : edge
          ? '沿界面折射，折射角 90°'
          : '折射角 ' + fmt(t, 3) + '°',
      ask:
        '光線由折射率 ' +
        fmt(n1) +
        ' 的介質射往折射率 ' +
        fmt(n2) +
        ' 的介質。' +
        (edge ? '入射角恰等於臨界角。' : '入射角為 ' + fmt(i) + '°。') +
        '畫出折射光線及求折射角。如出現全內反射，改畫反射光線。',
      steps: [
        '在入射點 O 作法線，角度由法線量起。' + compare,
        '由 n₁ sin i = n₂ sin r，算出 n₁ sin i / n₂ ≈ ' +
          fmt(s, Math.abs(s - 1) < 0.00001 && !edge ? 9 : 5) +
          '。',
        tir
          ? '此值大於 1，無折射角的實數解。反射角等於入射角。'
          : edge
            ? '正弦值為 1，折射光沿兩種介質的界面傳播。'
            : '取反正弦，r ≈ ' + fmt(t, 3) + '°。',
      ],
    }
  }
  if (kind === 'force') {
    const { a, b, θ } = p
    const dx = b * Math.cos(rad(θ)),
      dy = b * Math.sin(rad(θ)),
      x = a + dx,
      y = dy
    const mag = Math.hypot(x, y),
      direction = near(mag) ? null : deg(Math.atan2(y, x))
    return {
      dx,
      dy,
      x,
      y,
      mag,
      direction,
      result: direction === null ? '合力為零，沒有方向' : fmt(mag, 3) + ' N，方向 ' + fmt(direction, 2) + '°',
      ask:
        '兩力 F₁、F₂ 同時作用於 O，大小分別為 ' +
        fmt(a) +
        ' N 及 ' +
        fmt(b) +
        ' N，夾角 ' +
        fmt(θ) +
        '°。求合力及由 F₁ 逆時針量度的方向角。',
      steps: [
        θ === 0 || θ === 180
          ? '兩力共線，沿水平方向直接相加。'
          : '把兩力各自平移到另一力的箭頭，補成平行四邊形。',
        '水平分量 = ' +
          fmt(a) +
          ' + ' +
          fmt(b) +
          ' cos ' +
          fmt(θ) +
          '° ≈ ' +
          fmt(x, 3) +
          ' N，垂直分量 ≈ ' +
          fmt(y, 3) +
          ' N。',
        direction === null
          ? '兩分量都是 0，兩力平衡。'
          : '取合力兩分量的平方和再開方，得 ' + fmt(mag, 3) + ' N。方向角約為 ' + fmt(direction, 2) + '°。',
      ],
    }
  }
  throw Error('Unknown family')
}
