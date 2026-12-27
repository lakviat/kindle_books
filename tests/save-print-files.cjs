// Exercise real <a download> clicks and taps in Chrome on the locally served reader.
const {chromium}=require('playwright-core');
const {readFile, mkdtemp, rm}=require('node:fs/promises');
const path=require('node:path');
const {tmpdir}=require('node:os');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const prefix='Midnight_Cookie_Express_';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const tmp=await mkdtemp(path.join(tmpdir(),'print-test-'));
  try{
    for(const mobile of [false,true]){
      const page=await browser.newPage({
        acceptDownloads:true, viewport:mobile?{width:390,height:844}:{width:1440,height:960},
        hasTouch:mobile, isMobile:mobile
      });
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto('http://127.0.0.1:8092/?book=midnight-cookie-express',{waitUntil:'domcontentloaded'});
      if(mobile)await page.locator('#mobilePages').click();
      const panel=page.locator('#bookDownloads');
      await panel.locator('a[download]').first().waitFor({state:'visible'});
      for(const suffix of ['Interior.pdf','Cover.pdf','Print_Files.zip']){
        const file=prefix+suffix;
        const link=panel.locator('a[download="'+file+'"]');
        const [save]=await Promise.all([page.waitForEvent('download'),mobile?link.tap():link.click()]);
        assert.equal(save.suggestedFilename(),file);
        const dest=path.join(tmp,file);
        await save.saveAs(dest);
        const actual=await readFile(dest);
        assert.ok(actual.equals(await readFile(path.join(root,'downloads/003',file))),file+' differed');
        console.log('PASS',mobile?'mobile tap':'desktop click',file,actual.length,'bytes');
      }
      // Click the revised title's reader controls and its publisher download page.
      const report=JSON.parse(await readFile(path.join(root,'production/004/preflight.json'),'utf8'));
      const expected=Object.fromEntries(report.files.map(f=>[f.name,f.sha256]));
      async function saveChecked(button,name){
        const [download]=await Promise.all([page.waitForEvent('download',{timeout:60000}),mobile?button.tap():button.click()]);
        assert.equal(download.suggestedFilename(),name);
        const dest=path.join(tmp,name);
        await download.saveAs(dest);
        const bytes=await readFile(dest);
        const digest=require('node:crypto').createHash('sha256').update(bytes).digest('hex');
        assert.equal(digest,expected[name]);
        console.log('PASS',mobile?'mobile':'desktop',name,digest);
      }
      await page.goto('http://127.0.0.1:8092/?book=one-million-whys',{waitUntil:'domcontentloaded'});
      await page.locator('#bookStage img[src*="million-r2/000.webp"]').waitFor();
      if(mobile)await page.locator('#mobilePages').click();
      await saveChecked(panel.locator('button[aria-label*="Interior PDF"]'),'Million_Whys_Interior.pdf');
      await page.goto('http://127.0.0.1:8092/production/004/review.html');
      assert.match(await page.locator('#remaining').innerText(),/407[.]00/);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await saveChecked(page.locator('button[data-get="cover"]'),'Million_Whys_Cover.pdf');
      await saveChecked(page.locator('button[data-get="review"]').first(),'Million_Whys_Review.pdf');
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{
    await browser.close();
    await rm(tmp,{recursive:true,force:true});
  }
})().catch(error=>{console.error(error);process.exitCode=1});
