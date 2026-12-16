import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from './sim.mjs';
import { DAT_EXTENTS, weaponScaleFor } from './combat-reach.mjs';
import { KINDS } from './roster.mjs';
const v=S.SPEED_AIR_SPAWN_VERSION, px=weaponScaleFor(v), dim=S.dimFor(v);
const source=JSON.parse(fs.readFileSync(new URL('./fixtures/air-spawn-source-observations.json',import.meta.url),'utf8'));
const seats=['N','W','S','E'],opp={N:'S',W:'E',S:'N',E:'W'};
function purchase(s,id,kind){
 const idx=S.padsFor(s.version).findIndex(p=>p.kind===kind), pad=S.padsFor(s.version)[idx];
 const [x,z]=S.padWorld(id,idx,dim);
 Object.assign(s.seats[id].commander,{x,z});s.seats[id].gold=pad.cost;
 return pad;
}
const make=(version,seed)=>S.createSim({version,seed,bots:[]});
const delta=(a,b)=>Math.round((a-b)/px);
const points=units=>units.map(u=>[delta(u.x,units[0].x),delta(u.z,units[0].z)]);
const air=S.padsFor(v).filter(p=>KINDS[p.kind].air).map(p=>p.kind);
for(const seed of [17,42,91])for(const side of seats)for(const kind of air){
 const s=make(v,seed),pad=purchase(s,side,kind),buys=S.step(s).filter(e=>e.type==='buy');
 assert.equal(buys.length,1);assert.equal(buys[0].count,pad.count);
 assert.equal(buys[0].cost,pad.cost);assert.equal(s.units.length,pad.count);
 const wave=points(s.units);
 assert.equal(new Set(wave.map(p=>p.join())).size,pad.count);
 const [l,t,r,b]=DAT_EXTENTS[kind];
 for(const [i,[x,z]] of wave.entries()) for(const [x2,z2] of wave.slice(0,i)){
   assert(x2+r<x-l||x+r<x2-l||z2+b<z-t||z+b<z2-t,kind+' overlaps');
 }
 const ref=source[seed]?.[side]?.[kind];
 if(ref){
  assert.equal(ref.length,wave.length);
  const d=wave.map(([x,z],i)=>Math.hypot(x-ref[i][0],z-ref[i][1]));
  assert(Math.max(...d)<=(kind==='scourge'?0:6));
  if(side==='N'&&seed===17)console.log(kind,d.filter(x=>x===0).length,d.length,Math.max(...d));
 }
}
console.log('Air purchase fixtures',air.length*12,air.join(','));
for(const side of seats){
 const s=make(v,17);const pad=purchase(s,side,'scourge');
 s.seats[side].gold=3*pad.cost;
 for(let i=0;i<170;i++) S.step(s);
 assert(s.seats[side].buys>=3,'repeated purchases should not stall');
}
console.log('Repeated purchases verified.');
function match(version,side,seed,lane){
 const s=make(version,seed);
 for(const seat of Object.values(s.seats))seat.fixedTowers=[];
 purchase(s,side,'scourge');purchase(s,opp[side],'battlecruiser');
 const bought=S.step(s).filter(e=>e.type==='buy');assert.equal(bought.length,2);
 for(const id of [side,opp[side]])s.seats[id].shopChoice=-1;
 for(const u of s.units.filter(u=>u.kind==='battlecruiser'))if(side==='N'||side==='S')u.x+=lane*px;else u.z+=lane*px;
 let miss=0,hit=0,launch=0;
 for(let i=0;i<1400;i++){
  for(const e of S.step(s)){
    if(e.kind!=='scourge')continue;
    if(e.type==='fizzle')miss++;
    if(e.type==='launch')launch++;
    if(e.type==='impact')hit++;
  }
  if(!s.shots.some(q=>q.kind==='scourge')&&(!s.units.some(u=>u.kind==='scourge')||!s.units.some(u=>u.kind==='battlecruiser')))break;
 }
 assert.equal(launch,miss+hit);
 return {version,side,seed,lane,miss,hit,launch,kills:10-s.units.filter(u=>u.kind==='battlecruiser').length};
}
for(const side of seats)for(const seed of [17,42,91])for(const lane of [-8,0,8])
 console.log(JSON.stringify([match(56,side,seed,lane),match(57,side,seed,lane)]));
