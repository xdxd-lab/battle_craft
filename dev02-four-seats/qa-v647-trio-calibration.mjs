import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import {unitStats} from './roster.mjs';
import {attackReady} from './combat-phases.mjs';
import {DAT_EXTENTS,reachPx,weaponBoxPx,weaponGapPx,weaponScaleFor} from './combat-reach.mjs';
import {movementExtents, groundOverlap,createGroundTerrain} from './ground-occupancy.mjs';
import {stepRoster} from './combat.mjs';
import {corsairFlareRoll,corsairFlarePoint,sourceAtTargetPoint} from './weapon-delivery.mjs';
import {CLASSIC_SPRITE_BOUNDS,fieldUnitShape} from './field-unit-size.mjs';
const V=S.SHOP_TRIO_CALIBRATION_VERSION,old=63,px=weaponScaleFor(V);
assert.equal(V,65);
assert.deepEqual(S.dimFor(V),S.dimFor(64),'combined 96 px layout');
for(const [kind,id,shape,ground,air,bounds,scale] of [
 ['corsair',60,[18,16,17,15],0,160,[31,32,39,29,42,24],.695],
 ['goliath',17,[16,16,15,15],160,256,[40,41,43,45,38,49],1.0118],
 ['zergling',54,[8,4,7,11],15,0,[22,20,22,22,28,21],.7007],
]){
 assert.deepEqual(CLASSIC_SPRITE_BOUNDS[kind].flat(),bounds);
 assert.equal(fieldUnitShape(kind,true,true)[0],scale);
 assert.deepEqual(DAT_EXTENTS[kind],shape);
 assert.deepEqual(movementExtents(kind,S.dimFor(V)),ground?shape.map(n=>(n+.5)*px):null);
 assert.deepEqual([reachPx(kind,false,V),reachPx(kind,true,V)],[ground,air]);
 assert.equal(unitStats(kind,V).hp,unitStats(kind,old).hp);
 for(const [against,range] of Object.entries({marine:ground,battlecruiser:air})){
   if(!range)continue;
   const bw=DAT_EXTENTS[against];
   for(const [dx,dz,a,b] of [[1,0,2,0],[-1,0,0,2],[0,1,3,1],[0,-1,1,3]]){
    for(const offset of [-1,0,1]){
     const d=shape[a]+range+bw[b]+offset+1;
     assert.equal(weaponGapPx(weaponBoxPx(kind,0,0,V),weaponBoxPx(against,dx*d*px,dz*d*px,V)),range+offset);
    }
   }
 }
}
function volley(version,sideCount,seed){
 const s=S.createSim({version,seed,bots:[]});
 for(const q of Object.values(s.seats))q.fixedTowers=[];
 const start=[['corsair','N',-120,-32],['corsair','N',-120,32],['wraith','S',0,0],['wraith','S',60,20],
  ['wraith','S',60,-20],['wraith','N',66,58],['wraith','S',240,0]];
 if(sideCount===1)start.splice(4,1);
 const units=start.map(([kind,seat,x,z],i)=>({id:i+1,kind,seat,team:s.seats[seat].team,
  x:x*px,z:z*px,target:null,foe:i<2?3:0,lat:0,dx:1,dz:0,cd:i<2?0:9999,...unitStats(kind,version),sh:0}));
 for(const u of units.slice(2))u.hp=u.id===3?1:1000;
 s.units.push(...units);s.serial=units.length;
 const e=[];
 for(let tick=0;tick<5&&!e.some(q=>q.type==='launch'&&q.kind==='corsair');tick++) e.push(...S.step(s));
 const air=e.filter(q=>q.type==='launch'&&q.kind==='corsair');
 assert.equal(air.length,2);
 assert.ok(air.every(q=>q.target===3),'both flares were released at the same target');
 assert.equal(s.units.some(u=>u.id===3),false);
 assert.deepEqual(units.slice(-2).map(u=>u.hp),[1000,1000],'same-seat and out-of-radius unaffected');
 return units.slice(3,3+sideCount).map(u=>1000-u.hp);
}
const legacy=volley(old,1,1), now=volley(V,1,1);
assert(legacy[0]>0);assert.deepEqual(now,legacy,'dying primary still owns its second full-hit slot this step');

