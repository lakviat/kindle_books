// The root reader and the production page use the same checked PDF parts.
const printSet=PRINT_FILES['one-million-whys'].map(f=>({...f,base:'../../'+f.base}));
const triggers=Array.from(document.querySelectorAll('button[data-get]'));
let readyURL;
async function downloadFile(trigger){
  const status=trigger.nextElementSibling;
  for(const b of triggers){b.disabled=true;b.nextElementSibling.replaceChildren();}
  const controller=new AbortController();
  const kind=trigger.dataset.get;
  try{
    let requested=kind==='zip'?printSet:printSet.filter(f=>f.kind===kind);
    if(kind==='review'){
      const result=await fetch('preflight.json?v=million2');
      if(!result.ok)throw Error('Review metadata unavailable');
      const f=(await result.json()).files.find(item=>item.name.endsWith('_Review.pdf'));
      requested=[{...f,parts:Math.ceil(f.bytes/2000000),base:'../../downloads/004/review'}];
    }
    const total=requested.reduce((n,f)=>n+f.bytes,0);
    let done=0;
    const note=document.createElement('span');
    const cancel=document.createElement('button');
    cancel.type='button';cancel.textContent='Cancel';
    cancel.onclick=()=>controller.abort();
    status.append(note,' ',cancel);
    const update=count=>{done+=count;note.textContent=done===total?'Verifying…':'Downloading '+Math.floor(100*done/total)+'%';};
    update(0);
    const items=[];
    for(const file of requested){
      const blob=await printDownloads.pdf(file,controller.signal,update);
      items.push({file,blob});
    }
    if(controller.signal.aborted)throw Error('Canceled');
    const file=items.length===2?printDownloads.zip(items):items[0].blob;
    if(readyURL)URL.revokeObjectURL(readyURL);
    readyURL=URL.createObjectURL(file);
    const save=document.createElement('a');
    save.download=items.length===2?'Million_Whys_Print_Files.zip':items[0].file.name;
    save.href=readyURL;save.textContent='Save '+save.download;
    status.replaceChildren('Verified. ',save);
    save.click();
  }catch(e){
    status.textContent=controller.signal.aborted?'Download canceled.':'Unable to verify the file. Please try again on GitHub Pages.';
    controller.abort();
  }finally{for (const b of triggers)b.disabled=false;}
}
for(const b of triggers)b.addEventListener('click',()=>downloadFile(b));
