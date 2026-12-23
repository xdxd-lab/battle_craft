import assert from 'node:assert/strict';
import {createSim,step,dimFor,padsFor,padWorld,DEFEAT_RESIDUAL_VERSION as V,RULES} from './sim.mjs';
import {framesAt,unitStats,kindFor} from './roster.mjs';
import {weaponScaleFor} from './combat-reach.mjs';
import {createGroundOccupancy,groundOverlap} from './ground-occupancy.mjs';
import {SEATS,opposite,spawnRadial} from '../dev05-layout/layout.mjs';
const dim=dimFor(V),px=weaponScaleFor(V),all=SEATS.map(s=>s.id);
assert.equal(V,70);assert.equal(dim,dimFor(V-1));
const fresh=(version=V)=>{const s=createSim({version,bots:[],seed:177});s.tick=3;
  for(const q of Object.values(s.seats)){q.fixedTowers=[];q.tower=null;}return s;};
function add(s,seat,kind,x,z,extra={}){
  const u={...unitStats(kind,s.version),kind,seat,team:s.seats[seat].team,id:++s.serial,x:x*px,z:z*px,lat:0,cd:0,foe:0,dx:1,dz:0,target:opposite(seat).id,...extra};
  if(kind==='warbringer'&&u.scarabs===undefined)u.scarabs=3;
  s.units.push(u);return u;
}
function fall(s,seat){const enemy=opposite(seat).id,q=s.seats[seat];q.hp=.5;q.sh=0;
  s.shots.push({id:++s.shotSerial,kind:'guardian',seat:enemy,team:s.seats[enemy].team,core:seat,from:100000,target:null,hop:0,effect:'queued-test-impact',due:0,x:0,z:0});
  const e=step(s);assert(e.some(q=>q.type==='fall'&&q.seat===seat));assert(!s.seats[seat].alive);assert(s.mode==='play');return e;}
