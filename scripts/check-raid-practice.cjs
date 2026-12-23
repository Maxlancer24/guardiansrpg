// node scripts/check-raid-practice.cjs
const assert=require('node:assert/strict');
const {RaidPractice}=require('../raid-practice/rules.js');
const rng=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const a=new RaidPractice('vareth',rng(1));
const first=a.resolve({act:'special'});
assert.equal(first.initial.used,false);
assert.equal(first.final.used,true);
assert.equal(first.final.units[0].focus,true);
assert.throws(()=>a.resolve({act:'special'}));
assert.equal(a.boss.banked_flame.ready_round,3);
assert.equal(a.boss.banked_flame.bonus_pct,80);
const wounded=a.party[1];
wounded.hp=wounded.max-65;
const second=a.resolve({act:'attack',potion:wounded.id});
assert.equal(second.events[0].type,'potion');
assert.equal(second.events[0].amount,50);
assert.equal(second.final.potions,1);
assert.equal(a.boss.banked_flame.bonus_pct,80-20*a.boss.banked_flame.contributors.length);
assert(a.breath);
assert(a.resolve(a.advice()).events.some(e=>e.attack_kind==='ashen-breath'));
const knocked=new RaidPractice('mordane',rng(2));
knocked.party[0].hp=0;
knocked.prepare();
assert.equal(knocked.advice().act,'watch');
assert.throws(()=>knocked.resolve({act:'attack'}));
assert.equal(knocked.resolve(knocked.advice()).final.round,2);
const trials=300;
for(const id of ['vareth','eirwen','mordane']){
 const results=[];
 for(const guided of [true,false]){
  let wins=0,mechanic=0,rounds=0;
  for(let seed=1;seed<=trials;seed++){
   const game=new RaidPractice(id,rng(seed));
   // Check complete animation states on the first ten seeds per strategy.
   if(seed>10)game.snapshot=()=>null;
   let seen=false;
   while(!game.winner&&game.round<100){
    if(id==='eirwen')assert.equal(!!game.boss.frostbite,game.phase===2&&game.turn%2===0);
    if(id==='mordane')assert.equal(game.volley,game.phase===2&&game.turn%3===0);
    seen||=!!(game.breath||game.volley||game.boss.frostbite);
    const choice=guided?game.advice():{act:game.party[0].hp?game.pick(['attack','guard','rest']):'watch'};
    const {initial,events,final}=game.resolve(choice);
    if(seed<=10){
     assert.deepEqual(final,game.snapshot());
     for(const state of [initial,...events.map(e=>e.state),final])
       for(const u of state.units)assert(Number.isInteger(u.hp)&&u.hp>=0&&u.hp<=u.max);
    }
   }
   assert(game.winner);
   if(game.winner==='heroes'){
    wins++;
    assert.equal(game.phase,2);
    assert.equal(game.boss.hp,0);
   }else assert.equal(game.alive().length,0);
   rounds+=game.round;
   if(seen)mechanic++;
  }
  console.log(id,guided?'guided':'random basic moves',wins+'/'+trials,'wins,',mechanic,'saw mechanic,', (rounds/trials).toFixed(1),'rounds');
  if(guided)assert(mechanic>trials*.90);
  results.push(wins/trials);
 }
 assert(results[0]>=.8&&results[0]-results[1]>.20);
}
