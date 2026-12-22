import assert from 'node:assert/strict';
import {createSim,step} from './sim.mjs';
import {framesAt as F,unitStats} from './roster.mjs';
import {weaponScaleFor} from './combat-reach.mjs';
import {WARBRINGER_FIDELITY_VERSION as modern} from './combat.mjs';

// Game-entry check, actual projectiles / state and map refill, no direct timer injection.
function encounter(v,mode='stock',targetType='tower') {
  const s=createSim({version:v,bots:[],seed:17}), px=weaponScaleFor(v);
  for(const t of Object.values(s.seats)){t.fixedTowers=[];t.tower=null;}
  s.tick=3; // start after the first F2 map grant to isolate the last-round cases
  const make=(id,kind,seat,x,z)=>({id,kind,seat,team:s.seats[seat].team,lat:0,dx:0,dz:-1,
    x:x*px,z:z*px,cd:kind==='warbringer'?0:10000,foe:0,...unitStats(kind,v)});
  const r=make(1,'warbringer','S',0,0);r.target='N';r.scarabs=['last','airborne'].includes(mode)?1:mode==='dry'?0:10;
  const tower={id:-1,kind:'spore',x:0,z:-168*px,hp:30000,sh:0,next:1e8};
  let victim=make(2,'marine','N',0,-168);victim.hp=30000;
  if(targetType==='tower'){s.seats.N.fixedTowers=[tower];victim=tower;} else s.units.push(victim);
  s.units.unshift(r);s.serial=2;let shot=null,lost=null,moved=null,remaining=null,outside=null,sub=null,inAirAtEnd=false,firstRepeat=null,timerEver=false;
  const removal=mode==='airborne'?2:20, launches=[];
  for(let n=0;n<180;n++){
    const f=F(s.tick+1);
    if(lost===null&&((shot!==null&&f>=shot+removal) || (mode==='dry'&&f>=8))&&mode!=='constant'){
      lost=f;remaining=r.scarabs;outside=s.shots.filter(q=>q.from===r.id&&q.specialFlight==='scarab').length;
      if(mode==='retreat') {victim.z=-740*px;} else {victim.hp=0;}
      if(mode==='substitute'){
        const at=make(3,'marine','N',-100,0);at.hp=40000;s.units.push(at);s.serial=3;
      }
    }
    const e=step(s);
    for(const q of e) if(q.type==='launch'&&q.from===1){launches.push(f);shot??=f;if(launches.length===2)firstRepeat=f;}
    if(r.scarabOrderUntil!==undefined)timerEver=true;
    if(mode==='substitute'&&lost!==null&&r.foe===3)sub??=f;
    if(lost!==null&&moved===null&&Math.hypot(r.x,r.z)>=px){
      moved=f;inAirAtEnd=s.shots.some(q=>q.from===r.id&&q.specialFlight==='scarab');
    }
    if(mode==='constant')assert(Math.hypot(r.x,r.z)<px);
  }
  return {v,mode,targetType,shot,lost,remaining,outside,moved,sub,inAirAtEnd,timerEver,firstRepeat,launches};
}
const rows=[];
for(const target of ['tower','mobile'])for(const v of [67,modern]){
  for(const mode of ['stock','last','airborne','constant','retreat','substitute','dry'])rows.push(encounter(v,mode,target));
}
const get=(v,m,t='tower')=>rows.find(a=>a.v===v&&a.mode===m&&a.targetType===t);
for(const t of ['tower','mobile']){
 const prev=get(67,'stock',t),n=get(modern,'stock',t),last=get(modern,'last',t),air=get(modern,'airborne',t),sub=get(modern,'substitute',t),dry=get(modern,'dry',t),run=get(modern,'retreat',t),c=get(modern,'constant',t);
 assert.equal(n.shot,prev.shot);assert(n.remaining>0&&n.outside===0);
 assert(n.moved>=n.shot+60&&prev.moved<n.shot+60);
 assert(last.remaining===0&&last.outside===0&&last.moved<n.shot+60);
 assert(air.remaining===0&&air.outside===1&&!air.inAirAtEnd&&air.moved<n.shot+60&&air.moved>air.lost);
 assert.equal(dry.shot,null);assert.equal(dry.timerEver,false);assert(dry.moved<n.shot+60);
 assert(c.firstRepeat>=c.shot+60);assert.deepEqual(c.launches,get(67,'constant',t).launches);
 assert(sub.sub!==null&&sub.sub<n.shot+60);
 assert(run.moved<n.shot+60,'a live target retreating is not a lost target');
}
if(process.argv.includes('--trace'))console.log(JSON.stringify(rows,null,2));
else console.log('Warbringer v68: 28 paired attack-order checks passed.');
