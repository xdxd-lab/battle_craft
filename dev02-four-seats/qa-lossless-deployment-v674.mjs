import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from './sim.mjs';
import * as L from '../dev05-layout/layout.mjs';
import { KINDS,unitStats,framesAt } from './roster.mjs';
import { DAT_EXTENTS,weaponScaleFor } from './combat-reach.mjs';
import { fixedGroundBuildings } from './defense-tower.mjs';
import { createGroundTerrain,groundOverlap,movementExtents } from './ground-occupancy.mjs';
import { verifyRecord } from './verify-record.mjs';
import { speedScarabRefillFrame } from './speed-scarab-refill.mjs';

const V=S.LOSSLESS_DEPLOYMENT_VERSION,dim=S.dimFor(V),px=weaponScaleFor(V),seats=S.SEAT_IDS;
assert.equal(V,75);assert.equal(dim,S.dimFor(74));
const fresh=(version=V,seed=421)=>S.createSim({version,bots:[],seed});
const order=(st,seat,kind,ore=undefined)=>{
  const i=S.padsFor(st.version).findIndex(p=>p.kind===kind),p=S.padsFor(st.version)[i];
  const [x,z]=S.padWorld(seat,i,S.dimFor(st.version));Object.assign(st.seats[seat].commander,{x,z});
  st.seats[seat].shopChoice=i;if(ore!==null)st.seats[seat].gold=ore??p.cost;return p;
};
const stop=(st,seat)=>{st.seats[seat].shopChoice=-1;};
const advance=(st,to)=>{const ev=[];while(framesAt(st.tick)<to&&st.mode==='play')ev.push(...S.step(st));return ev;};
const run=(st,steps)=>{const ev=[];while(steps--&&st.mode==='play')ev.push(...S.step(st));return ev;};
const toBefore=(st,f)=>{while(framesAt(st.tick+1)<f)S.step(st);assert.equal(framesAt(st.tick+1),f);};
const anchor=seat=>L.seatById(seat).dir.map(n=>n*L.spawnRadial(seat,dim));
const add=(st,seat,kind,x,z)=>{const u={...unitStats(kind,st.version),id:++st.serial,kind,seat,team:st.seats[seat].team,
  x,z,cd:1e9,lat:0,target:null,foe:0,dx:0,dz:0,...(kind==='warbringer'?{scarabs:0}:{})};
  st.units.push(u);return u;};
