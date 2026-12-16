import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import {corePos} from '../dev05-layout/layout.mjs';
import {weaponBoxPx,weaponScaleFor,reachPx} from './combat-reach.mjs';
import {motionFor,movementScaleFor} from './motion.mjs';
import {framesAt,FRAME_MS,unitStats} from './roster.mjs';
import {fireTowers,towerSpec} from './defense-tower.mjs';
import {firstBounceTarget,shockwaveRing} from './weapon-delivery.mjs';
import {chooseDefense,defenseTravelSpeed} from './bot-defense.mjs';
const V=S.PIXEL_COHERENCE_VERSION, L=52, px=weaponScaleFor(V);
assert.equal(V,53);
for(const key of ['N','W','S','E'])assert.deepEqual(corePos(key,S.dimFor(V)),corePos(key,S.dimFor(L)));
assert.deepEqual(S.economyFor(V),S.economyFor(L));
assert.deepEqual(S.padsFor(V),S.padsFor(L));
for(const {kind} of S.padsFor(V))for(const air of [true,false])assert.equal(reachPx(kind,air,V),reachPx(kind,air,L));
const make=(v,s,id,kind,seat,x,z,cd=9999)=>({id,kind,seat,team:s.seats[seat].team,x,z,cd,lat:0,dx:1,dz:0,...unitStats(kind,v),hp:100000});
const blank=version=>{const s=S.createSim({version,bots:[]});for(const p of Object.values(s.seats)){p.fixedTowers=[];p.tower=null;}return s;};
function towerFlight(v,kind,k,d){
 const s=blank(v),spec=towerSpec(v,kind);s.seats.N.tower={id:1,x:0,z:0,kind,hp:spec.hp,sh:spec.shield,next:0};
 const u=make(v,s,123,k,'S',d*px,0), box=new Map([[u.id,weaponBoxPx(k,u.x,u.z)]]), scaled=new Map([[u.id,weaponBoxPx(k,u.x,u.z,v)]]);
 let fire=null,impact=null;
 for(let f=1;f<80;f++){
  fireTowers(s,[u],new Map(),(e)=>{if(e==='tower-fire')fire??=f;if(e==='tower-impact')impact??=f;},box,f,1,scaled);
  if(impact!==null)break;
 }
 return [fire,impact===null?null:impact-fire];
}
for(const [kind,k,ds,durations,windup] of [
 ['photon','marine',[63,151,253],[5,9,11],6],
 ['photon','scout',[65,157,263],[5,9,12],6],
 ['spore','scout',[66,159,266],[6,10,13],0],
 ['sunken','marine',[64,153,256],[5,5,5],10],
])for(let i=0;i<ds.length;i++)assert.deepEqual(towerFlight(V,kind,k,ds[i]),[1+windup,durations[i]],`${kind}/${k}/${ds[i]}`);
assert.deepEqual(towerFlight(L,'photon','marine',253),[7,18]);
assert.deepEqual(towerFlight(L,'spore','scout',266),[1,24]);
assert.deepEqual(towerFlight(V,'photon','marine',254),[null,null]);
assert.deepEqual(towerFlight(V,'spore','scout',267),[null,null]);
assert.deepEqual(towerFlight(V,'spore','marine',100),[null,null]);
assert.deepEqual(towerFlight(V,'sunken','scout',100),[null,null]);
for (const gap of [95,96,97]) {
 const u={id:1,kind:'marine',x:(gap+8)*px,z:0};
 assert.equal(!!firstBounceTarget([u],{x:0,z:0},()=>true,V),gap<96,'right edge exclusive');
}
for (const gap of [95,96,97]) {
 const u={id:1,kind:'marine',x:-(gap+8)*px,z:0};
 assert.equal(!!firstBounceTarget([u],{x:0,z:0},()=>true,V),gap<=96,'left edge inclusive');
}
assert.equal(firstBounceTarget([{id:1,kind:'marine',x:2,z:0}],{x:0,z:0},()=>true,L),null);
assert.equal(firstBounceTarget([{id:1,kind:'marine',x:2,z:0}],{x:0,z:0},()=>true,V).id,1);
for (const gap of [3,4,15,16,30,31]) {
 const u={id:1,kind:'marine',x:(gap+8)*px,z:0};
 assert.equal(shockwaveRing(u,0,0,V),gap<=3?0:gap<=15?1:gap<=30?2:-1);
}
{
 // Real step: primary and extra target affected, neither colour/team nor the
 // chosen damage coefficients change. Fixed effect point controls radius only.
 const v=V,s=blank(v);
 const primary=make(v,s,1,'scout','S',0,0), toward=make(v,s,2,'scout','S',(50+17)*px,0),
       outer=make(v,s,3,'scout','S',0,(100+15)*px), outside=make(v,s,4,'scout','S',-(103+18)*px,0),
       alliedOwner=make(v,s,5,'scout','N',.6,.72);
 s.units.push(primary,toward,outer,outside,alliedOwner);s.serial=5;s.shotSerial=1;s.tick=1;
 const health=u=>u.hp+u.sh,before=s.units.map(health);
 s.shots.push({id:1,kind:'valkyrie',from:9,seat:'N',team:s.seats.N.team,target:1,core:null,hop:0,w:1,
   specialFlight:'halo',offset:0,visible:true,releaseFrame:0,expires:0,side:1,heading:0,speed:0,pixelScale:px,x:-px,z:-px,tx:-px,tz:-px});
 S.step(s);
 assert(health(primary)<before[0]&&health(toward)<before[1]&&health(outer)<before[2]);
 assert.equal(health(outside),before[3]);
 assert.equal(health(alliedOwner),before[4]);
}
function scarab(v,d) {
 const s=blank(v), u=make(v,s,1,'warbringer','N',0,0,0), t=make(v,s,2,'marine','S',d*px,0);
 u.scarabs=10;s.units.push(u,t);s.serial=2;
 let id,launch,start,move,contact,hit;
 for(let i=0;i<130;i++){
  u.x=0;u.z=0;t.x=d*px;t.z=0;
  const ev=S.step(s),frame=framesAt(s.tick);
  for(const e of ev){
   if(id===undefined&&e.type==='launch'&&e.kind==='warbringer'){id=e.shot;launch=frame;}
   if(e.type==='impact'&&e.shot===id)hit=frame;
  }
  const h=s.shots.find(x=>x.id===id);
  if(h&&frame===launch)start=h.x;
  if(h&&frame>launch&&h.x!==start)move??=frame;
  if(h?.detonate!==undefined)contact??=frame;
  if(hit!==undefined)break;
 }
 return [Math.round(start/px),move-launch,contact-launch,hit-launch];
}
for(const [d,c,h] of [[70,5,10],[168,11,16],[280,18,23]])assert.deepEqual(scarab(V,d),[25,4,c,h]);
assert.equal(scarab(L,168)[3],28);
for(const kind of ['dragoon','hydralisk','scout']){
 const m=motionFor(kind,V);
 const raw=m.stride?m.stride.reduce((a,b)=>a+b,0)/m.stride.length:m.max;
 assert.equal(defenseTravelSpeed(kind,V),raw*movementScaleFor(V)/(30*FRAME_MS/1000));
 assert(defenseTravelSpeed(kind,V)>defenseTravelSpeed(kind,L));
}
// Tactical test: do not give the defender omniscience or an illegal purchase.
const d=S.dimFor(V),[cx,cz]=corePos('N',d),q=S.createSim({version:V,bots:[]}).seats.N.commander;
const pads=S.padsFor(V).map((p,i)=>{const [x,z]=S.padWorld('N',i,d);return {...p,x,z,index:i};});
let checked=0,changes=0;
for(const {kind} of pads)for(const distance of [4,6,8,10,12])for(const gold of [150,200,300,500,800,1500]){
 const args={core:{x:cx,z:cz},commander:q,entry:{x:0,z:-d.spawnRadial},gold,threats:[{id:1,kind,x:cx,z:cz+distance}],pads,radius:13};
 const old=chooseDefense({...args,version:L}),current=chooseDefense({...args,version:V});
 if(current)assert(pads[current.pad].cost<=gold);
 if(old?.kind!==current?.kind)changes++;
 checked++;
}
assert.equal(checked,450);
assert(changes>0);
console.log(JSON.stringify({towerFlights:12,scarabFlights:3,defenseCases:checked,changedDefensePurchases:changes}));
