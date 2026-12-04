import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMatchClock } from './match-clock.mjs';
import { HZ, PROBE_INCOME_VERSION, createSim, step, replay, economyFor, padsFor, dimFor } from './sim.mjs';
const V=PROBE_INCOME_VERSION, old=46, ids=['N','W','S','E'];
assert.equal(V,48);
assert.equal(HZ,30);
assert.equal(dimFor(V),dimFor(old));
assert.equal(padsFor(V),padsFor(old));
const {probeIncome,probeFirstTick,probeEveryTicks,...prior}=economyFor(V);
assert.deepEqual(prior,economyFor(old));
assert.deepEqual([probeIncome,probeFirstTick,probeEveryTicks],[23,180,30]);
const before=createSim({version:old,bots:[]}), after=createSim({version:V,bots:[]});
const checkpoints=new Map([[60,[1720,2985]],[120,[3405,6050]],[240,[6850,12255]],[600,[17035,30720]]]);
for(let tick=1;tick<=600*HZ;tick++){
  step(before);step(after);
  const count=tick>=180?Math.floor((tick-180)/30)+1:0;
  for(const id of ids)assert.equal(after.seats[id].gold-before.seats[id].gold,23*count,`tick ${tick}, seat ${id}`);
  if(checkpoints.has(tick/HZ))assert.deepEqual([before.seats.N.gold,after.seats.N.gold],checkpoints.get(tick/HZ));
}
const lost=createSim({version:V,bots:[]});lost.tick=179;lost.seats.N.alive=false;
step(lost);
assert.equal(lost.seats.N.gold,0);assert.equal(lost.seats.S.gold,23);
const paused=createSim({version:V,bots:[]});paused.tick=179;paused.mode='paused';
step(paused);assert.equal(paused.tick,179);assert.equal(paused.seats.N.gold,0);
const record=version=>({version,seed:42,bots:['W','S','E'],commands:[{tick:5,seat:'N',type:'shop',pad:0}],ticks:3600});
for(const [ver,final,events] of [[23,'bdb6ca22','6f446069'],[25,'2934af74','641bb383'],[45,'00b25a7d','71e95cfd'],[46,'7fa7362a','db7dbba6']]){
  const result=replay(record(ver));assert.deepEqual([result.final,result.events],[final,events]);
}
const newA=replay(record(V)),newB=replay(record(V));assert.deepEqual([newA.final,newA.events],[newB.final,newB.events]);
for(const rate of [.5,1,2,4]){
  const sim=createSim({version:V,bots:[]}), clock=createMatchClock({hz:HZ});
  clock.reset(0);let now=0;
  // Identical 12 simulation seconds, with recurring foreground stalls.
  const elapsed=12000/rate;
  while(now<elapsed){
    now=Math.min(now+(now%500<35?300:20),elapsed);
    clock.sample(now,rate);
    clock.drain({step:()=>step(sim),playing:()=>true,now:()=>0});
  }
  while(clock.debtTicks>=1-1e-8)clock.drain({step:()=>step(sim),playing:()=>true,now:()=>0});
  assert.equal(sim.tick,360);
  assert.equal(sim.seats.N.gold,350+7*23);
}
for (const [v,match] of [['25',46],['26',46],['27',48]]) {
  const page=readFileSync(new URL(`./battle_craft-v6-${v}.html`,import.meta.url),'utf8');
  assert(page.includes(`data-match="${match}"`));
  if (v!=='25') assert(page.includes('data-stable-pause="true"'));
}
console.log('v6-27: exact four-seat deltas, eliminated seats, 0.5×/1×/2×/4× stall recovery and four historical replay digests passed');
