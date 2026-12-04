import assert from 'node:assert/strict';
import { createSim, step, HZ, economyFor, dimFor, padsFor, PROBE_INCOME_VERSION as prior, INCOME_CADENCE_CANDIDATE_VERSION as lab } from './sim.mjs';
const before=createSim({version:prior,bots:[]}), trial=createSim({version:lab,bots:[]});
assert.equal(lab,50);
assert.equal(dimFor(lab),dimFor(prior));
assert.equal(padsFor(lab),padsFor(prior));
const original=economyFor(prior), candidate=economyFor(lab);
for(const name of ['startGold','bonusIncome','bonusFirstMs','bonusEveryMs','probeIncome','probeFirstTick','probeEveryTicks','costs']) assert.deepEqual(candidate[name],original[name],name);
const checks=new Map([[60,[2985,4140]],[120,[6050,8395]],[240,[12255,16945]]]);
const first=[];
let last=0;
for(let tick=1;tick<=240*HZ;tick++){
  step(before);step(trial);
  if(first.length<5&&trial.seats.N.gold!==last){first.push(tick);last=trial.seats.N.gold;}
  for(const id of ['W','S','E'])assert.equal(trial.seats[id].gold,trial.seats.N.gold);
  if(checks.has(tick/HZ))assert.deepEqual([before.seats.N.gold,trial.seats.N.gold],checks.get(tick/HZ));
}
assert.deepEqual(first,[3,26,48,71,93]);
console.log('v6-29 lab: four seats, archived-rate approximation, totals and unchanged +75 / probe stream passed');
