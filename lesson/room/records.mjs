import { text } from './model.mjs'
export function download(name, data, type) {
  const href = URL.createObjectURL(new Blob([data], { type })),
    link = document.createElement('a')
  link.href = href
  link.download = name
  link.hidden = true
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(href), 45000)
}
export function pageHTML({ a, lang, t, icon, brand, index = 0, answers = null, qr = '', link = '' }) {
  const title = t[answers ? 'card' : 'challenge'] + ' · ' + a.title[lang]
  const paragraphs = [a.ask, a.doIt, a.explain]
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DD365 ${a.id} · ${text(title)}</title><style>
 @page{size:A4;margin:15mm}*{box-sizing:border-box}body{margin:0 auto;max-width:760px;padding:30px;color:#132940;font:15px/1.55 system-ui,"PingFang HK",sans-serif;background:white;overflow-wrap:anywhere}header,footer,.name{display:flex;align-items:center;justify-content:space-between;gap:14px}header{border-bottom:1px solid #aac4d7;padding-bottom:18px}header b{color:${a.accent}}.name{justify-content:flex-start;margin:28px 0 18px}h1{font-size:26px;line-height:1.2;margin:3px 0}span{font-variant-numeric:tabular-nums;letter-spacing:.04em;font-size:14px;color:#365974}main{margin-bottom:18px}article{break-inside:avoid;border-top:1px solid #90a5ba;padding:18px 0 13px;display:flex;gap:18px;align-items:flex-start}article>b{min-width:32px;color:${a.accent};font-size:23px;line-height:1.2}article>div{flex:1;min-width:0}strong{font-size:18px;text-wrap:pretty}p{margin:6px 0 12px;white-space:pre-wrap}i{display:block;height:27px;border-bottom:1px dotted #8096ac}footer{align-items:start;font-size:13px;border-top:2px solid #14263d;padding-top:12px}footer svg{width:112px;height:112px;flex:none}a{color:${a.accent}}@media print{body{padding:0;max-width:none;font-size:11pt}strong{font-size:13pt}footer svg{width:27mm;height:27mm}}@media(max-width:500px){body{padding:19px}article{gap:8px}footer{flex-wrap:wrap}}</style></head><body>
 <header><img width="111" alt="DD365" src="${brand}"><b>${text(t[answers ? 'card' : 'challenge'])}</b></header>
 <div class="name"><img width="63" alt="" src="${icon}"><div><span>${a.id}　/　${text(a.subject[lang])}</span><h1>${text(a.title[lang])}</h1></div></div>
 <main>${paragraphs.map((p, i) => `<article><b>0${i + 1}</b><div><span>${text(t['step' + i])}${!answers && index === i ? '　•　' + text(t.choose) : ''}</span><br><strong>${text(p[lang])}</strong>${answers ? `<p>${text(answers[i] || t.blank)}</p>` : '<i></i><i></i><i></i>'}</div></article>`).join('')}</main>
 <footer><div><b>${text(t.expected)}　</b>${text(a.expect[lang])}<p>${text(t.safe)}</p>${link ? ' <a rel="noreferrer" href="' + text(link) + '">' + text(t.openTask) + '</a>' : ''}</div>${qr}</footer>
 </body></html>`
}
export function printHTML(html) {
  const page = window.open('about:blank', '_blank')
  if (!page) return false
  page.opener = null
  page.document.open()
  page.document.write(html)
  page.document.close()
  Promise.all([...page.document.images].map((i) => i.decode().catch(() => {}))).then(() => {
    if (!page.closed) {
      page.focus()
      page.print()
    }
  })
  return true
}
