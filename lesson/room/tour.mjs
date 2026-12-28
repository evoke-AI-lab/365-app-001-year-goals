import { glyph } from './glyphs.mjs'
import { tourKeys } from './boundary.mjs'
import { dd365Tutorial } from '../../lib/i18n.ts'
import { chooseTrack } from './tour-steps.mjs'
import tourCSS from './tour.css' with { type: 'text' }

// A guide points to live controls. Only the visitor can edit the activity,
// invoke a file action or switch views. No values or answers are read or kept.
export function createTour({ root, rail, box, language, nav, presenting }) {
  const style = document.createElement('style')
  style.textContent = tourCSS
  const layer = document.createElement('div')
  layer.className = 'walk'
  layer.hidden = true
  layer.innerHTML = `<div class="walk-outline" aria-hidden="true"></div>
    <section class="walk-card" role="dialog" aria-modal="false" aria-labelledby="walk-name walk-label" aria-describedby="walk-body" tabindex="-1">
      <div class="walk-head">
        <strong id="walk-name">${glyph('tour',18)}<span></span></strong>
        <span class="walk-count"></span>
        <button type="button" data-walk="fold">${glyph('down',18)}</button>
        <button type="button" data-walk="exit">${glyph('x',18)}</button>
      </div>
      <div class="walk-content">
        <div class="walk-progress" aria-hidden="true"></div>
        <div class="walk-words" aria-live="polite" aria-atomic="true">
          <h2 id="walk-label"></h2><p id="walk-body"></p>
        </div>
        <div class="walk-actions">
          <button type="button" data-walk="locate">${glyph('locate',17)}<span></span></button>
          <button type="button" data-walk="prev">${glyph('back',16)}<span></span></button>
          <button type="button" data-walk="next"><span></span>${glyph('right',16)}</button>
        </div>
      </div>
    </section>`
  root.append(style,layer)
  const find = s => layer.querySelector(s)
  const card = find('.walk-card'), ring = find('.walk-outline')
  const action = name => find('[data-walk="'+name+'"]')
  const trigger = () => rail.querySelector('[data-kit="tour"]')
  const text = () => dd365Tutorial[language()]
  const view = window.visualViewport
  const viewport = () => {
    const x=view?.offsetLeft || 0, y=view?.offsetTop || 0
    const width=Math.min(view?.width || innerWidth,document.documentElement.clientWidth || innerWidth)
    const height=Math.min(view?.height || innerHeight,innerHeight)
    return {x,y,width,height,right:x+width,bottom:y+height}
  }
  const clamp = (v,lo,hi) => Math.max(lo,Math.min(v,hi))
  const visible = el => {
    if (!el || !el.isConnected || el.closest('[hidden], [inert], [aria-hidden="true"], dialog:not([open])')) return false
    const {width,height}=el.getBoundingClientRect()
    return width>1 && height>1 && getComputedStyle(el).visibility==='visible'
  }
  // Map a tutor step to the current toolbar tab even when the original
  // subject header is hidden or the activity has replaced it.
  function lookup(key) {
    if(key.startsWith('if:')) {
      const [condition,selector]=key.slice(3).split('|')
      return document.querySelector(condition) ? lookup(selector) : null
    }
    if (key.startsWith('@')) {
      const index=nav().findIndex(item=>item.route===key.slice(1))
      if(index<0) return null
      key='$subject.'+index
    }
    if(key.startsWith('$')) {
      const el=rail.querySelector('[data-kit="'+key.slice(1)+'"]')
      return visible(el) ? el : null
    }
    return Array.from(document.querySelectorAll(key)).find(visible) || null
  }
  function bounds(el, v) {
    const box=el.getBoundingClientRect()
    let l=Math.max(v.x,box.left),r=Math.min(v.right,box.right)
    let t=Math.max(v.y,box.top),b=Math.min(v.bottom,box.bottom)
    for(let p=el.parentElement;p && p!==document.body;p=p.parentElement) {
      const css=getComputedStyle(p)
      if(css.overflowX==='visible' && css.overflowY==='visible') continue
      const rect=p.getBoundingClientRect()
      if(css.overflowX!=='visible') { l=Math.max(l,rect.left); r=Math.min(r,rect.right) }
      if(css.overflowY!=='visible') { t=Math.max(t,rect.top); b=Math.min(b,rect.bottom) }
    }
    if(el.getRootNode()!==rail && visible(rail.host)) {
      const bar=rail.host.getBoundingClientRect()
      if(bar.top<=v.y+80 && bar.bottom<v.y+v.height/2 && box.top>=bar.top) t=Math.max(t,bar.bottom)
    }
    if(r-l<3 || b-t<3)return null
    return {l,r,t,b,cx:(l+r)/2,cy:(t+b)/2}
  }
  const paused = () => box.open || !!document.querySelector('dialog[open]') || presenting()
  let active=false, track=null, index=0, target=null, shown='', folded=false
  let raf=0, reveal=false, takeFocus=false, stopped=null, observer=null, sizeObserver=null
  const reached=new Set()
  let gesture=null
  function clearGesture(){
    gesture=null
    layer.classList.remove('walk-hands')
  }
  function touch(e){
    if(layer.hidden || e.composedPath().includes(card) || e.button!==0)return
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY}
  }
  function drag(e){
    if(gesture?.id!==e.pointerId || layer.classList.contains('walk-hands'))return
    if(Math.hypot(gesture.x-e.clientX,gesture.y-e.clientY)>5)layer.classList.add('walk-hands')
  }
  function layout(v, rect) {
    const pad=10, gap=18
    card.style.maxWidth=Math.max(1,v.width-2*pad)+'px'
    card.style.maxHeight=Math.max(1,v.height-2*pad)+'px'
    const width=card.offsetWidth,height=card.offsetHeight
    const left=x=>clamp(x,v.x+pad,v.right-width-pad)
    const top=y=>clamp(y,v.y+pad,v.bottom-height-pad)
    let x=left(v.x+(v.width-width)/2),y=top(v.bottom-height-pad),side='none'
    ring.hidden=!rect
    if(rect) {
      const {l,t,r,b,cx,cy}=rect
      const boxLeft=Math.max(v.x+3,l-5),boxTop=Math.max(v.y+3,t-5)
      Object.assign(ring.style,{
        left:boxLeft+'px', top:boxTop+'px',
        width:Math.max(1,Math.min(v.right-3,r+5)-boxLeft)+'px',
        height:Math.max(1,Math.min(v.bottom-3,b+5)-boxTop)+'px'
      })
      // Prefer a side on wide screens so tall forms remain usable. On a
      // phone keep the step above or below the control and clear of the keyboard.
      const fitsLeft=l-v.x>=width+pad+gap, fitsRight=v.right-r>=width+pad+gap
      const fitsTop=t-v.y>=height+pad+gap, fitsBottom=v.bottom-b>=height+pad+gap
      if((fitsLeft||fitsRight) && (v.width>=780 || !(fitsTop||fitsBottom))) {
        const useLeft=fitsLeft && (!fitsRight || l-v.x>=v.right-r)
        side=useLeft?'right':'left'
        x=left(useLeft?l-gap-width:r+gap)
        y=top(cy-height/2)
      } else if(fitsTop||fitsBottom) {
        const below=fitsBottom && (!fitsTop || v.bottom-b>=t-v.y)
        x=left(cx-width/2)
        y=top(below?b+gap:t-gap-height)
        side=below?'top':'bottom'
      } else {
        // Large canvases and very short windows can fill the entire viewport.
        // Keep all navigation reachable and let the reader collapse the card.
        y=top(cy>v.y+v.height/2?v.y+pad:v.bottom-height-pad)
        x=left(cx>v.x+v.width/2?v.x+pad:v.right-width-pad)
      }
      layer.style.setProperty('--walk-px',clamp(cx-x,22,width-22)+'px')
      layer.style.setProperty('--walk-py',clamp(cy-y,22,height-22)+'px')
    }
    card.style.left=Math.round(x)+'px'
    card.style.top=Math.round(y)+'px'
    card.dataset.side=side
  }
  function mark() {
    const el=trigger()
    if(el) el.setAttribute('aria-pressed',String(active))
  }
  function choose() {
    for(const [key,selector] of track.steps[index]) {
      const el=lookup(selector)
      if(el) return {key,el}
    }
    return {key:'unavailable',el:null}
  }
  function write(key) {
    const t=text()
    const words=key==='unavailable' ? t.unavailable : t.tips[key]
    const signature=[track.id,index,key,folded,language()].join('/')
    if(shown===signature)return
    shown=signature
    card.classList.toggle('walk-folded',folded)
    find('#walk-name span').textContent=folded?t.resume:t.name
    find('.walk-count').textContent=(index+1)+' / '+track.steps.length
    find('.walk-progress').innerHTML=track.steps.map((_,i)=>'<i class="'+(i<=index?'reached':'')+'"></i>').join('')
    find('#walk-label').textContent=words[0]
    find('#walk-body').textContent=words[1]
    find('[data-walk="prev"] span').textContent=t.prev
    find('[data-walk="next"] span').textContent=index===track.steps.length-1?t.finish:t.next
    find('[data-walk="locate"] span').textContent=t.locate
    for(const [cmd,label] of [['exit',t.exit],['fold',folded?t.resume:t.fold],['locate',t.locateLabel]]){
      action(cmd).title=label
      action(cmd).setAttribute('aria-label',label)
    }
    action('prev').disabled=index===0
    action('locate').disabled=!target
    action('fold').setAttribute('aria-expanded',String(!folded))
    card.scrollTop=0
  }
  function bringIntoView(el,force=false) {
    const r=el.getBoundingClientRect(), v=viewport(), shown=bounds(el,v)
    if(!shown || (force && (shown.b-shown.t<Math.min(r.height,v.height*.64)-2 || shown.r-shown.l<Math.min(r.width,v.width*.8)-2))) {
      el.scrollIntoView({block:'center',inline:'nearest',behavior:'auto'})
    }
  }
  function update() {
    if(!active)return
    mark()
    if(paused()) {layer.hidden=true; return}
    const next=track?.keep ? track : chooseTrack()
    if(!next) { layer.hidden=true; return }
    if(!track || track.id!==next.id) {
      track=next
      index=0
      shown=''
      reached.clear()
      reveal=true
    }
    const {el,key}=choose()
    if(!el && !target && !shown && !lookup('$files')) { layer.hidden=true; return }
    if(target!==el){
      if(target)sizeObserver?.unobserve(target)
      target=el
      if(target)sizeObserver?.observe(target)
      reveal=true
    }
    if(target && reveal)bringIntoView(target,true)
    reveal=false
    const v=viewport()
    layer.hidden=false
    write(key)
    card.classList.toggle('walk-tried',reached.has(index))
    layout(v,target ? bounds(target,v) : null)
    if(takeFocus){
      takeFocus=false
      card.focus({preventScroll:true})
    }
  }
  function schedule() {
    if(active && !raf)raf=requestAnimationFrame(()=>{raf=0;update()})
  }
  function locate() {
    if(!target)return
    bringIntoView(target,true)
    const focusable='button:not(:disabled),a[href],input:not([type="hidden"]):not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex="0"]'
    const destination=target.matches(focusable)?target:Array.from(target.querySelectorAll(focusable)).find(visible)
    destination?.focus({preventScroll:true})
    schedule()
  }
  function close(restore=true) {
    if(!active)return
    clearGesture()
    active=false
    stopped?.abort()
    stopped=null
    observer?.disconnect()
    sizeObserver?.disconnect()
    observer=sizeObserver=null
    if(raf)cancelAnimationFrame(raf)
    raf=0
    layer.hidden=true
    mark()
    target=track=null
    reached.clear()
    if(restore)trigger()?.focus({preventScroll:true})
  }
  function step(delta) {
    const next=index+delta
    if(next<0)return
    if(next>=track.steps.length)return close()
    index=next
    reveal=true
    update()
    if((root.activeElement===action('prev') && index===0) || !root.activeElement)action('next').focus({preventScroll:true})
  }
  function keys(e) {
    if(!active || layer.hidden || paused() || e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)return false
    const here=e.composedPath().includes(card)
    if(e.key==='Escape'){
      close(here || e.composedPath().includes(rail.host))
      return true
    }
    if(!here || folded || e.repeat)return false
    if(e.key==='ArrowLeft' || e.key==='ArrowRight'){
      step(e.key==='ArrowLeft'?-1:1)
      return true
    }
    return false
  }
  tourKeys(keys)
  card.addEventListener('click',event=>{
    const button=event.target.closest('[data-walk]')
    if(!button || button.disabled)return
    event.stopPropagation()
    switch(button.dataset.walk){
      case 'next':step(1);break
      case 'prev':step(-1);break
      case 'locate':locate();break
      case 'exit':close();break
      case 'fold':folded=!folded;update();break
    }
  })
  function interaction(e) {
    if(!active || layer.hidden || !target || !e.isTrusted)return
    const path=e.composedPath()
    if(!path.includes(target) || path.includes(card))return
    if(e.type==='click' && path[0]?.matches?.('input:not([type=button]),textarea,select'))return
    if(e.type==='pointerup' && !path.some(n=>n?.matches?.('canvas, [data-piece], [data-build], [draggable=true]')))return
    reached.add(index)
    schedule()
  }
  function start() {
    if(active) {
      if(!folded)return close()
      folded=false
      takeFocus=true
      update()
      return
    }
    if(box.open || presenting())return
    active=true
    shown=''
    track=null
    folded=false
    takeFocus=reveal=true
    stopped=new AbortController()
    const opts={capture:true,passive:true,signal:stopped.signal}
    // The card must never intercept a drop, brush stroke or map drag.
    window.addEventListener('pointerdown',touch,opts)
    window.addEventListener('pointermove',drag,opts)
    const release=e=>{
      if(gesture?.id!==e.pointerId)return
      const held=gesture
      requestAnimationFrame(()=>{if(held===gesture)clearGesture()})
    }
    for(const type of ['pointerup','pointercancel'])window.addEventListener(type,release,opts)
    window.addEventListener('blur',e=>{if(e.target===window)clearGesture()},opts)
    for(const type of ['resize','scroll','pageshow'])window.addEventListener(type,schedule,opts)
    for(const type of ['resize','scroll'])view?.addEventListener(type,schedule,opts)
    for(const type of ['input','change','click','pointerup'])document.addEventListener(type,interaction,opts)
    document.addEventListener('close',schedule,opts)
    observer=new MutationObserver(schedule)
    const attributes={attributes:true,attributeFilter:['class','open','hidden','disabled','aria-pressed','aria-current','data-exercise','data-p-step','data-ready','data-step']}
    observer.observe(document.body,{...attributes,subtree:true,childList:true})
    observer.observe(rail,{childList:true,subtree:true})
    observer.observe(box,{attributes:true,attributeFilter:['open']})
    sizeObserver=new ResizeObserver(schedule)
    sizeObserver.observe(card)
    update()
  }
  return {start,close,schedule}
}