const idsPending=st=>st.paidDeployments.flatMap(w=>w.units.map(u=>u.id));
const remove=(st,ids)=>{st.units=st.units.filter(u=>!ids.has(u.id));};
function ledger(st,events){
 const paid=new Map(),delivered=new Map(),cancelled=new Map(),sums={};
 for(const seat of seats)sums[seat]={paid:0,delivered:0,forfeited:0};
 const register=(map,ids,seat,kind)=>{for(const id of ids){assert(!map.has(id),'duplicate in ledger: '+id);map.set(id,{seat,kind});}};
 for(const e of events){
  if(e.type==='buy'){
   assert.equal(e.units.length,e.count);assert.equal(e.arrivedUnits.length,e.arrived);assert.equal(e.arrived+e.pending,e.count);
   register(paid,e.units,e.seat,e.kind);register(delivered,e.arrivedUnits,e.seat,e.kind);
   sums[e.seat].paid+=e.count;sums[e.seat].delivered+=e.arrived;
  }else if(e.type==='deploy'){
   assert.equal(e.units.length,e.count);register(delivered,e.units,e.seat,e.kind);sums[e.seat].delivered+=e.count;
  }else if(e.type==='deployment-forfeit'){
   register(cancelled,e.units,e.seat,e.kind);sums[e.seat].forfeited+=e.count;assert.equal(e.reason,'defeat');
  }
 }
 const pending=new Map();
 for(const w of st.paidDeployments){
  register(pending,w.units.map(u=>u.id),w.seat,w.kind);
  for(const u of w.units){assert(!Object.hasOwn(u,'x')&&!Object.hasOwn(u,'z'));assert(!st.units.some(v=>v.id===u.id));}
 }
 for(const [id,q] of paid){
  const categories=[delivered,pending,cancelled].filter(m=>m.has(id));assert.equal(categories.length,1,'lost or duplicate paid ID '+id);
  assert.deepEqual(categories[0].get(id),q);
 }
 assert.equal(paid.size,delivered.size+pending.size+cancelled.size);
 const fieldIds=st.units.map(u=>u.id);
 assert.deepEqual(fieldIds,[...new Set(fieldIds)].sort((a,b)=>a-b),'ordered unique field IDs');
 for(const seat of seats){const s=st.seats[seat],q=sums[seat];
  assert.equal(s.paidUnits,q.paid);assert.equal(s.deployed,q.delivered);assert.equal(s.forfeitedDeployment,q.forfeited);
  assert.equal(s.paidUnits,s.deployed+s.pendingDeployment+s.forfeitedDeployment);
 }
}
const fixtures=JSON.parse(fs.readFileSync(new URL('./qa-air-placement-source-v670.json',import.meta.url),'utf8')).fixtures;
const kindForExt=e=>Object.keys(KINDS).find(k=>KINDS[k].air&&String(DAT_EXTENTS[k])===String(e));
function nativeBlock(st,seat,records){const [ox,oz]=anchor(seat),ids=new Set;
  for(const [x,z,...ext]of records){const k=kindForExt(ext);assert(k);ids.add(add(st,seat,k,ox+x*px,oz+z*px).id);}return ids;
}
let airCases=0,firstPart=0,zero=0,allRecovery=0;
for(const [si,kind,layout,seed,_,n,blockers,expected]of fixtures){
 const seat=seats[si],st=fresh(V,seed),blocked=nativeBlock(st,seat,blockers);const p=order(st,seat,kind);
 const e=S.step(st),b=e.find(x=>x.type==='buy');assert(b);
 assert.equal(b.count,n);assert.equal(b.arrived,expected.length,[seat,kind,layout,seed]);
 assert.equal(st.seats[seat].spent,p.cost);assert.equal(st.seats[seat].gold,0);ledger(st,e);
 if(b.arrived<n){firstPart++;if(!b.arrived)zero++;}
 stop(st,seat);remove(st,blocked);
 e.push(...advance(st,2));ledger(st,e);
 assert.equal(st.seats[seat].pendingDeployment,0,[seat,kind,layout,seed]);
 assert.equal(st.seats[seat].deployed,n);
 assert.equal(st.seats[seat].spent,p.cost);assert.equal(st.seats[seat].buys,1);
 airCases++;allRecovery++;
}
assert.equal(airCases,704);assert.equal(firstPart,111);assert.equal(zero,16);

