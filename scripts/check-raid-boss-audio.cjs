// Playwright test for the raid renderer and the actual decoded cues.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const server=require('./preview.cjs').createServer();
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const base=process.argv[2]||'http://127.0.0.1:'+server.address().port;
 try{
  const p=await browser.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await p.goto(base+'/es/raid-practice/');
  await p.evaluate(()=>{
   const init=RaidScene.prototype.reset;
   RaidScene.prototype.reset=function(s){window.scene=this;init.call(this,s)};
   const cue=RaidMixer.prototype.cue;
   RaidMixer.prototype.cue=function(...args){
    const fade=cue.apply(this,args);
    if(fade&&window.record)record.push([args[0],scene.current.age]);
    return fade;
   };
  });
  const cases={
   vareth:[['attack','fireball','flare'],['ashen-breath','inferno','scorch']],
   eirwen:[['attack','lance','shatter'],['attack2','rumble','spires'],['frostbite','frostwind','freeze']],
   mordane:[['attack','sabre','cut'],['attack2','chain','anchor'],['bombardment','broadside','blast'],['henry','sabre','hook'],['morgan','chain','shield']]
  };
  for(const [boss,list] of Object.entries(cases)){
   await p.click('.'+boss);
   await p.waitForSelector('#battle');
   await p.waitForFunction(()=>scene.mixer.context.state==='running'&&scene.mixer.pending.size===0);
   const checked=await p.evaluate(list=>{
    const s=scene,original=s.state;
    s.paused=true;
    window.setup=(kind,outcome,phase)=>{
     const state=structuredClone(original);state.phase=phase;
     const actor=['henry','morgan'].includes(kind)?kind:'boss';
     const type=kind==='frostbite'?kind:outcome==='counter'?'counter':'attack';
     const row={type,actor,target:'jessie',attack_kind:kind,state,amount:45,outcome:type==='frostbite'?null:outcome};
     s.attacks[actor]=kind==='attack2'?1:0;
     window.record=[];
     s.play({initial:state,events:[row],final:state});
    };
    let total=0;
    for(const [kind,release,contact] of list){
     const outcomes=kind==='frostbite'?['freeze']:kind==='bombardment'?['hit','braced']:['hit','dodge','parry','counter','guard-break'];
     for(const speed of [1,2,4])for(const outcome of outcomes){
      s.speed=speed;setup(kind,outcome,speed===1?1:2);
      const e=s.current,step=speed*1000/60;
      while(e.age<e.impact&&e===s.current)s.advance(step);
      if(speed===2&&['hit','counter','freeze'].includes(outcome))s.draw();
      const start=e.release??e.impact-(release==='chain'?305:190);
      const has=(k,t)=>record.filter(([key,age])=>key===k&&age>=t&&age<t+step+.01).length===1;
      const landed=outcome!=='dodge'&&!(outcome==='parry'&&e.melee);
      if(!has(release,start)||has(contact,e.impact)!==landed||
         (['guard-break','braced','parry'].includes(outcome)!==has('parry',e.impact))||
         (outcome==='dodge'&&record.some(([k])=>k===contact))||record.some(([k])=>k==='axe'))
        throw Error(JSON.stringify({kind,speed,outcome,record,start,impact:e.impact}));
      s.skip();
      if(s.mixer.voices.size)throw Error('Audio after skip');
      total++;
     }
    }
    window.record=null;
    return total;
   },list);
   console.log(boss,checked,'timing and outcome checks');
   await p.click('header .leave');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
