import assert from 'node:assert/strict';
import {crossJunction} from '../dev05-layout/junction-cross.mjs';
import {createGroundTerrain, createGroundOccupancy, groundOverlap, movementExtents} from './ground-occupancy.mjs';
import {createSim, dimFor, RULES, step, padsFor, padWorld, SPEED_CENTER_CROSS_VERSION as V} from './sim.mjs';
import {unitStats} from './roster.mjs';

const dim=dimFor(V), old=dimFor(V-1), h=dim.laneHalf;
const T=createGroundTerrain(dim,RULES), legacy=createGroundTerrain(old,RULES);
const G=crossJunction(dim.laneWidth);
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} ≠ ${b}`);
const kinds=['marine','dragoon','goliath','ultralisk'];
const unit=(id,kind,x,z,goal,seat='N')=>({id,kind,x,z,goal,seat,hp:100});
assert.equal(V,62);
assert.equal(h,4.75);
assert.equal(G.width,9.5);
assert.deepEqual(G.islands.map(({x,z})=>[x,z]), [[-7.125,-7.125],[-7.125,7.125],[7.125,-7.125],[7.125,7.125]]);
for (const {x,z,size} of G.islands) {
  near(size,2.85);
  near(Math.abs(x)-size/2-h,.95);
  near(Math.abs(z)-size/2-h,.95);
  assert(!T.contains(x,z,x+.05,z+.05),'visual service decks do not create terrain');
  for (const type of kinds) {
    assert(!T.fits(type,x,z),'footprint never accepted on islands');
    const nearX=Math.sign(x)*5.2, nearZ=Math.sign(z)*5.2;
    assert(legacy.fits(type,nearX,nearZ),'sim61 circular corner preserved');
    assert(!T.fits(type,nearX,nearZ),'sim62 void replaces round corner');
    const cornerFrom=unit(1,type,Math.sign(x)*4.10,Math.sign(z)*4.10,null);
    const grid=createGroundOccupancy([cornerFrom],dim,RULES);
    const cut=grid.resolve([{id:1,dx:x-cornerFrom.x,dz:z-cornerFrom.z,allowSidestep:false}]).get(1);
    assert(cut.blocked&&T.fits(type,cut.x,cut.z),'swept motion cannot cut from hub to detached platform');
  }
}
assert(T.contains(-h,-h,h,h),'whole central square available');
for (const type of kinds) {
  const [l,t,r,b]=movementExtents(type,dim);
  for (const [x,z,plusX,plusZ] of [[h-r,-12,1,0],[-h+l,12,-1,0],[12,h-b,0,1],[-12,-h+t,0,-1]]) {
    assert(T.fits(type,x,z),'body can touch edge of strip');
    assert(!T.fits(type,x+plusX*.001,z+plusZ*.001),'center in strip is not enough once body extends over edge');
  }
}

function march(rows,frames=500,reverse=false) {
  let units=rows.map(u=>({...u}));
  for(let f=0;f<frames;f++){
    const intents=units.flatMap(u=>{
      const [x,z]=u.goal[u.next||0]??[u.x,u.z], dx=x-u.x,dz=z-u.z,d=Math.hypot(dx,dz);
      if(d<1e-8){if((u.next||0)+1<u.goal.length) u.next=(u.next||0)+1; return [];}
      const step=Math.min(1,.13/d);
      return [{id:u.id,dx:dx*step,dz:dz*step,side:u.side,allowSidestep:true,lookAhead:Math.min(.62,d)}];
    });
    const occupancy=createGroundOccupancy(reverse?[...units].reverse():units,dim,RULES);
    const move=occupancy.resolve(reverse?intents.reverse():intents,f);
    units=units.map(u=>move.has(u.id)?{...u,...move.get(u.id)}:u);
    for(let i=0;i<units.length;i++){
      const a=units[i];
      assert(T.fits(a.kind,a.x,a.z),'route kept every footprint on deck');
      for(let j=i+1;j<units.length;j++)assert(!groundOverlap(a,units[j],dim),'no overlap in crossing');
    }
  }
  for(const u of units){near(u.x,u.goal.at(-1)[0]);near(u.z,u.goal.at(-1)[1]);}
  return units;
}
const four=[
  unit(1,'dragoon',0,-11,[[0,11]],'N'),
  unit(2,'goliath',0,11,[[0,-11]],'S'),
  unit(3,'ultralisk',-11,0,[[11,0]],'W'),
  unit(4,'marine',11,0,[[-11,0]],'E'),
];
assert.deepEqual(march(four),march(four,500,true),'four-way traffic deterministic under reversed ingress');
for (const u of four) {
  const oldX=u.x,oldZ=u.z;
  for(const dir of [-1,1])march([{...u,goal:[[0,0],[dir*oldZ,-dir*oldX]]}]);
}
// Independently exercise the full game's path planner, motion/inertia and
// collision on each 90° reroute, with offset spawn lanes and no enemies.
for (const [seat,target,x,z,sign,axis,kind] of [
  ['N','E',3.6,-11,1,'x','dragoon'], ['S','W',-3.6,11,-1,'x','goliath'],
  ['W','S',-11,-3.6,1,'z','ultralisk'], ['E','N',11,3.6,-1,'z','marine'],
]) {
  const s=createSim({version:V,bots:[]});
  for (const side of Object.values(s.seats)) side.fixedTowers=[];
  const u={id:1,kind,seat,team:s.seats[seat].team,x,z,lat:0,foe:0,target,dx:0,dz:0,cd:0,...unitStats(kind,V)};
  s.units.push(u);s.serial=1;
  for(let f=0;f<600&&u[axis]*sign<11;f++){
    step(s);
    assert(T.fits(kind,u.x,u.z),'game path never enters the void');
  }
  assert(u[axis]*sign>=11,`full simulation turns from ${seat} to ${target}`);
}
// Several aligned waves can sidestep briefly into the perpendicular arm.
// A straight route must not loop on the new concave corner even with no enemy.
{
  const s=createSim({version:V,bots:[],seed:421}), seat=s.seats.W;
  for(const side of Object.values(s.seats)) side.fixedTowers=[];
  const pad=padsFor(V).findIndex(p=>p.kind==='dragoon');
  [seat.commander.x,seat.commander.z]=padWorld('W',pad,dim);seat.gold=50000;
  let sentStop=false, crossed=0;
  for(let f=0;f<650&&crossed<72;f++){
    const stop=seat.buys===6&&!sentStop;sentStop||=stop;
    step(s,stop?[{seat:'W',type:'stop'}]:[]);
    const before=s.units.length;
    s.units=s.units.filter(u=>u.x<12);
    crossed+=before-s.units.length;
    for(const u of s.units)assert(T.fits(u.kind,u.x,u.z),'straight traffic stayed on deck');
  }
  assert.equal(seat.buys,6);
  assert.equal(crossed,72,'72 same-route Dragoons clear the intersection');
}
console.log('v6-44 center: 9.5 square, four isolated islands, footprint boundaries, 16 corner exclusions, four-way traffic, 8 solver turns + 4 simulation reroutes, 72 straight stream, sim61 corner unchanged');