const run=(s,steps)=>{const e=[];while(steps--)e.push(...step(s));return e;};
const outbound=(es,u)=>es.filter(e=>e.from===u.id&&['launch','shot'].includes(e.type));
const position=u=>[u.x,u.z];
const assertIdle=(s,u,pos,ammo)=>{assert(s.units.includes(u));assert.deepEqual(position(u),pos);assert.equal(u.foe,0);assert.equal(u.target,null);if(ammo!==undefined)assert.equal(u.scarabs,ammo);};
// Fresh targets after loss, four seats and ordinary / specialty ground+air.
// Enemy acquisition and damage remain possible while the former teammate
// excludes the neutral-looking residual from hostile selection.
for (const seat of all) for(const type of ['marine','dragoon','warbringer','wraith','scourge','guardian']){
 const enemy=opposite(seat).id,ally=all.find(id=>id!==seat&&fresh().seats[id].team===fresh().seats[seat].team);
 const s=fresh(),u=add(s,seat,type,0,0,{hp:5000,cd:999,target:null}), ammo=u.scarabs;
 fall(s,seat);const pos=position(u);u.cd=0;
 const t=add(s,enemy,['scourge','wraith','guardian'].includes(type)?'wraith':'marine',80,0,{hp:5000,cd:99999,dx:-1});
 const hp=t.hp;
 const e=run(s,100);
 assertIdle(s,u,pos,ammo);
 assert.equal(outbound(e,u).length,0);assert.equal(t.hp,hp);
 assert.equal(t.foe,u.id,'former enemy still acquires retained body');
 const prev=u.hp;t.cd=0;const hits=run(s,80);
 assert(u.hp<prev,'active enemy shot still damages residual');
 assertIdle(s,u,pos,ammo);
 assert.equal(outbound(hits,u).length,0);
 s.units=s.units.filter(q=>q!==t);
 const friend=add(s,ally,'marine',-40,0,{hp:5000,cd:99999,target:null});
 run(s,20);assert.notEqual(friend.foe,u.id,'former ally does not acquire its residual teammate');
}
// The endpoint of the plan that existed on the loss step may complete. The
// fixed point must not change to follow newly appearing enemies, and arrival
// must not create another march leg or a fresh attack.
let finishedPriorGoals=0;
for(const seat of all)for(const kind of ['marine','warbringer','wraith','guardian']){
 const s=fresh(), [rx,rz]=SEATS.find(q=>q.id===seat).dir;
 const sideEnemy=all.find(id=>s.seats[id].team!==s.seats[seat].team&&id!==opposite(seat).id);
 const u=add(s,seat,kind,rx*350,rz*350,{hp:5000,dx:-rx,dz:-rz,target:sideEnemy});
 run(s,9);fall(s,seat);
 assert(u.residualGoal,'accepted route '+seat+' '+kind);
 const g=structuredClone(u.residualGoal),t=add(s,opposite(seat).id,'marine',-rz*120,rx*120,{hp:5000,cd:99999,target:null});
 for(let i=0;i<900&&u.residualGoal;i++){
   const es=step(s);assert.equal(outbound(es,u).length,0);assert.equal(u.foe,0);assert.equal(u.target,null);
   if(u.residualGoal)assert.deepEqual(u.residualGoal,g,'no new path endpoint');
 }
 if(!u.residualGoal){
   finishedPriorGoals++;
   const pos=position(u);assert.equal(outbound(run(s,80),u).length,0);assert.deepEqual(position(u),pos);
 }
}
assert.equal(finishedPriorGoals,16,"all clear prior movement points must be completed");
console.log("Residual mobile paths completed: "+finishedPriorGoals+"/16 (clear endpoints).");
// No target or ammo reset loophole on a later enemy arrival: formats 69 and
// earlier retain the old ability to fight; format 70 no longer does.
for(const seat of all)for(const version of [V-1,V]){
 const s=fresh(version),u=add(s,seat,'warbringer',0,0,{hp:5000,scarabs:3,cd:999,target:null});
 fall(s,seat);u.cd=0;const t=add(s,opposite(seat).id,'marine',168,0,{hp:5000,cd:99999});
 const log=run(s,250);
 assert.equal(5000-t.hp,version===V?0:900);
 assert.equal(u.scarabs,version===V?3:0);
 assert.equal(outbound(log,u).length,version===V?0:3);
}
// A real, already-launched attack is independent of the next attack order.
for(const seat of all)for(const kind of ['warbringer','dragoon']){
 const s=fresh(),u=add(s,seat,kind,0,0,{hp:5000}),t=add(s,opposite(seat).id,'marine',168,0,{hp:5000,cd:99999,dx:-1});
 let first=null;
 for(let i=0;i<80&&!first;i++)first=step(s).find(e=>e.type==='launch'&&e.from===u.id);
 assert(first,'real launch before fall: '+[seat,kind]);assert(s.shots.some(q=>q.id===first.shot));
 const shot=first.shot,ammo=u.scarabs;
 const lossEvents=fall(s,seat),pos=position(u);
 const e=lossEvents.concat(run(s,250));
 assert(e.some(q=>q.type==='impact'&&q.shot===shot),'already launched attack hits after fall');
 assert(t.hp<5000,'impact damages target');
 if(kind==='warbringer')assert.equal(5000-t.hp,300);
 assert.equal(outbound(e,u).length,0);assertIdle(s,u,pos,ammo);
}
// Ground occupancy is still physical, even after defeat. A moving body cannot
// pass through the retained rectangle or place a wave occupied by that body.
for(const seat of all){
 const s=fresh(),u=add(s,seat,'dragoon',0,0,{hp:5000,cd:99999,target:null}),pos=position(u);
 fall(s,seat);
 const m=add(s,opposite(seat).id,'dragoon',-60,0,{hp:5000,cd:99999,target:null});
 const occ=createGroundOccupancy(s.units,dim,RULES),q=occ.resolve([{id:m.id,dx:60*px,dz:0,allowSidestep:false}]).get(m.id);
 assert(q.blocked);assert.notEqual(q.x,0);assert.deepEqual(position(u),pos);
 assert(!groundOverlap(u,{...m,...q},dim));
}
// Defeat retires only the lost seat. Active allies may still shoot, and do not
// retarget away from a live original enemy just because a teammate fell.
for(const seat of all){
 const s=fresh(),ally=all.find(id=>id!==seat&&s.seats[id].team===s.seats[seat].team),
  e=opposite(ally).id, u=add(s,ally,'marine',0,0,{hp:5000,cd:99999}),t=add(s,e,'marine',80,0,{hp:5000,cd:99999});
 const r=add(s,seat,'warbringer',-200,0,{hp:5000,cd:99999,target:null});
 fall(s,seat);u.cd=0;
 const old=position(r),log=run(s,90);
 assert(outbound(log,u).length>0&&t.hp<5000);assertIdle(s,r,old,3);
}
// Regeneration is passive, not a newly issued attack. Native neutral units
// continue ordinary value updates; preserve this even on a defeated seat.
for(const seat of all){
 const s=fresh(),h=kindFor('hydralisk',V),c=kindFor('corsair',V);
 const a=add(s,seat,'hydralisk',0,0,{hp:h.hp-25,cd:1000,target:null});
 const b=add(s,seat,'corsair',0,80,{hp:c.hp,sh:0,cd:1000,target:null});
 fall(s,seat);const hp=a.hp,sh=b.sh,cd=a.cd;
 run(s,60);
 assert(a.hp>hp&&b.sh>sh&&a.cd<cd);
}
// Real paid waves from all four seats: #4/#35 order, no redeployment or charge
// after defeat, while another seat's paid stock still arrives normally.
for(const seat of all){
 const s=fresh();s.tick=0;while(framesAt(s.tick+1)<2)step(s);
 const i=padsFor(V).findIndex(p=>p.kind==='warbringer');
 const ally=all.find(id=>id!==seat&&s.seats[id].team===s.seats[seat].team);
 for(const id of [seat,ally]){
  const p=s.seats[id],[x,z]=padWorld(id,i,dim);
  Object.assign(p.commander,{x,z});p.shopChoice=i;p.gold=300;
 }
 const bought=step(s).filter(e=>e.type==='buy');
 assert.equal(bought.length,2);assert(bought.every(e=>e.staged));assert.equal(s.units.length,0);
 s.seats[seat].shopChoice=s.seats[ally].shopChoice=-1;
 fall(s,seat);
 assert.equal(s.scarabStaging.length,1);
 const events=run(s,90),deliveries=events.filter(e=>e.type==='deploy');
 assert.deepEqual(deliveries.map(e=>e.seat),[ally]);
 assert.equal(s.seats[seat].spent,300);assert.equal(s.seats[seat].deployed,0);
 assert.equal(s.seats[ally].spent,300);assert.equal(s.seats[ally].deployed,12);
 assert(!s.units.some(u=>u.seat===seat));
}
// Before any defeat, identical state and ordered events including movement,
// purchase, projectiles and passive values. Ignore only format field.
{
 const a=createSim({version:V-1,seed:177}),b=createSim({version:V,seed:177});
 const strip=({version,...s})=>s;
 for(let i=0;i<600;i++){assert.deepEqual(step(a),step(b));assert.deepEqual(strip(a),strip(b));}
 assert(Object.values(a.seats).every(s=>s.alive));
}
console.log('Format 70: four-seat defeat, residual targetability/body, live ally, passive recovery, actual pre-fall launches, paid staging, legacy and pre-fall parity: OK');
