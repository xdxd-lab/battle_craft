import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import {framesAt,unitStats} from './roster.mjs';
import {weaponScaleFor, DAT_EXTENTS,reachPx,weaponBoxPx,weaponGapPx} from './combat-reach.mjs';
import {attackReady,noteAttackFired} from './combat-phases.mjs';
import {SOURCE_ATTACK_VERSION} from './source-attack-cadence.mjs';
const V=SOURCE_ATTACK_VERSION;
const gaps=(a)=>a.slice(1).map((x,i)=>x-a[i]);
function stand(kind,enemy,seed,version){
 const s=S.createSim({version,seed,bots:[]}), z=-7.5;
 const px=weaponScaleFor(version);
 const reach=reachPx(kind,enemy==='scout',version);
 const x=(DAT_EXTENTS[kind][2]+DAT_EXTENTS[enemy][0]+1+reach)*px;
 const a={id:1,seat:'N',team:s.seats.N.team,x:0,z,cd:0,target:null,lat:0,foe:0,dx:1,dz:0,...unitStats(kind,version)};
 const b={id:2,seat:'S',team:s.seats.S.team,x,z,cd:10000,target:null,lat:0,foe:0,dx:1,dz:0,...unitStats(enemy,version),hp:10000};
 assert.equal(weaponGapPx(weaponBoxPx(kind,a.x,z,version),weaponBoxPx(enemy,b.x,z,version)),reach);
 s.units.push(a,b);s.serial=2;
 const start=[],release=[],hit=[];
 for(let i=0;i<190;i++){
  b.x=x;b.z=z;const hp=b.hp+b.sh;
  const events=S.step(s);
  if(a.fight?.at>0&&a.fight.at!==start.at(-1))start.push(a.fight.at);
  const f=framesAt(s.tick);
  for(const e of events)if((e.type==="launch"||e.type==="shot")&&e.from===a.id)release.push(f);
  if(hp>b.hp+b.sh)hit.push(f);
  if(hit.length===5)break;
 }
 assert.equal(start.length>=5,true);assert.equal(release.length>=5,true);assert.equal(hit.length,5);
 return {start:start.slice(0,5),release:release.slice(0,5),hit};
}
const contains=(n,min,max)=>assert.ok(n>=min&&n<=max,`${n} outside ${min}–${max}`);
for(const k of ['dragoon','hydralisk'])for(const enemy of ['marine','scout']){
 const dr=k==='dragoon',delay=dr?enemy==='marine'?10:11:0;
 const legacy=stand(k,enemy,5,37);
 assert.deepEqual(gaps(legacy.release),Array(4).fill(dr?23:15));
 for(const seed of [1,5,17,83,1212]){
  const {start,release,hit}=stand(k,enemy,seed,V);
  assert.deepEqual([release[0]-start[0],release[1]-start[1]],dr?[7,1]:[4,0]);
  assert.deepEqual(hit.map((x,i)=>x-release[i]),Array(5).fill(delay));
  contains(release[1]-release[0],dr?15:10,dr?18:13);
  for(const gap of gaps(release).slice(1))contains(gap,dr?21:14,dr?24:17);
 }
}
const u={id:3,kind:'dragoon',cd:0,dx:1,dz:0};
const enemy=id=>({hit:{id},attackAngle:0,interval:22,attackArc:Math.PI});
assert.equal(attackReady(u,enemy(5),1,true,V,3),false);
assert.ok(u.cd>0); const cd=u.cd;
assert.equal(attackReady(u,enemy(5),8,true,V,3),true);
noteAttackFired(u,enemy(5),8);
assert.equal(u.cd,cd); // release never resets countdown
assert.equal(attackReady(u,enemy(6),9,true,V,3),false);
const c={id:3,kind:'dragoon',cd:0,dx:1,dz:0};
assert.equal(attackReady(c,enemy(5),1,true,V,3),false);
assert.equal(attackReady(c,enemy(6),2,true,V,3),false);
assert.equal(c.fight.target,null); // cannot redirect a pending shot through another target's body
console.log('20 matched seeded cadence/impact runs, legacy v37, release and interrupted wind-up passed');
