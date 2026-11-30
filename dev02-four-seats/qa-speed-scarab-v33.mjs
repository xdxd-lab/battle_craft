import assert from 'node:assert/strict';
import { createSim, dimFor, padWorld, padsFor, step, digest } from './sim.mjs';
import { framesAt, unitStats } from './roster.mjs';
import { SPEED_SCARAB_REFILL_FROM as V, speedScarabRefillFrame } from './speed-scarab-refill.mjs';

const measuredFirst = [2,33,38,69,74,105,110,141,146,177,182,213,218,249,254,255,286,291,322,327];
assert.deepEqual(Array.from({length:328},(_,frame)=>frame).filter(speedScarabRefillFrame),measuredFirst);
for (let frame=255;frame<2600;frame++)
  assert.equal(speedScarabRefillFrame(frame),speedScarabRefillFrame(frame+536));
assert(!speedScarabRefillFrame(543));
assert(speedScarabRefillFrame(569));

// Buy on a refill frame to check the original #4-before-#35 order.
const s=createSim({version:V,seed:31,bots:[]});
const index=padsFor(V).findIndex(p=>p.kind==='warbringer');
while(framesAt(s.tick+1)<2)step(s);
const north=s.seats.N,[x,z]=padWorld('N',index,dimFor(V));
Object.assign(north.commander,{x,z});
north.gold=300;
const buy=step(s).find(e=>e.type==='buy'&&e.kind==='warbringer');
assert.equal(buy?.count,12);
assert.equal(buy.cost,300);
assert.equal(framesAt(s.tick),2);
assert(s.units.every(u=>u.kind==='warbringer'&&u.scarabs===0&&u.scarabDue===undefined));
north.shopChoice=-1;
while(framesAt(s.tick+1)<33)step(s);
assert(s.units.every(u=>u.scarabs===0));
step(s);
assert(s.units.every(u=>u.scarabs===10));
assert.equal(north.spent,300);
const w=s.units[0];
w.scarabs=7;
while(framesAt(s.tick+1)<38)step(s);
assert.equal(w.scarabs,7);
step(s);
assert.equal(w.scarabs,10);

function duel() {
  const q=createSim({version:V,bots:[]});
  q.serial=2;
  for(const [id,seat,kind,x,scarabs] of [[1,'N','warbringer',-1,10],[2,'S','marine',3,undefined]]) {
    q.units.push({id,seat,team:q.seats[seat].team,kind,x,z:0,hp:1,cd:0,lat:0,foe:0,dx:0,dz:0,target:null,...unitStats(kind,V),...(scarabs===undefined?{}:{scarabs})});
  }
  let launchFrame=null;
  for(let i=0;i<400&&launchFrame===null;i++){
    if(step(q).some(e=>e.type==='launch'&&e.kind==='warbringer'))launchFrame=framesAt(q.tick);
  }
  assert.notEqual(launchFrame,null);
  const launcher=q.units.find(u=>u.id===1);
  assert.equal(launcher.scarabs,speedScarabRefillFrame(launchFrame)?10:9);
  assert.equal(launcher.scarabDue,undefined);
  const due=Array.from({length:65},(_,i)=>launchFrame+i+1).find(speedScarabRefillFrame);
  while(framesAt(q.tick)<due)step(q);
  assert.equal(launcher.scarabs,10);
  return digest(q);
}
assert.equal(duel(),duel());

function oldRules() {
  const old=createSim({version:32,seed:31,bots:[]});
  const [x,z]=padWorld('N',index,dimFor(32));
  Object.assign(old.seats.N.commander,{x,z});
  old.seats.N.gold=300;
  step(old);
  assert.equal(old.units.length,12);
  assert(old.units.every(u=>u.scarabs===10&&u.scarabDue===null));
  old.seats.N.shopChoice=-1;
  const w=old.units[0];
  w.scarabs=7;
  for(let i=0;i<43;i++)step(old);
  assert.equal(w.scarabs,7);
  assert.notEqual(w.scarabDue,null);
  while(framesAt(old.tick)<w.scarabDue&&w.scarabs===7)step(old);
  assert.equal(w.scarabs,8);
  return digest(old);
}
assert.equal(oldRules(),oldRules());
console.log('SPEED v33 scarabs: original pulse, actual wave, salvo depletion, free refill and v32 legacy path pass.');
