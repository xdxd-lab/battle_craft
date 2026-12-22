import assert from 'node:assert/strict';
import { createSim,step,padWorld,padsFor,dimFor, WARBRINGER_FIDELITY_VERSION as V } from './sim.mjs';
import { framesAt as F,unitStats } from './roster.mjs';
import { SEATS,spawnRadial } from '../dev05-layout/layout.mjs';
import { groundOverlap } from './ground-occupancy.mjs';

const make=(v=V)=>createSim({version:v,seed:177,bots:[]});
function moveToPad(s,seat,kind='warbringer'){
 const i=padsFor(s.version).findIndex(x=>x.kind===kind), [x,z]=padWorld(seat,i,dimFor(s.version));
 const p=s.seats[seat];Object.assign(p.commander,{x,z});p.shopChoice=i;
}
function untilBuyFrame(s,f) {while(F(s.tick+1)<f)step(s);assert.equal(F(s.tick+1),f);}
function toFrame(s,f){const ev=[];while(F(s.tick)<f) ev.push(...step(s));return ev;}
function block(s,seat){
 const d=dimFor(s.version),[rx,rz]=SEATS.find(t=>t.id===seat).dir,sp=spawnRadial(seat,d);
 const ids=new Set();
 for(let d=-7;d<8;d+=.7)for(let side=-6;side<=6;side+=.7) {
   const id=++s.serial, f=sp+d;ids.add(id);
   s.units.push({id,seat,team:s.seats[seat].team,kind:'dragoon',...unitStats('dragoon',s.version),
     x:rx*f-rz*side,z:rz*f+rx*side,lat:0,cd:10000,dx:0,dz:0,target:null,foe:0});
 }
 return ids;
}
// Source #4 → #18–21 → #35: buying on the refill frame does not deliver until the next distinct scan.
for(const seat of ['N','E','S','W']) {
 const q=make();untilBuyFrame(q,2);q.seats[seat].gold=300;moveToPad(q,seat);
 const ev=step(q), b=ev.filter(x=>x.type==='buy');assert.equal(b.length,1);const purchase=b[0];
 assert.equal(purchase.count,12);assert.equal(purchase.staged,true);assert.equal(purchase.seat,seat);
 assert.equal(q.seats[seat].spent,300);assert.equal(q.scarabStaging.length,1);assert.equal(q.seats[seat].deployed,0);assert.equal(q.scarabStaging[0].units.length,12);
 assert(q.scarabStaging[0].units.every(u=>u.scarabs===0));assert(!q.units.length);assert(!ev.some(e=>e.type==='deploy'));
 q.seats[seat].shopChoice=-1;
 const intermediate=toFrame(q,32);assert.equal(q.units.length,0);assert(!intermediate.some(e=>e.type==='deploy'||e.type==='launch'));
 const delivery=toFrame(q,33).filter(e=>e.type==='deploy');assert.equal(delivery.length,1);
 assert.deepEqual(delivery[0].units,purchase.units);assert(!delivery[0].transient);assert.equal(delivery[0].seat,seat);
 assert.equal(q.units.length,12);assert.equal(q.seats[seat].deployed,12);assert(q.units.every(u=>u.kind==='warbringer'&&u.seat===seat&&u.scarabs===10));
 for(const a of q.units)for(const b of q.units)if(a.id!==b.id)assert(!groundOverlap(a,b,dimFor(V)));
 assert.equal(q.scarabStaging.length,0);assert.equal(q.seats[seat].buys,1);assert.equal(q.seats[seat].spent,300);
 assert(!toFrame(q,38).some(e=>e.type==='deploy'));
}
// An off-cycle purchase is eligible at the next scan; no two same-frame repeats.
{
 const q=make();untilBuyFrame(q,32);q.seats.N.gold=300;moveToPad(q,'N');step(q);q.seats.N.shopChoice=-1;
 const ev=toFrame(q,33);assert.equal(ev.filter(x=>x.type==='deploy').length,1);
}
// Preserve web all-or-nothing purchase when already blocked. If space disappears after payment,
// stock remains off-field, filled for next transfer, no duplicate charge, IDs or events.
{
 const q=make();untilBuyFrame(q,32);q.seats.N.gold=300;moveToPad(q,'N');const [purchase]=step(q).filter(x=>x.type==='buy');assert(purchase);
 const ids=block(q,'N'), afterBlock=q.serial;
 q.seats.N.shopChoice=-1;const e=toFrame(q,33);assert(!e.some(x=>x.type==='deploy'));assert(q.scarabStaging[0].units.every(u=>u.scarabs===10));assert(!q.units.some(u=>purchase.units.includes(u.id)));
 q.units=q.units.filter(u=>!ids.has(u.id));const x=toFrame(q,38).filter(x=>x.type==='deploy');
 assert.equal(x.length,1);assert.deepEqual(x[0].units,purchase.units);assert.equal(q.seats.N.spent,300);assert.equal(q.serial,afterBlock);
 assert(q.units.every(u=>u.scarabs===10));assert.equal(q.units.length,12);
 const p=make();block(p,'E');p.seats.E.gold=300;moveToPad(p,'E');const serial=p.serial;assert(!step(p).some(x=>x.type==='buy'));assert.equal(p.seats.E.spent,0);assert.equal(p.serial,serial);assert(!p.scarabStaging?.length);
}
// A defeated owner never receives an off-field wave; other owners landing on the
// same pulse still receive their paid units. Independent purchases can coexist.
{
 const q=make();untilBuyFrame(q,2);for(const n of ['N','S']){q.seats[n].gold=300;moveToPad(q,n);}step(q);
 for(const n of ['N','S'])q.seats[n].shopChoice=-1;
 q.seats.N.alive=false;
 const ev=toFrame(q,33).filter(e=>e.type==='deploy');assert.deepEqual(ev.map(e=>e.seat),['S']);
 assert.equal(q.scarabStaging.length,0);assert.equal(q.seats.N.spent,300);assert.equal(q.seats.N.deployed,0);assert.equal(q.seats.S.deployed,12);assert(q.units.every(u=>u.seat==='S'));
}
// Long inter-scan gap can admit a second wave without overlapping the purchased landing reservations.
{
 const q=make();untilBuyFrame(q,2);q.seats.W.gold=1200;moveToPad(q,'W');const ev=step(q);
 while(q.seats.W.buys<2&&F(q.tick)<32)ev.push(...step(q));
 assert.equal(q.scarabStaging.length,2);
 const a=q.scarabStaging.flatMap(w=>w.units);for(const x of a)for(const y of a)if(x.id!==y.id)assert(!groundOverlap(x,y,dimFor(V)));
 q.seats.W.shopChoice=-1;const e=toFrame(q,33).filter(e=>e.type==='deploy');assert.equal(e.length,2);assert.equal(new Set(e.flatMap(t=>t.units)).size,24);assert.equal(q.seats.W.spent,600);
}
// Old paid IDs precede younger non-staged field units without shifting their
// relative order, and deployed counters count only arrivals.
{
 const q=make();untilBuyFrame(q,2);q.seats.W.gold=300;moveToPad(q,'W');step(q);q.seats.W.shopChoice=-1;
 q.seats.E.gold=150;moveToPad(q,'E','marine');step(q);q.seats.E.shopChoice=-1;
 const newer=q.units.map(u=>u.id);assert.equal(newer.length,12);assert.equal(q.seats.W.deployed,0);assert.equal(q.seats.E.deployed,12);
 toFrame(q,33);assert.equal(q.seats.W.deployed,12);assert.deepEqual(q.units.slice(12).map(u=>u.id),newer);assert.deepEqual(q.units.map(u=>u.id),[...q.units].map(u=>u.id).sort((a,b)=>a-b));
}
// Same-seat ordinary purchase must get exactly the same field locations with
// or without off-field stock; only a second staged admission sees reservations.
{
 const q=make();untilBuyFrame(q,2);q.seats.W.gold=300;moveToPad(q,'W');step(q);q.seats.W.shopChoice=-1;
 const control=structuredClone(q);delete control.scarabStaging;control.seats.W.deployed=12; // identical purchase ordinal and movement fan, no footprints
 for(const m of [q,control]) {m.seats.W.gold=300;moveToPad(m,'W','marine');while(!m.units.length&&F(m.tick)<32) step(m);}
 assert.equal(q.units.length,12);assert.equal(q.scarabStaging.length,1);
 assert.deepEqual(q.units.map(u=>[u.id,u.x,u.z]),control.units.map(u=>[u.id,u.x,u.z]));
}
// v67 replays still put an empty wave on the field immediately. Other ground offers still deploy normally in v68.
for(const [v,kind] of [[67,'warbringer'],[V,'marine']]){
 const q=make(v);untilBuyFrame(q,2);q.seats.N.gold=400;moveToPad(q,'N',kind);
 const b=step(q).find(e=>e.type==='buy');assert(!b.staged);assert.equal(q.units.length,b.count);assert(!q.scarabStaging);
 if(kind==='warbringer')assert(q.units.every(u=>u.scarabs===0));
}
// No combat or purchases: the change cannot retime miners or create hidden fields.
{
 const old=make(67),next=make(V);
 for(let n=0;n<2400;n++) assert.deepEqual(step(old),step(next));
 const stripVersion=({version,...remaining})=>remaining;
 assert.deepEqual(stripVersion(old),stripVersion(next));
}
console.log('v66 staging: all four seats, #4/#18–21/#35 order, independent paid reservations, empty/off-field, full arrival, blocked payment/transfer & retry, defeated owner, persistent events, legacy and ordinary purchases pass.');
