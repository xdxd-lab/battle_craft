// sim 27: isolate zero local progress from an actually reachable destination.
import assert from 'node:assert/strict';
import {createGroundOccupancy,groundOverlap} from '../../dev02-four-seats/ground-occupancy.mjs';
import {dimFor,RULES} from '../../dev02-four-seats/sim.mjs';
const dim=dimFor(27), body=(id,x,z)=>({id,x,z,kind:'dragoon',hp:100});
const mover=body(1,0,20);
const wall=[body(2,0,20.95),...[-.95,.95].flatMap((x,i)=>[19.05,20,20.95].map((z,j)=>body(3+i*3+j,x,z)))];
const layout=[mover,...wall];
assert(layout.every((x,i)=>layout.slice(0,i).every(y=>!groundOverlap(x,y,dim))));
const solve=createGroundOccupancy(layout,dim,RULES);
const intent=(dx,dz)=>({id:1,dx,dz,lookAhead:.62,allowSidestep:true});
function move(s,dx,dz,t){let r;for(let i=0;i<t;i++){r=s.resolve([intent(dx,dz)],i).get(1);}return r;}
const straight=move(solve,0,.05,120);
assert.equal(straight.mode,'blocked');assert.equal(straight.z,20);
console.log('120 forward requests: blocked at',straight.x,straight.z);
const route=createGroundOccupancy(layout,dim,RULES);
let end;
for (const [dx,dz,n] of [[0,-.05,41],[.05,0,42],[0,.05,84],[-.05,0,42]]) {end=move(route,dx,dz,n);console.log('explicit waypoint',end.x,end.z);}
assert(Math.abs(end.x)<1e-9 && end.z>22);
