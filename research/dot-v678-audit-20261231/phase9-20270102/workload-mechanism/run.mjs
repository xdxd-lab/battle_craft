import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash}from'node:crypto';
import * as A from './baseline/dev02-four-seats/sim.mjs';
import * as I from './instrumented/dev02-four-seats/sim.mjs';
import {KINDS,unitStats} from './baseline/dev02-four-seats/roster.mjs';
import {SPEED_AIR_CELL} from './baseline/dev02-four-seats/air-spacing.mjs';
import {createGroundTerrain,groundOverlap} from './baseline/dev02-four-seats/ground-occupancy.mjs';
const SHA=o=>createHash('sha256').update(typeof o==='string'?o:JSON.stringify(o)).digest('hex');
const base=n=>JSON.parse(fs.readFileSync('inputs/'+n+'.json'));const raw=base(912).units.sort((a,b)=>a.id-b.id).slice(0,900), N=raw.length;
const dimensions=A.dimFor(79),terrain=createGroundTerrain(dimensions,A.RULES);
assert.equal(N,900);for(let i=0;i<N;i++){
 assert(terrain.fits('zergling',raw[i].x,raw[i].z));for(let j=0;j<i;j++)assert(!groundOverlap(raw[i],raw[j],dimensions));
}
const keys='crosses blocked groundCell groundIntent scanCall fullScan group rows boxCheck centerDist airNonSelf airSelf airDisperse scourgeCalls scourgeFull scourgeRows'.split(' ');
const zero=()=>Object.fromEntries(keys.map(k=>[k,0]));const plus=(into,q)=>keys.forEach(k=>into[k]+=q[k]);
function setup(kind,nA,pattern,axis) {
 const s=A.createSim({version:79,bots:[],seed:912079});s.tick=2446;
 const ranked=[...raw].sort((a,b)=>a[axis]-b[axis]||a[axis==='x'?'z':'x']-b[axis==='x'?'z':'x']||a.id-b.id),seats=new Map(),tallies={A:0,B:0};
 for(let i=0;i<N;i++){
  const t=(pattern==='region'?i<nA:Math.floor((i+1)*nA/N)>Math.floor(i*nA/N))?'A':'B';
  const seat=(t==='A'?['N','W']:['S','E'])[tallies[t]++%2];seats.set(ranked[i].id,seat);
 }
 s.units=raw.map(({id,x,z})=>{const seat=seats.get(id);
  return {id,seat,team:s.seats[seat].team,x,z,hp:0,cd:0,lat:0,target:A.targetOf(s,seat),foe:0,dx:0,dz:0,...unitStats(kind,79)};
 });
 s.serial=Math.max(...s.units.map(u=>u.id));return s;
}
function snap(s){
 const units=s.units.filter(x=>x.hp>0),ids=new Map(units.map(u=>[u.id,u])),buckets=new Map(),occ={},teams={},kinds={},seats={};let air=0,liveFoe=0,to=0;
 for(const u of units){kinds[u.kind]=(kinds[u.kind]||0)+1;teams[u.team]=(teams[u.team]||0)+1;seats[u.seat]=(seats[u.seat]||0)+1;const o=ids.get(u.foe);if(o&&o.team!==u.team)liveFoe++;
  if(KINDS[u.kind].air){air++;const key=u.team+':'+Math.floor(u.x/SPEED_AIR_CELL+.5)+','+Math.floor(u.z/SPEED_AIR_CELL+.5);buckets.set(key,(buckets.get(key)||0)+1)}
 }for(const m of buckets.values()){to+=m*(m-1);occ[m]=(occ[m]||0)+1}
 return {live:units.length,air,ground:units.length-air,kinds,teams,seats,liveFoe,pairExpected:to,airCellOccupancy:occ};
}
function run(label,s,steps,synthetic) {
 const b=structuredClone(s),initial=snap(s),total=zero(),half=zero(),events={},stepRows=[];const evSHA=createHash('sha256'),stSHA=createHash('sha256');let eventCount=0,sun=0;
 for(let step=0;step<steps;step++){
  let ea=A.step(s,[]);globalThis.__BCW=zero();const ei=I.step(b,[]),c=globalThis.__BCW;
  assert.deepStrictEqual(ea,ei);assert.deepStrictEqual(s,b);assert.equal(JSON.stringify(s),JSON.stringify(b));evSHA.update(JSON.stringify(ea)+'\n');stSHA.update(JSON.stringify(s)+'\n');
  for(const e of ea)events[e.type]=(events[e.type]||0)+1;eventCount+=ea.length;
  const st=snap(s);sun+=st.liveFoe;plus(total,c);if(step>=Math.floor(steps/2))plus(half,c);
  stepRows.push({step:step+1,...c,live:st.live,liveFoe:st.liveFoe,eventCount:ea.length});
  if(step===0&&synthetic){assert.equal(c.airNonSelf,initial.pairExpected);assert.equal(c.airSelf,initial.air);if(initial.air===N)assert.equal(c.blocked,0)}
 }
 return {label,steps,initial,final:snap(s),total,lastHalf:half,meanLiveFoe:sun/steps,events,eventCount,allStateSHA:stSHA.digest('hex'),allEventSHA:evSHA.digest('hex'),stepRows};
}
const rows=[],coordsSHA=SHA(raw.map(u=>[u.id,u.x,u.z]));for(const axis of ['x','z'])for(const kind of ['zergling','wraith'])for(const nA of [450,855])for(const pattern of ['region','interleave']){
 const r=run(axis+'-'+kind+'-'+nA+'-'+pattern,setup(kind,nA,pattern,axis),24,true);rows.push(r);console.log(r.label,r.total.rows,r.total.blocked,r.total.airNonSelf);
}
for(const n of [325,912,1500]){const r=run('original-'+n,base(n),120,false);rows.push(r);console.log(r.label,r.total.rows,r.total.blocked,r.total.airNonSelf)}
fs.writeFileSync('receipts.json',JSON.stringify({node:process.version,version:79,official:'9e79e3a779573577c837c25bc279733fe95959f6',coordsSHA,groundFits:900,groundPairNonoverlaps:900*899/2,rows},null,1)+'\n');

