import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import {unitStats,framesAt} from './roster.mjs';
import {weaponScaleFor} from './combat-reach.mjs';
import { HALO_CONTROL_PENDING_VERSION as V } from './special-powers.mjs';
const cases=[];
for(const seq of ['targetSame','targetNext','targetOwn','targetAlly','shooterSame','shooterNext','none','clear'])for(const cap of [0,79,80])for(const action of [7,11,12,21,22])for(const duo of [false,true])cases.push({seq,cap,action,duo});
function run(version,seed,{seq,cap,action,duo}){
 const s=S.createSim({version,seed,bots:[]}),px=weaponScaleFor(version);s.units=[];s.shots=[];s.serial=0;s.shotSerial=0;
 for(const t of Object.values(s.seats)){t.gold=10000;t.fixedTowers=[];t.tower=null;}
 const put=(kind,seat,x,z=0,cd=1e7)=>{
  const u={...unitStats(kind,version),kind,seat,team:s.seats[seat].team,id:++s.serial,x:x*px,z:z*px,cd,dx:1,dz:0,lat:0,target:null,foe:0,motion:{heading:0,speed:0,direction:0,phase:0}};
  s.units.push(u);return u;
 };
 const a=put('valkyrie','S',-165,0,0),b=duo?put('valkyrie','E',-165,68,0):null,t=put('wraith','N',0),q=put('battlecruiser','W',42);
 a.immune=!seq.startsWith('shooter');if(b)b.immune=true;t.immune=seq.startsWith('shooter');q.immune=true;t.hp=q.hp=10000;
 if(cap)s.haloBulletResidue=[{until:8,count:cap}];
 const control=seat=>({type:'special',seat,power:'control'}),clear=seat=>({type:'special',seat,power:'clear'});
 let old=-1,seen=new Set(),births=[],impacts=[],activeBefore,activeAfter,cmdCount=0;
 for(let k=0;k<90;k++){
  const f=framesAt(s.tick+1);if(f>55)break;
  let cmd=[];
  if(f!==old&&f===action){
   if(seq==='targetSame')cmd=[control('S'),control('N')];
   if(seq==='targetNext'||seq==='targetOwn')cmd=[control('S')];
   if(seq==='targetAlly')cmd=[control('E')];
   if(seq==='shooterSame')cmd=[control('N'),control('S')];
   if(seq==='shooterNext')cmd=[control('N')];
   if(seq==='clear')cmd=[clear('S')];
  }
  if(f!==old&&f===action+1){
   if(seq==='targetNext')cmd=[control('N')];
   if(seq==='shooterNext')cmd=[control('S')];
  }
  a.x=-165*px;a.z=0;if(b){b.x=-165*px;b.z=68*px;}t.x=t.z=0;q.x=42*px;q.z=0;
  if(s.units.includes(t))t.hp=10000;if(s.units.includes(q))q.hp=10000;
  if(f>1){a.cd=1e7;if(b)b.cd=1e7;} t.cd=q.cd=1e7;
  if(f!==old&&f===action)activeBefore=s.shots.filter(h=>h.specialFlight==='halo'&&h.visible).map(h=>h.id);
  const ev=S.step(s,cmd);old=f;
  if(cmd.length){const ok=ev.filter(e=>e.type==='special'&&e.status==='applied');assert.equal(ok.length,cmd.length,'all requested control commands apply');cmdCount+=ok.length;}
  const landed=ev.filter(e=>e.kind==='valkyrie'&&(e.type==='impact'||e.type==='fizzle'));impacts.push(...landed.map(e=>e.shot));
  if(f===action&&!activeAfter)activeAfter=s.shots.filter(h=>h.specialFlight==='halo'&&h.visible).map(h=>h.id).concat(landed.map(e=>e.shot));
  for(const h of s.shots)if(h.specialFlight==='halo'&&h.visible&&!seen.has(h.id)){seen.add(h.id);births.push([h.from,f,h.offset,h.id]);}
 }
 for(const who of [a.id,b?.id])if(who){const xs=births.filter(r=>r[0]===who);assert.deepEqual(xs.map(r=>r[2]),xs.map((_,i)=>i%14),'offsets depend on successful allocations only');}
 assert(activeBefore.every(id=>activeAfter.includes(id)),'already airborne not cancelled on conversion');
 return {births,impacts,cmdCount,a:a.id,b:b?.id};
}
let n=0;for(const seed of [1,17,42,1337])for(const c of cases){
 const r=run(V,seed,c),old=run(V-1,seed,c);
 // With a conversion, only the concerned original pending shooters cancel;
 // first pair allocation is unchanged. Ordinary no-control / clear are unchanged.
 const target=c.seq.startsWith('target'),shooter=c.seq.startsWith('shooter');
 if(target||shooter){
  const affected=b=>target||b[0]===r.a;
  assert(!r.births.some(b=>affected(b)&&b[1]>=c.action),'no resurrected affected pairs');
  assert.deepEqual(r.births.filter(b=>affected(b)&&b[1]<c.action),old.births.filter(b=>affected(b)&&b[1]<c.action),'already launched same');
 }else if(c.seq==='clear'){
  assert(!r.births.some(b=>b[1]>=c.action),'dead original target has no pending releases');
  assert.deepEqual(r.births.filter(b=>b[1]<c.action),old.births.filter(b=>b[1]<c.action),'clear does not erase prior launches');
 }else assert.deepEqual(r.births,old.births,'no control or clear unchanged');
 n++;
}
console.log(n,'same-/cross-step paid-control, clear and unaffected-ship conditions; old format unchanged');
