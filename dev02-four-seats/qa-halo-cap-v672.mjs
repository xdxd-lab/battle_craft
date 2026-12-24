import assert from 'node:assert/strict';
import {createSim,step} from './sim.mjs';
import {framesAt,unitStats} from './roster.mjs';
import {weaponScaleFor} from './combat-reach.mjs';
import {beginHaloCap,bulletTail,HALO_BULLET_CAP_VERSION as V} from './halo-cap.mjs';
import {deliveryFor,placeFixedShot} from './weapon-delivery.mjs';

let checks=0;
function setup(version=V){
 const state=createSim({version,seed:17,bots:[]}),scale=weaponScaleFor(version);
 state.units=[];state.shots=[];state.serial=0;state.shotSerial=0;
 for(const s of Object.values(state.seats)){s.fixedTowers=[];s.tower=null;}
 function unit(kind,seat,x,z=0,cd=1e7){
  const u={...unitStats(kind,version),id:++state.serial,seat,team:state.seats[seat].team,kind,
   x:x*scale,z:z*scale,dx:1,dz:0,foe:0,cd,lat:0,target:null,motion:{heading:0,direction:0,speed:0,phase:0}};
  state.units.push(u);return u;
 }
 function prefill(n,kind='wraith'){
  for(let i=0;i<n;i++){
   const seat=i%2?'S':'E',s={id:++state.shotSerial,kind,from:10000+i,seat,team:state.seats[seat].team,core:null,target:0,hop:0,w:1};
   // Genuine Web projectile representation, held sufficiently far from destination.
   placeFixedShot(s,deliveryFor(version,kind,true),-200*scale,-200*scale,200*scale,200*scale,0,true);
   state.shots.push(s);
  }
 }
 function toFrame(f){
  let ev=[];
  while(framesAt(state.tick)<f){
   ev.push(...step(state,[]));
  }
  return ev;
 }
 const active=()=>state.shots.filter(s=>s.specialFlight==='halo'&&s.visible);
 return {state,unit,prefill,toFrame,active,scale};
}
// The native mixed-weapon fixture allocates the pair separately; no pair atomicity.
for(const count of [0,78,79,80,81]){
 const {state,unit,prefill,toFrame,active}=setup();
 const a=unit('valkyrie','S',-160,0,0),t=unit('battlecruiser','N',0,0);t.hp=1e7;
 prefill(count);
 toFrame(1);
 const n=Math.min(2,Math.max(0,80-count));assert.equal(active().length,n,'mixed '+count);
 assert.equal(a.haloIndex,n,'failed allocations do not advance index');
 assert.deepEqual(active().map(s=>s.offset),Array.from({length:n},(_,i)=>i));
 assert.equal(state.shots.filter(s=>s.specialFlight==='halo'&&!s.visible).length,6);
 assert.equal(state.shots.filter(s=>s.kind==='wraith').length,count);
 // Next pair after freeing background: no replay of rejected first-pair attempts.
 state.shots=state.shots.filter(s=>s.kind!=='wraith');a.cd=1e7;
 toFrame(11);
 assert.equal(active().filter(s=>s.releaseFrame===11).length,2);
 assert.deepEqual(active().filter(s=>s.releaseFrame===11).map(s=>s.offset),[n,n+1]);
 assert.equal(a.haloIndex,n+2);
 checks++;
}
// 48 actual AttackUnit first volleys, mixed seats/team. Old format remains 96.
for(const version of [V-1,V]){
 const {state,unit,toFrame,active}=setup(version);
 const shooters=Array.from({length:48},(_,i)=>unit('valkyrie',i%2?'S':'E',-160+(i%4)*6,(i%8-4)*4,0));
 const t=unit('battlecruiser','N',0,0);t.hp=1e7;
 toFrame(1);
 assert.equal(active().length,version===V?80:96);
 assert.equal(state.shots.filter(s=>s.specialFlight==='halo'&&!s.visible).length,288);
 if(version===V)assert.equal(shooters.reduce((a,u)=>a+u.haloIndex,0),80);
 checks++;
}
// Queued rockets, melee followups and walking Scarab are not bullet slots; all
// teams, tower shots and armed Scarab count. Native retirement is after launch.
{
 let state={version:V,shots:[
  ...Array.from({length:77},()=>({kind:'wraith',w:1})),
  {kind:'valkyrie',specialFlight:'halo',visible:false},
  {kind:'zealot',effect:'blade-followup'},
  {kind:'warbringer',specialFlight:'scarab'},
  {kind:'firebat',effect:'flame',due:6},
 ],towerShots:[{kind:'photon'}],haloBulletResidue:[{until:0,count:900},{until:1,count:1}]};
 let gate=beginHaloCap(state,1);assert.equal(gate.count(),80);assert.equal(gate.acceptHalo(),false);
 // The slot retiring during F1 is counted for F1's launch; at F2 it is gone.
 gate=beginHaloCap(state,2);assert.equal(gate.count(),79);assert.equal(gate.acceptHalo(),true);
 assert.equal(gate.acceptHalo(),false);gate.add({kind:'guardian'});assert.equal(gate.count(),81);
 assert.equal(bulletTail({kind:'warbringer',specialFlight:'scarab',detonate:5}),1);
 gate.retire({kind:'valkyrie',specialFlight:'halo',visible:true});
 state.shots=[];state.towerShots=[];
 assert.equal(beginHaloCap(state,22).count(),1);assert.equal(beginHaloCap(state,23).count(),0);
 checks++;
}
// A previous frame's already-impacted bullets occupy native dying slots.
{
 const {state,unit,toFrame,active}=setup();
 const a=unit('valkyrie','S',-160,0,0),t=unit('battlecruiser','N',0,0);t.hp=1e7;
 state.haloBulletResidue=[{until:1,count:79}];toFrame(1);
 assert.equal(active().length,1);assert.equal(a.haloIndex,1);checks++;
}
// Other weapons can still fire at 80. Their same-frame allocations are visible
// to later shooters in existing web roster order.
{
 const {state,unit,prefill,toFrame,active}=setup();
 const other=unit('wraith','S',-130,0,0),a=unit('valkyrie','S',-165,0,0);
 const t=unit('battlecruiser','N',0,0);t.hp=1e7;prefill(80);
 const ev=toFrame(1);assert.equal(active().length,0);assert.equal(a.haloIndex,0);
 assert(ev.some(e=>e.type==='launch'&&e.from===other.id),'non-Halo weapon remains legal at 80');
 checks++;
}
{
 const {state,unit,prefill,toFrame,active}=setup();
 const c=unit('corsair','S',-125,0,0),a=unit('valkyrie','S',-165,0,0);
 const t=unit('battlecruiser','N',0,0);t.hp=1e7;prefill(79);
 const ev=toFrame(1);
 assert(ev.some(e=>e.type==='launch'&&e.kind==='corsair'&&e.from===c.id));
 assert.equal(active().length,0);assert.equal(a.haloIndex,0);
 assert(state.haloBulletResidue.some(r=>r.until===8&&r.count===1),'instant flare keeps its dying sprite slot');
 checks++;
}
// Later pairs are checked at actual release, not when they are scheduled.
{
 const {state,unit,prefill,toFrame,active}=setup();
 const a=unit('valkyrie','S',-160,0,0),t=unit('battlecruiser','N',0,0);t.hp=1e7;
 toFrame(1);assert.equal(a.haloIndex,2);prefill(80);a.cd=1e7;toFrame(11);
 assert.equal(a.haloIndex,2);assert.equal(active().filter(s=>s.releaseFrame===11).length,0);
 state.shots=state.shots.filter(s=>s.kind!=='wraith');toFrame(21);
 assert.equal(a.haloIndex,4);
 assert.deepEqual(active().filter(s=>s.releaseFrame===21).map(s=>s.offset),[2,3]);checks++;
}
console.log('Halo cap v6-72/F73:' ,checks,'controlled cases passed');
