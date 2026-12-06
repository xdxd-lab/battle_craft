import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from './sim.mjs';
import {KINDS,unitStats} from './roster.mjs';
import {DAT_EXTENTS,weaponScaleFor} from './combat-reach.mjs';
import {reserveAirWave} from './air-spawn.mjs';
const V=S.SPEED_AIR_SPAWN_VERSION, dim=S.dimFor(V), scale=weaponScaleFor(V);
const observed=JSON.parse(fs.readFileSync(new URL('./qa-air-spawn-source.json',import.meta.url),'utf8'));
const air=S.padsFor(V).filter(p=>KINDS[p.kind].air);
assert.equal(air.length,7);
assert.deepEqual(S.dimFor(56),dim);
function order(version,seat,kind,state=S.createSim({version,seed:421,bots:[]})){
  const p=S.padsFor(version).find(x=>x.kind===kind);
  const i=S.padsFor(version).indexOf(p);
  const [x,z]=S.padWorld(seat,i,S.dimFor(version));
  Object.assign(state.seats[seat].commander,{x,z});
  Object.assign(state.seats[seat],{gold:p.cost,lastBuy:-999});
  return state;
}
const dir={N:[0,-1],W:[-1,0],S:[0,1],E:[1,0]};
function box(x,z,[l,t,r,b]){return {l:x-l,t:z-t,r:x+r,b:z+b};}
const touching=(a,b)=>a.l<=b.r&&a.r>=b.l&&a.t<=b.b&&a.b>=b.t;
function checkFree(wave,extents,blocked=[]){
  const used=blocked.map(b=>box(b.x,b.z,b.extents));
  for(const [x,z] of wave){
    assert(x>=-128&&x<=127&&z>=-128&&z<=127);
    const b=box(x,z,extents);
    assert(!used.some(other=>touching(other,b)));
    used.push(b);
  }
}
for(const seed of [17,42,91]) for(const seat of S.SEAT_IDS) for(const kind of ['scourge','battlecruiser']){
  const obs=observed[seed][seat][kind], wave=reserveAirWave({count:obs.length,extents:DAT_EXTENTS[kind]});
  const d=obs.map(([x,z],i)=>Math.hypot(x-wave[i][0],z-wave[i][1]));
  assert(Math.max(...d)<=(kind==='scourge'?0:6));
  assert(d.filter(n=>!n).length>=(kind==='scourge'?35:6));
}
for(const {kind,count,cost} of air){
  const extents=DAT_EXTENTS[kind], ideal=reserveAirWave({count,extents});
  assert.deepEqual(ideal[0],[0,0]);
  checkFree(ideal,extents);
  const blocker={x:0,z:0,extents:DAT_EXTENTS.scourge};
  const offset=reserveAirWave({count,extents,blockers:[blocker]});
  assert.notDeepEqual(offset[0],[0,0]);checkFree(offset,extents,[blocker]);
  for(const seat of S.SEAT_IDS){
    const state=order(V,seat,kind),again=structuredClone(state);
    const ev=S.step(state).filter(e=>e.type==='buy');
    assert.deepEqual(ev,S.step(again).filter(e=>e.type==='buy'));
    assert.deepEqual(state,again);
    assert.equal(ev.length,1,seat+' '+kind);
    assert.equal(ev[0].count,count);assert.equal(ev[0].cost,cost);
    assert.equal(state.seats[seat].spent,cost);assert.equal(state.units.length,count);
    const [a,b]=dir[seat];
    const deltas=state.units.map((u,i)=>Math.hypot(u.x-a*dim.spawnRadial-ideal[i][0]*scale,u.z-b*dim.spawnRadial-ideal[i][1]*scale));
    // Units can already move on the purchase tick; allow less than one search-grid spacing.
    assert(Math.max(...deltas)<8*scale,seat+' '+kind+' integration offsets: '+Math.max(...deltas));
  }
}
const blocked=order(V,'N','battlecruiser');
const [ax,az]=[0,-dim.spawnRadial];
for(let x=-120;x<=120;x+=40)for(let z=-120;z<=120;z+=40){
  const id=++blocked.serial;
  blocked.units.push({id,seat:'N',team:'A',x:ax+x*scale,z:az+z*scale,hp:999,cd:0,lat:0,target:'S',foe:0,dx:0,dz:0,...unitStats('battlecruiser',V)});
}
const serial=blocked.serial, money=blocked.seats.N.gold;
assert(!S.step(blocked).some(e=>e.type==='buy'));
assert.equal(blocked.serial,serial);assert.equal(blocked.seats.N.gold,money);assert.equal(blocked.seats.N.spent,0);
blocked.units.length=0;
assert.equal(S.step(blocked).find(e=>e.type==='buy')?.count,10);
for(const seat of S.SEAT_IDS)for(const kind of ['marine','dragoon','warbringer']){
  const old=order(56,seat,kind),current=order(V,seat,kind);
  assert.deepEqual(S.step(old),S.step(current));
  current.version=56;
  assert.deepEqual(old,current);
}
console.log('空軍落位：7 種 × 4 席；OpenBW 座標、相同回放、空間不足不扣礦、地面購兵不變，一律通過。');