// No congestion is bit-identical to F74 for all 18 types, including Warbringer
// at its original refill-and-transfer opportunity.
let clearCases=0;
for(const seat of seats)for(const p of S.padsFor(V)){
 const a=fresh(74),b=fresh(V);for(const st of [a,b]){toBefore(st,2);order(st,seat,p.kind);}
 const ae=S.step(a),be=S.step(b);const bu=be.find(e=>e.type==='buy');assert(bu);
 assert.equal(a.seats[seat].gold,b.seats[seat].gold);assert.equal(a.seats[seat].spent,b.seats[seat].spent);
 if(p.kind==='warbringer'){
  assert.equal(bu.arrived,0);assert(b.paidDeployments[0].units.every(u=>u.scarabs===0));
  for(const st of [a,b])stop(st,seat);
  advance(a,32);be.push(...advance(b,32));assert(!b.units.length);
  advance(a,33);be.push(...advance(b,33));assert(b.units.every(u=>u.scarabs===10));
 }else assert.equal(bu.arrived,p.count);
 assert.deepEqual(a.units,b.units,[seat,p.kind]);ledger(b,be);clearCases++;
}
const ground=S.padsFor(V).filter(p=>!KINDS[p.kind].air);
assert.equal(ground.length,10);
function fillGround(st,seat,filter=()=>true) {
 const [rx,rz]=L.seatById(seat).dir,sp=L.spawnRadial(seat,dim),ids=new Set;
 for(let f=sp-6.5;f<=sp+8;f+=.58)for(let k=-6;k<=6;k+=.58){
  if(filter(f-sp,k))ids.add(add(st,seat,'dragoon',rx*f-rz*k,rz*f+rx*k).id);
 }return ids;
}
function checkGround(st,arrived){
 const terrain=createGroundTerrain(dim,S.RULES),newIds=new Set(arrived);
 for(const u of st.units.filter(u=>newIds.has(u.id))){
   assert(terrain.fits(u.kind,u.x,u.z),'off-deck '+u.kind);
   for(const v of st.units)if(v!==u)assert(!groundOverlap(u,v,dim),'new ground body overlaps');
   for(const b of fixedGroundBuildings(st,dim,{includePurchased:true})){
    const [l,t,r,d]=movementExtents(u.kind,dim),[bl,bt,br,bd]=b.shape;
    assert(!(u.x-l<b.x+br-1e-9&&u.x+r>b.x-bl+1e-9&&u.z-t<b.z+bd-1e-9&&u.z+d>b.z-bt+1e-9),'new body overlaps building');
   }
 }
}
let groundCases=0,partialGround=0;
for(const seat of seats)for(const p of ground){
 const st=fresh();const blocked=fillGround(st,seat);toBefore(st,2);order(st,seat,p.kind);
 const ev=S.step(st),b=ev.find(e=>e.type==='buy');assert(b);assert.equal(b.count,p.count);
 assert.equal(b.arrived,0,[seat,p.kind]);assert.equal(st.seats[seat].spent,p.cost);ledger(st,ev);
 stop(st,seat);remove(st,blocked);ev.push(...advance(st,33));
 ledger(st,ev);assert.equal(st.seats[seat].pendingDeployment,0);assert.equal(st.seats[seat].deployed,p.count);
 checkGround(st,b.units);groundCases++;
}
// Partial (not just zero/full) ground geometry. Deliberately leave a narrow
// opening in static legal collision occupancy; complete after taking fillers away.
for(const seat of seats)for(const kind of ['dragoon','warbringer','ultralisk','marine']){
 let found=false;
 const p=S.padsFor(V).find(x=>x.kind===kind);
 for(const hole of [1,1.2,1.4,1.7,2,2.3,2.7]){
  const st=fresh(),bodies=fillGround(st,seat,(f,k)=>Math.hypot(f,k)>hole);toBefore(st,2);order(st,seat,kind);
  const ev=S.step(st),b=ev.find(e=>e.type==='buy');stop(st,seat);
  if(kind==='warbringer')ev.push(...advance(st,33));
  const count=st.seats[seat].deployed;
  if(count<=0||count>=p.count)continue;
  ledger(st,ev);assert(b);checkGround(st,b.units);
  const deployed=new Set(ev.flatMap(e=>e.type==='buy'?e.arrivedUnits:e.type==='deploy'?e.units:[]));
  assert.equal(deployed.size,count);remove(st,bodies);ev.push(...advance(st,kind==='warbringer'?38:33));
  ledger(st,ev);assert.equal(st.seats[seat].deployed,p.count);
  assert.equal(st.seats[seat].spent,p.cost);partialGround++;found=true;break;
 }
 assert(found,'could not find partial ground control '+seat+' '+kind);
}
// All four seats can own a paid wave in the same tick even if one exit has no room.
for(const blockedSeat of seats){
 const st=fresh(),slot=fixtures.find(q=>q[1]==='battlecruiser'&&q[7].length===0),ids=nativeBlock(st,blockedSeat,slot[6]);
 for(const seat of seats)order(st,seat,'battlecruiser');
 const e=S.step(st),buys=e.filter(x=>x.type==='buy');assert.equal(buys.length,4);
 assert.equal(st.seats[blockedSeat].pendingDeployment,10);
 for(const seat of seats.filter(x=>x!==blockedSeat))assert.equal(st.seats[seat].deployed,10);
 for(const seat of seats)stop(st,seat);
 remove(st,ids);e.push(...advance(st,2));ledger(st,e);
 assert(seats.every(seat=>st.seats[seat].deployed===10&&st.seats[seat].spent===500));
}
// Previous arrival dies and paid waiting IDs are not counted by global powers;
// no resurrection/duplicate deploy. Large waiting air and small waiting/ground.
{
 const st=fresh(),slot=fixtures.find(q=>q[1]==='battlecruiser'&&q[7].length===7),body=nativeBlock(st,'N',slot[6]);
 const p=order(st,'N','battlecruiser'),ev=S.step(st),b=ev.find(e=>e.type==='buy');
 assert.equal(b.arrived,7);assert.equal(b.pending,3);stop(st,'N');
 const old=st.units.find(u=>u.id===b.arrivedUnits[0]);old.hp=0;
 remove(st,body);
 const next=advance(st,2);ev.push(...next);ledger(st,ev);
 assert.equal(st.seats.N.deployed,10);assert.equal(st.seats.N.spent,p.cost);assert(!st.units.some(u=>u.id===old.id));
 assert(next.some(e=>e.type==='deploy'&&e.units.length===3));
}
// Pending off-field roster does not block ordinary purchase on the other layer
// and is not a combat or global clear/control target.
{
 const st=fresh(),slot=fixtures.find(q=>q[1]==='battlecruiser'&&q[7].length===0),body=nativeBlock(st,'N',slot[6]);
 order(st,'N','battlecruiser');const e=S.step(st);stop(st,'N');assert.equal(st.seats.N.pendingDeployment,10);
 const pending=idsPending(st);assert(pending.length===10);
 const enemy='S';st.seats[enemy].gold=6000;
 e.push(...S.step(st,[{seat:enemy,type:'special',power:'control'}]));
 const power=e.find(q=>q.type==='special'&&q.status==='applied');assert(power);assert(power.units.every(id=>!pending.includes(id)));
 assert(st.paidDeployments.every(w=>w.seat==='N'));
 // Exit again while already-paid air waits: marine should deploy normally.
 order(st,'N','marine');e.push(...S.step(st));stop(st,'N');
 const mb=e.find(q=>q.type==='buy'&&q.kind==='marine');assert.equal(mb.arrived,12);
 ledger(st,e);
}
// Warbringer refill must still happen even when an entire paid wave cannot enter.
{
 const st=fresh(),body=fillGround(st,'N');toBefore(st,2);order(st,'N','warbringer');let e=S.step(st);stop(st,'N');
 assert(st.paidDeployments[0].units.every(u=>u.scarabs===0));e.push(...advance(st,33));
 assert(st.paidDeployments[0].units.every(u=>u.scarabs===10));assert.equal(st.seats.N.deployed,0);
 remove(st,body);e.push(...advance(st,38));ledger(st,e);assert.equal(st.seats.N.deployed,12);
}
// Defeat and match end are recorded separately from congestion, using actual
// damage events. Pending allies may continue, winning-side pending stays at end.
function lethal(st,seat){
 const q=st.seats[seat];q.hp=.5;q.sh=0;q.fixedTowers=[];q.tower=null;
 st.shots.push({id:++st.shotSerial,kind:'guardian',seat:L.opposite(seat).id,team:st.seats[L.opposite(seat).id].team,core:seat,from:100000,target:null,hop:0,effect:'queued-test-impact',due:0,x:0,z:0});
}
for(const lostSeat of seats){
 const st=fresh(),ally=seats.find(t=>t!==lostSeat&&st.seats[t].team===st.seats[lostSeat].team),body=fillGround(st,lostSeat);
 toBefore(st,2);order(st,lostSeat,'warbringer');order(st,ally,'warbringer');const e=S.step(st);
 stop(st,lostSeat);stop(st,ally);lethal(st,lostSeat);e.push(...S.step(st));
 assert(e.some(q=>q.type==='fall'&&q.seat===lostSeat));assert.equal(st.seats[lostSeat].forfeitedDeployment,12);
 assert.equal(st.seats[lostSeat].pendingDeployment,0);remove(st,body);e.push(...advance(st,33));ledger(st,e);
 assert.equal(st.seats[ally].deployed,12);assert.equal(st.seats[lostSeat].deployed,0);
}
{
 const st=fresh();toBefore(st,2);order(st,'N','warbringer');order(st,'S','warbringer');const e=S.step(st);
 stop(st,'N');stop(st,'S');for(const id of ['S','E'])lethal(st,id);
 e.push(...S.step(st));assert.equal(st.mode,'end');assert.equal(st.seats.N.pendingDeployment,12);
 assert.equal(st.seats.S.forfeitedDeployment,12);assert.equal(st.seats.N.deployed,0);assert.deepEqual(S.step(st),[]);ledger(st,e);
}
// Economy unaffected without purchases, and actual F75 command-only replay verifies.
{
 const a=fresh(74),b=fresh(V);for(let n=0;n<7200;n++)assert.deepEqual(S.step(a),S.step(b));
 for(const id of seats)assert.equal(a.seats[id].gold,b.seats[id].gold);
 const record={version:V,seed:20261224,bots:['W','S','E'],ticks:900,commands:[{tick:1,seat:'N',type:'shop',index:0},{tick:300,seat:'N',type:'stop'}]};
 const result=S.replay(record);assert(verifyRecord(JSON.stringify({...record,digest:result.final})).ok);
}
console.log('F75: air fixtures',airCases,'partial/zero',firstPart,zero,'all eventually',allRecovery,'unchanged clear cases',clearCases,'ground full block',groundCases,'ground partial',partialGround,'all four seats simultaneous, paid ID ledger, economy, deterministic replay, death, control, refill, defeat/end OK');
// A waiting large aircraft does not prevent a smaller paid purchase from taking
// a gap. Both are paid once; keep old IDs and original ordering when both land.
{
 const st=fresh(),slot=fixtures.find(q=>q[1]==='battlecruiser'&&q[7].length===0),body=nativeBlock(st,'N',slot[6]),pin=st.units.map(u=>[u,u.x,u.z]);
 const p=order(st,'N','battlecruiser'),ev=S.step(st),big=ev.find(e=>e.type==='buy');assert.equal(big.arrived,0);
 for(const [u,x,z]of pin){u.x=x;u.z=z;}
 const smallP=order(st,'N','scourge'),next=S.step(st);ev.push(...next);const small=next.find(e=>e.type==='buy');
 assert.equal(small.arrived,0); // pending older air, no queue-jump before transfer
 stop(st,'N');for(const [u,x,z]of pin){u.x=x;u.z=z;}
 ev.push(...advance(st,2));ledger(st,ev);
 assert(!ev.some(e=>e.type==='deploy'&&e.kind==='battlecruiser'));
 assert(ev.some(e=>e.type==='deploy'&&e.kind==='scourge'&&e.count>0));
 assert.equal(st.seats.N.spent,p.cost+smallP.cost);
 remove(st,body);
 ev.push(...advance(st,69));ledger(st,ev);
 assert.equal(st.seats.N.pendingDeployment,0);
 assert.equal(st.seats.N.deployed,p.count+smallP.count);
}
// Warbringer solely waiting for its first refill is not congestion. An ordinary
// same-layer purchase may still use the existing immediate timing.
{
 const st=fresh();toBefore(st,2);order(st,'N','warbringer');const e=S.step(st);
 order(st,'N','marine');e.push(...S.step(st));const b=e.find(x=>x.type==='buy'&&x.kind==='marine');assert(b);assert.equal(b.arrived,b.count);
 stop(st,'N');e.push(...advance(st,33));ledger(st,e);
}
console.log('mixed large/small air, same-layer normal purchase while Warbringer awaits first refill passed');
