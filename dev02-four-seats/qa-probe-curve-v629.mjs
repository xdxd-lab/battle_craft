import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSim, step, HZ, economyFor, replay, PROBE_CURVE_VERSION as newV } from './sim.mjs';
import { curveDeposit, PROBE_LOOP_START as start, PROBE_LOOP_END as end } from './probe-income-curve.mjs';
const oldV=49, seats=['N','W','S','E'];
const source=Object.fromEntries(seats.map(x=>[x,[]]));
for(const row of readFileSync(new URL('../research/BC-V6-29-PROBE-CURVE-SECONDS.csv',import.meta.url),'utf8').trim().split(/\r?\n/).slice(1)){
  const [sec,seat,,delta,total,other,,workers] = row.split(',').map(Number), a=source[seats[seat-1]];
  assert.equal(sec,a.length);
  assert.equal(other,0);
  assert(delta>=0&&delta%8===0);
  if(sec>=1) assert.equal(workers,seat===1?80:35);
  assert.equal(total,delta+(a.at(-1)?.total??0));
  a.push({delta,total});
}
for(const id of seats){
  const a=source[id];
  assert.equal(a.length,2101);
  let sum=0;
  for(let s=0;s<a.length;s++){
    const i=s<=end?s:start+1+(s-end-1)%(end-start);
    const result=curveDeposit(id,s);
    assert.equal(result,a[i].delta);
    sum+=result;
    if(s<=end) assert.equal(sum,a[s].total);
  }
  assert(Math.abs(sum-a.at(-1).total)/a.at(-1).total<.003);
}
const old=createSim({version:oldV,bots:[]}), modern=createSim({version:newV,bots:[]});
const bank=Object.fromEntries(seats.map(x=>[x,0]));
for(let tick=1;tick<= HZ*1800;tick++){
  step(old); step(modern);
  if(tick%HZ===0)for(const id of seats)bank[id]+=curveDeposit(id,tick/HZ);
  const fixed=tick<HZ*6?0:23*(Math.floor(tick/HZ)-5);
  for(const id of seats) assert.equal(modern.seats[id].gold-old.seats[id].gold,bank[id]-fixed);
}
const eliminated=createSim({version:newV,bots:[]});
eliminated.seats.N.alive=false;
for(let i=0;i<HZ*30;i++) step(eliminated);
assert.equal(eliminated.seats.N.gold,0);
assert(eliminated.seats.S.gold>0);
assert.equal(economyFor(48).probeIncome,23);
assert.equal(economyFor(49).probeIncome,23);
assert.equal(economyFor(newV).probeIncome,undefined);
console.log('Four measured seats, integer payouts through loop seam, 30-minute tick replay, prior fixed +23 and no eliminated income verified.');
