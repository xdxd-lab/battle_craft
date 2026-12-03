import assert from 'node:assert/strict';
import {createSim,dimFor,padsFor,RULES,replay,SPEED_LOCOMOTION_VERSION,step} from './sim.mjs';
import {motionDisplacement,movementScaleFor,SPEED_WEB_PX,WORLD_PER_PX} from './motion.mjs';
import {framesAt,unitStats} from './roster.mjs';
import {weaponScaleFor} from './combat-reach.mjs';

const V=SPEED_LOCOMOTION_VERSION, prev=37, kinds=padsFor(V).map(p=>p.kind);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
assert.equal(kinds.length,15);
assert.deepEqual(dimFor(V),dimFor(prev));
assert.deepEqual(padsFor(V),padsFor(prev));
assert.equal(movementScaleFor(prev),WORLD_PER_PX);
assert.equal(movementScaleFor(V),SPEED_WEB_PX);
assert.equal(SPEED_WEB_PX,weaponScaleFor(V));
for(const kind of kinds){
  const old={kind,seat:'N',dx:0,dz:1}, next={...old};
  for(let i=0;i<40;i++){
    const a=motionDisplacement(old,{mx:0,mz:100},1,prev);
    const b=motionDisplacement(next,{mx:0,mz:100},1,V);
    close(a[1]/WORLD_PER_PX,b[1]/SPEED_WEB_PX);
    assert.deepEqual(old.motion,next.motion);
  }
  // Same distance in source pixels: brake, snap and turn thresholds must also match.
  const near={mx:3.5,mz:2};
  const a=motionDisplacement(old,{mx:near.mx*WORLD_PER_PX,mz:near.mz*WORLD_PER_PX},1,prev);
  const b=motionDisplacement(next,{mx:near.mx*SPEED_WEB_PX,mz:near.mz*SPEED_WEB_PX},1,V);
  for(let i=0;i<2;i++)close(a[i]/WORLD_PER_PX,b[i]/SPEED_WEB_PX);
  assert.deepEqual(old.motion,next.motion);
}
const sec=ms=>ms/1000;
const checkpoints={marine:15.79,dragoon:12.01,mutalisk:10.00,hydralisk:11.00,
  archon:12.77,wraith:10.00,battlecruiser:25.70,scout:9.83,scourge:9.79,guardian:25.70,
  valkyrie:10.08,warbringer:35.03,zealot:10.50,firebat:15.79,ultralisk:11.72};
for(const kind of kinds){
  const st=createSim({version:V,bots:[],seed:2009});
  for(const s of Object.values(st.seats))s.fixedTowers=[];
  const z=-dimFor(V).spawnRadial;
  const u={id:++st.serial,seat:'N',team:'A',kind,x:0,z,target:'S',lat:0,foe:0,dx:0,dz:0,cd:0,...unitStats(kind,V)};
  st.units.push(u);
  let found=false;
  for(let i=0;i<3600;i++){
    step(st);
    assert.equal(st.shots.length,0);
    if(u.z-z<SPEED_WEB_PX*1500)continue;
    assert.ok(Math.abs(sec(framesAt(st.tick)*42)-checkpoints[kind])<.09,kind);
    found=true;break;
  }
  assert.ok(found,kind);
}
const rec={seed:20261202,version:V,ticks:3600,bots:['N','W','S','E'],commands:[]};
const a=replay(rec), b=replay(rec);
assert.deepEqual([a.final,a.events,a.marks],[b.final,b.events,b.marks]);
assert.ok(a.state.units.some(u=>u.motion));
console.log('v44: 15 motion profiles preserve source steps and braking; 15 pure movement checkpoints and two-minute all-bot replay passed.');
