import assert from 'node:assert/strict';
import { createSim, step, dimFor, padsFor, padWorld } from './sim.mjs';
import { kindFor, unitStats, plateFor, framesAt } from './roster.mjs';
import { SPEED_OFFERS } from './speed-offers.mjs';
import { motionFor } from './motion.mjs';
import { movementExtents, SPEED_WEB_PX as px } from './ground-occupancy.mjs';
const V=37;
for(const seat of ['N','E','S','W'])for(let i=0;i<12;i++)
 assert.ok(padWorld(seat,i,dimFor(33)).every((q,j)=>Math.abs(q-padWorld(seat,i,dimFor(V))[j])<1e-9));
const expected=[['zealot',77,100,800,100,0],['firebat',10,150,600,75,0],['ultralisk',48,200,1200,200,2]];
assert.equal(padsFor(33).length,12);
assert.equal(padsFor(V).length,15);
for(const [k,id,cost,hp,damage,armor] of expected){
 const actual=kindFor(k,V); assert.deepEqual([SPEED_OFFERS[k].unitId,actual.hp,actual.shield,actual.damage,plateFor(k,V)],[id,hp,0,damage,armor]);
 assert.deepEqual(actual.targets,['ground']); assert.ok(movementExtents(k,dimFor(V)));assert.ok(motionFor(k,V).stride);
 const s=createSim({version:V,bots:[]}), index=padsFor(V).findIndex(p=>p.kind===k);
 const cmd={type:'shop',index,seat:'N'}; s.seats.N.gold=cost;
 let buy;
 for(let i=0;i<550&&!buy;i++)buy=step(s,i?[]:[cmd]).find(e=>e.type==='buy'&&e.seat==='N');
 assert.equal(s.seats.N.spent,cost);
 assert.equal(s.units.filter(u=>u.kind===k&&u.seat==='N').length,12);
}
const scene=()=>createSim({version:V,bots:[]});
function unit(s,seat,kind,x,z,cd=0,hp=undefined){
 const a={id:++s.serial,seat,team:s.seats[seat].team,kind,x,z,lat:0,cd,dx:1,dz:0,target:seat==='N'||seat==='W'?'S':'N',foe:0,...unitStats(kind,V),...(hp!==undefined?{hp}:{})};
 s.units.push(a);return a;
}
{
 const s=scene(), a=unit(s,'N','zealot',0,0), b=unit(s,'S','dragoon',38*px,0,999,1000);
 const hp=[];for(let i=0;i<17;i++){const before=b.hp;step(s);if(before!==b.hp)hp.push([framesAt(s.tick),before-b.hp]);}
 assert.deepEqual(hp.map(a=>a[1]),[100,100],JSON.stringify(hp));assert.equal(hp[1][0]-hp[0][0],2);
 assert.equal(a.cd>0,true);
}
{
 const s=scene(), a=unit(s,'N','firebat',0,0), light=unit(s,'S','marine',45*px,0,999,1000),
 heavy=unit(s,'S','dragoon',57*px,21*px,999,1000), flyer=unit(s,'S','scout',45*px,0,999,1000),
 same=unit(s,'N','marine',54*px,-22*px,999,1000);
 let events=[];for(let i=0;i<22;i++)events.push(...step(s));
 assert.equal(flyer.hp,1000);
 assert.equal(same.hp,1000);
 assert.ok(light.hp<=925,JSON.stringify([light.hp,events]));
 assert.ok(heavy.hp<1000&&heavy.hp>light.hp);
 assert.equal(events.filter(e=>e.type==='impact'&&e.kind==='firebat').length,3);
}
{
 const s=scene();unit(s,'N','ultralisk',0,0);const target=unit(s,'S','dragoon',46*px,0,999,1000);
 for(let i=0;i<15;i++)step(s);
 assert.equal(target.hp,800);
}
console.log('v37: source IDs, purchases of 12, old beacon coordinates, two blade hits, flame splash and ground-only tusk attacks pass.');
