const assert=require("node:assert/strict");
const {BOOKS}=require("../books.js");
const fs=require("node:fs");
const path=require("node:path");
for(const script of ["whys.js","express.js","million.js"]){
 require("node:vm").runInNewContext(fs.readFileSync(path.join(__dirname,"..",script),"utf-8"),{BOOKS});
}
for(const book of BOOKS){
 assert.equal(book.pages[0].type,"cover");
 assert.equal(book.pages.at(-1).type,"back");
 const interior=book.pages.filter(p=>p.type!=="cover"&&p.type!=="back");
 assert.equal(interior.length,book.interiorCount);
 assert.equal(book.pages.length,book.interiorCount+2);
 assert.equal(new Set(book.pages.map(p=>p.id)).size,book.pages.length);
 interior.forEach((p,i)=>assert.equal(p.number,i+1));
 for(const p of book.pages)if(p.art)assert.ok(fs.existsSync(path.join(__dirname,"..",p.art.src)),p.art.src+" missing");
}
console.log("PASS: front cover, numbered interiors, back cover, stable IDs, and assets.");

const {PUBLICATION_STATUS,designStatus,productionStatus,editionsFor,publicationStatus,matchingEdition,matchesPublication,filterBooks,publishingMetrics}=require("../publishing.js");
assert.equal(new Set(BOOKS.map(b=>b.id)).size,BOOKS.length,"Book IDs must be unique");
for(const b of BOOKS){
 const editions=editionsFor(b);
 assert.equal(new Set(editions.map(e=>e.format)).size,editions.length,"Edition formats must be unique per book");
 for(const edition of editions)assert.ok(Object.hasOwn(PUBLICATION_STATUS,edition.status),"Unknown publication status");
}
const draftBook={id:"draft-test",title:"Draft test",publication:{editions:[{format:"Paperback",status:"draft"}]}};
assert.equal(publicationStatus(draftBook),"draft");
assert.ok(matchesPublication(draftBook,"draft"));
assert.ok(!matchesPublication(draftBook,"history"));
assert.equal(publishingMetrics(BOOKS).total,BOOKS.length);
assert.equal(filterBooks(BOOKS,"100 animals","all").length>=1,true);
const mixed={id:"mixed",title:"Multiple editions",publication:{editions:[
 {format:"Paperback",status:"published",isbn:"12345"},
 {format:"Hardcover",status:"submitted"},
 {format:"Kindle eBook",status:"draft"}
]}};
assert.equal(matchingEdition(mixed,"submitted").format,"Hardcover");
assert.equal(matchingEdition(mixed,"all","ebook").status,"draft");
assert.equal(filterBooks([mixed],"12345","published").length,1);
assert.equal(filterBooks([mixed],"hardcover","published").length,0);
assert.equal(filterBooks([mixed],"","history").length,1);
assert.equal(filterBooks([{publication:{editions:[{format:"Paperback",status:"archived",submittedAt:"2026-01-01"}]}}],"","history").length,1);
const fakeCatalog=Array.from({length:100},(_,i)=>({id:"test-book-"+i,title:"Test book "+i,publication:{editions:[{format:"Paperback",status:i<10?"published":i<25?"in_review":i<40?"submitted":"draft"}]}}));
assert.equal(filterBooks(fakeCatalog,"","history").length,40);
assert.deepEqual(publishingMetrics(fakeCatalog),{total:100,submitted:30,published:10});
assert.equal(filterBooks(fakeCatalog,"test book 12","submitted").length,1);
assert.equal(filterBooks(fakeCatalog,"","draft").length,60);
console.log("PASS: truthful edition status, status filters, and a 100-book catalog.");

const approvedBook=BOOKS.find(b=>b.id==="my-first-100-animals-v1");
assert.equal(approvedBook.design.approvedAt,"2026-12-24");
assert.equal(approvedBook.author,"Nora Books");
assert.equal(approvedBook.size,"8.5 × 8.5 in");
assert.equal(approvedBook.ageRange,"3–5 years");
const paperback=editionsFor(approvedBook).find(e=>e.format==="Paperback");
assert.equal(paperback.price,"$19.99 US");
assert.equal(paperback.trimSize,approvedBook.size);
assert.equal(paperback.isbnSource,"Free KDP ISBN");
assert.equal(paperback.isbn,"9798156532650");
assert.equal(paperback.submittedAt,"2026-12-24");
assert.equal(filterBooks(BOOKS,"Nora Books","all").includes(approvedBook),true);
assert.equal(filterBooks(BOOKS,"free kdp isbn","submitted").includes(approvedBook),true);
assert.equal(designStatus(approvedBook).label,"Design approved");
assert.equal(productionStatus(approvedBook).label,"Print files ready");
assert.equal(publicationStatus(approvedBook),"in_review");
assert.equal(matchesPublication(approvedBook,"in_review"),true);
assert.equal(matchesPublication(approvedBook,"draft"),false,"Submitted paperback is past draft status");
assert.equal(matchesPublication(approvedBook,"submitted"),true);
assert.equal(matchesPublication(approvedBook,"history"),true);
assert.equal(matchesPublication(approvedBook,"published"),false);
for(const text of ["Design approved","Print files ready","Submitted to KDP","In review","In KDP review"]){
 assert.ok(filterBooks(BOOKS,text,"all").includes(approvedBook));
}
for(const filter of ["design:approved","production:print_files_ready","submitted"]){
 assert.ok(filterBooks(BOOKS,"",filter).includes(approvedBook));
}
assert.ok(!filterBooks(BOOKS,"","design:pending").includes(approvedBook));
assert.ok(!filterBooks(BOOKS,"","draft").includes(approvedBook));
console.log("PASS: shared book design approval, print production, and KDP submission are independent and searchable.");

