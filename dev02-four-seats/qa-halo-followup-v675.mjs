import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import { framesAt,unitStats } from './roster.mjs';
import { weaponScaleFor } from './combat-reach.mjs';
import { HALO_PENDING_TARGET_VERSION as D, HALO_INVINCIBLE_FILTER_VERSION as I, HALO_FINDER_EDGE_VERSION as E } from './combat.mjs';
import { ONCE_PER_TOWER_KIND_VERSION, buyTower } from './defense-tower.mjs';
const V=Math.max(D,I,E),Vold=ONCE_PER_TOWER_KIND_VERSION;
let checks=0;
function setup(version,seed=17){
 const st=S.createSim({version,seed,bots:[]}),scale=weaponScaleFor(version);
 st.units=[];st.shots=[];st.serial=0;st.shotSerial=0;
 for(const s of Object.values(st.seats)){s.fixedTowers=[];s.tower=null;}
 function put(kind,seat,x,z=0,cd=1e7){
  const u={...unitStats(kind,version),kind,id:++st.serial,seat,team:st.seats[seat].team,x:x*scale,z:z*scale,cd,lat:0,foe:0,target:null,dx:1,dz:0,motion:{heading:0,direction:0,speed:0,phase:0}};
  st.units.push(u);return u;
 }
 return {st,put,scale};
}
function volley(version,seed,mode,pressure){
 const {st,put,scale}=setup(version,seed),a=put('valkyrie','S',-180,0,0),p=put('wraith','N',0),side=put('wraith','N',60);
 if(mode==='natural')p.hp=50;else p.hp=1e5;
 side.hp=1e5;
 if(pressure)st.haloBulletResidue=[{until:8,count:pressure}];
 const births=[],impact=[],seen=new Set();let removed=false,prior=-1;
 for(let n=0;n<150;n++){
  const f=framesAt(st.tick+1);if(f>55)break;
  let cmd=[];
  if(prior!==f){
   if(Number.isInteger(mode)&&mode>0&&f===mode){p.hp=0;st.units=st.units.filter(t=>t!==p);removed=true;}
   if(mode==='clear'&&f===7){st.seats.S.gold=10000;side.immune=true;cmd=[{type:'special',seat:'S',power:'clear'}];}
   if(mode==='shooterdies'&&f===7){a.hp=0;st.units=st.units.filter(t=>t!==a);}
  }
  a.x=-180*scale;a.z=0;p.x=(mode==='outside'&&f>=7?450:0)*scale;p.z=0;side.x=60*scale;side.z=0;if(f>1)a.cd=1e7;
  const ev=S.step(st,cmd);prior=f;
  for(const s of st.shots.filter(s=>s.specialFlight==='halo'&&s.from===a.id&&s.visible)){
   if(!seen.has(s.id)){seen.add(s.id);births.push([f,s.offset]);}
  }
  impact.push(...ev.filter(e=>e.kind==='valkyrie'&&(e.type==='impact'||e.type==='fizzle')));
 }
 assert.deepEqual(births.map(([f,o])=>o),Array.from({length:births.length},(_,i)=>i%14),'only successful allocations increment scatter');
 return {births,impact,p,a};
}
for(const seed of [1,17,42,1337])for(const version of [Vold,75,V]){
 for(const [mode,newN,oldN] of [[0,8,8],['natural',4,8],[7,2,8],[11,2,8],[12,4,8],[22,6,8],[32,8,8],['clear',2,8],['shooterdies',2,2],['outside',8,8]]){
  let {births,impact}=volley(version,seed,mode,0);
  assert.equal(births.length,version>=D?newN:oldN,JSON.stringify({version,seed,mode}));
  if(mode===7||mode==='clear'||mode==='shooterdies')assert.equal(impact.filter(e=>e.shot===1||e.shot===2).length,2,'the already released two projectiles remain');
  checks++;
 }
 for(const [pressure,newN,oldN] of [[78,2,8],[79,1,7],[80,0,6]]){
  const r=volley(version,seed,7,pressure);assert.equal(r.births.length,version>=D?newN:oldN);checks++;
 }
}
function pinned(version,sideOwner,dx,dz,extra={}){
 const {st,put,scale}=setup(version);const a=put('valkyrie','S',-180);
 const p=put('wraith','N',0),b=put(extra.kind??'wraith',sideOwner,dx,dz);
 if(extra.invincible)b.invincible=true;if(extra.px!==undefined)p.x=extra.px*scale;
 st.tick=3;st.shots.push({id:1,kind:'valkyrie',from:a.id,seat:a.seat,team:a.team,target:p.id,hop:0,core:null,specialFlight:'halo',offset:0,visible:true,releaseFrame:0,expires:0,side:1,heading:0,speed:-267,pixelScale:scale,x:0,z:0,tx:0,tz:0});
 const before=[p.hp+p.sh,b.hp+b.sh];const events=S.step(st,[]);
 const hit=events.find(e=>e.kind==='valkyrie'&&(e.type==='impact'||e.type==='fizzle'));
 assert(hit&&Math.abs(hit.x)+Math.abs(hit.z)<=1e-7,'actual impact pinned at source origin');
 return [before[0]-p.hp-p.sh,before[1]-b.hp-b.sh];
}
for(const v of [Vold,75,V]){
 for(const g of [49,50,51,99,100,101])for(const [dir,x,z] of [['E',19+g,0],['W',-19-g,0],['S',0,15+g],['N',0,-15-g]]){
  const expected=g<=50?52.5:g>100||v>=E&&g===100&&dir!=='E'?0:26.25;
  assert.deepEqual(pinned(v,'N',x,z),[105,expected]);
  checks++;
 }
 for(const seat of ['S','E','N','W']){
  const a=pinned(v,seat,60,0),b=pinned(v,seat,60,0,{invincible:true});
  assert.deepEqual(a,[105,seat==='S'?0:52.5]);
  assert.deepEqual(b,[105,seat==='S'||v>=I?0:52.5]);
  if(v>=I)assert.deepEqual(pinned(v,seat,60,0,{invincible:true,px:140}),[0,0],'invincible not selected as fallback full-damage recipient');
  checks++;
 }
 assert.deepEqual(pinned(v,'N',0,0,{kind:'marine'}),[105,0]);checks++;
}
for(const version of [Vold,75,V])for(const id of S.SEAT_IDS){
 const s=S.createSim({version,seed:42,bots:[]}),seat=s.seats[id],d=S.dimFor(version),emit=()=>{};seat.gold=2000;
 assert(buyTower(s,seat,d,emit,'photon'));assert(!buyTower(s,seat,d,emit,'photon'));assert(buyTower(s,seat,d,emit,'spore'));assert(buyTower(s,seat,d,emit,'sunken'));assert(!buyTower(s,seat,d,emit,'photon'));
 assert.deepEqual(seat.usedTowerKinds,['photon','spore','sunken']);assert.equal(seat.spent,1500);checks++;
}
console.log(checks,'Halo release/cap, area, ownership and F74/F75 compatibility cases');
