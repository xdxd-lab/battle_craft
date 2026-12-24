import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import * as S from './sim.mjs';
import * as L from '../dev05-layout/layout.mjs';
import {unitStats,framesAt} from './roster.mjs';
import {weaponScaleFor} from './combat-reach.mjs';
import {speedScarabRefillFrame} from './speed-scarab-refill.mjs';
const V=S.LOSSLESS_DEPLOYMENT_VERSION, D=S.dimFor(V),scale=weaponScaleFor(V);
const quantile=(a,q)=>{const x=[...a].sort((a,b)=>a-b);return Number((x[Math.floor((x.length-1)*q)]??0).toFixed(4));};
const result=[];
for(const spec of [{kind:'scourge',block:'guardian',batches:160},{kind:'dragoon',block:'dragoon',batches:80}]){
 const st=S.createSim({version:V,seed:421,bots:[]}),seat=st.seats.N, i=S.padsFor(V).findIndex(p=>p.kind===spec.kind),p=S.padsFor(V)[i], r=L.spawnRadial('N',D);
 const [x,z]=S.padWorld('N',i,D);Object.assign(seat.commander,{x,z});seat.shopChoice=i;seat.gold=p.cost*spec.batches;
 const fixed=[],allIDs=new Set(),events=[];
 function place(x,z){
  const u={...unitStats(spec.block,V),id:++st.serial,seat:'N',team:seat.team,kind:spec.block,x,z,cd:1e9,lat:0,target:null,foe:0,dx:0,dz:0};
  st.units.push(u);fixed.push([u,x,z]);allIDs.add(u.id);
 }
 if(spec.kind==='scourge'){
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)place(48*i*scale,-r+48*j*scale);
 }else{
  for(let f=r-6.5;f<=r+8;f+=.72)for(let k=-6;k<=6;k+=.72)place(k,-f);
 }
 const timing={low:[],high:[],lowPulse:[],highPulse:[]};
 while(seat.buys<spec.batches){
  for(const [u,x,z]of fixed){u.x=x;u.z=z;}
  const frame=framesAt(st.tick+1),pulse=frame!==framesAt(st.tick)&&speedScarabRefillFrame(frame);
  const q=seat.pendingDeployment/(p.count*spec.batches),which=q<.15?'low':q>=.85?'high':'';
  const start=performance.now(),ev=S.step(st),dt=performance.now()-start;events.push(...ev);
  if(which)timing[which+(pulse?'Pulse':'')].push(dt);
  assert(st.tick<spec.batches*16+10,'purchase no progress');
 }
 seat.shopChoice=-1;
 assert.equal(seat.spent,p.cost*spec.batches);assert.equal(seat.buys,spec.batches);
 assert.equal(seat.pendingDeployment,seat.paidUnits-seat.deployed);
 assert(seat.pendingDeployment>=Math.floor(.9*p.count*spec.batches),'not a blocked stress fixture');
 const paid=new Set(events.filter(e=>e.type==='buy').flatMap(e=>e.units));
 const used=events.filter(e=>e.type==='buy').flatMap(e=>e.arrivedUnits).concat(events.filter(e=>e.type==='deploy').flatMap(e=>e.units));
 const pending=st.paidDeployments.flatMap(w=>w.units.map(u=>u.id));assert.equal(paid.size,spec.batches*p.count);
 assert.equal(new Set([...pending,...used]).size,paid.size);assert.equal(pending.length+used.length,paid.size);
 const serial=st.serial, highPending=seat.pendingDeployment;
 // Allow the exit to clear. After each actual transfer event, remove that
 // cohort in the test fixture to represent opening space without doing a
 // huge artificial combat. Every original paid ID must eventually transfer.
 st.units=[];
 let frames=0;
 while(seat.pendingDeployment&&frames<18000){
  const ev=S.step(st);frames++;events.push(...ev);
  if(ev.some(e=>e.type==='deploy'))st.units=[];
 }
 assert.equal(seat.pendingDeployment,0,'never completed '+spec.kind);
 assert.equal(st.serial,serial);assert.equal(seat.spent,p.cost*spec.batches);assert.equal(seat.deployed,paid.size);
 const landed=events.filter(e=>e.type==='buy').flatMap(e=>e.arrivedUnits).concat(events.filter(e=>e.type==='deploy').flatMap(e=>e.units));
 assert.equal(landed.length,paid.size);assert.deepEqual(new Set(landed),paid);
 const summary=Object.fromEntries(Object.entries(timing).map(([k,a])=>[k,{n:a.length,p50:quantile(a,.5),p95:quantile(a,.95),max:quantile(a,1)}]));
 result.push({kind:spec.kind,batches:spec.batches,blockedBodies:fixed.length,paid:paid.size,highPending,clearedSteps:frames,summary});
}
console.log(JSON.stringify(result,null,2));
