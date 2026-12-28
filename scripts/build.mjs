import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
// Build all share and search URLs from the same domain GitHub Pages serves.
const domain = fs.existsSync('CNAME') ? fs.readFileSync('CNAME','utf8').trim() : ''
if(domain&&!/^[a-z0-9.-]+$/i.test(domain)) throw new Error('Expected a bare hostname in CNAME')
const base = (process.env.SITE_URL || (domain?'https://'+domain:'https://lakviat.github.io/kindle_books')).replace(/\/+$/,'')+'/'
const revision = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0,12)
const cssVersion=revision('styles.css'), jsVersion=revision('app.js')
const read = file => JSON.parse(fs.readFileSync('content/'+file+'.json','utf8'))
const books=read('books'), posts=read('articles'), alt=read('samples'), transcript=read('transcript')
const write=(path,data)=>{fs.mkdirSync(dirname(path),{recursive:true});fs.writeFileSync(path,data+'\n')}
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const schema = obj => '<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org',...obj}).replaceAll('<','\\u003c')+'</script>'
const list=(all,render)=>all.map(render).join('')
const bookBy=id=>books.find(b=>b.id===id)
const bookPath=b=>'books/'+b.slug+'/'
const articlePath=a=>'blog/'+a.slug+'/'
const amazon=asin=>'https://www.amazon.com/dp/'+asin
const asset=(b,p='cover.jpg')=>'assets/books/'+b.id+'/'+p
const age=b=>'Ages '+b.ages.join('–')
const cover=b=>asset(b,b.id==='animals'&&b.kindle?'kindle.jpg':'cover.jpg')
const help='https://www.amazon.com/hz/contact-us'
const paths={
 book:'<path d="M12 6Q8 2.7 1.8 4v15Q7 17.5 12 21Q17 17.5 22.2 19V4Q16 2.7 12 6ZM12 6v15"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.6"/><path d="m16.5 16.5 5 5"/>',
 external:'<path d="M5.5 18.5 18 6M6 6h12v12"/>',
 arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',down:'<path d="M12 3v17m-7-7 7 7 7-7"/>',
 left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',
 menu:'<path d="M2 5h20M2 12h20M2 19h20"/>', close:'<path d="m5 5 14 14M5 19 19 5"/>',
 plus:'<circle cx="10.5" cy="10.5" r="7.6"/><path d="m16.5 16.5 5 5M7 10.5h7M10.5 7v7"/>',
 minus:'<circle cx="10.5" cy="10.5" r="7.6"/><path d="m16.5 16.5 5 5M7 10.5h7"/>',
 check:'<path d="m4 12 5 5L20 6"/>',bag:'<path d="M4 7h16l1 14H3ZM8 9V6a4 4 0 0 1 8 0v3"/>'
}
const icon=(n,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round">${paths[n]}</svg>`
const rays=`<svg aria-hidden="true" viewBox="0 0 40 44" class="rays"><path d="M9 3Q13 0 16 6L26 21Q29 27 23 24L8 9Q5 5 9 3ZM2 24Q3 20 9 22L23 29Q26 33 20 33L4 29Q0 28 2 24ZM11 41Q8 37 13 36L24 35Q28 36 25 39L15 43Q12 44 11 41Z"/></svg>`
const sectionTitle=t=>`<h2 class="section-title">${rays}${esc(t)}${rays}</h2>`
const links=(r,active)=>[['Home','','home'],['Our Books','books/','books'],['Blog','blog/','blog'],['About Us','about/','about']].map(([label,path,id])=>`<a href="${r}${path}"${active===id?' aria-current="page"':''}>${label}</a>`).join('')
const brand=r=>`<a class="brand" href="${r}" aria-label="Nora Books home"><img width="63" height="55" src="${r}assets/nora.svg" alt="">Nora Books</a>`
const header=(r,active)=>`<a class="skip" href="#main">Skip to content</a><header><div class="container top">
 ${brand(r)}
 <nav aria-label="Main" id="nav">${links(r,active)}</nav>
 <div class="tools">
  <button type="button" class="round search" data-open="search" aria-label="Search books and articles">${icon('search',24)}</button>
  <button type="button" class="btn shop" data-open="shop">Shop on Amazon ${icon('external',18)}</button>
  <button type="button" aria-label="Open navigation" class="round menu" aria-controls="nav" aria-expanded="false">${icon('menu',23)}</button>
 </div>
</div></header>`
const footer=r=>`<footer><div class="container"><div class="foot-top">${brand(r)}<nav aria-label="Footer">${links(r)}</nav><a class="inline" href="${help}" target="_blank" rel="noopener">Amazon order help ${icon('external',17)}</a></div>
 <div class="foot-base"><span>© 2026 Nora Books</span><span>Amazon handles purchases, delivery, and returns.</span><a href="${r}blog/feed.xml">Blog RSS</a></div></div></footer>`
const buy=(b,format)=>`<a class="format" target="_blank" rel="noopener" aria-label="${esc(b.title)} — ${format==='kindle'?'Kindle':'Paperback'} on Amazon" href="${amazon(b[format])}">${format==='kindle'?'Kindle':'Paperback'} ${icon('external',15)}</a>`
const close=`<button class="round close" aria-label="Close" data-close>${icon('close')}</button>`
const dialogs=r=>`<dialog id="shop" aria-labelledby="shop-title"><div class="dialog-head"><h2 id="shop-title">Shop on Amazon</h2>${close}</div>
 <div class="inner"><p>Choose a format to see the current price on Amazon.</p>
 ${list(books,b=>`<div class="shop-row"><img loading="lazy" alt="" src="${r}${cover(b)}"><div><h3>${esc(b.title)}</h3><div class="formats">${buy(b,'paperback')}${b.kindle?buy(b,'kindle'):''}</div></div></div>`)}
 </div></dialog>
 <dialog id="search" aria-labelledby="search-title"><div class="dialog-head"><h2 id="search-title">Search Nora Books</h2>${close}</div>
 <div class="inner"><label class="field">${icon('search')}<input autofocus type="search" placeholder="Try “animals”, “age 7”, or “puzzles”" aria-label="Search by title, age, or topic"></label>
 <p id="results" role="status"></p>
 ${list([...books,...posts],x=>{
 const b=x.book?bookBy(x.book):x, path=x.book?articlePath(x):bookPath(x), label=x.book?'Blog · '+x.tag:'Book · '+age(b)
 const ages=Array.from({length:b.ages[1]-b.ages[0]+1},(_,i)=>i+b.ages[0]).join(' ')
 return `<a class="match" data-terms="${esc([
    x.title,x.description,x.tag,b.title,b.subtitle,ages,'ages years old kids children',
    ...(x.book ? [] : [
      'Nora Books paperback ISBN ASIN free sample',b.isbn,b.paperback,b.kindle,b.kindle?'kindle ebook':'',
      b.category,b.summary,...b.features,...b.keywords,...b.topics,...b.aliases
    ])
  ].join(' '))}" href="${r}${path}"><img loading="lazy" src="${r}${x.book?'assets/blog/'+x.book+'.jpg':cover(x)}" alt=""><span><small>${esc(label)}</small>${esc(x.title)}</span>${icon('right')}</a>`
 })}</div></dialog>`
const previewBtn=b=>`<button class="preview" data-preview="${b.id}" aria-label="Read a free sample of ${esc(b.title)}">${icon('book',18)} Read a sample</button>`
const reader=(r,set)=>`<dialog class="reader" id="reader" aria-labelledby="reader-title">
 <div class="dialog-head"><h2 id="reader-title">Free sample</h2>${close}</div>
 <div class="reader-tools"><button id="toggle-text">Text view</button><button id="zoom" aria-label="Zoom in">${icon('plus')}</button><a id="to-book" href="${r}#books">View book ${icon('arrow',17)}</a></div>
 <div class="reading" tabindex="0" aria-label="Sample page"></div>
 <div class="reader-foot"><button class="round prev" aria-label="Previous page">${icon('left')}</button><div><strong role="status"></strong><div class="steps"></div></div><button class="round next" aria-label="Next page">${icon('right')}</button></div></dialog>
 ${list(set,b=>`<template data-legacy="${b.legacy}" id="pages-${b.id}" data-title="${esc(b.title)}" data-page="${r}${bookPath(b)}">${list(b.sample,(p,i)=>`<section data-print="${p}"><img src="${r}${asset(b,(i+1)+'.webp')}" alt="${esc(alt[b.id][i])}"><div class="transcript">${esc(transcript[b.id][i])}</div></section>`)}</template>`)}`
const pages=[]
const publisher={'@type':'Organization','@id':base+'#nora',name:'Nora Books',url:base,logo:base+'assets/nora.svg'}
const card=(r,b)=>`<article class="book-card ${b.id}">
 <a class="book-link" href="${r}${bookPath(b)}">
 <div class="display"><span class="badge">${age(b)}</span><span class="binding"><img src="${r}${cover(b)}" alt="${esc(b.title)} cover" decoding="async"></span></div>
 <h3>${esc(b.title)}</h3></a>
 <p>${esc(b.summary)}</p>
 <div class="card-actions">${previewBtn(b)}<a class="round" aria-label="View ${esc(b.title)}" href="${r}${bookPath(b)}">${icon('arrow',19)}</a></div>
 </article>`
const story=(r,a)=>`<article class="post"><a href="${r}${articlePath(a)}">
 <img src="${r}assets/blog/${a.book}.jpg" alt="${esc(bookBy(a.book).art)}" loading="lazy"><span class="kicker">${esc(a.tag)}</span><h3>${esc(a.title)}</h3><p>${esc(a.description)}</p><span class="inline">Read article ${icon('arrow',17)}</span></a></article>`
const home=()=>`<section class="hero">
 <img class="landscape" fetchpriority="high" width="2172" height="724" src="./assets/storytime.webp" alt="A fox, a little rabbit, and a yellow bird sharing a book beneath a tree.">
 <div class="container"><div class="intro">
 <h1><span>Little readers.${rays}</span><br><em>Big adventures.<svg viewBox="0 0 350 20" preserveAspectRatio="none" aria-hidden="true"><path fill="#ffbb29" d="M3 14C50 3 211 -5 338 9Q358 13 336 15Q160 6 33 18L12 18L20 16L5 17Q-1 17 3 14Z"/></svg></em></h1>
 <p>Picture books, science, and puzzles for curious kids ages 3–11. Made for reading together.</p>
 <a href="#books" class="btn primary">${icon('book',22)} Explore our books</a>
 </div></div>
 <svg class="wave" viewBox="0 0 1440 30" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M0,8 C180,39 318,-3 539,11 S842,29 1030,12 S1300,5 1440,14 V30 H0Z"/></svg>
 </section>
 <section class="container catalog" id="books">
 ${sectionTitle('Our Books')}
 <div class="shelf">${list(books,b=>card('./',b))}</div>
 <a class="guide-link inline" href="./books/">Find a book by age and interest ${icon('arrow',18)}</a></section>
 <section class="features"><div class="container"><div class="row"><h2>The Reading Corner</h2><a class="inline" href="./blog/">Visit the blog ${icon('arrow')}</a></div><div class="posts">${list(posts.slice(0,3),a=>story('./',a))}</div></div></section>
 <section class="container welcome"><img src="./assets/nora.svg" width="132" height="114" loading="lazy" alt=""><div><h2>Hello from Nora Books</h2><p>We make books for the kid who wants one more question, one more puzzle, or one more page before bed.</p></div><a class="btn secondary" href="./about/">About us ${icon('arrow')}</a></section>`
const breadcrumb=(r,label,href)=>`<a class="inline back" href="${r}${href}">${icon('left',16)} ${label}</a>`
const detail=(r,b)=>{
const tie=posts.find(a=>a.book===b.id)
return `<div class="container">${breadcrumb(r,'All books','books/')}
 <section class="details ${b.id}">
 <div class="display"><span class="binding"><img id="edition-cover" src="${r}${asset(b)}" alt="${esc(b.title)} book cover"></span></div>
 <div class="details-copy"><div class="facts"><span>${age(b)}</span><span>${b.pages} pages</span><span>${esc(b.category)}</span></div>
 <h1>${esc(b.title)}</h1>${b.subtitle?`<p class="sub">${esc(b.subtitle)}</p>`:''}
 <p class="book-credit">By <a href="${r}about/">Nora Books</a> · Paperback ISBN ${b.isbn}</p>
 <p>${esc(b.description)}</p><ul class="ticks">${list(b.features,f=>`<li>${icon('check',17)}${esc(f)}</li>`)}</ul>
 <div class="purchase">${previewBtn(b)}
 <a class="btn shop" target="_blank" rel="noopener" href="${amazon(b.paperback)}">Buy paperback ${icon('external',18)}</a>
 ${b.kindle?`<a class="btn shop" target="_blank" rel="noopener" href="${amazon(b.kindle)}">Buy Kindle eBook ${icon('external',18)}</a>`:''}</div>
 <p class="note">See current prices and complete your purchase on Amazon.</p>
 <a class="inline book-guide" href="${r}books/#${b.id}">Reading tips for this book ${icon('arrow',17)}</a></div></section>
 ${tie?`<aside class="related"><img src="${r}assets/blog/${b.id}.jpg" loading="lazy" alt="${esc(b.art)}"><div><span class="kicker">From the blog</span><h2>${esc(tie.title)}</h2><p>${esc(tie.description)}</p><a class="inline" href="${r}${articlePath(tie)}">Try the activity ${icon('arrow',18)}</a></div></aside>`:''}
 <section class="more">${sectionTitle('More to explore')}<div class="shelf">${list(books.filter(x=>x!==b).slice(0,3),x=>card(r,x))}</div></section></div>`}
const article=(r,a)=>{
 const b=bookBy(a.book)
 return `<article class="container article">${breadcrumb(r,'All articles','blog/')}
 <div class="post-intro"><div><span class="kicker">${esc(a.tag)} · ${age(b)}</span><h1>${esc(a.title)}</h1><p>${esc(a.description)}</p><span class="byline">By Nora Books · 2 min read</span></div><img src="${r}assets/blog/${a.book}.jpg" alt="${esc(b.art)}"></div>
 <div class="prose">${list(a.sections,s=>`<h2>${esc(s.heading)}</h2>${list(s.paragraphs,p=>`<p>${esc(p)}</p>`)}`)}
 <aside class="related"><img src="${r}${cover(b)}" loading="lazy" alt=""><div><span class="kicker">Read along</span><h2>${esc(b.title)}</h2><p>${esc(b.summary)}</p><a class="inline" href="${r}${bookPath(b)}">Explore the book ${icon('arrow',18)}</a></div></aside>
 </div></article>`
}
const blog=r=>`<section class="container journal"><div class="pagehead"><h1>The Reading Corner</h1><p>Ideas from the Nora Books blog for curious kids and their grown-ups.</p></div><div class="posts">${list(posts,a=>story(r,a))}</div></section>`
const about=r=>`<section class="about container"><div class="post-intro"><div><h1>About Nora Books</h1><p>Some of our favorite stories start with a question from the back seat. Why does the Moon follow our car? Where do stars go in the daytime?</p><p>We make illustrated books for kids ages 3–11 who like asking questions, spotting tiny details, and solving puzzles with the people they love.</p><a class="btn primary" href="${r}#books">${icon('book')} Explore our books</a></div><img src="${r}assets/storytime.webp" alt="A fox and a bunny read a book under a tree."></div>
 <div class="prose"><h2>Choosing a book together</h2>
 <p>For a first read-aloud, try copying the sounds in <a href="${r}${bookPath(bookBy('animals'))}">My First 100 Animals</a>. Children who ask “why?” at every turn can start with Pip’s picture hunts in <a href="${r}${bookPath(bookBy('million'))}">I Have a Million Whys!</a></p>
 <p>Older kids can look up a question in <a href="${r}${bookPath(bookBy('whys'))}">1,000 Whys for Curious Kids</a> or crack a case in <a href="${r}${bookPath(bookBy('express'))}">The Midnight Cookie Express</a>. Try five free sample pages from any book before you choose.</p>
 <p><a href="${r}books/">Compare the books by age and interest</a> for a question to try with each sample.</p>
 <h2>Questions about an order?</h2><p>Amazon handles checkout, Kindle delivery, shipping, and returns. For help with a purchase, visit <a href="https://www.amazon.com/gp/your-account/order-history" target="_blank" rel="noopener">Your Orders</a> or <a href="${help}" target="_blank" rel="noopener">Amazon Customer Service</a>.</p></div></section>`
const guide=r=>`<section class="container guide">
 <div class="pagehead"><span class="kicker">A Nora Books reading guide</span>
 <h1>Children’s books by age and interest</h1>
 <p>What does your child like to do with a book? Pick a starting point below, then try five pages together.</p></div>
 <div class="choices">${list(books,b=>`<section id="${b.id}" class="choice ${b.id}">
 <a class="display" href="${r}${bookPath(b)}"><span class="binding"><img src="${r}${cover(b)}" loading="lazy" alt="${esc(b.title)} cover"></span></a>
 <div><span class="kicker">${age(b)} · ${esc(b.category)}</span>
 <h2><a href="${r}${bookPath(b)}">${esc(b.title)}</a></h2>
 ${b.subtitle?`<p class="subtitle">${esc(b.subtitle)}</p>`:''}
 <h3>${esc(b.guide)}</h3><p>${esc(b.note)}</p>
 <p class="try"><strong>Try this together.</strong> ${esc(b.prompt)}</p>
 <div class="card-actions">${previewBtn(b)}<a class="inline" href="${r}${bookPath(b)}">View book ${icon('arrow',17)}</a></div></div>
 </section>`)}</div>
 <aside class="prose"><h2>Which Whys book should we start with?</h2>
 <p>Does your child want to hunt for a hidden star while you read? Start with <a href="${r}${bookPath(bookBy('million'))}">I Have a Million Whys!</a> for ages 3–7. Pip the fox explores 40 science questions with you.</p>
 <p>For a reader who wants to pick a question and find the answer on their own, try <a href="${r}${bookPath(bookBy('whys'))}">1,000 Whys for Curious Kids</a> for ages 7–11. At seven, try a page of each and see which one earns a “just one more.”</p></aside>
 </section>`
const render=({path='',active,title,desc,image='assets/storytime.webp',imageAlt='A fox and a bunny sharing a story beneath a tree.',body,ld,keywords='',error=false})=>{
 const url=base+path,r=error?base:path?'../'.repeat(path.split('/').length-1):'./'
 const type=ld['@type']==='BlogPosting'?'article':ld['@type']==='Book'?'book':'website'
 const file=error?'404.html':path+'index.html'
 if(!error)pages.push({url,image:base+image})
 const html=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${active==='home'?'<meta name="google-site-verification" content="RnjQ3EuiDyreiK0aGtPW-QaPoTgL09X0qLxlml-9WYs">':''}
<meta name="theme-color" content="#fffcf5">
<meta name="robots" content="${error?'noindex':'index,follow,max-image-preview:large'}">
${keywords?`<meta name="keywords" content="${esc(keywords)}">`:''}
${error?'':`<link rel="canonical" href="${url}">`}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="${type}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${base+image}">
<meta property="og:image:alt" content="${esc(imageAlt)}">
<meta property="og:site_name" content="Nora Books">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${base+image}">
<meta name="twitter:image:alt" content="${esc(imageAlt)}">
<link rel="alternate" type="application/rss+xml" title="The Reading Corner" href="${r}blog/feed.xml">
<link rel="icon" href="${r}assets/nora.svg" type="image/svg+xml">
<link rel="preload" as="font" href="${r}assets/fonts/fredoka.ttf" type="font/ttf" crossorigin>
<link rel="stylesheet" href="${r}styles.css?v=${cssVersion}">
${schema({...ld,url})}
<script src="${r}app.js?v=${jsVersion}" defer></script>
</head>
<body data-view="${active}">
${header(r,active)}
<main id="main">${body(r)}</main>
${footer(r)}
${dialogs(r)}
${['home','books'].includes(active)?reader(r,books):''}
</body></html>`
 write(file,html)
}
const catalogTerms=['Nora Books',...books.map(b=>b.title),'children’s books by age','illustrated books for kids','science books for kids','animal picture books','detective puzzle books']
const termsFor=b=>['Nora Books',b.title,b.subtitle,age(b),b.category,...b.keywords].filter(Boolean)
const reference=b=>({'@type':'Book','@id':base+bookPath(b)+'#book',name:b.title,url:base+bookPath(b)})
const shelf={
 '@type':'ItemList',name:'Children’s books by Nora Books',numberOfItems:books.length,
 itemListElement:books.map((b,i)=>({'@type':'ListItem',position:i+1,item:reference(b)}))
}
const pageFor=(path,name,section,sectionPath)=>({
 '@type':'WebPage','@id':base+path,url:base+path,name,
 isPartOf:{'@id':base+'#website'},
 breadcrumb:{'@type':'BreadcrumbList',itemListElement:[
   ['Nora Books',''],[section,sectionPath],[name,path]
 ].map(([label,location],i)=>({'@type':'ListItem',position:i+1,name:label,item:base+location}))}
})
render({
 active:'home',title:'Nora Books | Illustrated Children’s Books for Ages 3–11',
 desc:'Explore Nora Books for ages 3–11. Read five free pages from each animal picture book, science book or detective puzzle adventure, then shop on Amazon.',
 keywords:catalogTerms.join(', '),body:home,
 ld:{'@type':'WebSite','@id':base+'#website',name:'Nora Books',publisher,inLanguage:'en',mainEntity:shelf}
})
render({
 path:'books/',active:'books',title:'Children’s Books by Age and Interest | Nora Books',
 desc:'Compare Nora Books for ages 3–11, from My First 100 Animals to 1,000 Whys for Curious Kids. Try a reading activity and five free pages from each book.',
 keywords:catalogTerms.join(', '),body:guide,
 ld:{'@type':'CollectionPage',name:'Children’s books by age and interest',publisher,inLanguage:'en',mainEntity:shelf}
})
for(const b of books){
 const editions=['paperback','kindle'].filter(f=>b[f]).map(f=>({
   '@type':'Book',name:b.title,author:publisher,isbn:f==='paperback'?b.isbn:undefined,
   bookFormat:'https://schema.org/'+(f==='kindle'?'EBook':'Paperback'),url:amazon(b[f]),
   identifier:{'@type':'PropertyValue',propertyID:'ASIN',value:b[f]}
 }))
 render({
   path:bookPath(b),active:'books',title:b.title+' | '+b.subject+' | Nora Books',
   desc:b.lead,image:asset(b),imageAlt:b.title+' by Nora Books, paperback cover',
   keywords:termsFor(b).join(', '),body:r=>detail(r,b),
   ld:{...reference(b),alternativeHeadline:b.subtitle||undefined,description:b.description,
     author:publisher,numberOfPages:b.pages,genre:b.category,keywords:termsFor(b),
     about:b.topics.map(name=>({'@type':'Thing',name})),image:base+asset(b),inLanguage:'en',
     typicalAgeRange:b.ages.join('-'),audience:{'@type':'PeopleAudience',suggestedMinAge:b.ages[0],suggestedMaxAge:b.ages[1]},
     mainEntityOfPage:pageFor(bookPath(b),b.title,'Our Books','books/'),workExample:editions}
 })
}
render({
 path:'blog/',active:'blog',title:'The Reading Corner | Kids’ Activities and Reading Ideas | Nora Books',
 desc:'Try read-aloud games, quick science experiments and at-home mysteries with kids ages 3–11. Discover an activity for every Nora Books title.',
 keywords:['family reading activities',...catalogTerms].join(', '),body:blog,
 ld:{'@type':'Blog',name:'The Reading Corner',publisher,blogPost:posts.map(a=>({'@type':'BlogPosting',headline:a.title,url:base+articlePath(a)}))}
})
for(const a of posts){
 const b=bookBy(a.book)
 const desc=a.description.includes(b.title)?a.description:a.description+' Pair it with '+b.title+(b.title.endsWith('!')?'':'.')
 const terms=[a.title,a.tag,...termsFor(b)]
 render({
   path:articlePath(a),active:'blog',title:a.title+' | Nora Books',desc,
   image:'assets/blog/'+a.book+'.jpg',imageAlt:b.art,keywords:terms.join(', '),body:r=>article(r,a),
   ld:{'@type':'BlogPosting',headline:a.title,description:desc,author:publisher,publisher,
     datePublished:a.date||'2026-12-28',inLanguage:'en',image:base+'assets/blog/'+a.book+'.jpg',
     keywords:terms,about:reference(b),mainEntityOfPage:pageFor(articlePath(a),a.title,'The Reading Corner','blog/')}
 })
}
render({path:'about/',active:'about',title:'About Nora Books | Books for Curious Kids',desc:'Get to know Nora Books, choose an illustrated read-aloud, science book, or puzzle adventure, and find Amazon help with an order.',keywords:catalogTerms.join(', '),body:about,ld:{'@type':'AboutPage',mainEntity:publisher}})
render({path:'404.html',error:true,active:'error',title:'Page not found | Nora Books',desc:'Back to the Nora Books bookshelf.',body:r=>`<div class="pagehead missing"><h1>We lost that page.</h1><p>The books and free samples are all together on our shelf.</p><a class="btn primary" href="${r}#books">Explore our books ${icon('arrow')}</a></div>`,ld:{'@type':'WebPage'}})
// One permissive group also covers other search clients through the wildcard.
const agents=['Googlebot','Bingbot','OAI-SearchBot','Claude-SearchBot','PerplexityBot','*']
write('robots.txt',agents.map(agent=>'User-agent: '+agent).join('\n')+'\nAllow: /\n\nSitemap: '+base+'sitemap.xml')
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${pages.map(({url,image})=>`  <url><loc>${esc(url)}</loc><image:image><image:loc>${esc(image)}</image:loc></image:image></url>`).join('\n')}
</urlset>`)
// Optional plain-text catalog. HTML and the XML sitemap remain the primary discovery sources.
write('llms.txt',`# Nora Books

> Illustrated children’s books for ages 3–11. Every book page offers a five-page sample and links to available editions on Amazon.

## Books

${books.map(b=>`- [${b.title}](${base+bookPath(b)}) — ${age(b)}. ${b.summary} Paperback ISBN ${b.isbn}.${b.kindle?' Also available on Kindle.':''}`).join('\n')}

## For families

- [Choose a book by age and interest](${base}books/)
- [About Nora Books](${base}about/)
${posts.map(a=>`- [${a.title}](${base+articlePath(a)}) — An activity for ${bookBy(a.book).title}`).join('\n')}`)
write('blog/feed.xml',`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>The Reading Corner | Nora Books</title><link>${base}blog/</link><description>Reading ideas and activities for families.</description><language>en-us</language><atom:link href="${base}blog/feed.xml" rel="self" type="application/rss+xml"/>
${list(posts,a=>`<item><title>${esc(a.title)}</title><link>${base+articlePath(a)}</link><guid>${base+articlePath(a)}</guid><description>${esc(a.description)}</description><pubDate>${new Date((a.date||'2026-12-28')+'T13:00:00Z').toUTCString()}</pubDate></item>`)}
</channel></rss>`)
console.log('Built',pages.length,'indexable pages for',base)
