"use strict";
const $=id=>document.getElementById(id);
const els=Object.fromEntries(["libraryTab","pagesTab","libraryPanel","pagesPanel","bookSearch","bookStatusFilter","catalogList","publishingDetails","libraryCount","countTracked","countSubmitted","countPublished","headerBookStatus","selectedBookTitle","bookMeta","pageApprovalSummary","reviewBookApproval","progressCount","progressFill","approvedCount","revisionCount","filter","search","thumbnails","chapter","currentTitle","bookStage","prev","next","prevBottom","nextBottom","first","last","scrubber","pagePosition","singleBtn","spreadBtn","focusBtn","reviewTitle","reviewStatus","artStatus","approveBtn","reviseBtn","resetBtn","notes","saveState","approveNext","coverBtn","exportBtn","importBtn","importFile","mobilePages","sidebar","shade","toast"].map(id=>[id,$(id)]));
const STORAGE="kindle-books-studio-review-v1";
let storageWorks=true, reviews={};
try{const data=JSON.parse(localStorage.getItem(STORAGE)||"{}");if(data&&typeof data==="object")reviews=data;}catch(e){storageWorks=false;}
let book=BOOKS[0], index=0, mode="single", sidebarMode="library", toastTimer, touchStart=null;
const proofSelector=$("proofSelector");
let proof="8.5";
const revised=()=>Boolean(book.printProof)&&proof!=="original";
const portrait=()=>Boolean(book.printProof?.portrait);
const compactPortrait=b=>b.printProof?.portrait&&b.printProof.sizes[0]==="6x9";
const pageDetail=p=>p.puzzleNumber?"Puzzle "+p.puzzleNumber:p.range;
let hasPuzzles=false;
function reviewKey(b=book,size=b===book?proof:b.printProof?.sizes[0]){
  return b.printProof && size!=="original"?b.id+"-"+b.printProof.version+"-"+size:b.id;
}
function printImage(b,i,size,thumb=false){
  const img=new Image();
  img.className="proof-render"+(size==="6"?" compact-print":"");
  const page=b.pages[i];
  img.alt=thumb?"":[page.label,page.sound,page.searchText].filter(Boolean).join(". ");
  img.draggable=false;
  img.loading=thumb?"lazy":"eager";
  const assetVersion=b.printProof.portrait?(b.printProof.assetVersion||b.printProof.version):i===0?b.printProof.coverVersion:page.sound?b.printProof.captionVersion:null;
  const revision=assetVersion?"?v="+encodeURIComponent(assetVersion):"";
  img.src=b.printProof.directory+"/"+String(i).padStart(3,"0")+"."+(b.printProof.extension||"jpg")+revision;
  return img;
}
function selectLayout(size){
  proof=book.printProof && (size==="original"||book.printProof.sizes.includes(size))?size:"original";
  proofSelector.hidden=!book.printProof||portrait();
  document.body.classList.toggle("portrait-proof",portrait());
  document.body.classList.toggle("compact-portrait",Boolean(compactPortrait(book)));
  document.body.classList.toggle("eight-ten-portrait",book.printProof?.sizes[0]==="8x10");
  hasPuzzles=book.pages.some(p=>p.puzzleNumber);
  $("enlarge").hidden=!portrait();
  $("accuracyCheck").textContent=hasPuzzles?"Try the puzzle and check its solution":portrait()?"Accuracy of questions, answers and artwork":"Animal features and accuracy";
  els.search.placeholder=hasPuzzles?"Page, clue or puzzle #…":portrait()?"Find a page, topic or question…":"Find a page or animal…";
  els.search.setAttribute("aria-label",els.search.placeholder.replace("…",""));
  els.notes.placeholder=hasPuzzles?"Which clue, picture or solution needs a change?":portrait()?"Which question or illustration needs a change?":"What should we change on this page?";
  proofSelector.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.proof===proof)));
  els.bookMeta.textContent=book.interiorCount+" interior pages · "+(revised()&&!portrait()?proof+" × "+proof+" in":book.size)+" · "+(book.language||"English");
  renderCatalog();
  render(false);
}
proofSelector.querySelectorAll("button").forEach(b=>b.onclick=()=>selectLayout(b.dataset.proof));
const states={pending:"No separate page decision",approved:"Page approved",revision:"Needs changes"};
function record(p=book.pages[index]){return reviews[reviewKey()]?.[p.id]||{status:"pending",notes:""}}
function persist(){try{localStorage.setItem(STORAGE,JSON.stringify(reviews));storageWorks=true;}catch(e){storageWorks=false;}els.saveState.textContent=storageWorks?"Saved in this browser":"Local storage unavailable — export reviews to save";}
function setRecord(patch){const p=book.pages[index];reviews[reviewKey()]??={};reviews[reviewKey()][p.id]={...record(p),...patch,updatedAt:new Date().toISOString()};persist();}
function status(p){return record(p).status||"pending"}
function pageStatusLabel(p){return !revised()&&status(p)==="pending"&&book.design?.status==="approved"?"Covered by book design approval":states[status(p)];}
function approvalSummary(book){
  if(hasPuzzles&&book.design?.status!=="approved")return "Try the clues and check the answer key. Under Pages, search #12 for puzzle 12 or 12 for page 12.";
  if(portrait())return book.design?.status==="approved"?"Design approved. Page notes are optional.":"Review the questions and artwork. Use Zoom page for a closer look, or search inside the book under Pages.";
  if(revised()&&book.production?.status==="print_files_ready")return proof===book.printProof.sizes[0]?"This layout is approved for paperback production. Page-specific notes are optional.":"This comparison layout keeps its own review notes. The 8½″ layout was selected for publication.";
  if(revised()&&book.printProof.captionVersion)return "Try the sounds and movements together. Each layout keeps its own review notes.";
  if(revised())return "New artwork for review. Notes and decisions are saved separately for each layout.";
  if(book.design?.status!=="approved")return "Whole-book design has not yet been approved.";
  const date=book.design.approvedAt;
  const readable=date?new Date(date+"T12:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}):"";
  return "Whole-book design approved"+(readable?" · "+readable:"")+". Page-specific decisions and notes are optional.";
}
function artStyle(node,art){if(!art)return;if(art.cover){node.style.backgroundImage='url("'+art.src+'")';node.style.backgroundSize="213.6% 210%";node.style.backgroundPosition="3.35% 2.6%";return;}if(!art.grid){node.style.backgroundImage='url("'+art.src+'")';node.style.backgroundSize="cover";node.style.backgroundPosition="center";return;}const {src,grid,index}=art;node.style.backgroundImage='url("'+src+'")';node.style.backgroundSize=(grid*100)+"% "+(grid*100)+"%";node.style.backgroundPosition=(index%grid)*100/(grid-1)+"% "+Math.floor(index/grid)*100/(grid-1)+"%";}
function thumbArt(p){const n=document.createElement("div");n.className="thumb-img";if(revised())n.append(printImage(book,book.pages.indexOf(p),proof,true));else if(p.art)artStyle(n,p.art);else if(p.type==="back"){n.classList.add("back");n.textContent="BACK";}else{n.style.background=p.paper||"#e3e9dc";}return n;}
function isInterior(p){return p.type!=="cover"&&p.type!=="back"}
function loc(p){return isInterior(p)?"Page "+p.number:p.type==="cover"?"Front cover":"Back cover"}
function normalized(value){
  return String(value??"").toLowerCase().replace(/[’']/g,"").replace(/\s+/g," ").trim();
}
function findPages(){
  const q=normalized(els.search.value),f=els.filter.value;
  const puzzle=hasPuzzles&&q.match(/^(?:p(?:uzzle)?\s*#?|#)\s*(\d+)$/);
  const number=portrait()&&!hasPuzzles&&q.match(/^(?:q(?:uestion)?\s*|#)0*(\d+)$/);
  return book.pages.map((p,i)=>({p,i})).filter(({p})=>{
    if(f!=="all"&&status(p)!==f)return false;
    if(!q)return true;
    if(puzzle)return p.puzzleNumber===+puzzle[1];
    if(number){
      const range=String(p.range||"").replace(/,/g,"").match(/\d+/g);
      return range&&+range[0]<=+number[1]&&+number[1]<=+range.at(-1);
    }
    if(/^\d+$/.test(q))return p.number===+q;
    return [p.label,p.chapter,loc(p),pageDetail(p),p.searchText].some(x=>normalized(x).includes(q));
  });
}
function renderThumbs(){if(sidebarMode!=="pages")return;const items=findPages();els.thumbnails.replaceChildren();if(!items.length){const m=document.createElement("div");m.className="empty-filter";m.textContent="No matching pages.";els.thumbnails.append(m);return;}const frag=document.createDocumentFragment();for(const {p,i} of items){const btn=document.createElement("button");btn.className="thumb"+(i===index?" active":"");btn.type="button";btn.dataset.index=i;btn.setAttribute("aria-label",loc(p)+(isInterior(p)?": "+p.label:"")+", "+pageStatusLabel(p));if(i===index)btn.setAttribute("aria-current","page");const info=document.createElement("div"),name=document.createElement("span"),sub=document.createElement("small"),dot=document.createElement("span");name.className="thumb-name";name.textContent=p.label;sub.textContent=isInterior(p)?loc(p)+" · "+(pageDetail(p)||p.chapter):pageStatusLabel(p);dot.className="dot "+status(p);dot.setAttribute("aria-hidden","true");info.append(name,sub);btn.append(thumbArt(p),info,dot);btn.addEventListener("click",()=>{go(i);closeSidebar();});frag.append(btn);}els.thumbnails.append(frag)}
function badge(details){
  const node=document.createElement("span");
  node.className="publication-status "+details.tone;node.textContent=details.label;return node;
}
function statusBadge(code){return badge(PUBLICATION_STATUS[code]||PUBLICATION_STATUS.not_submitted);}
function renderPublishingDetails(){
  const section=els.publishingDetails;
  const header=document.createElement("div");header.className="row";
  const heading=document.createElement("h3");heading.textContent="Book status";header.append(heading);
  const details=document.createElement("div");details.className="publication-meta";
  details.textContent=[book.author?"By "+book.author:null,book.interiorCount+" interior pages",book.size,book.language||"English",book.ageRange].filter(Boolean).join(" · ");
  const workflow=document.createElement("div");workflow.className="workflow-status";
  for(const [label,state] of [["Design",designStatus(book)],["Print production",productionStatus(book)]]){
    const row=document.createElement("div");row.className="row workflow-row";const name=document.createElement("strong");name.textContent=label;row.append(name,badge(state));workflow.append(row);
  }
  if(book.design?.approvedAt){const date=document.createElement("div");date.className="publication-meta";date.textContent="Design approved on "+book.design.approvedAt;workflow.append(date);}
  const editionTitle=document.createElement("h3");editionTitle.className="edition-heading";editionTitle.textContent="KDP editions";
  const rows=document.createElement("div");rows.className="edition-list";
  for(const edition of editionsFor(book)){
    const row=document.createElement("div");row.className="edition-row";
    const label=document.createElement("div"),name=document.createElement("strong");
    name.textContent=edition.format;label.append(name);
    if(edition.price||edition.trimSize||edition.asin||edition.isbn||edition.isbnSource||edition.submittedAt||edition.publishedAt){
      const extra=document.createElement("small");extra.textContent=[edition.trimSize,edition.price,edition.asin?"ASIN "+edition.asin:null,edition.isbn?"ISBN "+edition.isbn:edition.isbnSource?"ISBN not assigned":null,edition.isbnSource,edition.submittedAt?"Submitted "+edition.submittedAt:null,edition.publishedAt?"Published "+edition.publishedAt:null].filter(Boolean).join(" · ");label.append(extra);
    }
    row.append(label,statusBadge(edition.status));rows.append(row);
    if(edition.url&&/^https:\/\//i.test(edition.url)){
      const link=document.createElement("a");link.className="listing-link";link.href=edition.url;link.target="_blank";link.rel="noopener noreferrer";link.textContent="View "+edition.format+" listing";rows.append(link);
    }
  }
  section.replaceChildren(header,details,workflow,editionTitle,rows);
  if(book.publication?.nextStep){const next=document.createElement("div");next.className="publication-next";const title=document.createElement("strong");title.textContent="Next step";next.append(title,document.createTextNode(book.publication.nextStep));section.append(next);}
  if(book.reviewBrief){const link=document.createElement("a");link.className="listing-link";link.href=book.reviewBrief.href;link.textContent=book.reviewBrief.label;section.append(link);}
  const overall=PUBLICATION_STATUS[publicationStatus(book)]||PUBLICATION_STATUS.not_submitted;
  els.headerBookStatus.className="draft-pill "+overall.tone;
  els.headerBookStatus.replaceChildren(document.createElement("i"),document.createTextNode(" "+overall.label));
}
function renderCatalog(){
  const filter=els.bookStatusFilter.value,visible=filterBooks(BOOKS,els.bookSearch.value,filter),counts=publishingMetrics(BOOKS);
  els.libraryCount.textContent=visible.length+" of "+counts.total;
  els.countTracked.textContent=counts.total;els.countSubmitted.textContent=counts.submitted;els.countPublished.textContent=counts.published;
  document.querySelectorAll("[data-catalog-filter]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.catalogFilter===filter)));
  const frag=document.createDocumentFragment();
  for(const item of visible){
    const card=document.createElement("button");card.type="button";card.className="catalog-book"+(item.id===book.id?" active":"");
    const cover=document.createElement("span");cover.className="catalog-cover";
    const front=item.pages[0];if(item.printProof?.portrait)cover.classList.add("portrait-cover");
    if(compactPortrait(item))cover.classList.add("compact-cover");
    if(item.printProof?.sizes[0]==="8x10")cover.classList.add("eight-ten-cover");
    if(item.printProof)cover.append(printImage(item,0,item.printProof.sizes[0]));else if(front.art)artStyle(cover,front.art);else{cover.classList.add("no-art");cover.textContent="Cover pending";}
    cover.setAttribute("role","img");cover.setAttribute("aria-label",item.title+" front cover");
    const info=document.createElement("span"),title=document.createElement("strong"),meta=document.createElement("small");info.className="catalog-book-info";title.textContent=item.title;
    const edition=matchingEdition(item,filter,els.bookSearch.value);
    meta.textContent=["Book "+String(BOOKS.indexOf(item)+1).padStart(3,"0"),item.interiorCount+" pages",edition.format].filter(Boolean).join(" · ");
    const badges=document.createElement("span");badges.className="catalog-book-badges";badges.append(edition.status==="not_submitted" ? badge(designStatus(item)) : statusBadge(edition.status));info.append(title,meta,badges);
    card.setAttribute("aria-label",item.title+(item.author?", by "+item.author:"")+", "+designStatus(item).label+", "+productionStatus(item).label+", "+edition.format+", "+PUBLICATION_STATUS[edition.status].label+", open front cover");
    if(item.id===book.id)card.setAttribute("aria-current","true");
    card.append(cover,info);card.onclick=()=>{
      selectBook(item.id);
      if(location.protocol==="https:"||location.protocol==="http:"){
        const url=new URL(location.href);
        url.searchParams.set("book",item.id);
        history.replaceState(null,"",url);
      }
      closeSidebar();
    };frag.append(card);
  }
  els.catalogList.replaceChildren(frag);
  if(!visible.length){const empty=document.createElement("div");empty.className="empty-filter";empty.textContent="No books match this search.";els.catalogList.append(empty);}
  renderPublishingDetails();
  if(typeof printDownloads!=="undefined")printDownloads.show(book);
}
function switchSidebar(view){
  sidebarMode=view;const isLibrary=view==="library";
  els.libraryTab.classList.toggle("active",isLibrary);els.pagesTab.classList.toggle("active",!isLibrary);
  els.libraryTab.setAttribute("aria-selected",String(isLibrary));els.pagesTab.setAttribute("aria-selected",String(!isLibrary));
  els.libraryPanel.hidden=!isLibrary;els.pagesPanel.hidden=isLibrary;
  if(!isLibrary){renderThumbs();const current=els.thumbnails.querySelector(".active");if(current)current.scrollIntoView({block:"nearest"});}
}
function progress(){const approved=book.pages.filter(p=>status(p)==="approved").length,revision=book.pages.filter(p=>status(p)==="revision").length,total=book.pages.length;els.progressCount.textContent=approved+" / "+total;els.progressFill.style.width=(approved/total*100)+"%";els.approvedCount.textContent=approved+" individually approved";els.revisionCount.textContent=revision+" changes";els.pageApprovalSummary.textContent=approvalSummary(book);}
function groups(){if(mode==="single")return book.pages.map((_,i)=>[i]);const n=book.pages.length-2;const result=[[0]];if(n>=1)result.push([1]);for(let i=2;i<=n;i+=2)result.push(i+1<=n?[i,i+1]:[i]);result.push([n+1]);return result}
function activeGroup(){return groups().find(g=>g.includes(index))||[index]}
function go(i,animate=true){index=Math.max(0,Math.min(book.pages.length-1,Number(i)||0));render(animate)}
function step(delta){const gs=groups(),g=gs.findIndex(a=>a.includes(index)),next=gs[g+delta];if(next)go(delta>0?next[0]:next[next.length-1]);}
function createPage(p,i,spreadCount){const node=document.createElement("article");node.className="book-page "+(p.type==="cover"?"cover":isInterior(p)?"animal-page":"back-cover");node.setAttribute("aria-label",isInterior(p)?p.label+", page "+p.number:p.label);node.tabIndex=0;if(spreadCount>1&&i===index)node.classList.add("selected");if(revised()){
 node.classList.add("rendered-proof");
 node.append(printImage(book,i,proof));
}else if(p.type==="cover"){const c=document.createElement("div");c.className="page-cover-art";artStyle(c,p.art);node.append(c);}else if(isInterior(p)){node.style.setProperty("--paper",p.paper);const title=document.createElement("div");title.className="animal-word"+(p.label.length>15?" long":"");title.textContent=p.label.toUpperCase();const art=document.createElement("div");art.className="page-art";if(p.art){artStyle(art,p.art);art.setAttribute("role","img");art.setAttribute("aria-label","Concept illustration of "+p.label);}else{art.classList.add("art-missing");const text=document.createElement("div");text.innerHTML="<strong>Artwork pending</strong><small>Illustration will be added for review.</small>";art.append(text);}const num=document.createElement("span");num.className="page-num";num.textContent=p.number;node.append(title,art,num);}else{const title=document.createElement("div");title.className="back-title";title.textContent=book.backCopy?.heading||book.title;const blurb=document.createElement("p");blurb.textContent=book.backCopy?.description||book.subtitle||"";const brand=document.createElement("div");brand.className="brand-line";brand.textContent=book.title.toUpperCase();node.append(title,blurb,brand);}
node.addEventListener("click",()=>{if(Date.now()<(window.__suppressUntil||0))return;if(spreadCount>1&&i!==index){go(i,false);}else{step(1);}});node.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();if(spreadCount>1&&i!==index)go(i,false);else step(1);}});return node;}
function render(animate){const p=book.pages[index],g=activeGroup(),gs=groups(),gi=gs.findIndex(a=>a.includes(index)),isFirst=gi===0,isLast=gi===gs.length-1;els.chapter.textContent=[p.chapter,pageDetail(p)].filter(Boolean).join(" · ").toUpperCase();els.currentTitle.textContent=p.type==="cover"?book.title:p.label;els.bookStage.className="book-stage"+(g.length>1?" spread":"")+(animate?" turn-in":"");els.bookStage.replaceChildren(...g.map(i=>createPage(book.pages[i],i,g.length)));els.pagePosition.textContent=g.length===2?"Pages "+book.pages[g[0]].number+"–"+book.pages[g[1]].number+" of "+book.interiorCount:isInterior(p)?"Page "+p.number+" of "+book.interiorCount:p.label;els.scrubber.max=book.pages.length-1;els.scrubber.value=index;els.prev.disabled=els.prevBottom.disabled=els.first.disabled=isFirst;els.next.disabled=els.nextBottom.disabled=els.last.disabled=isLast;els.approveNext.disabled=false;els.approveNext.innerHTML=index===book.pages.length-1?"Approve back cover <span>✓</span>":"Approve &amp; next <span>→</span>";els.singleBtn.classList.toggle("active",mode==="single");els.spreadBtn.classList.toggle("active",mode==="spread");els.singleBtn.setAttribute("aria-pressed",mode==="single");els.spreadBtn.setAttribute("aria-pressed",mode==="spread");renderReview();renderThumbs();progress();const current=els.thumbnails.querySelector(".active");if(current&&sidebarMode==="pages"&&window.innerWidth>850)current.scrollIntoView({block:"nearest"});}
function renderReview(){const p=book.pages[index],r=record(p);els.reviewTitle.textContent=isInterior(p)?p.label+" · Page "+p.number:p.label;els.reviewStatus.className="status "+(!revised()&&status(p)==="pending"&&book.design?.status==="approved"?"approved":status(p));els.reviewStatus.replaceChildren(document.createElement("i"),document.createTextNode(" "+pageStatusLabel(p)));els.reviewBookApproval.textContent=approvalSummary(book);els.notes.value=r.notes||"";els.artStatus.textContent=portrait()?[book.size,"Color paperback",pageDetail(p),"Screen proof"].filter(Boolean).join(" · "):revised()?(proof+"″ square · "+(isInterior(p)?book.printProof.dpi+" ppi in print":"Revised cover")+" · Screen preview"):p.type==="back"?"Draft back-cover text · final artwork pending":p.art?"Concept illustration · not print-ready":"Artwork pending · text layout only";els.saveState.textContent=storageWorks?"Saved in this browser":"Export reviews to save";els.resetBtn.disabled=status(p)==="pending";}
function setDecision(value,advance=false){setRecord({status:value,notes:els.notes.value});if(advance&&index<book.pages.length-1)go(index+1);else{renderReview();renderThumbs();progress();}showToast(value==="approved"?"Page approval saved":value==="revision"?"Marked for changes":"Decision reset");}
function showToast(msg){clearTimeout(toastTimer);els.toast.hidden=false;els.toast.textContent=msg;toastTimer=setTimeout(()=>els.toast.hidden=true,2300)}
function openSidebar(){els.sidebar.classList.add("open");els.shade.hidden=false;els.mobilePages.setAttribute("aria-expanded","true")}
function closeSidebar(){els.sidebar.classList.remove("open");els.shade.hidden=true;els.mobilePages.setAttribute("aria-expanded","false")}
function selectBook(id){book=BOOKS.find(b=>b.id===id)||BOOKS[0];index=0;els.filter.value="all";els.search.value="";els.selectedBookTitle.textContent=book.title;selectLayout(book.printProof?.sizes[0]||"original")}
function exportReviews(){const payload={schemaVersion:1,selectedLayout:proof,exportedAt:new Date().toISOString(),books:BOOKS.map(b=>({id:b.id,reviewLayout:reviewKey(b),title:b.title,author:b.author,interiorCount:b.interiorCount,design:b.design,production:b.production,publication:b.publication,pages:b.pages.map(p=>({id:p.id,label:p.label,page:p.number??p.type,status:reviews[reviewKey(b)]?.[p.id]?.status||"pending",notes:reviews[reviewKey(b)]?.[p.id]?.notes||""}))})),reviews};const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="kindle-books-reviews-"+new Date().toISOString().slice(0,10)+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);showToast("Review file exported")}
function importReviews(data){if(!data||data.schemaVersion!==1||!data.reviews||typeof data.reviews!=="object")throw Error("Choose a valid review export.");let count=0;for(const b of BOOKS)for(const size of ["original",...(b.printProof?.sizes||[])]){const key=reviewKey(b,size),source=data.reviews[key];if(!source||typeof source!=="object")continue;for(const p of b.pages){const r=source[p.id];if(!r||typeof r!=="object"||!Object.hasOwn(states,r.status)||typeof r.notes!=="string")continue;reviews[key]??={};reviews[key][p.id]={status:r.status,notes:r.notes,updatedAt:typeof r.updatedAt==="string"?r.updatedAt:new Date().toISOString()};count++;}}if(!count)throw Error("No matching reviews in that file.");persist();render(false);showToast(count+" page reviews imported")}
els.prev.onclick=els.prevBottom.onclick=()=>step(-1);els.next.onclick=els.nextBottom.onclick=()=>step(1);els.first.onclick=els.coverBtn.onclick=()=>go(0);els.last.onclick=()=>go(book.pages.length-1);els.scrubber.oninput=e=>go(e.target.value,false);els.singleBtn.onclick=()=>{mode="single";render(false)};els.spreadBtn.onclick=()=>{mode="spread";render(false)};els.focusBtn.onclick=()=>{const focused=document.body.classList.toggle("reader-focus-mode");els.focusBtn.setAttribute("aria-pressed",String(focused));els.focusBtn.textContent=focused?"Exit reader view":"Reader view";closeSidebar();};els.filter.onchange=renderThumbs;els.search.oninput=renderThumbs;els.approveBtn.onclick=()=>setDecision("approved");els.reviseBtn.onclick=()=>setDecision("revision");els.resetBtn.onclick=()=>setDecision("pending");els.approveNext.onclick=()=>setDecision("approved",true);els.notes.oninput=()=>setRecord({notes:els.notes.value});els.exportBtn.onclick=exportReviews;els.importBtn.onclick=()=>els.importFile.click();els.importFile.onchange=async()=>{const file=els.importFile.files?.[0];if(!file)return;try{importReviews(JSON.parse(await file.text()))}catch(e){showToast("Import failed: "+e.message)}finally{els.importFile.value=""}};els.mobilePages.onclick=openSidebar;els.shade.onclick=closeSidebar;els.libraryTab.onclick=()=>switchSidebar("library");els.pagesTab.onclick=()=>switchSidebar("pages");for(const tab of [els.libraryTab,els.pagesTab]){tab.onkeydown=e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();e.stopPropagation();switchSidebar(sidebarMode==="library"?"pages":"library");(sidebarMode==="library"?els.libraryTab:els.pagesTab).focus();}};}els.bookSearch.oninput=renderCatalog;els.bookStatusFilter.onchange=renderCatalog;document.querySelectorAll("[data-catalog-filter]").forEach(btn=>btn.onclick=()=>{els.bookStatusFilter.value=btn.dataset.catalogFilter;renderCatalog();});
document.addEventListener("keydown",e=>{if($("pageZoom").open||/input|textarea|select/i.test(e.target.tagName))return;if(e.key==="ArrowRight"){e.preventDefault();step(1)}if(e.key==="ArrowLeft"){e.preventDefault();step(-1)}if(e.key==="Home"){e.preventDefault();go(0)}if(e.key==="End"){e.preventDefault();go(book.pages.length-1)}if(e.key==="Escape")closeSidebar()});
els.bookStage.addEventListener("touchstart",e=>{touchStart={x:e.changedTouches[0].clientX,y:e.changedTouches[0].clientY}},{passive:true});els.bookStage.addEventListener("touchend",e=>{if(!touchStart)return;const t=e.changedTouches[0],dx=t.clientX-touchStart.x,dy=t.clientY-touchStart.y;touchStart=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.2){window.__suppressUntil=Date.now()+350;step(dx<0?1:-1)}},{passive:true});
// The enlarged reader uses the same proof and the same selected page as the workspace.
const zoom=$("pageZoom"),pane=$("zoomWindow");
let zoomWidth=0;
function setZoom(width,reset=false){
  const img=pane.firstElementChild;
  const oldWidth=img.clientWidth||1;
  const left=pane.scrollLeft+pane.clientWidth/2,top=pane.scrollTop+pane.clientHeight/2;
  zoomWidth=Math.max(pane.clientWidth,Math.min(width,Math.max(2000,2*pane.clientWidth)));
  img.style.width=zoomWidth+"px";
  $("zoomOut").disabled=zoomWidth<=pane.clientWidth;
  $("zoomIn").disabled=zoomWidth>=Math.max(2000,2*pane.clientWidth);
  const ratio=zoomWidth/oldWidth;
  pane.scrollTo(reset?0:left*ratio-pane.clientWidth/2,reset?0:top*ratio-pane.clientHeight/2);
}
function showZoomedPage(){
  const p=book.pages[index];
  $("zoomTitle").textContent=isInterior(p)?[loc(p),p.label,pageDetail(p)].filter(Boolean).join(" · "):p.label;
  $("zoomNext").disabled=index===book.pages.length-1;
  $("zoomPrev").disabled=index===0;
  pane.replaceChildren(printImage(book,index,proof));
  setZoom(zoomWidth,true);
}
$("enlarge").onclick=()=>{
  zoom.showModal();
  zoomWidth=900;
  showZoomedPage();
};
$("zoomClose").onclick=()=>zoom.close();
$("zoomPrev").onclick=()=>{go(index-1,false);showZoomedPage();};
$("zoomNext").onclick=()=>{go(index+1,false);showZoomedPage();};
$("zoomIn").onclick=()=>setZoom(zoomWidth*1.3);
$("zoomOut").onclick=()=>setZoom(zoomWidth/1.3);
$("zoomFit").onclick=()=>setZoom(pane.clientWidth,true);
window.addEventListener("resize",()=>{if(zoom.open)setZoom(zoomWidth);});
// Touch and trackpad scrolling are native. Allow mouse users to drag the paper as well.
pane.onpointerdown=e=>{
  if(e.pointerType!=="mouse"||e.button!==0)return;
  const x=e.clientX+pane.scrollLeft,y=e.clientY+pane.scrollTop;
  pane.setPointerCapture(e.pointerId);
  pane.onpointermove=m=>pane.scrollTo(x-m.clientX,y-m.clientY);
};
pane.onlostpointercapture=()=>{pane.onpointermove=null;};
selectBook(new URL(location.href).searchParams.get("book"));
