import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import { SCOURGE_PURSUIT_VERSION as V, SCOURGE_WAYPOINT_REFRESH as W, scourgeAheadPoint, scourgePursuitPoint, scourgeTarget, scourgeMovementBonus, SCOURGE_ACQUIRE_PX, SCOURGE_IDLE_SCAN } from './scourge-pursuit.mjs';
import { MOTION } from './motion.mjs';
import { weaponBoxPx, weaponGapPx, weaponScaleFor } from './combat-reach.mjs';
import { framesAt, unitStats } from './roster.mjs';

const scale=weaponScaleFor(V), edge=41;
const bug={seat:'S',motion:{speed:MOTION.scourge.max,direction:0}};
const guardian={id:2,seat:'N',team:'B',x:-40*scale,z:0,motion:{speed:2.5,direction:0}};
const point=()=>scourgeAheadPoint(bug,guardian,scale,edge,V);
assert.equal(Math.round((point().x-guardian.x)/scale),159);
guardian.motion.speed=1; // Target speed is not the forward-distance multiplier.
assert.equal(Math.round((point().x-guardian.x)/scale),159);
guardian.motion.direction=3*Math.PI/2;
assert.equal(Math.round(point().z/scale),-160);
guardian.motion.speed=0;
assert.deepEqual(point(),{x:guardian.x,z:guardian.z});
guardian.motion.speed=2.5;guardian.motion.direction=0;guardian.x=40.9;
assert.deepEqual(point(),{x:guardian.x,z:guardian.z}); // Lead off the map uses the target.

guardian.x=5*scale;
const plan=(f,fr=1)=>scourgePursuitPoint(bug,guardian,f,fr,scale,edge,V);
assert.equal(plan(30).x,guardian.x);
guardian.x=6*scale;
assert.equal(plan(30+W-1).x,5*scale);
assert.equal(plan(30+W,0).x,5*scale);
assert.equal(Math.round(plan(30+W).x/scale),165);
guardian.team='A';assert.equal(plan(30+W+1).x,guardian.x); // Ownership changes discard a stale point.
bug.seat='E';assert.equal(plan(30+W+2).owner,'E');
assert.equal(scourgePursuitPoint(bug,null,30+W+3,1,scale,edge,V),null);
assert.equal(bug.scourgeWaypoint,undefined);

// Compare current target retention, actual contact check, and pickup from a fresh order.
const player={id:100,kind:'scourge',seat:'S',team:'A',x:0,z:0,hp:7500,motion:{speed:MOTION.scourge.max,direction:0}};
const g1={id:101,kind:'guardian',seat:'N',team:'B',x:2,z:0,hp:1500,motion:{speed:2.5,direction:0}};
const g2={...g1,id:102,x:3};
const bc={...g1,id:103,kind:'battlecruiser',x:1};
const bc2={...bc,id:104,x:1.3};
const seek=(list,frame,step=1)=>{
  const units=[player,...list], alive=new Map(units.map(u=>[u.id,u]));
  return scourgeTarget(player,units,alive,new Map(units.map(u=>[u.id,weaponBoxPx(u.kind,u.x,u.z,V)])),frame,step,scale,V);
};
const at=gap=>(12+22+gap)*scale;
g1.x=at(SCOURGE_ACQUIRE_PX+1);
assert.equal(seek([g1],1).foe,null);
g1.x=at(SCOURGE_ACQUIRE_PX);
assert.equal(seek([g1],18).foe,null);
assert.equal(seek([g1],1+SCOURGE_IDLE_SCAN,0).foe,null);
assert.equal(seek([g1],1+SCOURGE_IDLE_SCAN).foe,g1);
g2.x=.1;
assert.equal(seek([g1,g2],28).foe,g1);
assert.equal(seek([g1,g2,bc],37).foe,bc);
assert.equal(scourgeMovementBonus(player,bc,V),0);
bc.x=2;
assert.equal(seek([g1,bc,bc2],46).foe,bc2);
bc2.x=2;bc2.motion={speed:2.5,direction:Math.PI/2};
assert.equal(scourgeMovementBonus(player,bc2,V),53);
assert.equal(seek([bc,bc2],55).foe,bc2);
assert.equal(seek([bc,bc2],55).inReach,false);

// Real combat uses the pre-step positions, NOT the movement waypoint, to launch.
const run=(v,reverse)=>{
  const s=S.createSim({version:v,bots:[],seed:17});
  for(const q of Object.values(s.seats))q.fixedTowers=[];
  s.units=[
    {id:1,seat:'S',team:s.seats.S.team,x:0,z:1,target:'N',foe:0,dx:0,dz:-1,cd:0,...unitStats('scourge',v)},
    {id:2,seat:'N',team:s.seats.N.team,x:0,z:-1.5,target:reverse?'W':'S',foe:0,dx:reverse?-1:0,dz:reverse?0:1,cd:0,...unitStats('guardian',v)},
  ];
  s.serial=2;
  let last, launch, hit;
  for(let i=0;i<500&&!hit;i++){
    const old=new Map(s.units.map(u=>[u.id,[u.x,u.z]]));
    const es=S.step(s);
    if(!launch)last=s.units.find(u=>u.id===1)?.scourgeWaypoint ?? last;
    for(const e of es) {
      if(e.type==='launch'&&e.kind==='scourge'){
        const A=weaponBoxPx('scourge',...old.get(1),v),B=weaponBoxPx('guardian',...old.get(e.target),v);
        assert.ok(weaponGapPx(A,B)<=3,JSON.stringify(e));
        launch=framesAt(s.tick);
      }
      if(e.type==='impact'&&e.kind==='scourge')hit=framesAt(s.tick);
    }
  }
  assert.ok(launch&&hit&&hit-launch===5,JSON.stringify({launch,hit}));
  return last;
};
assert.equal(run(58,false),undefined);
assert.ok(run(V,false));
assert.ok(run(V,true));
assert.deepEqual(S.dimFor(V),S.dimFor(58));
assert.deepEqual(S.economyFor(V),S.economyFor(58));
assert.deepEqual(S.padsFor(V),S.padsFor(58));
console.log('v6-40: waypoint heading, timers, map edge, ownership, 3px contact and 5-frame real hit validated');
