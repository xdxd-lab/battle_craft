import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import { KINDS, unitStats } from './roster.mjs';
import { DAT_EXTENTS, SOURCE_ACQUIRE_TILES, SOURCE_TARGET_PRIORITY_VERSION as V,
  prepareSourceTargetRows, reachPx, scanSourceTargets, scanWeaponTargets, weaponBoxPx, weaponGapPx, weaponScaleFor
} from './combat-reach.mjs';

const px=weaponScaleFor(V);
const u=(id,kind,x,z=0,team='B')=>({id,kind,x:px*x,z:px*z,team,hp:500});
const scan=(self,targets,locked=null,previous=null)=>{
  const units=[self,...targets];
  const boxes=new Map(units.map(t=>[t.id,weaponBoxPx(t.kind,t.x,t.z,V)]));
  return scanSourceTargets(self,units,boxes,locked,previous);
};
const alpha=['goliath','wraith','scout','battlecruiser'];
assert.deepEqual(alpha.map(k=>SOURCE_ACQUIRE_TILES[k]*32),[256,160,128,192]);
assert(Object.keys(KINDS).every(k=>Object.hasOwn(SOURCE_ACQUIRE_TILES,k)));
for(const kind of alpha){
  const self=u(1,kind,0,0,'A'), marine=u(2,'marine',110), guardian=u(3,'guardian',-70), wraith=u(4,'wraith',-70);
  // Reproduces the OpenBW default/2009 SPEED sample: air Guardian is closer to
  // everybody but cannot retaliate against our aircraft. Against Goliath it can.
  assert.equal(scan(self,[marine,guardian]).foe,kind==='goliath'?guardian:marine);
  // Replace the Guardian with a closer Wraith able to retaliate against both
  // layers. Then move a ground enemy closer: the winning layer flips.
  assert.equal(scan(self,[marine,wraith]).foe,wraith);
  assert.equal(scan(self,[{...marine,x:40*px},wraith]).foe.kind,'marine');
}
{
  const self=u(1,'wraith',0,0,'A'), near=u(2,'marine',74), big=u(3,'battlecruiser',75);
  // Box gap to the larger battlecruiser is smaller. Same native threat tier
  // must still prefer the closer Marine sprite center.
  assert(weaponGapPx(weaponBoxPx(self.kind,0,0,V),weaponBoxPx(big.kind,big.x,0,V))<
         weaponGapPx(weaponBoxPx(self.kind,0,0,V),weaponBoxPx(near.kind,near.x,0,V)));
  assert.equal(scan(self,[big,near]).foe,near);
  assert.equal(scan(self,[{...near,id:7}, {...near,id:4}]).foe.id,4);
  const ally={...near,id:5,team:'A'}, dead={...near,id:6,hp:0};
  assert.equal(scan(self,[ally,dead]).foe,null);
  const guard=u(8,'guardian',-40);
  assert.equal(scan(self,[near,guard],guard).foe,guard,'valid active wind-up does not churn');
  assert.equal(scan(self,[near,big],null,big).foe,big,'viable top threat stays locked');
  assert.equal(scan(self,[near,guard],null,guard).foe,near,'higher threat replaces weaker completed attack');
  const deadBig={...big,hp:0}; assert.equal(scan(self,[near,deadBig],null,deadBig).foe,near);
  const charmed={...big,team:'A'}; assert.equal(scan(self,[near,charmed],null,charmed).foe,near);
}
{
  const self=u(1,'goliath',0,0,'A');
  const atGap=(kind,gap,id=2)=>u(id,kind,DAT_EXTENTS[self.kind][2]+1+DAT_EXTENTS[kind][0]+gap);
  assert.equal(reachPx(self.kind,false,V),160);
  assert.equal(reachPx(self.kind,true,V),256);
  const farGround=atGap('marine',256), nearNonThreat=atGap('corsair',60,3);
  assert.deepEqual(scan(self,[farGround,nearNonThreat]),{foe:farGround,inReach:false},
    'shared source scan acquires the threatening ground unit, ground weapon cannot fire');
  assert.equal(scan(self,[atGap('marine',257)]).foe,null);
  assert.equal(scan(self,[atGap('marine',160)]).inReach,true);
  assert.equal(scan(self,[atGap('marine',161)]).inReach,false);
  assert.equal(scan(self,[atGap('guardian',256)]).inReach,true);
  assert.equal(scan(self,[atGap('guardian',257)]).foe,null);
  const previouslyOut=atGap('guardian',250,4), close=atGap('marine',80,5);
  // Air target still reachable by missiles, so holding it while that same
  // priority ground unit approaches isn't an air-priority rule.
  assert.equal(scan(self,[close,previouslyOut],null,previouslyOut).foe,previouslyOut);
  const outranged=atGap('marine',240);
  assert.equal(scan(self,[outranged,close],null,outranged).foe,close);
}
{
  const airOnly=u(1,'corsair',0,0,'A'), groundOnly=u(1,'zergling',0,0,'A');
  const ground=u(2,'marine',54), air=u(3,'guardian',40);
  assert.equal(scan(airOnly,[ground,air]).foe,air);
  assert.equal(scan(groundOnly,[ground,air]).foe,ground);
}
{
  // Build once: never freeze HP or allegiance, and don't replace the DAT
  // sprite anchor with the geometric midpoint of an asymmetric rectangle.
  const self=u(1,'dragoon',-11,-13,'A'), close=u(2,'marine',20), far=u(3,'scout',48);
  const list=[self,far,close], boxes=new Map(list.map(t=>[t.id,weaponBoxPx(t.kind,t.x,t.z,V)]));
  const rows=prepareSourceTargetRows(list,boxes);
  const choose=()=>scanSourceTargets(self,list,boxes,null,null,()=>rows).foe;
  assert.equal(choose(),close);close.hp=0;assert.equal(choose(),far);
  close.hp=500;close.team='A';assert.equal(choose(),far);
  close.team='B';assert.equal(choose(),close);
  const noScan=()=>{throw Error('wind-up reuse should not request the candidate rows');};
  assert.equal(scanSourceTargets(self,list,boxes,far,null,noScan).foe,far);
}
function live(v,kind,foeKind){
  const s=S.createSim({version:v,bots:[]});
  const put=(k,seat,x,cd)=>{
    const p={id:++s.serial,seat,team:s.seats[seat].team,x:x*px,z:0,cd,target:null,lat:0,foe:0,dx:1,dz:0,...unitStats(k,v)};
    s.units.push(p);return p;
  };
  const self=put(kind,'N',0,0), ground=put('marine','S',110,1000), air=put(foeKind,'S',-70,1000);
  S.step(s);
  return {self,ground,air};
}
for(const kind of alpha){
  const fresh=live(V,kind,'guardian');
  assert.equal(fresh.self.foe,(kind==='goliath'?fresh.air:fresh.ground).id);
  const stock=live(61,kind,'guardian');
  assert.equal(stock.self.foe,stock.air.id,'simulation 61 still chooses smaller reachable gap');
  const close=live(V,kind,'wraith');
  assert.equal(close.self.foe,close.air.id);
}
console.log('v6-44 mobile targeting: native SPEED mixed-target cases, stable rank/anchor ties, target eligibility, independent acquire/weapon boundaries, retained threat and wind-up, plus old v61 behavior.');
