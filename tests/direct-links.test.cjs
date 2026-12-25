const {readFileSync}=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const doc={
  createElement(tag){return {tag,children:[],setAttribute(k,v){this[k]=v},append(...kids){this.children.push(...kids)}}},
  getElementById(id){assert.equal(id,'bookDownloads');return this.panel}
};
doc.panel=doc.createElement('div');doc.panel.replaceChildren=function(){this.children=[]};
const {PRINT_FILES,printDownloads}=vm.runInNewContext(['files.js','downloads.js'].map(f=>readFileSync(path.join(root,f),'utf8')).join('\n')+'\n;({PRINT_FILES,printDownloads})',{document:doc});
for (const [id,pair] of Object.entries(PRINT_FILES)){
  printDownloads.show({id,title:id});
  const links=doc.panel.children.filter(c=>c.tag==='a'&&c.download);
  const direct=pair.every(f=>f.direct);
  assert.equal(links.length,direct?3:0);
  if(!direct)continue;
  assert.deepEqual(links.slice(0,2).map(l=>l.download),Array.from(pair,f=>f.name));
  assert.ok(links[2].download.endsWith('_Print_Files.zip'));
  for (const a of links){
    assert.ok(a.href.startsWith(path.dirname(pair[0].base)+'/'+a.download+'?v='));
    assert.ok(a.href.includes(pair[0].sha256.slice(0,12)) || a.href.includes(pair[1].sha256.slice(0,12)));
  }
  const preview=doc.panel.children.find(c=>c.className==='dl-preview');
  assert.deepEqual(preview.children.map(a=>a.href),links.slice(0,2).map(a=>a.href));
}
console.log('PASS standalone print links and legacy download buttons');
