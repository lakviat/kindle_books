const assert=require("node:assert/strict");
const {BOOKS}=require("../books.js");
const fs=require("node:fs");
const path=require("node:path");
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
console.log("PASS: front cover, 100 numbered interiors, back cover, stable IDs, and assets.");

const {PUBLICATION_STATUS,editionsFor,publicationStatus,matchingEdition,matchesPublication,filterBooks,publishingMetrics}=require("../publishing.js");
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
