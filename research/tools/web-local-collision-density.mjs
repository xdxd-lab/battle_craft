import assert from 'node:assert/strict';
import * as S from '../../dev02-four-seats/sim.mjs';
import {stepRoster} from '../../dev02-four-seats/combat.mjs';
import {framesAt, unitStats} from '../../dev02-four-seats/roster.mjs';
import {createGroundTerrain} from '../../dev02-four-seats/ground-occupancy.mjs';
const scale=9.5/320;
const match=(n,kind,version,{limit=2400,single=false,pack=false}={})=>{
 const state=S.createSim({version,bots:[],seed:1}), dim=S.dimFor(version), terrain=createGroundTerrain(dim,S.RULES),meta=new Map, metrics={};
 for(const side of Object.values(state.seats)){side.team='A';side.fixedTowers=[];}
 state.seats.N.alive=state.seats.E.alive=false;
 const pitch=kind==='marine'?25:39;
 for(let j=0;j<n;j++)for(const g of single?[0]:[0,1]){
  const lane=Math.trunc((2*(j%6)-5)*pitch/2), depth=400+Math.trunc(j/6)*pitch;
  const [x,z]=(g?[lane,depth]:[-depth,lane]).map(v=>v*scale);
  const [tx,tz]=(g?[pack?0:lane,-630]:[630,pack?0:lane]).map(v=>v*scale);
  const seat=g?'S':'W',u={id:++state.serial,seat,team:'A',x,z,target:g?'N':'E',lat:0,foe:0,dx:0,dz:0,cd:0,...unitStats(kind,version)};
  assert(terrain.fits(kind,x,z),'initial placement outside ground');
  state.units.push(u);meta.set(u.id,{g,tx,tz,cross:-1,still:0,peakStill:0,x,z});
 }
 const waypoint=u=>{const m=meta.get(u.id);return [m.tx,m.tz]};
 for(let t=1;framesAt(t-1)<limit;t++){
  state.tick=t;const frame=framesAt(t);
  stepRoster(state,()=>{},dim,{RULES:S.RULES,waypoint,clampWalk:(x,z)=>[x,z]});
  if(frame===framesAt(t-1))continue;
  let cross=[0,0], center=[0,0];
  for(const u of state.units){
   const m=meta.get(u.id),passed=m.g?u.z<=-4.75:u.x>=4.75;
   assert(terrain.fits(kind,u.x,u.z),'unit left walkable map');
   if(passed&&m.cross<0)m.cross=frame;
   if(m.cross<0){
    if(m.x===u.x&&m.z===u.z){m.still++;m.peakStill=Math.max(m.peakStill,m.still);}else m.still=0;
   }
   if(m.cross>=0)cross[m.g]++;
   if(Math.abs(u.x)<=4.75&&Math.abs(u.z)<=4.75)center[m.g]++;
   m.x=u.x;m.z=u.z;
  }
  if([600,1200,limit].includes(frame))metrics[frame]={cross,center};
 }
 const max=Math.max(...Array.from(meta.values(),v=>v.cross)), all=Array.from(meta.values()).every(v=>v.cross>=0);
 return {n,kind,version,single,pack,metrics,all,lastCross:max,maxStill:Math.max(...Array.from(meta.values(),v=>v.peakStill))};
};
const v=Number(process.argv[2]??62);
for(const k of ['marine','dragoon'])for(const n of [12,36,72])console.log(JSON.stringify(match(n,k,v)));
for(const k of ['marine','dragoon'])console.log(JSON.stringify(match(72,k,v,{single:true})));
