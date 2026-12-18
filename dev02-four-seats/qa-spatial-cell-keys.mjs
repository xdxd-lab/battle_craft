// Regression on public movement APIs. Can run unchanged against v6-62 and v6-63.
import assert from 'node:assert/strict';
import {createGroundOccupancy} from './ground-occupancy.mjs';
import {createAirCrowd,airPair,SPEED_AIR_CELL} from './air-spacing.mjs';
import {RULES,dimFor} from './sim.mjs';

// Same small motion fixture in both axes across ordinary, signed and packed /
// fallback seams. Oversized flat test-only map lets the outliers actually move.
const dim={...dimFor(67),coreDistance:4096,baseArms:null,laneHalf:2048};
const body=(id,x,z)=>({id,x,z,kind:'marine',hp:5,shape:[.125,.125,.125,.125]});
function movementTrace(x,z,vx,vz){
  const at=(id,d)=>body(id,x+d*vx,z+d*vz);
  const occ=createGroundOccupancy([at(1,-.375),at(2,.375)],dim,RULES);
  const trace=[];
  for(const [id,d] of [[1,.75],[2,.875],[1,.625],[1,.5],[2,-.5],[1,-.5],[2,-.5]]) {
    const [r]=occ.resolve([{id,dx:vx*d,dz:vz*d,allowSidestep:false}]).values();
    trace.push({...r,x:r.x-x,z:r.z-z});
  }
  return trace;
}
for(const [vx,vz] of [[0,1],[1,0],[-1,0],[0,-1]]){
  const expected=movementTrace(0,0,vx,vz);
  assert(expected.some(p=>p.blocked)&&expected.some(p=>!p.blocked));
  for(const sx of [-129,-128,-127.5,-.5,0,.5,127.5,128,129])
    for(const sz of [-129,-128,-127.5,-.5,0,.5,127.5,128,129])
      assert.deepEqual(movementTrace(sx,sz,vx,vz),expected,'ground seam '+[vx,vz,sx,sz]);
}
for(const v of [NaN,Infinity,-Infinity]) {
  assert.throws(()=>createGroundOccupancy([body(1,v,0)],dim,RULES),TypeError);
}

// Original membership rule as independent oracle: team + rounded centre in
// 48-source-pixel cells. Keep each bucket in original array order.
const units=[];const add=(team,x,z,hp=1)=>units.push({id:units.length+1,team,x,z,hp});
for(const team of ['A','B','test:team',null,0]) {
  for(const c of [-257,-256,-255,-1,0,1,254,255,256,257]){
    const edge=(c-.5)*SPEED_AIR_CELL, d=SPEED_AIR_CELL/1024;
    for(const [x,z] of [[edge-d,0],[edge,0],[edge+d,0],[0,edge-d],[0,edge],[0,edge+d],[edge,-edge]]) {
      add(team,x,z);add(team,x,z);add(team,x+d/8,z-d/8);add(team,x,z,0);
    }
  }
  for(const x of [NaN,Infinity,-Infinity]){add(team,x,0);add(team,x,0);}
}
const oldKey=u=>[String(u.team)+':'+Math.floor(u.x/SPEED_AIR_CELL+.5),Math.floor(u.z/SPEED_AIR_CELL+.5)].join(',');
const groups=new Map();for(const u of units) if(u.hp>0){const key=oldKey(u);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(u);}
const crowd=createAirCrowd(units);
for(const u of units) {
  let sx=0,sz=0;
  if(u.hp>0)for(const other of groups.get(oldKey(u))){const [dx,dz]=airPair(u,other,Infinity);sx+=dx;sz+=dz;}
  assert.deepEqual(crowd(u),[sx,sz],'air membership / accumulation order '+u.id);
}
console.log('324 translated ground traces; '+units.length+' aircraft incl. fallback / half cells / coincident and dead units: OK');
