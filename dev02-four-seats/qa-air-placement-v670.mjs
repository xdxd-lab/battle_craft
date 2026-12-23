import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from './sim.mjs';
import * as L from '../dev05-layout/layout.mjs';
import {KINDS,unitStats} from './roster.mjs';
import {DAT_EXTENTS,weaponScaleFor} from './combat-reach.mjs';
import {reserveAirWave,sourceAirPrefix} from './air-spawn.mjs';
import {verifyRecord} from './verify-record.mjs';
const V=S.SPEED_AIR_PLACEMENT_VERSION,old=V-1;
const data=JSON.parse(fs.readFileSync(new URL('./qa-air-placement-source-v670.json',import.meta.url),'utf8'));
const dim=S.dimFor(V),scale=weaponScaleFor(V),air=S.padsFor(V).filter(p=>KINDS[p.kind]?.air);
const box=(x,z,[l,t,r,b])=>({l:x-l,t:z-t,r:x+r,b:z+b});
const overlaps=(a,b)=>a.l<=b.r&&a.r>=b.l&&a.t<=b.b&&a.b>=b.t;
const free=(pts,extents,blockers,center)=>{const [cx,cz]=center,occ=blockers.map(q=>box(q.x,q.z,q.extents));for(const [x,z] of pts){assert(Number.isSafeInteger(x)&&Number.isSafeInteger(z));assert(x>=cx-128&&x<=cx+127&&z>=cz-128&&z<=cz+127);const b=box(x,z,extents);assert(!occ.some(o=>overlaps(o,b)),'placed overlap');occ.push(b);}};
assert.equal(air.length,8);
assert.deepEqual(S.dimFor(old),dim);
const opt=(c,center,version=V)=>{const [seat,kind,layout,seed,coords,count,b,expected]=c,[cx,cz]=center;
 return {version,count,extents:DAT_EXTENTS[kind],center,blockers:b.map(([x,z,L,T,R,B])=>({x:x+cx,z:z+cz,extents:[L,T,R,B]}))};};
