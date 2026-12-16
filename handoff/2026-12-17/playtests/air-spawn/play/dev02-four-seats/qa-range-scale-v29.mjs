import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import {KINDS,unitStats,canTarget} from './roster.mjs';
import {DAT_EXTENTS,weaponBoxPx,weaponGapPx,weaponScaleFor,rangeInPixels,reachPx,scanWeaponTargets} from './combat-reach.mjs';
import {AIR_SPACING,airDisperse} from './air-spacing.mjs';
const V=S.ROAD_WEAPON_SCALE_FROM, PX=weaponScaleFor(V);
assert.equal(V,29); assert.equal(PX,9.5/320);
assert.equal(S.dimFor(V),S.dimFor(28));assert.equal(S.padsFor(V),S.padsFor(28));assert.equal(S.economyFor(V),S.economyFor(28));
assert.equal(reachPx('dragoon',true,28),253);
assert.equal(reachPx('hydralisk',true,28),128);
const expected={marine:[160,160],dragoon:[192,192],mutalisk:[96,96],hydralisk:[160,160],archon:[64,64],wraith:[160,160],battlecruiser:[192,192],scout:[128,128],scourge:[0,3],guardian:[256,0],valkyrie:[0,192],warbringer:[256,0]};
const fake=(kind,seat,id,x,z)=>({kind,id,seat,team:seat==='N'?'A':'B',x,z,cd:100000,target:null,lat:0,foe:0,dx:1,dz:0,...unitStats(kind),...(kind==='warbringer'?{scarabs:10,scarabDue:null}:{} )});
function fixture(shooter,target,gap,dir=1){
 const x=(dir===1 ? DAT_EXTENTS[shooter][2]+1+DAT_EXTENTS[target][0]+gap
  : -(DAT_EXTENTS[shooter][0]+DAT_EXTENTS[target][2]+1+gap))*PX;
 return [fake(shooter,'N',1,0,0),fake(target,'S',2,x,0)];
}
function releases(shooter,target,gap,dir){
 const s=S.createSim({version:V,bots:[]});
 const [u,t]=fixture(shooter,target,gap,dir), x=t.x;
 u.cd=0;s.serial=2;s.units.push(u,t);
 for(let i=0;i<42;i++){
  u.x=0;u.z=0;t.x=x;t.z=0;
  if(S.step(s).some(e=>(e.type==='launch'||e.type==='shot')&&e.from===u.id))return true;
 }
 return false;
}
let boundary=0;
for(const [kind,r] of Object.entries(expected)){
 for(const [a,type] of ['marine','scourge'].entries()){
  assert.equal(reachPx(kind,!!a,V),r[a]);assert.equal(rangeInPixels(S.effectiveWeaponRange(V,kind,!!a),V),r[a]);
  for(const direction of [-1,1]){
   const label=kind+' -> '+type+' direction '+direction;
   assert.equal(releases(kind,type,r[a],direction),canTarget(KINDS[kind],!!a),label+' at boundary');
   assert.equal(releases(kind,type,r[a]+1,direction),false,label+' outside');
   boundary+=2;
  }
 }
}
// Explicitly cover the old fixed 5 world-unit ceiling and normal out-of-range chasing.
assert.equal(rangeInPixels(S.RULES.aggro,V),168);
for(const [kind,target,reach] of [['dragoon','scourge',192],['guardian','marine',256]]){
 const [u,t]=fixture(kind,target,reach);
 const boxes=new Map([u,t].map(o=>[o.id,weaponBoxPx(o.kind,o.x,o.z,V)]));
 assert.equal(weaponGapPx(boxes.get(1),boxes.get(2)),reach);
 assert.equal(scanWeaponTargets(u,[u,t],boxes,168,null,V).inReach,true);
 const [,outside]=fixture(kind,target,reach+1);
 boxes.set(outside.id,weaponBoxPx(outside.kind,outside.x,outside.z,V));
 assert.equal(scanWeaponTargets(u,[u,outside],boxes,168,null,V).foe,null);
}
const aircraft=fake('scout','N',3,0,0);
const [fly,target]=fixture('scout','battlecruiser',128);
Object.assign(aircraft,fly);
const p={hit:target,hitRange:S.effectiveWeaponRange(V,'scout',true),
  weaponBoxRange:weaponBoxPx(target.kind,target.x,target.z,V),reachVersion:V,sx:-1,sz:0};
assert.equal(airDisperse(aircraft,p,1,1)[0],0);
console.log(boundary+' live-sim firing boundaries, long-range acquisition and air drift restraint; movement, economy and prior ranges unchanged.');
// An authorized launch must not have its impact measured in the new pixel basis.
// Use stationary heavy targets to cover the full projectile path at max range.
let impacts=0;
for(const kind of Object.keys(KINDS))for(const air of [false,true]){
 if(!canTarget(KINDS[kind],air))continue;
 const s=S.createSim({version:V,bots:[]});
 const [u,t]=fixture(kind,air?'battlecruiser':'dragoon',reachPx(kind,air,V));
 const x=t.x, hp=t.hp=10000, sh=t.sh;
 s.serial=2;u.cd=0;s.units.push(u,t);
 for(let i=0;i<240&&t.hp===hp&&t.sh===sh;i++){u.x=0;u.z=0;t.x=x;t.z=0;S.step(s);}
 assert(t.hp<hp||t.sh<sh,kind+' fails to hit the stationary target at maximum range');
 impacts++;
}
console.log(impacts+' stationary weapon/target pairs actually dealt damage at max range.');