function shifted(version,seed){
 const s=S.createSim({version,seed,bots:[]});
 for(const q of Object.values(s.seats))q.fixedTowers=[];
 const units=[[0,0,'S'],[-40,40,'S'],[-40,-40,'S'],[-40,72,'N'],[200,0,'S']].map(([x,z,seat],i)=>
   ({...unitStats('wraith',version),id:i+1,kind:'wraith',seat,team:s.seats[seat].team,x:x*px,z:z*px,hp:1000,sh:0,cd:9999,target:null,lat:0,foe:0,dx:1,dz:0}));
 s.units.push(...units);s.serial=units.length;
 s.shots.push({id:1,kind:'corsair',seat:'N',team:s.seats.N.team,target:1,core:null,hop:0,effect:'corsair-flare',due:0,x:-40*px,z:0});
 S.step(s);
 return units.map(u=>1000-u.hp);
}
// Source unit-finder and then radius, at exact outside ring facing four directions.
function ringAt(dx,dz,gap){
 const s=S.createSim({version:V,seed:5,bots:[]});
 for(const q of Object.values(s.seats))q.fixedTowers=[];
 const p={id:1,kind:'wraith',seat:'S',team:s.seats.S.team,x:0,z:0,hp:1000,sh:0,cd:9999,target:null,lat:0,foe:0,dx:1,dz:0};
 const ext=DAT_EXTENTS.wraith;
 const q={...p,id:2,x:dx*(gap+(dx>0?ext[0]:ext[2]+1))*px,z:dz*(gap+(dz>0?ext[1]:ext[3]+1))*px};
 s.units.push(p,q);s.serial=2;
 s.shots.push({id:1,kind:'corsair',seat:'N',team:s.seats.N.team,target:1,core:null,hop:0,effect:'corsair-flare',due:0,x:0,z:0});
 S.step(s);return 1000-q.hp;
}
for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
 assert.equal(ringAt(dx,dz,49),32.5);
 assert.equal(ringAt(dx,dz,50),32.5);
 assert.equal(ringAt(dx,dz,51),16.25);
 assert.equal(ringAt(dx,dz,99),16.25);
 assert.equal(ringAt(dx,dz,100),dx>0?16.25:0);
 assert.equal(ringAt(dx,dz,101),0);
}
const recipients=new Set();
for(let seed=1;seed<80;seed++){
 const base=shifted(old,seed), current=shifted(V,seed);
 assert.deepEqual(shifted(V,seed),current);
 assert.deepEqual(current.slice(3),[0,0],'same seat and beyond outer ring untouched');
 const extra=current.map((n,i)=>n-base[i]);
 assert.deepEqual([...extra].sort((a,b)=>a-b),[0,0,0,0,65]);
 recipients.add(extra.indexOf(65));
}
assert.equal(recipients.size,3);
const from={kind:'corsair',x:-140*px,z:0,dx:1,dz:0},target={kind:'wraith',x:0,z:0};
const [x,z]=sourceAtTargetPoint(from,target,V);
const someZero=Array.from({length:1024},(_,seed)=>seed).filter(seed=>(corsairFlareRoll(seed,1,1)&255)===0);
assert(someZero.length>0);
const shiftedPoint=corsairFlarePoint(from,target,V,someZero[0],1);
assert(Math.abs(shiftedPoint[0]-(x-30*px))<1e-10 && shiftedPoint[1]===z);
assert.deepEqual(corsairFlarePoint(from,target,V,1,1),[x,z]);
console.log('Corsair: co-launched flare retains a dying primary, shifted flare reassigns full damage, friend/outside unchanged.');
for(const kind of ['corsair','goliath','zergling']) {
 for(const [offset,expected] of [[-1e-8,true],[0,true],[1e-8,false]]){
  const u={id:1,kind,cd:0,motion:{heading:-.27,speed:0}};
  const attackArc=Math.PI/8, angle=u.motion.heading+attackArc+offset;
  const p={hit:{id:2},attackAngle:angle,attackArc,interval:30};
  const warmed=attackReady(u,p,1,1,V,1); // one-frame Zergling startup is intentional
  assert.equal(kind==='zergling' ? u.fight?.target===2 : warmed,expected,kind+' arc offset '+offset);
 }
}
for(const kind of ['corsair','goliath','zergling']) {
 const s=S.createSim({version:V,seed:1,bots:[]}),dim=S.dimFor(V);
 for(const q of Object.values(s.seats))q.fixedTowers=[];
 const unit=(id,name,x,target)=>({id,seat:'W',team:s.seats.W.team,kind:name,x:x*px,z:0,dx:1,dz:0,lat:0,cd:9999,foe:0,
   target,...unitStats(name,V)});
 const a=unit(1,kind,-96,'E'),blocker=unit(2,'dragoon',0,null);
 s.units.push(a,blocker);s.serial=2;
 const terrain=createGroundTerrain(dim,S.RULES);
 let lat=0;
 for(let tick=1;tick<=360;tick++){
  s.tick=tick;stepRoster(s,()=>{},dim,{RULES:S.RULES,waypoint:()=>[128*px,0],clampWalk:(x,z)=>[x,z]});
  lat=Math.max(lat,Math.abs(a.z));
  if(kind!=='corsair'){
   assert(terrain.fits(kind,a.x,a.z));
   assert(!groundOverlap(a,blocker,dim),'ground body overlaps idle ally');
  }
 }
 assert.equal(blocker.x,0);assert.equal(blocker.z,0);
 assert(a.x>=120*px,kind+' should pass singly when lateral space is available');
 if(kind==='corsair')assert(lat<.001,'ground ally is not an air obstacle');
 else assert(lat>.2,'ground approaches then detours locally');
}
const replay={version:old,bots:[],seed:421,ticks:400,commands:['W','N'].map(seat=>({tick:1,seat,type:'shop',index:S.padsFor(old).findIndex(p=>p.kind==='dragoon')}))
 .concat(['W','N'].map(seat=>({tick:300,seat,type:'stop'})))};
const r=S.replay(replay); assert.deepEqual([r.final,r.events],['69174cf7','d401adaa']);
const record={version:V,bots:S.SEAT_IDS,seed:1212,ticks:720,commands:[]};
assert.deepEqual(S.replay(record),S.replay(structuredClone(record)));
console.log('Trio source-sprite scale table, four-direction range edges, old and new replay passed');
