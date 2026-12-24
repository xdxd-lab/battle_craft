import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createSim,step,dimFor} from './sim.mjs';
import {unitStats,framesAt} from './roster.mjs';
import {weaponScaleFor} from './combat-reach.mjs';
import {SCARAB_SPLASH_FINDER_VERSION} from './combat.mjs';
import {corePos} from '../dev05-layout/layout.mjs';
const previous=76,modern=77;
assert.equal(SCARAB_SPLASH_FINDER_VERSION,modern);
const l=fs.readFileSync(new URL('./qa-scarab-finder-native-v676.csv',import.meta.url),'utf8').trim().split('\n'),keys=l.shift().split(','),rows=l.map(s=>Object.fromEntries(s.split(',').map((x,i)=>[keys[i],+x])));
const kind={20:'marine',78:'dragoon',76:'archon',77:'zealot',48:'ultralisk',53:'hydralisk',54:'zergling',10:'firebat',17:'goliath',81:'warbringer',156:'core',162:'photon',144:'spore',146:'sunken'};
for(const r of rows){
 assert.equal(r.finder,+(r.boxL<=60&&r.boxR>=-60&&r.boxT<=60&&r.boxB>=-60));
 assert.equal(r.nativeHitDelta>0,r.owner!==2&&!!r.finder&&r.gap<=60);
}
function fixture(v,c,full){
 const px=weaponScaleFor(v),s=createSim({version:v,bots:[],seed:17}),my=s.seats.N;
 for(let seat of Object.values(s.seats)){seat.fixedTowers=[];seat.tower=null;}
 const seat=c.owner===2?my:Object.values(s.seats).find(t=>t.id!==my.id&&(t.team===my.team)===(c.owner===3));
 const k=kind[c.kind],x=c.dx*px,z=c.dy*px;
 let point=[0,0],victim;
 if(c.kind===156){
  victim=seat;const [cx,cz]=corePos(seat.id,dimFor(v));point=[cx-x,cz-z];
 }else if([162,144,146].includes(c.kind)){
  victim=seat.tower={id:1,x:full?300*px:x,z:full?220*px:z,kind:k,hp:6000,sh:c.kind===162?6000:0,next:100000};
 }else{
  victim={...unitStats(k,v),id:full?3:2,seat:seat.id,team:seat.team,x:full?300*px:x,z:full?220*px:z,cd:9999,lat:0,dx:0,dz:1,...(k==='warbringer'?{scarabs:0}:{})};
  if(!full)victim.hp=Math.max(victim.hp,500);
  s.units.push(victim);s.serial=victim.id;
 }
 return {px,s,my,victim,point};
}
function injected(v,c){
 const{px,s,my,victim,point}=fixture(v,c,false),hp=victim.hp,shield=victim.sh??0;
 const shot={id:1,kind:'warbringer',specialFlight:'scarab',seat:'N',team:my.team,from:1,hop:0,x:point[0],z:point[1],tx:point[0],tz:point[1],moveFrom:0,expires:90,detonate:0,lost:true,target:0};s.shots.push(shot);
 let impact=false;
 for(let i=0;i<3&&s.shots.length;i++)if(step(s).some(e=>e.type==='impact'&&e.shot===1))impact=true;
 assert(impact);
 return hp-victim.hp+shield-(victim.sh??0);
}
function liveLaunch(v,c){
 const {px,s,my,victim,point}=fixture(v,c,true),enemy=Object.values(s.seats).find(t=>t.team!==my.team);
 const [x,z]=[point[0]-25*px,point[1]],tx=point[0]+c.dx*px,tz=point[1]+c.dy*px;
 // For noncore controls center the shooter at zero, as in the source
 // trace. For a core, keep the existing platform and translate both axes.
 const base=c.kind===156?[x,z]:[0,0],blast=c.kind===156?point:[25*px,0];
 const mother={...unitStats('warbringer',v),id:1,seat:my.id,team:my.team,x:base[0],z:base[1],dx:1,dz:0,lat:0,cd:0,scarabs:10};
 const primary={...unitStats('marine',v),id:2,seat:enemy.id,team:enemy.team,x:base[0]+41*px,z:base[1],dx:0,dz:1,cd:99999,lat:0,hp:5000};
 s.units.unshift(mother,primary);s.serial=3;let release,shot,arm;
 for(let i=0;i<140;i++){
  let f=framesAt(s.tick+1);mother.x=base[0];mother.z=base[1];primary.x=base[0]+41*px;primary.z=base[1];
  if(c.kind!==156&&release!==undefined){victim.x=blast[0]+c.dx*px;victim.z=blast[1]+c.dy*px;}
  let hp=victim.hp,sh=victim.sh??0,ev=step(s),fire=ev.find(e=>e.type==='launch'&&e.from===1);
  if(fire&&release===undefined){release=f;shot=fire.shot;}
  if(release===undefined)continue;
  const q=s.shots.find(q=>q.id===shot);
  if(q&&f===release)assert(q.target===2&&!q.core,'same actual primary unit, not the witness');
  if(q?.detonate!==undefined)arm??=q.detonate-5-release;
  let e=ev.find(e=>e.shot===shot&&['impact','fizzle'].includes(e.type));
  if(e){assert.equal(e.type,'impact');assert.equal(arm,2);assert.equal(f-release,7);return hp-victim.hp+sh-(victim.sh??0);}
 }
 throw new Error('full launch did not finish');
}
const subset=rows.filter(v=>[19,20,21,39,40,41,59,60,61].includes(v.range)&&[0,19].includes(v.tangent));
function compare(test,cases,known){
 let old=0,next=0;
 for(const c of cases){
  const a=test(previous,c),b=test(modern,c),native=c.nativeHitDelta/256;
  if(a===native)old++;
  if(b===native)next++;
  assert.equal(b,native,JSON.stringify({case:c.case,kind:c.kind,owner:c.owner,dir:c.dir,range:c.range,gap:c.gap,old:a,new:b,native}));
  if(a!==native){assert.equal(c.gap,60);assert(!c.finder);assert(a>0);assert.equal(native,0);}
 }
 assert.equal(old,known);assert.equal(next,cases.length);console.log(`${test.name}: F76 ${old}/${cases.length}, F77 ${next}/${cases.length}; direct HP/shield loss exact`);
}
compare(injected,rows,7168);compare(liveLaunch,subset,2912);
