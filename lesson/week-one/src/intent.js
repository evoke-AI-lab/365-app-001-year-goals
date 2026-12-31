import { goalCardTexts } from './goal-words.js'
import { calendar, parseCalendar } from './stamp-year.js'
// One physical canvas. Placement uses the 1080-wide printed card as its coordinate system.
export const papers = [
  ['維港夜空', '#142e57', '#ba4a26', '#fffaf0'],
  ['電車漫遊', '#124438', '#b34130', '#fff8e7'],
  ['迎風山徑', '#114356', '#007264', '#f3fbf3'],
  ['窗邊書桌', '#582d40', '#a03547', '#fff4ec'],
  ['空白畫紙', '#132c47', '#ac3820', '#fffdf8'],
  ['熊貓書房', '#124535', '#8d480a', '#fffbe9'],
  ['星際火箭', '#29275d', '#a23a18', '#f3f4ff'],
  ['鯨魚漫遊', '#0a3f59', '#046665', '#effcfb'],
  ['新春醒獅', '#541c2e', '#ae291d', '#fff3dc'],
  ['晨光跑道', '#193c56', '#ae3723', '#fff7ec'],
  ['森林樂手', '#392452', '#8e3860', '#faf2ff'],
]
export const paperStyles = goalCardTexts['zh-HK'].styles
export const layouts = goalCardTexts['zh-HK'].layouts
// Paper, text and accent are picked as a set so any picture can be combined with a legible body.
export const paperTints = [
  null,
  ['#fff5cc', '#3b3622', '#8b3f13'],
  ['#e8f5ff', '#10375b', '#225e88'],
  ['#e5f9ec', '#104637', '#086556'],
  ['#ffe9e4', '#5f2530', '#9b3341'],
  ['#f1ebff', '#302456', '#7f387c'],
]
export const ratios = [
  ['貼文', '4:5', 1350],
  ['限時動態', '9:16', 1920],
  ['正方形', '1:1', 1080],
]
export const collections = ['香港', '動物', '興趣', '打氣', '手帳']
export const names = [
  '叮叮 天星小輪 雞蛋仔 紅白藍袋 飛星 紙飛機 相機 橘貓 波鞋 心心 小苗 書本 獎盃 電腦 火箭 彩虹',
  '熊貓 小熊貓 白兔 哥基 鯨魚 八爪魚 金魚 海龜 水獺 企鵝 小雞 貓頭鷹 恐龍 獨角獸 小龍 水豚',
  '足球 籃球 羽毛球 滑板 音符 小結他 耳筒 畫板 望遠鏡 機械人 燈泡 星球 書包 鉛筆 故事書 紅剔',
  '加油！ 再試試 支持你 慢慢來 真棒！ 一起來 做到了 繼續！ 小勇士 小能手 好奇心 盡力了 2027 365 GO! YES!',
  '格仔膠紙 點點膠紙 彩虹膠紙 星星膠紙 大心心 閃閃星 花花 太陽 藍箭嘴 紅圈圈 雙底線 小皇冠 想法泡泡 對話框 笑面印 旗仔',
].flatMap((row) => row.split(' '))
export const colors = ['#152d51', '#fffdf5', '#ea4363', '#fb9233', '#ffcc3a', '#0a987c', '#2075d9', '#8b5ac6']
export const presets = [
  {
    label: 'Brian Ko',
    caption: 'Open Starling 365',
    goal: '為教育界開發\n365 個開源 Web App',
    step: '元旦公開第一個 Web App，邀請老師試用。',
    name: 'Brian Ko',
    year: '2027',
    tag: 'Open Starling 365',
    theme: 0,
    when: '如果到星期五仍未完成第一版',
    then: '我會邀請一位老師先試用最重要的功能。',
    layers: [
      [13, 905, 0.445, 203, 9],
      [4, 876, 0.844, 135, -10],
    ],
  },
  {
    label: '學生',
    caption: '畫一本香港圖鑑',
    goal: '畫出我眼中的香港\n12 幅插畫',
    step: '放學乘車時，畫下窗外第一輛電車。',
    name: '小晴',
    year: '2027',
    tag: '我的城市手帳',
    theme: 1,
    when: '如果在車上來不及畫完',
    then: '我會記下三種顏色，回家再畫。',
    layers: [
      [39, 897, 0.441, 192, 13],
      [7, 870, 0.85, 146, -9],
      [64, 186, 0.393, 188, -12],
    ],
  },
  {
    label: '家長',
    caption: '每月一條山徑',
    goal: '和孩子走遍\n12 條香港山徑',
    step: '星期日一起選一條短路線，準備水和小食。',
    name: '澄爸',
    year: '2027',
    tag: '我們的親子約定',
    theme: 2,
    when: '如果下雨，無法遠足',
    then: '我們會一起看地圖，圈出下次想去的地方。',
    layers: [
      [8, 900, 0.443, 189, 12],
      [44, 857, 0.863, 132, 3],
      [54, 144, 0.365, 156, -11],
    ],
  },
  {
    label: '老師',
    caption: '一本班級故事集',
    goal: '和全班合寫一本\n有 30 種聲音的故事書',
    step: '星期一讀出故事開首，請第一位同學接龍。',
    name: '何老師',
    year: '2027',
    tag: '給我們這一班',
    theme: 3,
    when: '如果有同學不想即場發言',
    then: '我會請這位同學先畫一格，再和朋友一起說。',
    layers: [
      [46, 887, 0.441, 206, 9],
      [26, 875, 0.842, 135, -5],
      [66, 142, 0.386, 162, -8],
    ],
  },
  {
    label: '自己寫',
    caption: '從白紙開始',
    goal: '',
    step: '',
    name: '',
    year: '2027',
    tag: '給未來的我',
    theme: 4,
    when: '',
    then: '',
    layers: [],
  },
]
export const codes = presets.map((_, i) => 'G0' + (i + 1))
export const limits = {
  goal: 42,
  step: 54,
  name: 18,
  year: 8,
  tag: 18,
  when: 72,
  then: 72,
  review: 160,
  support: 80,
  next: 100,
}
export const dayISO = (d = new Date()) =>
  [d.getFullYear(), ('0' + (d.getMonth() + 1)).slice(-2), ('0' + d.getDate()).slice(-2)].join('-')
