// Run with Node 20+. Outputs no files unless an output directory is supplied.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.join(__dirname,"..");
let calls=0,corrupt=false;
const dispatcher={Blob,crypto:require('node:crypto').webcrypto,TextEncoder,fetch:async (url)=>{
 const part=fs.readFileSync(path.join(root,url.split("?")[0]));if(corrupt)part[0]^=1;calls++;
 return {ok:true,arrayBuffer:async()=>part.buffer.slice(part.byteOffset,part.byteOffset+part.length)};
}};
const {BOOKS,PRINT_FILES,printDownloads}=vm.runInNewContext(["books.js","whys.js","express.js","million.js","files.js","downloads.js"].map(x=>fs.readFileSync(path.join(root,x),"utf-8")).join("\n")+"\n;({BOOKS,PRINT_FILES,printDownloads})",dispatcher);
(async()=>{
 const packed=[];
 for(const b of BOOKS){
   const files=PRINT_FILES[b.id],pairs=[];
   assert.equal(files.length,2);
   for(const file of files){
     const blob=await printDownloads.pdf(file,new AbortController().signal,()=>{});
     assert.equal(blob.size,file.bytes);
     assert.equal(await blob.slice(0,5).text(),"%PDF-");
     pairs.push({file,blob});
     console.log("PASS SHA-256",file.name,file.bytes);
   }
   packed.push(...pairs);
   const both=printDownloads.zip(pairs);
   if(process.argv[2])fs.writeFileSync(path.join(process.argv[2],b.id+".zip"),Buffer.from(await both.arrayBuffer()));
 }
 const total=printDownloads.zip(packed);
 if(process.argv[2])fs.writeFileSync(path.join(process.argv[2],"library.zip"),Buffer.from(await total.arrayBuffer()));
 console.log("PASS all print files",calls,"pieces",total.size,"archive bytes");
 corrupt=true;
 await assert.rejects(printDownloads.pdf(packed.at(-1).file,new AbortController().signal,()=>{}),/Integrity mismatch/);
 console.log("PASS corruption prevented");
})().catch(error=>{console.error(error);process.exit(1)});
