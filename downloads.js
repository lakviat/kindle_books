"use strict";
// The web reader loads small preview images. Only explicit downloads fetch the original print files.
const printDownloads = (()=>{
  const mb = bytes => (bytes/1000000).toFixed(1)+" MB";
  const sum = files => files.reduce((total,f)=>total+f.bytes,0);
  const all = Object.values(PRINT_FILES).flat();
  let selected, active, ready, readyName, expiry;
  function el(tag,cls,content){
    const a=document.createElement(tag);
    if(cls)a.className=cls;
    if(content)a.textContent=content;
    return a;
  }
  async function pdf(file,signal,report){
    const output=new Uint8Array(file.bytes);
    let next=0;
    async function worker(){
      while(next<file.parts){
        const i=next++;
        const url=file.base+"/part-"+String(i).padStart(3,"0")+"?v="+file.sha256.slice(0,12);
        let part;
        for(let attempt=0;;attempt++){
          try {
            const r=await fetch(url,{signal,cache:attempt?"reload":"default"});
            if(!r.ok)throw Error("Fetch "+r.status);
            part=new Uint8Array(await r.arrayBuffer());
            if(part.length!==Math.min(2000000,file.bytes-i*2000000))throw Error("Incorrect part length");
            break;
          }catch(error){if(attempt>=1||signal.aborted)throw error}
        }
        output.set(part,i*2000000);
        report(part.length);
      }
    }
    await Promise.all([worker(),worker(),worker()]);
    if(!globalThis.crypto?.subtle)throw Error("Secure connection required");
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",output)),n=>n.toString(16).padStart(2,"0")).join("");
    if(hash!==file.sha256)throw Error("Integrity mismatch");
    return new Blob([output],{type:"application/pdf"});
  }
  // Store each PDF verbatim. PDF image data is already compressed.
  function zip(entries){
    const records=[],index=[];let offset=0,indexLength=0;
    if(entries.length>65535)throw Error("Too many files");
    for(const {file,blob} of entries){
      const name=new TextEncoder().encode(file.name);
      const b=new Uint8Array(30+name.length), h=new DataView(b.buffer);
      h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);
      h.setUint16(12,33,true);h.setUint32(14,file.crc,true);
      h.setUint32(18,file.bytes,true);h.setUint32(22,file.bytes,true);
      h.setUint16(26,name.length,true);b.set(name,30);
      const m=new Uint8Array(46+name.length),v=new DataView(m.buffer);
      v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);
      m.set(b.subarray(4,30),6);v.setUint32(42,offset,true);m.set(name,46);
      index.push(m);indexLength+=m.length;
      records.push(b,blob);offset+=b.length+file.bytes;
    }
    if(offset+indexLength>0xffffffff)throw Error("Archive too large");
    const end=new Uint8Array(22),h=new DataView(end.buffer);
    h.setUint32(0,0x06054b50,true);h.setUint16(8,entries.length,true);h.setUint16(10,entries.length,true);
    h.setUint32(12,indexLength,true);h.setUint32(16,offset,true);
    return new Blob([...records,...index,end],{type:"application/zip"});
  }
  function clearReady(){
    if(ready)URL.revokeObjectURL(ready);
    ready=null;readyName=null;clearTimeout(expiry);
  }
  function update(){
    if(!active)return;
    const status=document.getElementById("transferStatus");
    if(status)status.textContent=active.label+" · "+Math.floor(active.done*100/active.total)+"%";
    const bar=document.getElementById("transferBar");if(bar)bar.value=active.done;
  }
  async function run(files,label,name){
    if(active)return;
    clearReady();
    const job={label,controller:new AbortController(),total:sum(files),done:0};
    active=job;show(selected);
    let msg="";
    try{
      const list=[];
      for(const file of files){
        const blob=await pdf(file,job.controller.signal,n=>{job.done+=n;update()});
        list.push({file,blob});
      }
      if(!job.controller.signal.aborted){
        readyName=name;
        ready=URL.createObjectURL(list.length===1?list[0].blob:zip(list));
        expiry=setTimeout(()=>{clearReady();show(selected)},300000);
      }
    }catch(e){
      msg=job.controller.signal.aborted?"Download canceled.":location.protocol==="file:"?
        "Open GitHub Pages to download print files.":"Could not verify the complete file. Please try again.";
      job.controller.abort();
    }finally{active=null;show(selected,msg)}
    if(ready)document.getElementById("savePrintFile").click();
  }
  // Native links keep the save gesture on mobile and allow HTTP range requests.
  // Older titles and the full collection can still use the verified part reader.
  function directURL(items,name){
    if(!items.length || items.length>2 || !items.every(f=>f.direct))return "";
    const dir=items[0].base.split("/").slice(0,-1).join("/");
    if(!items.every(f=>f.base===dir+"/"+f.kind))return "";
    return dir+"/"+encodeURIComponent(name)+"?v="+items.map(f=>f.sha256.slice(0,12)).join("-");
  }
  function show(b,msg=""){
    selected=b;
    const host=document.getElementById("bookDownloads");
    const files=PRINT_FILES[b.id]||[];
    host.replaceChildren();host.hidden=!files.length;
    if(!files.length)return;
    const title=el("h3","","Download print files");
    const kind=b.design?.status==="approved"?"Approved edition":"Review proof";
    const sub=el("p","dl-meta",kind+" · "+b.size);
    host.append(title,sub,el("strong","dl-title",b.title));
    const direct=files.every(f=>f.direct);
    if(direct)host.append(el("p","dl-meta","Download the two PDFs separately for KDP. No ZIP required."));
    function row(label,items,name,style=""){
      const url=items===all?"":directURL(items,name);
      const btn=el(url?"a":"button","dl-item "+style);
      if(url){
        btn.href=url;
        btn.download=name;
      }else{
        btn.type="button";
        btn.disabled=!!active;
        btn.onclick=()=>run(items,label,name);
      }
      btn.append(el("span","",label),el("small","",mb(sum(items))),el("span","dl-arrow","↓"));
      btn.setAttribute("aria-label","Download "+label+" for "+(items===all?"all books":b.title)+", "+mb(sum(items)));
      host.append(btn);
    }
    for(const f of files)row(f.kind==="interior"?"Interior PDF":"Cover PDF",[f],f.name,direct?"dl-primary":"");
    row("Both PDFs · ZIP",files,files[0].name.replace(/_Interior.*$/,"_Print_Files.zip"),direct?"":"dl-primary");
    if(direct){
      const preview=el("p","dl-preview","Open in browser");
      for(const f of files){
        const a=el("a","",f.kind==="interior"?"Interior":"Cover");
        a.href=directURL([f],f.name);a.target="_blank";a.rel="noopener";
        a.setAttribute("aria-label","Open "+f.kind+" PDF for "+b.title+" in a new tab");
        preview.append(a);
      }
      host.append(preview);
    }
    if(all.length>files.length && sum(all)<=500000000)row("All books · ZIP",all,"Nora_Books_Library.zip","dl-all");
    if(active){
      const note=el("p","dl-notice");note.id="transferStatus";note.setAttribute("role","status");
      const progress=el("progress","");progress.id="transferBar";progress.max=active.total;progress.setAttribute("aria-label","Print file progress");
      const cancel=el("button","dl-cancel","Cancel");cancel.type="button";cancel.onclick=()=>active?.controller.abort();
      host.append(note,progress,cancel);update();
    } else if(ready){
      const save=el("a","dl-save","Save again · "+readyName);
      save.id="savePrintFile";save.href=ready;save.download=readyName;
      host.append(el("p","dl-notice","File verified. If the download didn’t start, use the link below."),save);
    } else if(msg){
      const notice=el("p","dl-notice",msg);notice.setAttribute("role","status");host.append(notice);
    }
  }
  return {show,pdf,zip,directURL};
})();
