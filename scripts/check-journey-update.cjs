const {chromium}=require('playwright');
const {createServer,root}=require('./preview.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
(async()=>{
 const report=JSON.parse(fs.readFileSync(path.join(root,'content-review-20261125.json')));
 for(const [file,hash] of Object.entries(report.sources))assert.equal(sha(path.join(root,'..',file)),hash,'Changed reviewed source: '+file);
 const sources=JSON.parse(fs.readFileSync(path.join(root,'assets/updates-20261125/mastery-sources.json')));
 for(const [file,hash] of Object.entries(sources.sources))assert.equal(sha(path.join(root,'..',file)),hash,'Changed mastery source: '+file);
 const out=path.join(root,'../qa/website-20261125');fs.mkdirSync(out,{recursive:true});
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const errors=[],missing=[],checks=[];
 try{
  const page=await browser.newPage({reducedMotion:'reduce'});page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)missing.push(r.url());});await page.route('**/gc.zgo.at/**',r=>r.abort());
  const fit=async label=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow: '+label);
  for(const lang of ['es','en'])for(const width of [1440,390,320]){
   await page.setViewportSize({width,height:950});const pre=lang==='es'?'/es/':'/';
   await page.goto(base+pre);assert.equal(await page.locator('.ed-hero .ed-button').first().getAttribute('href'),pre+'combat-guide/#combat-visual');await fit('home');
   await page.locator('.ed-hero .ed-button').first().click();await page.locator('[data-start-tutorial]').waitFor();
   await page.goto(base+pre+'combat-guide/');assert.equal(await page.locator('.ju-lesson[open]').count(),0);const compact=await page.evaluate(()=>document.documentElement.scrollHeight);
   await page.locator('[data-lessons-all]').click();assert.equal(await page.locator('.ju-lesson[open]').count(),15);const expanded=await page.evaluate(()=>document.documentElement.scrollHeight);assert.ok(expanded>compact*1.5,'Lessons reduce scrolling');
   await page.locator('[data-lessons-all]').click();assert.equal(await page.locator('.ju-lesson[open]').count(),0);
   await page.locator('.cg-toc a[href="#cg-potions"]').click();assert.ok(await page.locator('#cg-potions').locator('..').locator('.ju-lesson').evaluate(e=>e.open));
   await page.reload();assert.ok(await page.locator('#cg-potions').locator('..').locator('.ju-lesson').evaluate(e=>e.open));await fit('lesson');
   await page.goto(base+pre+'mastery/');assert.equal(await page.locator('.fg-mastery').count(),15);assert.ok(!/en preparación|in preparation|permanent choice|elección permanente/.test(await page.locator('main').innerText()));
   for(const id of ['duskgunner','saya','forestbastion']){await page.locator('[data-open-mastery="'+id+'"]').click();const card=page.locator('#mastery-'+id);assert.ok(await card.evaluate(e=>e.open));assert.equal(await card.locator('.fg-stage').count(),6);await card.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));await fit('mastery '+id);}
   await page.goto(base+pre+'player-portal/');const portal=await page.locator('main').innerText();assert.ok(portal.includes('1–26')&&portal.includes('15–26'));assert.ok(!portal.includes('scope is Chapter I')&&!portal.includes('alcance actual es el Capítulo I'));await fit('portal');
   await page.goto(base+pre+'raids/#raid-mordane');assert.ok((await page.locator('#raid-mordane').innerText()).includes('Henry'));assert.ok((await page.locator('#raid-mordane').innerText()).includes('Morgan'));await page.locator('#raid-mordane img').evaluateAll(imgs=>Promise.all(imgs.map(i=>{i.loading='eager';return i.decode();})));await fit('raid');
   await page.goto(base+pre+'gear/');const gear=await page.locator('main').innerText();assert.ok(!gear.includes('75% chance')&&!gear.includes('75% de revivirte'));assert.ok(gear.includes('Ultra Focus'));await fit('gear');
   await page.goto(base+pre+'start/#next-adventure');assert.ok((await page.locator('#next-adventure').innerText()).includes('Warden'));await fit('progress');
   checks.push({lang,width,compactCombatHeight:compact,expandedCombatHeight:expanded});
  }
  for(const width of [1440,390]){
   await page.setViewportSize({width,height:1000});
   for(const [route,anchor] of [['',''],['combat-guide/','combat-lessons'],['mastery/','mastery-saya'],['raids/','raid-mordane'],['start/','next-adventure']]){
    await page.goto(base+'/es/'+route+(anchor?'#'+anchor:''));await page.evaluate(()=>document.fonts.ready);await page.locator('.page.is-on img').evaluateAll(imgs=>Promise.all(imgs.map(i=>{i.loading='eager';return i.decode();})));
    if(anchor)await page.locator('#'+anchor).scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,(route.replace('/','')||'home')+'-'+width+'.png'),fullPage:!route});
   }
  }
  const nojs=await browser.newPage({javaScriptEnabled:false,reducedMotion:'reduce',viewport:{width:390,height:950}});
  await nojs.goto(base+'/es/combat-guide/#cg-potions');const lesson=nojs.locator('#cg-potions').locator('..').locator('.ju-lesson');await lesson.locator('summary').click();assert.ok((await lesson.innerText()).includes('Health Potion'));
  await nojs.goto(base+'/es/mastery/');await nojs.locator('#mastery-saya > summary').click();assert.ok((await nojs.locator('#mastery-saya').innerText()).includes('400.000'));await nojs.close();
  assert.deepEqual(errors,[]);assert.deepEqual([...new Set(missing)],[]);fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify({checks,errors,missing},null,2));console.log(JSON.stringify({checks,out}));
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exit(1)});
