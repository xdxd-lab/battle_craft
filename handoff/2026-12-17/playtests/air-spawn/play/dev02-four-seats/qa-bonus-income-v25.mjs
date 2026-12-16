import assert from 'node:assert/strict';
import { BONUS_INCOME_VERSION, createSim, step, HZ, padsFor, dimFor } from './sim.mjs';
const active=createSim({version:BONUS_INCOME_VERSION,bots:[]}), prior=createSim({version:24,bots:[]});
const expected=Array.from({length:5},(_,i)=>Math.ceil((1083+1112*i)*42*HZ/1000));
const observed=[];
let previous=0, hadControl=0, hadOldControl=0;
for(let i=1;i<=7200;i++){
  step(active);step(prior);
  const delta=active.seats.N.gold-prior.seats.N.gold;
  for(const k of ['W','S','E'])assert.equal(active.seats[k].gold,active.seats.N.gold);
  if(delta!==previous){assert.equal(delta-previous,75);observed.push(i);previous=delta;}
  if(!hadControl&&active.seats.N.gold>=6000)hadControl=i;
  if(!hadOldControl&&prior.seats.N.gold>=6000)hadOldControl=i;
}
assert.deepEqual(observed,expected);
assert.equal(previous,375);
assert.deepEqual(padsFor(25),padsFor(24));
assert.equal(dimFor(25),dimFor(24));
const one=createSim({version:25,bots:[]});one.tick=expected[0]-1;one.seats.N.alive=false;
step(one);
assert.equal(one.seats.N.gold,0);
assert.equal(one.seats.S.gold,75);
console.log({expected,seconds:expected.map(t=>t/HZ),hadControl,hadOldControl,extra:previous});
