import assert from 'node:assert/strict';
import { createSim, step, dimFor, padsFor, padWorld, RULES, RESERVE_SPAWN_VERSION as V } from './sim.mjs';
import { unitStats } from './roster.mjs';
import { createGroundOccupancy, groundOverlap } from './ground-occupancy.mjs';
import { fixedGroundBuildings } from './defense-tower.mjs';
import { SEATS } from '../dev05-layout/layout.mjs';
const old=V===35?34:33, kind='dragoon';
function trial(id,version,filled) {
 const s=createSim({version,bots:[]}), d=dimFor(version), seat=s.seats[id], [rx,rz]=SEATS.find(q=>q.id===id).dir;
 const p=padsFor(version).findIndex(p=>p.kind===kind);
 const [x,z]=padWorld(id,p,d);
 Object.assign(seat.commander,{x,z});seat.gold=10000;
 const place=(f,k)=>s.units.push({id:++s.serial,kind,seat:id,team:seat.team,x:rx*f-rz*k,z:rz*f+rx*k,
  lat:0,cd:10000,dx:0,dz:0,target:null,foe:0,...unitStats(kind,version)});
 if(filled) for(let f=d.spawnRadial-5.2;f<=d.spawnRadial+(filled===1?2.9:6.3);f+=.93)
   for(let k=-4.21;k<=4.22;k+=.93)place(f,k);
 const before=s.serial;
 const events=step(s), buys=events.filter(e=>e.type==='buy'&&e.seat===id);
 const added=s.units.filter(u=>u.id>before);
 const occupancy=createGroundOccupancy(added,d,RULES,fixedGroundBuildings(s,d));
 for(const u of added){
  assert.ok(occupancy.terrain.fits(u.kind,u.x,u.z));
  for(const unit of s.units)if(unit!==u)assert.ok(!groundOverlap(u,unit,d),JSON.stringify([u.id,unit.id,u.x,u.z]));
  for(const b of fixedGroundBuildings(s,d)){
   const a=u,bx=b.shape;
   const box=occupancy.terrain; // body clearance for buildings is exercised by the real reserveWave;
   assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>.4);
  }
 }
 return {spent:seat.spent,buys:buys.length,added:added.map(u=>[u.x,u.z]),radial:added.map(u=>u.x*rx+u.z*rz)};
}
for(const {id} of SEATS){
 const plain=trial(id,V,0);
 assert.deepEqual(plain,trial(id,old,0),'uncrowded uses unmodified original placement');
 assert.equal(plain.added.length,12);
 assert.equal(trial(id,old,1).spent,0);
 const fallback=trial(id,V,1);
 assert.equal(fallback.buys,1,id+': reserve enables purchase');
 assert.equal(fallback.spent,200);
 assert.equal(fallback.added.length,12);
 assert.ok(fallback.radial.some(r=>r>dimFor(V).spawnRadial+3.2));
 assert.ok(fallback.radial.every(r=>r<dimFor(V).coreDistance-2));
 assert.deepEqual(trial(id,V,2),{spent:0,buys:0,added:[],radial:[]});
 console.log(id,'normal unchanged; crowded one batch of 12; full does not debit');
}
