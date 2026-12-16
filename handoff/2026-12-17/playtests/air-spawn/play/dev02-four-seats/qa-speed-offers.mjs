import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSim,step,economyFor,padsFor,SPEED_SHOP_VERSION as V,dimFor,padWorld} from './sim.mjs';
import {SPEED_OFFERS} from './speed-offers.mjs';
import {groundOverlap,createGroundTerrain} from './ground-occupancy.mjs';
import {RULES} from './sim.mjs';
const csv=readFileSync(new URL('../research/battle_craft-speed-purchases.csv',import.meta.url),'utf8');
const dim=dimFor(V),terrain=createGroundTerrain(dim,RULES);
const cases=padsFor(V);
assert.equal(cases.length,12);
for(const [i,{kind,cost,count}] of cases.entries()){
  const trig=SPEED_OFFERS[kind].trigger;
  const source=csv.split(/\r?\n/).find(l=>l.startsWith('2tzpVkp9,'+trig+','));
  assert.deepEqual(source?.split(',').slice(4,8).filter((_,i)=>i!==2).map(Number),[cost,cost,count]);
  for(const seat of ['N','W','S','E']){
    const s=createSim({version:V,bots:[]}),x=s.seats[seat];
    [x.commander.x,x.commander.z]=padWorld(seat,i,dim);x.gold=cost-1;
    assert.equal(step(s).some(e=>e.type==='buy'),false);
    assert.equal(x.gold,cost-1);x.gold=cost;
    const e=step(s).find(e=>e.type==='buy');
    assert.deepEqual([e.kind,e.cost,e.count,e.units.length,e.gold],[kind,cost,count,count,0]);
    const ground=s.units.filter(u=>!u.air && terrain.fits(u.kind,u.x,u.z));
    for(const [n,u] of ground.entries())for(const o of ground.slice(n+1))assert(!groundOverlap(u,o,dim));
    for(const id of s.units.filter(u=>['marine','dragoon','archon','hydralisk','warbringer'].includes(u.kind)))
      assert(terrain.fits(id.kind,id.x,id.z));
  }
}
const econ=economyFor(V);assert.deepEqual([econ.startGold,econ.income,econ.incomeEvery],[960,90,18.75]);
for(const version of [20,21])assert.deepEqual(padsFor(version).slice(6,9).map(p=>[p.cost,p.count]),[[800,3],[480,1],[120,1]]);
const sim=createSim({version:V,seed:3});
for(let n=0;n<260;n++)step(sim);
assert(Object.values(sim.seats).every(s=>s.buys>0),'all NPC seats can buy');
console.log('12 offers × four seats, exact funding and quantity; unchanged economy and legacy prices; four NPCs buy.');
