import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import { DORMANT_IDS, DORMANT_UNITS } from './dormant-units.mjs';
import {framesAt,rosterFor,unitStats,kindFor} from './roster.mjs';
import {weaponScaleFor,DAT_EXTENTS,reachPx} from './combat-reach.mjs';

const V=S.SOURCE_ATTACK_VERSION;
assert.deepEqual(S.padsFor(V),S.padsFor(37));assert.equal(rosterFor(V).length,15);
for(const k of DORMANT_IDS){
 assert.equal(kindFor(k,37),undefined);
 assert.ok(!rosterFor(V).includes(k));
 assert.equal(S.spawnLabUnit(S.createSim({version:37}),k,'N',0,0),null);
}
const demo={version:V,seed:5,fixture:'reserve-actors',commands:[],ticks:200};
const a=S.replay(demo),b=S.replay(demo);
assert.equal(a.final,b.final);assert.deepEqual(a.marks,b.marks);
assert.equal(a.log.filter(e=>e.type==='buy').length,0);
assert.deepEqual(Object.keys(a.state.bots),[]);
assert.equal(S.createSim({version:37,fixture:'reserve-actors'}).units.length,0);

function test(kind,enemy,key,delay,firstHit){
 const px=weaponScaleFor(V), z=-7.5,s=S.createSim({version:V,bots:[],seed:1212});
 const u=S.spawnLabUnit(s,kind,'N',0,z);
 assert(u); assert.equal(u.hp,DORMANT_UNITS[kind].hp);
 assert.equal(S.spawnLabUnit(s,kind,'N',0,z),null);
 assert.equal(S.spawnLabUnit(s,kind,'N',1000,1000),null);
 u.dx=1; u.dz=0; u.target=null;
 const x=(DAT_EXTENTS[kind][2]+DAT_EXTENTS[enemy][0]+1+reachPx(kind,enemy==='scout',V))*px;
 const v={id:++s.serial,seat:'S',team:s.seats.S.team,x,z,cd:100000,target:null,lat:0,foe:0,dx:1,dz:0,...unitStats(enemy,V),hp:10000};
 s.units.push(v); const release=[],hp=v.hp;
 for(let i=0;i<100;i++){
  v.x=x;v.z=z;
  for(const q of S.step(s))if(q.type===key&&q.from===u.id)release.push([framesAt(s.tick),q]);
  if(v.hp<hp){
   assert.equal(hp-v.hp,firstHit);
   assert.equal(framesAt(s.tick)-release[0][0],delay);
   if(enemy==='scout'){
    assert.equal(release.length,2);
    assert.equal(release[0][0],release[1][0]);
    assert.notEqual(release[0][1].shot,release[1][1].shot);
   }
   return;
  }
 }
 assert.fail(kind+' never hit');
}
test('zergling','marine','shot',0,50);
test('goliath','marine','shot',0,50);
test('goliath','scout','launch',22,300); // OpenBW baseline is 23; intentionally not hidden by rounding.
test('vulture','marine','launch',10,180);
console.log('Reserve fixture deterministic; three units, four attacks, no shop or bot exposure.');