const proof=approvedBook.printProof;
assert.ok(proof.captionVersion);
assert.ok(proof.coverVersion);
assert.equal(approvedBook.pages.filter(p=>p.sound).length,100);
for(const p of approvedBook.pages.slice(1,-1)){
 assert.ok(p.sound&&p.sound.length<=25&&p.sound.trim()===p.sound,p.label+" read-aloud line");
}
for(const [name,line] of [["Cat","Meow, meow!"],["Cheetah","Chirp, chirp!"],["Tree Frog","Chack, chack!"],["Octopus","Curl all eight arms!"],["Barn Owl","Screeeech!"],["Garden Snail","Glide quietly."]]){
 assert.equal(approvedBook.pages.find(p=>p.label===name).sound,line);
}
console.log("PASS: short read-aloud cues for all 100 animal pages, including quiet movements.");
assert.deepEqual(proof.sizes,["8.5","6"]);
assert.ok(proof.dpi>=300);
for (const i of approvedBook.pages.keys()){
 const file=path.join(__dirname,"..",proof.directory,String(i).padStart(3,"0")+".jpg");
 assert.ok(fs.statSync(file).size>1000,file);
}
console.log("PASS: all 102 revised print proof pairs, including covers.");

const whys=BOOKS.find(b=>b.id==="1000-whys");
assert.equal(whys.interiorCount,176);
const prompts=whys.pages.flatMap(p=>p.searchText?p.searchText.split("\n"):[]);
assert.equal(prompts.length,1000);
assert.equal(new Set(prompts.map(v=>v.split("?")[0].replace(/^\d+\. /,""))).size,1000);
prompts.forEach((s,i)=>assert.ok(s.startsWith((i+1)+". ")&&s.includes("? ")));
whys.pages.forEach((_,i)=>assert.ok(fs.existsSync(path.join(__dirname,"..",whys.printProof.directory,String(i).padStart(3,"0")+".webp"))));
assert.equal(publicationStatus(whys),"in_review");
assert.equal(designStatus(whys).label,"Design review pending");
console.log("PASS 1,000 questions, full page set and design review status");

const express=BOOKS.find(b=>b.id==="midnight-cookie-express");
assert.equal(BOOKS[2],express);
assert.equal(express.title,"The Midnight Cookie Express");
assert.equal(express.author,"Nora Books");
assert.equal(express.interiorCount,80);
assert.equal(express.printProof.sizes[0],"6x9");
assert.equal(express.printProof.extension,"webp");
assert.ok(express.printProof.portrait);
assert.equal(designStatus(express).label,"Design review pending");
assert.equal(productionStatus(express).label,"New proofs for review");
assert.equal(publicationStatus(express),"not_submitted");
assert.match(editionsFor(express).find(e=>e.format==="Paperback").price,/^\$14\.99\b/);
const puzzles=express.pages.filter(p=>p.puzzleNumber);
assert.equal(puzzles.length,60);
puzzles.forEach((p,i)=>{
 assert.equal(p.puzzleNumber,i+1);
 assert.ok(p.label&&p.searchText&&p.chapter,"Missing puzzle metadata for "+p.puzzleNumber);
});
for(const i of express.pages.keys()){
 const file=path.join(__dirname,"..",express.printProof.directory,String(i).padStart(3,"0")+".webp");
 assert.ok(fs.statSync(file).size>1000,file);
}
console.log("PASS 60 numbered puzzles, 80 pages, 2 covers and proposed paperback details");

const million=BOOKS.find(b=>b.id==='one-million-whys');
assert.equal(million.title,'I Have a Million Whys!');
assert.equal(million.subtitle,'40 Amazing Science Questions for Curious Kids');
assert.equal(million.interiorCount,64);
assert.equal(million.printProof.sizes[0],'8x10');
assert.equal(million.ageRange,'3–7 years');
assert.equal(publicationStatus(million),'not_submitted');
assert.equal(designStatus(million).label,'Design review pending');
assert.equal(million.publication.editions[0].price,'$16.99 US proposed');
const manuscript=JSON.parse(fs.readFileSync(path.join(__dirname,'../production/004/book.json'),'utf8'));
assert.equal(manuscript.topics.length,20);
assert.equal(new Set(manuscript.topics.flatMap(t=>[t.q,t.q2])).size,40);
for(const t of manuscript.topics){
  assert.equal(million.pages[t.p].label,t.q);
  assert.equal(million.pages[t.p+1].label,t.q2);
  for (const text of [t.a,t.a2,t.play]) assert.ok(million.pages[t.p+1].searchText.includes(text),text);
}
assert.equal(manuscript.experiments.length,3);
assert.equal(manuscript.quiz.length,6);
for(const i of million.pages.keys())assert.ok(fs.statSync(path.join(__dirname,'..',million.printProof.directory,String(i).padStart(3,'0')+'.webp')).size>1000);
assert.ok(fs.existsSync(path.join(__dirname,'..',million.reviewBrief.href)));
console.log('PASS Book 004: 40 unique questions, 64 pages, 66 previews, correct review status');
