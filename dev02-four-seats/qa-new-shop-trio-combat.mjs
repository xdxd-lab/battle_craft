// No browser, no external game data needed: runs the same simulation as v6-43.
import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import {probe} from './attack-cadence-probe.mjs';
import {kindFor,rosterFor,unitStats,canTarget,weaponOf,framesAt} from './roster.mjs';
import {weaponScaleFor,reachPx,DAT_EXTENTS} from './combat-reach.mjs';
import {movementExtents} from './ground-occupancy.mjs';
import {motionFor} from './motion.mjs';
import {advanceSeekingShot,deliveryFor,placeSeekingShot} from './weapon-delivery.mjs';
import {SPEED_TRIO_OFFERS} from './speed-offers.mjs';

const V=process.argv.includes("--v647")?S.SHOP_TRIO_CALIBRATION_VERSION:S.SHOP_TRIO_VERSION, px=weaponScaleFor(V), Z=-253*px;
assert(V===61||V===65);
assert.equal(rosterFor(60).length,15);
assert.deepEqual(rosterFor(V),[...rosterFor(60),'corsair','goliath','zergling']);
assert.equal(S.economyFor(V).pairedIncome,S.economyFor(60).pairedIncome);
for(const [kind,id,trigger,price,count,hp,shield,plate,ground,air,extents] of [
  ['corsair',60,77,750,10,750,1,1,0,160,[18,16,17,15]],
  ['goliath',17,23,300,12,650,0,0,160,256,[16,16,15,15]],
  ['zergling',54,27,100,12,300,0,0,15,0,[8,4,7,11]],
]){
  const unit=kindFor(kind,V);
  assert.deepEqual(SPEED_TRIO_OFFERS[kind],{cost:price,count,trigger,unitId:id});
  assert.deepEqual([unit.hp,unit.shield,unit.plate],[hp,shield,plate]);
  assert.equal(kindFor(kind,60),undefined);
  assert.deepEqual([reachPx(kind,false,V),reachPx(kind,true,V)],[ground,air]);
  assert.deepEqual([canTarget(unit,false),canTarget(unit,true)],[!!ground,!!air]);
  assert.deepEqual(DAT_EXTENTS[kind],extents);
  assert.deepEqual(movementExtents(kind,S.dimFor(V)),ground?extents.map(v=>(v+.5)*px):null);
  assert.ok(motionFor(kind,V));
}
assert.equal(weaponOf('goliath',true,V).hits,2);
assert.equal(weaponOf('zergling',false,V).cooldown,5);
{
  const rocket=deliveryFor(V,'goliath',true), shot={};
  placeSeekingShot(shot,rocket,{x:0,z:0},1000*px,0,0,-1);
  for(let f=1;f<=30;f++)assert.equal(advanceSeekingShot(shot,rocket,1),false);
  assert.equal(advanceSeekingShot(shot,rocket,1),true);
  assert.equal(shot.expired,true);
}

let trials=0;
for(const [attacker,target,offset,delay,shotCount,projectiles] of [
  ['corsair','battlecruiser',0,0,1,1],
  ['goliath','marine',0,0,1,0],
  ['goliath','battlecruiser',0,23,2,2],
  ['zergling','marine',1,1,1,0],
])for(const seed of [1,5,17,83,1212]){
   const {bursts}=probe(attacker,target,V,seed,{limit:180});
   const [first,second]=bursts;
   assert.ok(first&&second);
   assert.deepEqual(first.release,Array(shotCount).fill(first.start+offset));
   if(projectiles) {
     assert.equal(new Set(first.impact.map(e=>e.shot)).size,projectiles);
     assert.ok(first.impact.every(e=>e.frame-first.start===delay));
   } else {
     assert.deepEqual(first.targetLoss,[first.start+delay]);
   }
   assert.equal(second.start-first.start,first.startCd);
   trials++;
}

const fixture=(specs)=>{
  const s=S.createSim({version:V,seed:5,bots:[]});
  for(const p of Object.values(s.seats)){p.fixedTowers=[];p.tower=null;}
  const roster=specs.map(([kind,seat,x,z,cd],i)=>({id:i+1,seat,team:s.seats[seat].team,target:null,
    x:x*px,z:Z+z*px,cd,lat:0,foe:0,dx:1,dz:0,...unitStats(kind,V),sh:0}));
  s.units.push(...roster);s.serial=roster.length;
  return [s,roster];
};
{
  // Target Wraith extents = [19,15,18,14]; firing due east puts the effect
  // ten pixels west of its anchor. Place air units at exact hitbox-edge gaps.
  const [s,[a,t,half,quarter,outside,ally,own,ground]]=fixture([
    ['corsair','N',-160,0,0],['wraith','S',0,0,9999],
    ['wraith','S',0,64,9999],['wraith','S',0,-115,9999],['wraith','S',0,116,9999],
    ['wraith','W',-48,-36,9999],['wraith','N',-48,36,9999],['marine','S',0,0,9999],
  ]);
  // Keep the adjacent other-seat aircraft friendly for this fixture.
  ally.team=a.team;
  const hp=u=>u.hp, before=s.units.map(hp);
  let release,hit;
  for(let i=0;i<5&&!release;i++){
    const ev=S.step(s).filter(e=>e.kind==='corsair');
    release=ev.find(e=>e.type==='launch'); hit=ev.find(e=>e.type==='impact');
  }
  assert.ok(release&&hit);
  assert.equal(release.effect,'corsair-flare');assert.equal(hit.effect,release.effect);
  assert.equal(release.target,t.id);assert.equal(hit.shot,release.shot);
  assert.deepEqual([t,half,quarter,outside,ally,own,ground].map((u,i)=>before[i+1]-u.hp),
    [65,32.5,16.25,0,32.5,0,0]);
}
for(const [attacker,target] of [['corsair','marine'],['zergling','battlecruiser']]){
  const [s,roster]=fixture([[attacker,'N',-16,0,0],[target,'S',16,0,9999]]);
  let offensive=[];
  for(let i=0;i<20;i++)offensive.push(...S.step(s).filter(e=>['launch','shot','impact'].includes(e.type)));
  assert.deepEqual(offensive,[]);assert.equal(roster[1].hp,kindFor(target,V).hp);
}
{
  const [s,[unit]]=fixture([['zergling','N',0,0,9999]]);unit.hp=3;
  for(let i=0;i<90;i++)S.step(s);
  assert.equal(unit.hp,3+framesAt(90)/64);
}
console.log('v6-43 combat: 3 verified map offers, '+trials+' stationary cadence runs, exact air splash, target eligibility, Zergling regeneration.');
