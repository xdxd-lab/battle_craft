import assert from 'node:assert/strict';
import {SPEED_COMBAT_STATS as stats,SPEED_TOWER_STATS as towers,speedRangeParts,speedAttackParts,speedArmorParts,speedStartingLevel} from './speed-combat-stats.mjs';
import {SPEED_OFFERS} from './speed-offers.mjs';
import {kindFor,plateFor,weaponOf,applyDamage} from './roster.mjs';
import {towerSpec} from './defense-tower.mjs';
import {reachPx} from './combat-reach.mjs';
import {createSim,step,coreMax,coreShieldMax} from './sim.mjs';
const V=32;
assert.equal(Object.keys(stats).length,12);
for(const [kind,s] of Object.entries(stats)){
  assert.equal(s.unitId,SPEED_OFFERS[kind].unitId);
  assert.equal(kindFor(kind,V).hp,s.hp);
  assert.equal(kindFor(kind,V).shield,s.shield);
  assert.equal(plateFor(kind,V),s.plate);
  assert.equal(weaponOf(kind,false,V).damage,s.ground.damage);
  assert.equal(weaponOf(kind,true,V).damage,(s.air??s.ground).damage);
}
assert.equal(weaponOf('guardian',false,31).damage,20);
assert.equal(weaponOf('guardian',false,V).damage,600);
assert.equal(weaponOf('battlecruiser',false,V).damage,175);
assert.deepEqual([weaponOf('battlecruiser',true,V).damage,weaponOf('battlecruiser',true,V).attack],[200,'E']);
assert.equal(weaponOf('valkyrie',true,V).damage,105);
assert.equal(weaponOf('scout',true,V).hits,2);
assert.equal(weaponOf('warbringer',false,V).cooldown,60);
assert.deepEqual(speedRangeParts(66,false),{basePx:128,researchPx:64,intrinsicPx:0,effectivePx:192});
assert.deepEqual(speedRangeParts(78,false),{basePx:128,researchPx:0,intrinsicPx:64,effectivePx:192});
assert.equal(reachPx('dragoon',true,V),192);
assert.equal(reachPx('guardian',false,V),256);
assert.deepEqual(Array.from({length:61},(_,i)=>speedStartingLevel(i)).filter(Boolean).length,33);
assert(Array.from({length:16},(_,i)=>speedStartingLevel(i)).every(v=>v===0));
assert.deepEqual(speedAttackParts(stats.battlecruiser.air,id=>id===9?2:0),{base:200,research:6,effective:206});
assert.deepEqual(speedArmorParts(stats.guardian,id=>id===4?2:id===15?1:0),{base:5,research:2,effective:7,shieldArmor:1,shieldCapacity:0});
for(const [kind,s] of Object.entries(towers)){
  const v=towerSpec(V,kind);
  assert.deepEqual([v.hp,v.shield,v.plate,v.damage],[s.hp,s.shield,s.plate,s.damage]);
}
const g=weaponOf('guardian',false,V);
const target={hp:coreMax(V),sh:coreShieldMax(V),armor:'heavy'};
assert.deepEqual(applyDamage(target,g.damage,g.attack,1,100),{shield:600,body:0});
target.sh=0;
assert.deepEqual(applyDamage(target,g.damage,g.attack,1,100),{shield:0,body:500});
const match=createSim({version:V,bots:[]});
for(let i=0;i<1400;i++)step(match,i===0?[{seat:'N',type:'shop',index:0}]:[]);
assert(match.seats.N.deployed>0);
assert(match.units.some(u=>u.kind==='marine'&&u.hp===300));
console.log('SPEED v32: generated ID, weapon/armor data, upgrade layers, tower values and real shop purchase pass.');
