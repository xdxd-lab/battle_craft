import assert from'node:assert/strict';
import {createSim,step}from'./sim.mjs';
import{unitStats}from'./roster.mjs';
import{weaponScaleFor}from'./combat-reach.mjs';
const base=76,modern=77,px=weaponScaleFor(modern);
function make(v,seat,kind,dx,dz,gap,seed){
 const s=createSim({seed,version:v,bots:[]}),enemy=Object.values(s.seats).find(t=>t.team!==s.seats[seat].team);
 for(let t of Object.values(s.seats)){t.fixedTowers=[];t.tower=null;}
 enemy.tower={id:1,kind,x:dx*gap*px,z:dz*gap*px,hp:6000,sh:kind==='photon'?6000:0,next:0};
 let u={...unitStats('warbringer',v),id:1,seat,team:s.seats[seat].team,x:0,z:0,hp:5000,target:enemy.id,lat:0,dx,dz,cd:0,scarabs:10};
 s.units=[u];s.serial=1;return{s,u};
}
function normalizedState(s){
 return {...s,version:base,towerShots:s.towerShots.map(q=>q.kind==='sunken'?{...q,x:0,z:0,tx:0,tz:0}:q)};
}
function normalizedEvents(e){
 return e.map(q=>q.kind==='sunken'&&['tower-fire','tower-impact','tower-fizzle'].includes(q.type)?{...q,x:0,z:0,tx:0,tz:0}:q);
}
let scenarios=0,ticks=0,launches=0,sunkenDiff=0,sunkenDamage=0,scarabImpacts=0;
for(const seat of ['N','E','S','W'])for(const dir of [[1,0],[-1,0],[0,1],[0,-1]])for(const kind of ['sunken','photon','spore'])for(const g of [72,168]){
 const [dx,dz]=dir,A=make(base,seat,kind,dx,dz,g,17),B=make(modern,seat,kind,dx,dz,g,17);
 for(let i=0;i<100;i++){
  // Keep the single mother in the ordinary range and avoid any special/AI
  // purchase. Both sides still execute the genuine attack+damage phases.
  A.u.x=A.u.z=B.u.x=B.u.z=0;
  const a=step(A.s),b=step(B.s);
  assert.deepEqual(normalizedEvents(a),normalizedEvents(b),JSON.stringify({seat,kind,g,dir,tick:i,events:1}));
  assert.deepEqual(normalizedState(A.s),normalizedState(B.s),JSON.stringify({seat,kind,g,dir,tick:i,state:1}));
  if(JSON.stringify(a)!==JSON.stringify(b))sunkenDiff++;
  launches+=b.filter(e=>e.type==='launch'&&e.kind==='warbringer').length;
  scarabImpacts+=b.filter(e=>e.type==='impact'&&e.kind==='warbringer').length;
  sunkenDamage+=b.filter(e=>e.type==='tower-impact'&&e.kind==='sunken').length;
  ticks++;
 }
 scenarios++;
}
assert(sunkenDiff>0&&sunkenDamage>0&&scarabImpacts>0);
console.log(JSON.stringify({scenarios,ticks,launches,scarabImpacts,sunkenDamage,sunkenCoordinatesChangedSteps:sunkenDiff,otherStateAndEventsExact:true}));
