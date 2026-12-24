const assert=require("node:assert/strict");
const {BOOKS}=require("../books.js");
const fs=require("node:fs");
const path=require("node:path");
for(const book of BOOKS){
 assert.equal(book.pages[0].type,"cover");
 assert.equal(book.pages.at(-1).type,"back");
 const interior=book.pages.filter(p=>p.type==="animal");
 assert.equal(interior.length,book.interiorCount);
 assert.equal(book.pages.length,book.interiorCount+2);
 assert.equal(new Set(book.pages.map(p=>p.id)).size,book.pages.length);
 interior.forEach((p,i)=>assert.equal(p.number,i+1));
 for(const p of book.pages)if(p.art)assert.ok(fs.existsSync(path.join(__dirname,"..",p.art.src)),p.art.src+" missing");
}
console.log("PASS: front cover, 100 numbered interiors, back cover, stable IDs, and assets.");
