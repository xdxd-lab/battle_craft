import assert from 'node:assert/strict';
import {createSim, step, economyFor, padsFor, HZ, SPEED_SHOP_VERSION, SPEED_INCOME_VERSION, padWorld, dimFor} from './sim.mjs';

const old=SPEED_SHOP_VERSION, next=SPEED_INCOME_VERSION, seats=['N','W','S','E'];
assert.deepEqual(padsFor(next),padsFor(old));
const a=createSim({version:old,bots:[]}), b=createSim({version:next,bots:[]});
const read=s=>seats.map(id=>s.seats[id].gold);
assert.deepEqual(read(a),Array(4).fill(960));
assert.deepEqual(read(b),Array(4).fill(0));
const payouts=[];
for(let i=1;i<=1955;i++){
  const prior=b.seats.N.gold;
  step(a,[]);step(b,[]);
  assert(read(b).every(v=>v===b.seats.N.gold));
  if(b.seats.N.gold!==prior){
    assert.equal(b.seats.N.gold-prior,35);
    payouts.push(i);
  }
  if(i===HZ*60){assert.equal(a.seats.N.gold,9600);assert.equal(b.seats.N.gold,1645);}
}
assert.deepEqual(payouts.slice(0,5),[2,42,81,120,159]);
assert.equal(payouts.at(-1),1955); // 50 periods after first: exactly 65.1 simulated seconds.
assert.equal(payouts.length,51);
assert.equal(economyFor(next).incomeEvery/HZ,1.302);

for(const [kind,expectedTick,count,price] of [['marine',159,12,150],['battlecruiser',549,10,500],['scourge',823,35,750]]){
  const state=createSim({version:next,bots:[]});
  const index=padsFor(next).findIndex(p=>p.kind===kind);
  assert(index>=0);
  const [x,z]=padWorld('N',index,dimFor(next));
  Object.assign(state.seats.N.commander,{x,z});
  const bought=[];
  while(state.tick<expectedTick) for(const e of step(state,[]))if(e.type==='buy')bought.push(e);
  assert.deepEqual(bought.map(e=>[e.tick,e.count,e.cost]),[[expectedTick,count,price]],kind);
}
console.log('Verified four opening balances, 51 exact payouts, v6-5 unchanged, and first paid Marine/BC/Scourge purchases.');
