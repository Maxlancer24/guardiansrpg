const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createServer,root}=require('./preview.cjs');
const R=require('../duel/rules.js');
// AGI 6 gives 3% dodge, not the 6% critical chance. A roll of 5 must connect.
const sample=new R.Battle('jessie',()=>.045);assert.notEqual(sample.resolve('ATTACK','REST').events.find(e=>e.actor===0&&e.type==='attack').outcome,'dodge');
for(const hero of Object.keys(R.heroes)){const battle=new R.Battle(hero,()=>.5);let result;for(let round=0;round<30;round++){result=battle.resolve(round===0?'SPECIAL':'ATTACK');if(result.finished)break;}assert.ok(result.finished);assert.ok(battle.actors.every(a=>a.hp>=0&&a.hp<=a.max));}
(async()=>{
 const out=path.join(root,'../qa/quick-duel-20261203');fs.mkdirSync(out,{recursive:true});const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const errors=[],missing=[],posts=[],checks=[];
 try{
  const page=await browser.newPage({reducedMotion:'reduce'});page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)missing.push(r.url())});page.on('request',r=>{if(r.method()==='POST')posts.push(r.url())});await page.route('**/gc.zgo.at/**',r=>r.abort());
  const ready=()=>page.waitForFunction(()=>window.duelSnapshot?.().ready&&!duelSnapshot().loading);
  const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  for(const lang of ['en','es'])for(const width of [1440,390,320]){
   const pre=lang==='es'?'/es/':'/';await page.setViewportSize({width,height:950});await page.goto(base+pre);await page.locator('.qd-home').waitFor();assert.equal(await page.locator('.qd-hero').count(),3);await fit();
   await page.locator('.qd-zoe').click();await ready();assert.equal(await page.evaluate(()=>duelSnapshot().key),'zoe');await fit();assert.ok(!await page.locator('#usage-consent').isChecked());
   for(const hero of ['jessie','garrick']){await page.locator('#change-hero').click();await page.locator('.hero-choice').filter({has:page.locator('h2',{hasText:hero==='jessie'?'Jessie':'Garrick'})}).click();await ready();assert.equal(await page.evaluate(()=>duelSnapshot().key),hero);await fit();}
   checks.push(lang+' '+width);
  }
  // Every selected Hunt atlas and background renders, including the shared Reaper sheet and casting Wisp.
  await page.setViewportSize({width:390,height:950});await page.goto(base+'/es/duel/');const enemies=await page.evaluate(()=>DuelEnemies);assert.equal(enemies.length,12);
  for(const enemy of enemies){await page.evaluate(e=>window.DuelEnemies=[e],enemy);await page.locator('.hero-choice').first().click();await ready();assert.equal(await page.evaluate(()=>duelSnapshot().enemy),enemy.id);await page.locator('.fighter img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));await fit();
   if(enemy.attack.kind==='cast'||enemy.id===enemies[0].id)await page.screenshot({path:path.join(out,enemy.id+'.png')});
   await page.locator('#change-hero').click();}
  await page.evaluate(es=>window.DuelEnemies=es,enemies);
  // Real controls, special ability, damage, victory/defeat, and a different enemy on replay.
  await page.clock.install();await page.locator('.hero-choice').first().click();await ready();const firstEnemy=await page.evaluate(()=>duelSnapshot().enemy);
  for(let round=0;round<18;round++){
   await page.locator(round===0?'#action-special':'#action-attack').click();await page.locator('#confirm-action').click();
   for(let n=0;n<5;n++){await page.clock.runFor(7000);if(await page.evaluate(()=>duelSnapshot().ready||duelSnapshot().result!==undefined&&duelSnapshot().result!==null))break;}
   if(await page.locator('#scene-replay').isVisible())break;
  }
  assert.ok(await page.locator('#scene-replay').isVisible(),'battle reaches a result');await page.locator('#scene-replay').click();await ready();assert.notEqual(await page.evaluate(()=>duelSnapshot().enemy),firstEnemy);assert.equal(await page.evaluate(()=>duelSnapshot().display.round),1);
  // Failed asset load returns to the selector and can be retried without a broken fight.
  const retry=await browser.newPage();await retry.route('**/assets/quick-duel-20261203/*background.jpg',r=>r.abort());await retry.goto(base+'/es/duel/?hero=zoe');await retry.waitForFunction(()=>window.duelSnapshot&&!duelSnapshot().loading);assert.ok(await retry.locator('#game-screen').isHidden());assert.ok((await retry.locator('#selection-status').innerText()).includes('reintentar'));await retry.unroute('**/assets/quick-duel-20261203/*background.jpg');await retry.locator('.hero-choice').last().click();await retry.waitForFunction(()=>duelSnapshot().ready);await retry.close();
  const shot=await browser.newPage({reducedMotion:'reduce'});for(const width of [1440,390]){await shot.setViewportSize({width,height:1000});await shot.goto(base+'/es/');await shot.locator('.qd-home img').evaluateAll(imgs=>Promise.all(imgs.map(i=>{i.loading='eager';return i.decode()})));await shot.locator('.qd-home').screenshot({path:path.join(out,'home-'+width+'.png')});await shot.goto(base+'/es/duel/?hero=zoe');await shot.waitForFunction(()=>duelSnapshot().ready);await shot.screenshot({path:path.join(out,'battle-'+width+'.png')});}await shot.close();
  assert.deepEqual(errors,[]);assert.deepEqual([...new Set(missing)],[]);assert.deepEqual(posts,[],'No account or feedback writes during demo');console.log(JSON.stringify({checks,enemies:enemies.length,errors,missing,posts,out}));
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exit(1)});