export function scene(i = 0) {
  const { goal, step, name, year, tag, theme, layers, when, then } = presets[i]
  return {
    code: codes[i],
    goal,
    step,
    name,
    year,
    tag,
    theme,
    layout: 0,
    paperStyle: 0,
    paperTint: 0,
    coverImage: null,
    reviewDate: '',
    stamps: calendar(),
    ratio: 0,
    layers: [
      { id: 1, kind: 'title', locked: true, show: true },
      ...layers.map(([item, x, y, w, r], j) => ({
        id: j + 2,
        kind: 'sticker',
        item,
        x,
        y,
        w,
        r,
        locked: false,
        show: true,
      })),
    ],
    week: {
      when,
      then,
      start: '',
      days: [0, 0, 0, 0, 0, 0, 0],
      review: '',
      next: '',
      support: '',
      photo: '',
      audio: '',
    },
  }
}
export const safety = (q) => {
  if (!q) throw Error('作品檔內容不合格式。')
}
export const clean = (v, n) => {
  safety(typeof v === 'string' && v.length <= n)
  return v
}
export const num = (v, a, b, integer = false) => {
  safety(Number.isFinite(v) && v >= a && v <= b && (!integer || Number.isInteger(v)))
  return v
}
export const shade = (v) => {
  safety(typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v))
  return v
}
export function dayOK(s) {
  return (
    s === '' ||
    (typeof s === 'string' &&
      /^\d{4}-\d\d-\d\d$/.test(s) &&
      s >= '1900-01-01' &&
      s <= '9998-12-31' &&
      dayISO(new Date(s + 'T12:00:00')) === s)
  )
}
export const maxLayers = 60,
  maxStrokes = 600,
  maxDots = 75000
export const counts = (s) =>
  s.layers.reduce(
    ({ lines, dots, pics }, l) => ({
      lines: lines + (l.strokes?.length || 0),
      dots: dots + (l.strokes || []).reduce((n, s) => n + s.points.length, 0),
      pics: pics + (l.kind === 'photo'),
    }),
    { lines: 0, dots: 0, pics: 0 },
  )
