import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import {unitStats,framesAt} from './roster.mjs';
import {weaponScaleFor} from './combat-reach.mjs';

const modern=S.SCARAB_ROUTING_VERSION;
function battle(scenario,v=modern) {
  const px=weaponScaleFor(v), state=S.createSim({version:v,bots:[]});
  for(const seat of Object.values(state.seats))seat.fixedTowers=[];
  const unit=(id,kind,seat,x,z)=>({id,kind,seat,team:state.seats[seat].team,x,z,cd:id===1?0:9999,
    lat:0,dx:1,dz:0,...unitStats(kind,v),hp:5000});
  const shooter=unit(1,'warbringer','N',0,0), target=unit(2,'marine','S',168*px,0), neighbor=unit(3,'marine','S',168*px,24*px);
  shooter.scarabs=10;
  const origin=(scenario==='sealed'||scenario==='opens'?705:0)*px;
  if(scenario==='side'){shooter.dx=0;shooter.dz=1;}
  if(scenario==='back')shooter.dx=-1;
  state.units.push(shooter,target,neighbor);state.serial=3;
  if(scenario==='wall'||scenario==='sealed'||scenario==='opens'){
    const wide=scenario!=='wall';
    for(let o=wide?-350:-120,i=1;o<=(wide?350:120);o+=35,i++)
      state.seats.N.fixedTowers.push({id:-i,kind:'photon',x:origin+95*px,z:o*px,hp:6000,sh:6000,next:10000});
  }
  let id, launch, hit, miss, directWallCross=false, prev, maxZ=0, contact, launchCount=0;
  while(state.tick<180){
    const f=framesAt(state.tick+1);
    shooter.x=origin;shooter.z=0;target.x=origin+168*px;target.z=0;neighbor.x=origin+168*px;neighbor.z=24*px;
    if(scenario==='moving'&&launch!==undefined)target.z=Math.min(75,Math.max(0,f-launch-5)*4)*px;
    if(launch!==undefined&&f===launch+(scenario==='death'?6:scenario==='lateDeath'?13:Infinity))target.hp=0;
    if(scenario==='opens'&&f===25)state.seats.N.fixedTowers.length=0;
    for(const e of S.step(state)){
      if(e.type==='launch'&&e.kind==='warbringer'){launchCount++;if(id===undefined){id=e.shot;launch=f;}}
      if(e.type==='impact'&&e.shot===id)hit=f;
      if(e.type==='fizzle'&&e.shot===id)miss=f;
    }
    const sc=state.shots.find(q=>q.id===id);
    if(sc){
      if(sc.detonate!==undefined)contact??=f;
      if(prev&&sc.x>=95*px&&prev.x<95*px&&Math.abs(sc.z)<.2)directWallCross=true;
      maxZ=Math.max(maxZ,Math.abs(sc.z/px));
    }
    prev=sc&&{x:sc.x};
    if(hit!==undefined||miss!==undefined)break;
  }
  assert.equal(launchCount,1,'不得在上一枚仍在場時重新發射');
  return {launch,hit,miss,contact,directWallCross,maxZ,target:5000-target.hp,neighbor:5000-neighbor.hp};
}
const rows=Object.fromEntries(['static','side','back','death','lateDeath','wall','sealed','opens','moving'].map(n=>[n,battle(n)]));
assert.deepEqual([rows.static.launch,rows.side.launch,rows.back.launch],[2,6,9]);
assert.equal(rows.static.hit,18);
assert.equal(rows.static.target,300);
assert.equal(rows.death.hit,19);
assert.equal(rows.death.neighbor,300);
assert.equal(rows.lateDeath.hit,18);
assert.equal(rows.lateDeath.neighbor,300);
assert(rows.wall.hit>rows.static.hit&&rows.wall.target===300&&!rows.wall.directWallCross&&rows.wall.maxZ>100);
assert.equal(rows.sealed.miss-rows.sealed.launch,90);
assert.equal(rows.sealed.target,0);
assert.equal(rows.sealed.hit,undefined);
assert.equal(rows.opens.target,300);
assert(rows.opens.hit>25,'通路被打開後應恢復前進');
assert(rows.moving.target>0&&rows.moving.maxZ>5,'原目標移動時繼續追蹤');
const legacy=battle('wall',53);
assert.equal(legacy.hit,18);
assert(legacy.directWallCross);
assert.equal(battle('death',53).miss,8);
console.table(rows);
// Format 69 only changes live contact before the first movement frame. These
// long-range routes, lost targets, structural detours and timeouts stay exact.
for(const name of Object.keys(rows)){
  assert.deepEqual(battle(name,69),battle(name,68),name+' (formats 68/69)');
}
