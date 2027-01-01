import {pathToFileURL} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const base=process.env.BC_WEB_ROOT, imp=n=>import(pathToFileURL(path.resolve(base,n+'.mjs')));
const {createSim,step,digest,padsFor}=await imp('sim'),{framesAt,KINDS}=await imp('roster'),{weaponBoxPx,weaponBoxFromExtents}=await imp('combat-reach');
const seats=['N','W','S','E'],kinds=['warbringer','hydralisk','warbringer','marine'],idx=kinds.map(k=>padsFor(79).findIndex(p=>p.kind===k));
const cmd=t=>[1,600].includes(t)?seats.map((seat,i)=>({seat,type:'shop',index:idx[i]})):[];
const has=(a,b)=>a.l<b.r&&b.l<a.r&&a.t<b.b&&b.t<a.b;
const hb=(x,z)=>weaponBoxFromExtents([2,2,2,2],x,z,79);
const sha=()=>createHash('sha256');const h=a=>sha().update(JSON.stringify(a)).digest('hex');const key=q=>q.core?(q.tower?q.core+':'+q.towerId:q.core):q.target;
function run(seed,bare=false){
 const s=createSim({version:79,seed,bots:[]}),C={},birth=new Map,paid=new Map,lands=new Set,forf=new Set,examples={},tags=new Map,events=sha(),pay=sha(),firstStates={},fates={},trajectory=sha();
 const add=(k,n=1)=>C[k]=(C[k]||0)+n,tag=(k,id)=>{if(!tags.has(k))tags.set(k,new Set);tags.get(k).add(id);};
 for(let t=1;t<=2400&&s.mode==='play';t++){
  const before=bare?[]:s.shots.filter(q=>q.specialFlight==='scarab').map(q=>({id:q.id,x:q.x,z:q.z,armed:q.detonate!==undefined}));
  const pre=before.length?s.units.filter(u=>u.hp>0&&!KINDS[u.kind].air).map(u=>({id:u.id,kind:u.kind,x:u.x,z:u.z,box:weaponBoxPx(u.kind,u.x,u.z,79)})):[];
  const ev=step(s,cmd(t));for(const e of ev){events.update(JSON.stringify(e)+'\n');
   if(e.type==='buy'){pay.update(JSON.stringify(e)+'\n');for(const id of e.units){assert(!paid.has(id));paid.set(id,e.kind);}for(const id of e.arrivedUnits){assert(!lands.has(id));lands.add(id);}}
   if(e.type==='deploy'){pay.update(JSON.stringify(e)+'\n');for(const id of e.units){assert(paid.has(id)&&!lands.has(id));lands.add(id);}}
   if(e.type==='deployment-forfeit'){pay.update(JSON.stringify(e)+'\n');assert(!s.seats[e.seat].alive);for(const id of e.units){assert(paid.has(id)&&!forf.has(id));forf.add(id);}}
   if(!bare&&(e.type==='impact'||e.type==='fizzle')&&birth.has(e.shot)){const b=birth.get(e.shot);assert(!b.fate);b.fate=[t,e.type,e.target??null];fates[e.type]=(fates[e.type]||0)+1;}
  }
  if(bare)continue;
  const current=s.shots.filter(q=>q.specialFlight==='scarab'),old=new Map(before.map(q=>[q.id,q])),units=new Map(s.units.map(u=>[u.id,u]));
  for(const q of current){let b=birth.get(q.id);if(!b){assert(ev.some(e=>e.type==='launch'&&q.id===e.shot&&e.from===q.from));assert.equal(paid.get(q.from),'warbringer');b={t,from:q.from,key:key(q),firstMove:false,latest:t};birth.set(q.id,b);add(q.core?'buildingLaunch':'unitLaunch');}
   const target=key(q);assert.equal(target,b.key);assert.equal(q.from,b.from);b.latest=t;
   if(framesAt(t)===framesAt(t-1)||b.t===t)continue;
   const mom=units.get(q.from),a=old.get(q.id);assert(a);const m=units.get(mom?.foe),o=units.get(q.target),different=!!(!q.core&&mom&&m&&m.hp>0&&m.team!==q.team&&m.id!==q.target);
   add('flightFrames');if(different){tag('differentLiveFoe',q.id);add('differentLiveFoeFrames');if(o&&o.hp>0&&o.team!==q.team){tag('bothLive',q.id);add('bothLiveFrames');}if(q.detonate===undefined){tag('unarmedDifferent',q.id);
   const k=o&&o.hp>0&&o.team!==q.team?'bothLive':'lostOriginal';
   if(!firstStates[k]&&t<=2250){firstStates[k]={t,s:structuredClone(s),shot:q.id,newTarget:m.id,old:q.target,latched:q.lost===true,remainingFrames:q.expires-framesAt(t)};}
   }if(!examples.different)examples.different={tick:t,frame:framesAt(t),shot:q.id,from:q.from,original:q.target,motherFoe:m.id,originalAlive:!!o,armed:q.detonate!==undefined};}
   if(!mom){tag('parentAbsent',q.id);add('parentAbsentFrames');}
   if(!b.firstMove&&(a.x!==q.x||a.z!==q.z)){b.firstMove=true;add('firstMoved');const A=hb(a.x,a.z),B=hb(q.x,q.z);for(const v of pre){if(v.id===q.from||v.id===q.target||has(A,v.box)||!has(B,v.box))continue;tag('firstNewEntry',q.id);add('firstEntryPairs');const v2=units.get(v.id);
    if(!v2||v2.x!==v.x||v2.z!==v.z)continue;tag('stationaryEntry',q.id);add('stationaryPairs');(examples.entries??=[]).push({tick:t,frame:framesAt(t),shot:q.id,from:q.from,target:q.target,blocker:v.id,blockerKind:v.kind,A,B,block:v.box,ground:pre.map(o=>[o.id,o.kind,o.box]).filter(x=>x[0]!==q.from&&x[0]!==q.target&&x[2].l<Math.max(A.r,B.r)+40&&x[2].r>Math.min(A.l,B.l)-40&&x[2].t<Math.max(A.b,B.b)+40&&x[2].b>Math.min(A.t,B.t)-40)});}}
   trajectory.update(JSON.stringify([t,q.id,q.from,key(q),q.x,q.z,q.lost??false,q.detonate??null])+'\n');
  }
 }
 const pending=new Set([...(s.scarabStaging||[]),...(s.paidDeployments||[])].flatMap(w=>w.units.map(v=>v.id)));for(const id of paid.keys())assert.equal(+lands.has(id)+ +pending.has(id)+ +forf.has(id),1);assert.equal(paid.size,lands.size+pending.size+forf.size);
 const common={seed,ticks:s.tick,paid:paid.size,landed:lands.size,pending:pending.size,forfeit:forf.size,digest:digest(s),events:events.digest('hex'),paidEvents:pay.digest('hex')};if(bare)return common;
 const forks={};for(const [name,f] of Object.entries(firstStates)){
  const arms=[structuredClone(f.s),structuredClone(f.s)];arms[1].shots.find(q=>q.id===f.shot).target=f.newTarget;
  const trails=[[],[]],ends=[null,null],all=[sha(),sha()];let diff=null;
  for(let i=0;i<2;i++){let st=arms[i];for(let dt=1;dt<=150&&st.mode==='play';dt++){const ev=step(st,cmd(f.t+dt)),q=st.shots.find(q=>q.id===f.shot),e=ev.find(e=>e.shot===f.shot&&['impact','fizzle'].includes(e.type));for(const ee of ev)all[i].update(JSON.stringify(ee)+'\n');if(e)ends[i]=e;
   trails[i].push(q?[q.x,q.z,q.scarabGoal,q.lost||false,q.detonate??null]:null);}}
  for(let i=0;i<trails[0].length;i++)if(JSON.stringify(trails[0][i])!==JSON.stringify(trails[1][i])){diff={tick:f.t+i+1,old:trails[0][i],mirror:trails[1][i]};break;}
  forks[name]={tick:f.t,shot:f.shot,latched:f.latched,remainingFrames:f.remainingFrames,original:f.old,mirrored:f.newTarget,firstStateDiff:diff,ends,digest:arms.map(digest),eventSha:all.map(v=>v.digest('hex'))};
 }
 const inFlight=s.shots.filter(q=>q.specialFlight==='scarab');assert.equal(birth.size,(fates.impact||0)+(fates.fizzle||0)+inFlight.length);
 const summaries=Object.fromEntries([...tags].map(([k,v])=>[k,v.size]));return{common,C,unique:summaries,fates,boundaryLive:inFlight.length,shotN:birth.size,examples,forks,trajectory:trajectory.digest('hex'),shotFatesSHA:h([...birth].map(([i,b])=>[i,b.t,b.from,b.key,b.fate||null]))};
}
for(const seed of [4019,7907,10091,13709]){if(seed>7907){idx[1]=padsFor(79).findIndex(p=>p.kind==='marine');idx[3]=padsFor(79).findIndex(p=>p.kind==='hydralisk');}const r=run(seed);assert.deepEqual(r.common,run(seed,true));console.log(JSON.stringify(r));}