export function parseScene(s, media) {
  safety(
    s && codes.includes(s.code) && Array.isArray(s.layers) && s.layers.length > 0 && s.layers.length <= maxLayers,
  )
  const out = scene(codes.indexOf(s.code)),
    t = s.week
  for (const [k, l] of Object.entries(limits)) {
    const privateKey = k in out.week
    ;(privateKey ? out.week : out)[k] = clean((privateKey ? t : s)[k], l)
  }
  // Older work files used the previous project label. Recognise only the original
  // untouched sample wording. A student's own goal, name and tag are their work.
  const first = presets[0]
  if (out.code === codes[0] && out.goal === first.goal && out.step === first.step &&
      out.name === first.name && out.tag === 'DD365 計劃') out.tag = first.tag
  out.theme = num(s.theme, 0, papers.length - 1, true)
  out.stamps = parseCalendar(s.stamps)
  // Public card date is optional. Never infer it from private journal entries.
  if(s.reviewDate!==undefined){
    safety(dayOK(s.reviewDate))
    out.reviewDate=s.reviewDate
  }
  // Old v3 files pre-date paper customisation. Only a missing field gets a default.
  if (s.layout !== undefined) out.layout = num(s.layout, 0, layouts.length - 1, true)
  if (s.paperStyle !== undefined) out.paperStyle = num(s.paperStyle, 0, paperStyles.length - 1, true)
  if (s.paperTint !== undefined) out.paperTint = num(s.paperTint, 0, paperTints.length - 1, true)
  if (s.coverImage !== undefined && s.coverImage !== null) {
    const { photo, fit, x, y, zoom } = s.coverImage
    safety(typeof photo === 'string' && photo.length > 0 && (fit === 'fill' || fit === 'fit'))
    out.coverImage = { photo: media(photo, 'photo'), fit, x: num(x, 0, 1), y: num(y, 0, 1), zoom: num(zoom, 1, 3) }
  }
  out.ratio = num(s.ratio, 0, ratios.length - 1, true)
  const ids = new Set()
  out.layers = s.layers.map((o) => {
    const { kind } = o,
      id = num(o.id, 1, 100000000, true)
    safety(
      !ids.has(id) &&
        ['title', 'sticker', 'ink', 'label', 'photo'].includes(kind) &&
        typeof o.show === 'boolean' &&
        typeof o.locked === 'boolean',
    )
    ids.add(id)
    const l = { id, kind, locked: o.locked, show: o.show }
    if (kind === 'title') {
      safety(id === 1 && l.locked)
      return l
    }
    Object.assign(l, { x: num(o.x, 0, 1080), y: num(o.y, 0, 1), r: num(o.r, -180, 180), w: num(o.w, 32, 3200) })
    if (kind === 'sticker') l.item = num(o.item, 0, names.length - 1, true)
    if (kind === 'label') {
      l.label = clean(o.label, 18)
      l.color = shade(o.color)
    }
    if (kind === 'photo') l.photo = media(o.photo, 'photo')
    if (kind === 'ink') {
      safety(Array.isArray(o.strokes) && o.strokes.length <= maxStrokes)
      l.strokes = o.strokes.map((p) => {
        safety(
          ['pen', 'marker', 'rainbow', 'eraser'].includes(p.tool) &&
            Array.isArray(p.points) &&
            p.points.length > 0 &&
            p.points.length <= maxDots,
        )
        return {
          tool: p.tool,
          color: shade(p.color),
          size: num(p.size, 1, 180),
          points: p.points.map((a) => [num(a[0], -150000, 150000), num(a[1], -150000, 150000)]),
        }
      })
    }
    return l
  })
  const c = counts(out)
  safety(
    c.lines <= maxStrokes &&
      c.dots <= maxDots &&
      c.pics <= 10 &&
      out.layers.filter((l) => l.kind === 'title').length === 1,
  )
  safety(dayOK(t.start) && Array.isArray(t.days) && t.days.length === 7)
  Object.assign(out.week, {
    start: t.start,
    days: t.days.map((d) => num(d, 0, 3, true)),
    photo: t.photo ? media(t.photo, 'photo') : '',
    audio: t.audio ? media(t.audio, 'audio') : '',
  })
  return out
}
