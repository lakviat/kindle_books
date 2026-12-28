(() => {
  'use strict'
  const $ = s => document.querySelector(s)
  const all = s => Array.from(document.querySelectorAll(s))
  const menu = $('.menu')
  function navigation(open) {
    menu.setAttribute('aria-expanded',String(open))
    menu.setAttribute('aria-label',open ? 'Close navigation' : 'Open navigation')
    $('#nav').classList.toggle('visible',open)
  }
  menu.addEventListener('click',()=>navigation(menu.getAttribute('aria-expanded') !== 'true'))
  document.addEventListener('click',e=>{ if(!menu.contains(e.target)) navigation(false) })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && menu.getAttribute('aria-expanded')==='true'){ navigation(false);menu.focus() }
  })
  const query = $('#search input')
  const matches = all('.match')
  function normalize(text) {
    return text.toLowerCase().replace(/(\d),(?=\d)/g,'$1').replace(/['’]/g,'')
      .replace(/\b1 million\b/g,'one million').replace(/\be-book\b/g,'ebook')
      .replace(/\bisbn(?:-13)?\s*/g,'').replace(/\b97[89][\d-]{10,16}\b/g,n=>n.replaceAll('-',''))
      .replace(/[^a-z0-9]+/g,' ').trim()
  }
  const searchIndex = matches.map(el=>({
    el, words:normalize(el.dataset.terms+' '+el.textContent).split(' ')
  }))
  function search(){
    const tokens = normalize(query.value).split(' ').filter(s=>s && !['a','for','to','the','and','by','of','on','in'].includes(s))
    let count = 0
    for(const {el,words} of searchIndex) {
      el.hidden = !tokens.every(word=>{
        if (/^\d+$/.test(word)) return words.includes(word)
        const stem = word.length>3 ? word.replace(/s$/,'') : word
        return words.some(term=>term.startsWith(stem))
      })
      if(!el.hidden)count++
    }
    $('#results').textContent=!tokens.length?'All books and articles':count?count+' result'+(count===1?'':'s'):'No matches. Try an age, “fox”, or “science”.'
  }
  query.addEventListener('input',search)
  query.addEventListener('keydown',e=>{ if(e.key==='Enter')$('.match:not([hidden])')?.click() })
  all('[data-open]').forEach(b=>b.addEventListener('click',()=>{
    const d=document.getElementById(b.dataset.open)
    if(d.id==='search'){query.value='';search()}
    d.showModal()
    d.scrollTop=0
  }))
  all('dialog').forEach(d=>{
    d.querySelector('[data-close]').addEventListener('click',()=>d.close())
    d.addEventListener('click',e=>{
      if(e.target!==d)return
      const box=d.getBoundingClientRect()
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)d.close()
    })
  })
  const reader=$('#reader')
  if(!reader)return
  // Keep bookmarked links from the former review site useful.
  if(document.body.dataset.view==='home'){
    const legacy=new URLSearchParams(location.search).get('book')
    const t=all('template[data-legacy]').find(t=>legacy===t.dataset.legacy)
    if(t){ location.replace(t.dataset.page);return }
  }
  const area=$('.reading'),toggle=$('#toggle-text'),zoom=$('#zoom')
  let pages=[],index=0,text=false,large=false,touch
  const render=i=>{
    if(i<0||i>=pages.length)return
    index=i
    const page=pages[i].cloneNode(true)
    area.replaceChildren(page)
    area.classList.toggle('large',large)
    area.classList.toggle('text',text)
    toggle.textContent=text?'Picture view':'Text view'
    zoom.setAttribute('aria-label',large?'Zoom out':'Zoom in')
    zoom.querySelector('path').setAttribute('d','m16.5 16.5 5 5M7 10.5h7'+(large?'':'M10.5 7v7'))
    $('.reader-foot strong').textContent='Sample '+(i+1)+' of '+pages.length+' · Page '+page.dataset.print
    $('.prev').disabled=i===0
    $('.next').disabled=i===pages.length-1
    all('.steps button').forEach((b,j)=>b.setAttribute('aria-current',String(j===i)))
    area.scrollTo(0,0)
    if(i+1<pages.length&&!text) new Image().src=pages[i+1].querySelector('img').src
  }
  all('[data-preview]').forEach(btn=>btn.addEventListener('click',()=>{
    const source=document.getElementById('pages-'+btn.dataset.preview)
    $('#reader-title').textContent=source.dataset.title
    $('#to-book').href=source.dataset.page
    const onBook=document.body.dataset.view==='books' && $('#to-book').pathname===location.pathname.replace(/index\.html$/,'')
    if(onBook){
      $('#to-book').href=$('.purchase .shop').href
      $('#to-book').target='_blank'
      $('#to-book').rel='noopener'
      $('#to-book').firstChild.textContent='Paperback '
    }else{
      $('#to-book').removeAttribute('target')
      $('#to-book').firstChild.textContent='View book '
    }
    pages=Array.from(source.content.children)
    $('.steps').replaceChildren(...pages.map((page,i)=>{
      const b=document.createElement('button')
      b.setAttribute('aria-label','Page '+page.dataset.print)
      b.addEventListener('click',()=>render(i))
      return b
    }))
    large=false;text=false
    render(0)
    reader.showModal()
  }))
  function move(by){ if(index+by>=0&&index+by<pages.length){large=false;render(index+by)} }
  $('.prev').onclick=()=>move(-1)
  $('.next').onclick=()=>move(1)
  toggle.onclick=()=>{text=!text;large=false;render(index)}
  zoom.onclick=()=>{large=!large;render(index)}
  reader.addEventListener('keydown',e=>{
    if(large)return
    if(e.key==='ArrowRight')move(1)
    if(e.key==='ArrowLeft')move(-1)
  })
  area.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true})
  area.addEventListener('touchend',e=>{
    if(!touch||large||text)return
    const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)move(dx>0?-1:1)
    touch=null
  },{passive:true})
})()
