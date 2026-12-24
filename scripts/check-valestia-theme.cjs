// Verify both languages, static entry points, and pages rendered by the guide router.
const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {createServer,root}=require('./preview.cjs');
const server=createServer();
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base=process.argv[2]||'http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const errors=new Set();
 try {
  const page=await browser.newPage({reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.add(e.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))errors.add(r.status()+' '+r.url())});
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  page.setDefaultTimeout(30000);
  for(const path of ['/es/','/']){
   await page.goto(base+path,{waitUntil:'domcontentloaded'});
   await page.waitForSelector('.is-on .qd-hero');
   const ids=await page.locator('main>.page').evaluateAll(els=>els.map(e=>e.id.slice(3)));
   for(const id of ids){
    const html=fs.readFileSync(root+path+(id==='home'?'':id+'/')+'index.html','utf8');
    assert.equal(html.split('href="/valestia.css?').length,2,id);
   }
   assert.equal(await page.locator('.qd-hero').evaluateAll(els=>new Set(els.map(e=>getComputedStyle(e).backgroundImage)).size),3);
   assert.equal(await page.locator('.raid-directory a').evaluateAll(els=>new Set(els.map(e=>getComputedStyle(e).backgroundImage)).size),5);
   for(const width of [1440,768,390,320]){
    await page.setViewportSize({width,height:900});
    const issues=await page.evaluate(async({path,ids,width})=>{
     const list=[];
     document.documentElement.dataset.theme=[768,320].includes(width)?'light':'dark';
     await document.fonts.ready;
     for(const id of ids){
      const route=path+(id==='home'?'':id+'/');
      history.replaceState({},'',route);
      dispatchEvent(new PopStateEvent('popstate'));
      const el=document.querySelector('main>.page.is-on');
      if(el?.id!=='pg-'+id)list.push('route '+route);
      const excess=document.documentElement.scrollWidth-innerWidth;
      if(excess>1)list.push(route+' at '+width+'px, overflow '+excess);
     }
     return list;
    },{path,ids,width});
    issues.forEach(e=>errors.add(e));
    console.log(path,width,ids.length,'routes checked',issues.length,'issues');
   }
   await page.goto(base+path+'start/');
   await page.waitForSelector('#pg-start.is-on');
   assert.equal(await page.locator('.is-on .nv-hero').evaluate(el=>getComputedStyle(el,'::after').pointerEvents),'none');
  }
  console.log([...errors].slice(0,20));
  assert.equal(errors.size,0);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