let points=0,partial=0,zero=0;
for(const c of data.fixtures){
 const [seat,kind,layout,seed,center,n,bs,expected]=c;
 points+=expected.length;if(expected.length<n&&expected.length>0)partial++;if(!expected.length)zero++;
 // Native map coordinates, runtime local coordinates, and a signed integral
 // translation across zero. All original location centres are multiples of 8.
 for(const origin of [center,[0,0],[-center[0],-center[1]]]){
  const o=opt(c,origin),[cx,cz]=origin,exp=expected.map(([x,z])=>[x+cx,z+cz]),before=structuredClone(o);
  const prefix=sourceAirPrefix(o);assert.deepEqual(prefix,exp,[seat,kind,layout,seed,origin]);
  const wave=reserveAirWave(o);
  assert.deepEqual(wave,exp.length===n?exp:null);assert.deepEqual(o,before,'reservation must be pure');
  free(prefix,o.extents,o.blockers,origin);
  assert.deepEqual(reserveAirWave({...o,version:old}),reserveAirWave({...o,version:undefined}));
 }
}
assert.deepEqual([data.fixtures.length,points,partial,zero],[704,8907,95,16]);
// Simulate exactly tied endpoints, arbitrary signed axes, repeatability and no overlap.
// This is deterministic Web order on ties, not a claim about native index history.
for(const center of [[0,0],[-31,17],[11,-19]]){
 const [x,z]=center,blockers=[{x:x-8,z:z-13,extents:[4,4,12,4]},{x:x-8,z:z+13,extents:[4,4,15,4]}];
 for(const kind of air.map(p=>p.kind)){
  const o={version:V,count:35,center,extents:DAT_EXTENTS[kind],blockers};
  const a=sourceAirPrefix(o);assert.deepEqual(sourceAirPrefix(structuredClone(o)),a);free(a,o.extents,blockers,center);
 }
}
// The general bounds path and noninteger test callers retain old behavior.
for(const kind of air.map(p=>p.kind)){
 const bounds={l:-92,r:105,t:-97,b:80};
 const o={count:2,extents:DAT_EXTENTS[kind],center:[-71,-65],blockers:[{x:-62,z:-68,extents:DAT_EXTENTS.scourge}],bounds};
 assert.deepEqual(reserveAirWave({...o,version:V}),reserveAirWave({...o,version:old}));
 const fractional={...o,bounds:undefined,center:[.5,-.25]};
 assert.deepEqual(reserveAirWave({...fractional,version:V}),reserveAirWave({...fractional,version:old}));
}
// Actual buy path uses sourceAirPrefix only through all-or-none reservation.
// Positions are read after normal movement of that game step. The exact,
// before-movement placement is tested above; here allow less than 8 source px.
function order(version,seat,kind,seed=421){
 const state=S.createSim({version,seed,bots:[]}),s=state.seats[seat],p=S.padsFor(version).find(x=>x.kind===kind),i=S.padsFor(version).indexOf(p);
 const [x,z]=S.padWorld(seat,i,S.dimFor(version));
 Object.assign(s.commander,{x,z});Object.assign(s,{gold:p.cost,shopChoice:i,lastBuy:-999});
 return {state,s,p};
}
function origin(seat){const r=L.spawnRadial(seat,dim);return L.seatById(seat).dir.map(n=>n*r);}
function existing(state,seat,kind,x,z,{hp=undefined}={}){
 const [ox,oz]=origin(seat),stats=unitStats(kind,state.version);
 const u={id:++state.serial,seat,team:state.seats[seat].team,x:ox+x*scale,z:oz+z*scale,cd:0,lat:0,target:S.targetOf(state,seat),foe:0,dx:0,dz:0,...stats};
 if(hp!==undefined)u.hp=hp;state.units.push(u);return u;
}
for(const seat of S.SEAT_IDS)for(const {kind,count,cost} of air){
 for(const layout of [0,1]){
  const {state,s,p}=order(V,seat,kind),[ox,oz]=origin(seat),blockers=[];
  if(layout){existing(state,seat,'guardian',9,-7);blockers.push({x:9,z:-7,extents:DAT_EXTENTS.guardian});}
  const wave=reserveAirWave({version:V,count,extents:DAT_EXTENTS[kind],blockers});
  assert(wave,'open sample must fit');
  const twin=structuredClone(state),events=S.step(state),buys=events.filter(e=>e.type==='buy');
  assert.deepEqual(S.step(twin),events);assert.deepEqual(twin,state);
  assert.equal(buys.length,1);const b=buys[0];assert.deepEqual([b.seat,b.count,b.cost,s.gold,s.spent,s.buys,s.deployed],[seat,count,cost,0,cost,1,count]);
  const actual=b.units.map(id=>state.units.find(u=>u.id===id));assert(actual.every(u=>u.kind===kind&&u.seat===seat));
  const d=actual.map((u,i)=>Math.hypot((u.x-ox)/scale-wave[i][0],(u.z-oz)/scale-wave[i][1]));
  assert(Math.max(...d)<8,[seat,kind,layout,Math.max(...d)]);
 }
}
for(const c of [0,1,2,3].flatMap(si=>data.fixtures.filter(q=>q[0]===si&&q[1]==='battlecruiser'&&q[5]>q[7].length&&q[7].length>0).slice(0,3))){
 const seat=S.SEAT_IDS[c[0]],{state,s,p}=order(V,seat,c[1],c[3]);const beforeIDs=[];
 // The partial-wave fixtures use existing legal air bodies. Some have equal
 // dimensions across kinds; that does not alter the placement input.
 for(const [x,z,...e]of c[6]){
  const kind=air.find(q=>String(DAT_EXTENTS[q.kind])===String(e))?.kind;
  assert(kind);beforeIDs.push(existing(state,seat,kind,x,z).id);
 }
 const before={serial:state.serial,gold:s.gold,spent:s.spent,buys:s.buys,deployed:s.deployed,lastBuy:s.lastBuy};
 const e=S.step(state);assert(!e.some(e=>e.type==='buy'),'partial placement must not create or debit anything');
 for(const k of ['gold','spent','buys','deployed','lastBuy'])assert.equal(s[k],before[k],k);
 assert.equal(state.serial,before.serial);assert.deepEqual(state.units.map(u=>u.id),beforeIDs);
 state.units.length=0;
 const again=S.step(state).filter(e=>e.type==='buy');
 assert.equal(again.length,1);assert.deepEqual([again[0].count,s.gold,s.spent,s.buys,s.deployed],[10,0,p.cost,1,10]);
 assert.equal(state.serial,before.serial+10);
}
// All four seats, fully occupied: no serial/rng/payment/cooldown effects.
for(const seat of S.SEAT_IDS){
 const {state,s,p}=order(V,seat,'battlecruiser');
 for(let x=-120;x<=120;x+=40)for(let z=-120;z<=120;z+=40)existing(state,seat,'battlecruiser',x,z);
 const before=[s.gold,s.spent,s.buys,s.deployed,s.lastBuy,state.serial];
 assert(!S.step(state).some(e=>e.type==='buy'));assert.deepEqual([s.gold,s.spent,s.buys,s.deployed,s.lastBuy,state.serial],before);
 state.units.length=0;assert.equal(S.step(state).filter(e=>e.type==='buy').length,1);assert.equal(s.spent,p.cost);
}
// A pure ground purchase, where geometry is not consulted, stays identical.
for(const seat of S.SEAT_IDS)for(const kind of ['marine','dragoon','warbringer']){
 const a=order(old,seat,kind).state,b=order(V,seat,kind).state;
 assert.deepEqual(S.step(a),S.step(b));b.version=old;assert.deepEqual(a,b);
}
// A new-format record uses existing replay machinery, including validation.
const rec={version:V,seed:17,bots:[],ticks:600,commands:[{tick:1,seat:'S',type:'shop',index:S.padsFor(V).findIndex(p=>p.kind==='battlecruiser')},{tick:400,seat:'S',type:'stop'}]};
const replay=S.replay(rec);
assert(replay.log.some(e=>e.type==='buy'&&e.kind==='battlecruiser'));
assert(verifyRecord(JSON.stringify({...rec,digest:replay.final})).ok);
console.log(JSON.stringify({geometry:data.fixtures.length*3,fixtures:data.fixtures.length,points,partial,zero,integration:air.length*S.SEAT_IDS.length*2,format:V,digest:replay.final}));
