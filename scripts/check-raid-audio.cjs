const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const server=require('./preview.cjs').createServer();
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await browser.newPage();
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))errors.push(r.status()+' '+r.url())});
 p.setDefaultTimeout(24000);
 for(const [width,path] of [[1366,'/es/'],[390,'/']]){
  await p.setViewportSize({width,height:844});
  await p.goto(base+path,{waitUntil:'domcontentloaded'});
  await p.waitForSelector('.is-on .film-link');
  const link=p.locator('.is-on .film-link');
  console.log(width,await link.innerText());
  await link.click();
  await p.waitForFunction(()=>document.querySelector('.film-player video')?.currentTime>.1);
  const info=await p.evaluate(()=>{
   const v=document.querySelector('.film-player video');
   for(const track of v.textTracks)track.mode='hidden';
   v.currentTime=96;
   return [v.videoWidth,v.duration,v.currentSrc]
  });
  console.log(info);assert.equal(info[0],width===390?1280:1920);assert(Math.abs(info[1]-99)<.1);
  await p.waitForFunction(()=>{const v=document.querySelector('.film-player video');return v.currentTime>96.1&&[...v.textTracks].every(t=>t.cues?.length===26)});
  await p.keyboard.press('Escape');
 }
 await p.goto(base+'/es/raid-practice/',{waitUntil:'load'});
 await p.evaluate(()=>{
  const M=RaidMixer.prototype,start=M.start,cue=M.cue;
  let seed=14;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  window.cues=[];
  M.start=function(id){window.mixTest=this;return start.call(this,id)};
  M.cue=function(...args){const n=this.voices.size;cue.apply(this,args);if(this.voices.size>n)cues.push(args[0])};
 });
 for(const [boss,track] of Object.entries({vareth:'vareth-demonic',eirwen:'battle-bloody-crescent',mordane:'the-last-judgement'})){
  await p.click('.'+boss);await p.waitForSelector('#battle');
  await p.waitForFunction(()=>mixTest.track.currentTime>.1&&mixTest.context.state==='running'&&mixTest.buffers.size>=7);
  const src=await p.evaluate(()=>mixTest.track.src);
  assert(src.endsWith(track+'.mp3'));console.log('playing',src);
  await p.click('#help');assert(await p.evaluate(()=>mixTest.track.paused));
  await p.keyboard.press('Escape');await p.waitForFunction(()=>!mixTest.track.paused);
  if(boss==='vareth'){
   await p.click('#sound');
   await p.locator('#music').press('Home');assert(await p.evaluate(()=>mixTest.track.paused&&mixTest.enabled));
   await p.locator('#music').press('ArrowRight');await p.waitForFunction(()=>!mixTest.track.paused);
   await p.locator('#effects').press('Home');assert(await p.evaluate(()=>!mixTest.enabled&&!mixTest.track.paused));
   await p.locator('#effects').press('End');
   await p.click('#sound');await p.click('#speed');
  }
  await p.click('#hint');await p.click('#confirm');await p.waitForSelector('#decision');
  console.log(boss,await p.evaluate(()=>cues.slice(-10)));
  await p.click('#hint');await p.click('#confirm');await p.click('#skip');
  assert(await p.evaluate(()=>mixTest.voices.size===0&&!mixTest.track.paused));
  await p.click('header .leave');assert(await p.evaluate(()=>mixTest.track.paused));
 }
 const cues=await p.evaluate(()=>window.cues);
 for(const k of ['garrick-swing','garrick-hit','zoe-throw','zoe-hit'])assert(cues.includes(k),k);
 assert.deepEqual(errors,[]);console.log('OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
