import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import {reachPx,DAT_EXTENTS,weaponBoxPx,weaponGapPx,scanWeaponTargets} from './combat-reach.mjs';
import {movementExtents,groundOverlap,createGroundTerrain} from './ground-occupancy.mjs';
import {WORLD_PER_PX as PX} from './motion.mjs';
import {KINDS,unitStats,canTarget} from './roster.mjs';
const expected={marine:[160,160],dragoon:[192,192],mutalisk:[96,96],hydralisk:[160,160],archon:[64,64],wraith:[160,160],battlecruiser:[192,192],scout:[128,128],scourge:[0,3],guardian:[256,0],valkyrie:[0,192],warbringer:[256,0]};
const approx=(x,y)=>assert(Math.abs(x-y)<1e-9,x+' != '+y);
const extents=(k,v)=>movementExtents(k,S.dimFor(v));
const width=(k,v)=>{const e=extents(k,v);return e[0]+e[2]};
approx(width('dragoon',25),1.068);
approx(width('dragoon',26),.405);
approx(width('dragoon',27),.95);
for(const v of [26,27]){
  assert.equal(S.economyFor(v),S.economyFor(25));
  assert.equal(S.padsFor(v),S.padsFor(25));
  const dim=S.dimFor(v), terrain=createGroundTerrain(dim,S.RULES);
  approx(dim.laneHalf*2,9.5);
  const fake=(kind,seat,id,x,z)=>({kind,id,seat,team:seat==='N'?'A':'B',x,z,cd:100000,target:null,lat:0,foe:0,dx:1,dz:0,...unitStats(kind),...(kind==='warbringer'?{scarabs:10}:{} )});
  const doesFire=(kind,type,gap)=>{
    const s=S.createSim({version:v,bots:[]});
    const x=(DAT_EXTENTS[kind][2]+1+DAT_EXTENTS[type][0]+gap)*PX;
    const u=fake(kind,'N',++s.serial,0,0), t=fake(type,'S',++s.serial,x,0);
    u.cd=0;s.units.push(u,t);
    for(let i=0;i<42;i++){u.x=0;u.z=0;t.x=x;t.z=0;
      if(S.step(s).some(e=>(e.type==='launch'||e.type==='shot')&&e.from===u.id))return true;
    }
    return false;
  };
  for(const [kind,r] of Object.entries(expected)){
    for(const [a,type] of ['marine','battlecruiser'].entries()){
      assert.equal(reachPx(kind,!!a,v),r[a]);
      assert.equal(doesFire(kind,type,r[a]),canTarget(KINDS[kind],!!a),kind+' '+type+' at threshold');
      assert.equal(doesFire(kind,type,r[a]+1),false,kind+' '+type+' one px outside');
    }
  }
  for(const seat of S.SEAT_IDS)for(const [idx,pad] of S.padsFor(v).entries()){
    const s=S.createSim({version:v,bots:[]}), me=s.seats[seat];
    me.gold=pad.cost;let bought;
    for(let t=0;t<600&&!bought;t++){
      const events=S.step(s,t===0?[{seat,type:'shop',index:idx}]:[]);
      bought=events.find(e=>e.type==='buy'&&e.seat===seat);
    }
    assert.equal(me.buys,1,JSON.stringify({seat,v,pad:idx}));
    assert.equal(s.units.length,pad.count);
    if(!KINDS[pad.kind].air)for(const [i,u] of s.units.entries()){
      assert(terrain.fits(u.kind,u.x,u.z));
      assert(!s.units.slice(0,i).some(o=>groundOverlap(u,o,dim)));
    }
  }
}
for(const v of [26,27]){
 const z=20,k='dragoon', d=S.dimFor(v), tr=createGroundTerrain(d,S.RULES), w=width(k,v);
 const count=Math.floor(9.5/w+1e-9);
 assert.equal(count,v===26?23:10);
 const l=extents(k,v)[0];
 for(let i=0;i<count;i++)assert(tr.fits(k,-d.laneHalf+l+w*i,z));
 assert(!tr.fits(k,-d.laneHalf+l+w*count,z));
}
assert.equal(reachPx('dragoon',true,25),253);
assert.equal(reachPx('hydralisk',true,25),128);
console.log('2 variants; 96 range boundary checks; 96 purchased waves; lane width and v25 regression');
