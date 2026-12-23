// Run with node scripts/check-jessie-special.cjs. Test the actual game clock
// one frame at a time so frame rate and network timing cannot mask a bad hit.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createServer } = require('./preview.cjs');

async function check(browser, base, {team=false, dodge=false, lethal=false, second=false}) {
  const page = await browser.newPage({reducedMotion:'no-preference',
    viewport:dodge ? {width:390,height:844} : {width:1280,height:840}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/goatcounter|gc.zgo.at/, route => route.abort());
  await page.addInitScript(dodge => {
    Math.random = () => dodge ? 0 : .42;
    const raf = requestAnimationFrame;
    window.requestAnimationFrame = fn => fn.name === 'tick' ? (window.tick=fn,0) : raf(fn);
    let ms=1000;
    window.step = n => {for(let i=0;i<n;i++) tick(ms+=1000/30)};
    window.snapshot = () => window.duelSnapshot?.() || window.teamBattleSnapshot();
    // Identify film cells by sheet and crop, independent of screen resolution.
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    window.cells = [];
    CanvasRenderingContext2D.prototype.drawImage = function(image,...args) {
      if(this.canvas===document.querySelector('canvas') && image.src &&
        /(-background\.jpg|black-lotus-arena\.png)$/.test(image.src)) {
        window.lastArena=image;
      }
      if(image.src?.includes('/jessie-two-bullets/') && args.length===8) {
        cells.push([new URL(image.src).pathname.split('/').pop(),args[0],args[1]]);
      }
      return draw.call(this,image,...args);
    };
  }, dodge);
  await page.goto(base + (team ? '/team-battle/' : '/es/duel/?hero=jessie'));
  if(team) {
    if(second) {
      const jessie=page.locator('.team-option').filter({hasText:'Jessie'});
      await jessie.click();
      await jessie.click();
    }
    await page.locator('#team-start').click();
  }
  await page.waitForFunction(() => window.tick && snapshot().ready);
  await page.evaluate(lethal => {
    step(1);
    window.battleBackdrop=window.lastArena;
    if(lethal) {
      // Arrange low HP before resolution. Keep the actual strike and target rules.
      const resolve = DuelRules.Battle.prototype.resolve;
      DuelRules.Battle.prototype.resolve = function(...args) {
        this.actors[1].hp = 1;
        return resolve.apply(this,args);
      };
    }
  },lethal);
  if(second)await page.locator('[data-control="plan-1"]').click();
  await page.locator(team ? '[data-control="action-SPECIAL"]' : '#action-special').click();
  if(team)await page.locator('[data-control="target-3"]').click();
  await page.locator(team ? '#confirm' : '#confirm-action').click();
  await page.waitForFunction(() => {
    if(document.querySelector('.jessie-active'))return true;
    step(1);
    return !!document.querySelector('.jessie-active');
  });
  assert.equal(await page.locator('video, dialog').count(),0);
  const actor=second?1:0;
  let frame=0;
  const advance = async f => {
    const result = await page.evaluate(n => {step(n);return snapshot()},f-frame);
    frame=f;
    return result;
  };
  const lastCel=()=>page.evaluate(()=>cells.at(-1));
  const checkArena=async f=>{
    await page.evaluate(()=>{window.lastArena=null});
    const state=await advance(f);
    assert.ok(await page.evaluate(()=>{
      const outer=document.querySelector('.jessie-active :is(.scene-world,.arena)');
      return outer && !!battleBackdrop && lastArena===battleBackdrop &&
        getComputedStyle(outer).backgroundImage.includes(battleBackdrop.src);
    }),'battle background at frame '+f);
    return state;
  };
  await checkArena(12);
  await checkArena(80);
  await advance(115);
  assert.deepEqual(await lastCel(),['shot.webp',842,6]);
  await advance(126);
  assert.deepEqual(await lastCel(),['shot.webp',6,476]);
  const before=await advance(151);
  const first=await checkArena(157);
  const last=await advance(169);
  const a=team?3:1,b=team?2:1;
  const hp=(state,id)=>state.display.actors[id].hp;
  if(dodge){
    assert.equal(hp(before,a),hp(first,a));
    assert.equal(hp(before,b),hp(last,b));
    assert.match(await page.locator('#status').textContent(),/Esquiva|Dodge/);
  }else{
    assert.ok(hp(first,a)<hp(before,a));
    if(team)assert.equal(hp(first,b),hp(before,b));
    if(lethal){
      assert.equal(hp(first,a),0);
      assert.equal(hp(last,b),0);
    }else assert.ok(hp(last,b)<hp(first,b));
  }
  assert.equal(last.display.actors[actor].focus,false);
  assert.equal((await checkArena(206)).display.actors[actor].focus,true);
  await checkArena(245);
  assert.equal((await advance(265)).event,'cinematic');
  assert.deepEqual(await lastCel(),['detail.webp',842,476]);
  assert.notEqual((await advance(269)).event,'cinematic');
  const end=await advance(600);
  assert.equal(await page.locator('.jessie-active').count(),0);
  assert.deepEqual(end.display,end.resolved);
  assert.deepEqual(errors,[]);
  await page.close();
}

(async () => {
  const server=createServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  let browser;
  try {
    browser=await chromium.launch({channel:'chrome'});
    for(const options of [{},{dodge:true},{lethal:true},{team:true},{team:true,second:true}]) {
      await check(browser,base,options);
      console.log('Jessie OK',options);
    }
  } finally {
    await browser?.close();
    server.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
