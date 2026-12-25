import fs from'node:fs';
import assert from 'node:assert/strict';
import {createSim,step,dimFor} from './sim.mjs';
import {weaponBoxFromExtents,weaponScaleFor} from './combat-reach.mjs';
import {stationaryScarabFuse,SCARAB_DIRECT_CONTACT_VERSION} from './scarab-contact.mjs';
import {scarabObstacles} from './scarab-routing.mjs';
import {framesAt,unitStats} from './roster.mjs';
import {corePos} from '../dev05-layout/layout.mjs';
const previous=76, modern=77;
assert.equal(SCARAB_DIRECT_CONTACT_VERSION,modern);
const read=n=>JSON.parse(fs.readFileSync(new URL(n,import.meta.url),'utf8'));
let controls=0;
for(const version of [69,75,previous,modern])for(let wall of [0,1])for(let age of [0,1,2,3,4,90])for(let delta of [0,12])for(let kind of ['ok','noStart','expired','alreadyArmed','lost','missingTarget','missingBox']){
 const px=weaponScaleFor(version),q={x:25*px,z:0,contactFrom:2,moveFrom:4,expires:90};
 let t={x:(37+delta)*px,z:-13*px},b=weaponBoxFromExtents([8,9,8,10],t.x,t.z,version);
 if(kind==='noStart')delete q.contactFrom;
 if(kind==='expired')q.expires=2;
 if(kind==='alreadyArmed')q.detonate=9;
 if(kind==='lost')q.lost=true;
 if(kind==='missingTarget')t=null;
 if(kind==='missingBox')b=null;
 const obs=scarabObstacles(wall?[{id:'C',box:{l:28,t:-2,r:69,b:31}}]:[],version),save=JSON.stringify(q),got=stationaryScarabFuse(q,t,b,age,(x,z)=>[x,z],version,obs,null,null);
 let expected=kind==='ok'&&age>=2&&age<4&&delta===0&&(!wall||version===modern)?age+5:undefined;
 assert.equal(got,expected,JSON.stringify({version,wall,age,delta,kind}));assert.equal(JSON.stringify(q),save);
 controls++;
}
function sim(v){let s=createSim({version:v,bots:[],seed:17});for(let a of Object.values(s.seats)){a.fixedTowers=[];a.tower=null;}return s;}
function make(v,id,kind,seat,s,x,z,dx,dz){return {...unitStats(kind,v),id,seat,team:s.seats[seat].team,x,z,dx,dz,lat:0,cd:id===1?0:9999,hp:5000};}
function traceMobile(v,fixture,origin){
 const[id,k,wall,wx,wy,ox,oy,nativeArm,nativeHit,track]=fixture,s=sim(v),px=weaponScaleFor(v);
 if(wall)s.seats.N.fixedTowers=[{id:-1,x:wx*px,z:wy*px,kind:'photon',next:999999,hp:6000,sh:6000}];
 const [_,tx,tz]=track[0],d=Math.hypot(tx,tz),sh=make(v,1,'warbringer','N',s,0,0,tx/d,tz/d),tg=make(v,2,k===78?'dragoon':'marine','S',s,tx*px,tz*px,-1,0);sh.scarabs=10;s.units=[sh,tg];s.serial=2;
 let release,shot,arm,hit,ix=0;
 for(let tick=0;tick<150;tick++){
  let f=framesAt(s.tick+1),age=f-release;
  if(release!==undefined)while(ix+1<track.length&&track[ix+1][0]<=age)ix++;
  sh.x=sh.z=0;tg.x=track[ix][1]*px;tg.z=track[ix][2]*px;
  let e=step(s),fire=e.find(k=>k.type==='launch'&&k.from===1);
  if(release===undefined&&fire){release=f;shot=fire.shot;}
  if(release===undefined)continue;
  let q=s.shots.find(z=>z.id===shot);
  if(q&&f===release&&origin){q.x=ox*px;q.z=oy*px;}
  if(q?.detonate!==undefined)arm??=q.detonate-5-release;
  if(tg.hp<5000)hit??=f-release;
  if(e.some(x=>x.shot===shot&&(x.type==='impact'||x.type==='fizzle')))break;
 }
 return {arm:arm??-1,hit:hit??-1};
}
const ref=read('./qa-scarab-direct-native-v676.json'),expectedCounts={
 'still':[864,580,676,652,784],
 'corner':[288,144,282,144,282],
 'far':[800,589,589,588,588],
 'real':[928,476,762,490,786],
 'transit':[128,60,104,60,104],
};
const stats=[];
for(let [suite,cases]of ref.suites){
 const w=expectedCounts[suite],counts=[cases.length];
 for(const origin of [false,true]){
  let aCount=0,bCount=0;
  for(const c of cases){
   let a=traceMobile(previous,c,origin),b=traceMobile(modern,c,origin),wantArm=c[7],wantHit=c[8];
   if(a.hit===wantHit){aCount++;assert.equal(b.hit,wantHit,`regression ${suite}:${c[0]} origin=${origin}`);}
   if(b.hit===wantHit)bCount++;
   if(wantArm<=3&&wantArm>=2&&b.arm===wantArm&&a.arm!==wantArm)assert.equal(b.hit,wantHit,'early contact agrees with native actual damage');
  }
  counts.push(aCount,bCount);
 }
 assert.deepEqual(counts,w,suite);stats.push([suite,...counts]);
}
const toKind={144:'spore',146:'sunken',162:'photon'};
function traceBuilding(v,c,origin){
 const [id,k,dx,dy,w,wx,wy,ox,oy,sh256,nativeArm,nativeHit]=c,s=sim(v),px=weaponScaleFor(v),targetSeat=s.seats.S,center=k===156?corePos('S',dimFor(v)):[dx*px,dy*px],[x,z]=[center[0]-dx*px,center[1]-dy*px];
 let target=k===156?targetSeat:targetSeat.tower={id:1,x:center[0],z:center[1],kind:toKind[k],hp:5000,sh:sh256/256,next:100000};
 targetSeat.hp=5000;if(k===156)targetSeat.sh=sh256/256;
 if(w)s.seats.N.fixedTowers=[{id:-1,x:x+wx*px,z:z+wy*px,kind:'photon',hp:6000,sh:6000,next:100000}];
 let a=Math.atan2(dy,dx),mother=make(v,1,'warbringer','N',s,x,z,Math.cos(a),Math.sin(a));mother.scarabs=10;mother.target='S';s.units=[mother];s.serial=1;
 const before=[target.hp,target.sh];let release,shot,arm,hit;
 for(let tick=0;tick<160;tick++){
  mother.x=x;mother.z=z;let f=framesAt(s.tick+1),ev=step(s),fire=ev.find(e=>e.type==='launch'&&e.from===1);
  if(fire&&release===undefined){release=f;shot=fire.shot;}
  if(release===undefined)continue;
  let q=s.shots.find(t=>t.id===shot);
  if(q&&f===release){assert(q.core==='S'&&(k===156?!q.tower:q.tower&&q.towerId===1),`wrong target ${id}`);if(origin){q.x=x+ox*px;q.z=z+oy*px;}}
  if(q?.detonate!==undefined)arm??=q.detonate-5-release;if(target.hp<before[0]||target.sh<before[1])hit??=f-release;
  if(ev.some(e=>e.shot===shot&&['impact','fizzle'].includes(e.type)))break;
 }
 return {arm:arm??-1,hit:hit??-1};
}
const builds=read('./qa-scarab-building-native-v676.json').cases;
for(const origin of [false,true]){
 let n=0,a0=0,b0=0,ea=0,eb=0;
 for(let c of builds){let a=traceBuilding(previous,c,origin),b=traceBuilding(modern,c,origin),ea0=c[10]===2,nh=c[11];
  a0+=a.hit===nh;b0+=b.hit===nh;
  if(ea0){n++;ea+=a.hit===nh;eb+=b.hit===nh;}
  if(a.hit===nh)assert.equal(b.hit,nh,`building regression ${c[0]} origin=${origin}`);
 }
 const expected=origin?[1428,1402,1428,2677,2703]:[1428,1372,1380,2680,2688];
 assert.deepEqual([n,ea,eb,a0,b0],expected);stats.push(['structures',origin,...expected]);
}
console.log('Scarab start: '+controls+' gate controls, '+ref.suites.reduce((n,x)=>n+x[1].length,0)+' native unit layouts, '+builds.length+' structure layouts (each F76/F77, stock/native launch).',JSON.stringify(stats));
