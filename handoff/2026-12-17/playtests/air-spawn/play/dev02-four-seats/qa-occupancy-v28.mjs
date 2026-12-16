import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import {KINDS,unitStats} from './roster.mjs';
import {movementExtents,createGroundTerrain,groundOverlap} from './ground-occupancy.mjs';
import {createAirCrowd,airPair,SPEED_AIR_CELL} from './air-spacing.mjs';
const V=S.OCCUPANCY_VERSION, dim=S.dimFor(V);
assert.equal(V,28);
assert.equal(S.economyFor(V),S.economyFor(25));
assert.equal(S.padsFor(V),S.padsFor(25));
for(const k of Object.keys(KINDS)) for(const air of [false,true])
  assert.equal(S.effectiveWeaponRange(V,k,air),S.effectiveWeaponRange(25,k,air));
const dimV25=S.dimFor(25);
const add=(b,x,y)=>b[x]+b[y];
const approx=(x,y)=>assert(Math.abs(x-y)<1e-10, x+' != '+y);
approx(dim.laneHalf*2,9.5);
for(const [kind,w,d] of [['marine',17,20],['dragoon',32,32],['hydralisk',21,23],['archon',32,32],['warbringer',32,32]]){
 const b=movementExtents(kind,dim); approx(add(b,0,2),9.5*w/320); approx(add(b,1,3),9.5*d/320);
}
approx(add(movementExtents('dragoon',dimV25),0,2),1.068);
for(const kind of Object.keys(KINDS).filter(k=>KINDS[k].air))assert.equal(movementExtents(kind,dim),null);
approx(SPEED_AIR_CELL,1.425);
const a={id:1,team:'A',hp:10,x:-.60,z:0},b={id:2,team:'A',hp:10,x:.60,z:0};
assert.deepEqual(airPair(a,b),[0,0]);
let crowd=createAirCrowd([a,b]);assert.deepEqual(crowd(a),[-1,0]);assert.deepEqual(crowd(b),[1,0]);
crowd=createAirCrowd([a,{...b,team:'B'}]);assert.deepEqual(crowd(a),[0,0]);
const c={...b,x:.72}, d={...a,x:.70};
crowd=createAirCrowd([d,c]);assert.deepEqual(crowd(d),[0,0]);
const terrain=createGroundTerrain(dim,S.RULES);
for(const seat of S.SEAT_IDS)for(const [index,pad] of S.padsFor(V).entries()){
 const s=S.createSim({version:V,bots:[]}), me=s.seats[seat]; me.gold=pad.cost;
 for(let i=0;i<600&&!me.buys;i++)S.step(s,i===0?[{seat,type:'shop',index}]:[]);
 assert.equal(me.buys,1,seat+' '+pad.kind);
 assert.equal(s.units.length,pad.count);
 if(!KINDS[pad.kind].air)for(const [i,u] of s.units.entries()){
   assert(terrain.fits(u.kind,u.x,u.z));
   assert(!s.units.slice(0,i).some(o=>groundOverlap(u,o,dim)));
 }
}
console.log('v28: 5 ground footprints, 48 first batches, ally-only air crowd cells, and no economy or weapon range changes');
