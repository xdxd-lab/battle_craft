import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import {unitStats,kindFor,framesAt,rosterFor} from './roster.mjs';
import {towerSpec} from './defense-tower.mjs';
import {weaponScaleFor} from './combat-reach.mjs';
import {SOURCE_HP_REGEN_KINDS,SOURCE_TOWER_HP_REGEN_KINDS} from './source-regeneration.mjs';
const V=S.SOURCE_REGENERATION_VERSION, old=65;
const frameTotal=256;
function runRate(version, initial, ticks){
 const s=S.createSim({version,seed:1,bots:[]});
 for(const q of Object.values(s.seats)) {
   for(const t of q.fixedTowers)t.next=1e8;
   if(q.sh)q.sh=q.sh-initial;
 }
 const roster=rosterFor(version);
 const units=roster.map((kind,i)=>{
  const spec=kindFor(kind,version);
  return {id:i+1,...unitStats(kind,version),hp:spec.hp-initial,sh:Math.max(0,spec.shield-initial),
   x:(i%5-2)*4,z:(Math.floor(i/5)-1.5)*5,kind,seat:'N',team:s.seats.N.team,target:null,foe:0,dx:1,dz:0,lat:0,cd:1e8};
 });
 const fallen={...units.find(u=>u.kind==='scourge'),id:99,hp:0};
 s.units.push(...units,fallen);s.serial=99;
 for(const seat of Object.values(s.seats)){
  for(const t of seat.fixedTowers)t.sh=Math.max(0,t.sh-initial);
  const kind={N:'photon',E:'spore',S:'sunken',W:'photon'}[seat.id],spec=towerSpec(version,kind);
  seat.tower={kind,id:1,x:seat.fixedTowers[0].x+2,z:seat.fixedTowers[0].z+2,
   hp:seat.id==='W'?0:spec.hp-initial,sh:Math.max(0,spec.shield-initial),next:1e8};
 }
 for(let i=0;i<ticks;i++)S.step(s);
 const frames=framesAt(ticks);
 for(const u of units){
  const spec=kindFor(u.kind,version);
  const rate=+(version>=V ? Object.hasOwn(SOURCE_HP_REGEN_KINDS,u.kind) : u.kind==='zergling')*4;
  assert.equal(u.hp,Math.min(spec.hp,spec.hp-initial+frames*rate/256),u.kind+'/HP');
  assert.equal(u.sh,Math.min(spec.shield,Math.max(0,spec.shield-initial)+frames*7/256),u.kind+'/shield');
 }
 assert.equal(fallen.hp,0);if(ticks)assert.ok(!s.units.includes(fallen));
 for(const seat of Object.values(s.seats)){
  const max=S.coreShieldMax(version);
  assert.equal(seat.sh,Math.min(max,max-initial+frames*7/256));
  for(const t of seat.fixedTowers)assert.equal(t.sh,Math.min(6000,6000-initial+frames*7/256));
  const t=seat.tower;
  if(seat.id==='W'){assert.ok(!t||t.hp===0);continue;}
  const spec=towerSpec(version,t.kind),rate=+(version>=V&&Object.hasOwn(SOURCE_TOWER_HP_REGEN_KINDS,t.kind))*4;
  assert.equal(t.hp,Math.min(spec.hp,spec.hp-initial+frames*rate/256));
  assert.equal(t.sh,Math.min(spec.shield,Math.max(0,spec.shield-initial)+frames*7/256));
 }
}
for(const version of [old,V])for(const initial of [0.00390625,1,60])
 for(const ticks of [0,1,2,10,323])runRate(version,initial,ticks);
assert.equal(framesAt(323),frameTotal);
function kill(version,seed,distance){
 const px=weaponScaleFor(version),s=S.createSim({version,seed,bots:[]});
 for(const q of Object.values(s.seats))q.fixedTowers=[];
 const mk=(id,kind,seat,x,foe,cd)=>({id,...unitStats(kind,version),seat,team:s.seats[seat].team,x:x*px,z:0,target:null,foe,lat:0,dx:1,dz:0,cd});
 const c=mk(1,'corsair','N',-distance,2,0),a=mk(2,'scourge','S',0,0,1e8);
 c.invincible=true;s.units.push(c,a);s.serial=2;
 let hits=0;
 for(let i=0;i<5000;i++){
  a.foe=0;a.target=null;
  for (const e of S.step(s)) if(e.type==='impact'&&e.kind==='corsair'){
    assert.equal(e.body,27.5);++hits;
  }
  if(a.hp<=0)return hits;
 }
 throw new Error('Scourge not killed');
}
for(const seed of [1,7,17])for(const distance of [80,120,175]){
 assert.equal(kill(old,seed,distance),273);
 assert.equal(kill(V,seed,distance),275);
}
assert.strictEqual(S.dimFor(V),S.dimFor(old));
assert.strictEqual(S.economyFor(V),S.economyFor(old));
const replay={version:63,bots:[],seed:421,ticks:400,commands:['W','N'].map(seat=>({tick:1,seat,type:'shop',index:S.padsFor(63).findIndex(p=>p.kind==='dragoon')}))
 .concat(['W','N'].map(seat=>({tick:300,seat,type:'stop'})))};
const r=S.replay(replay);assert.deepEqual([r.final,r.events],['69174cf7','d401adaa']);
console.log('PASS: 18 troops, 4 cores, all opening towers and 3 purchased kinds; fixed frame, caps, zeros, no revive; crossfire while regenerating; old replay retained.');
