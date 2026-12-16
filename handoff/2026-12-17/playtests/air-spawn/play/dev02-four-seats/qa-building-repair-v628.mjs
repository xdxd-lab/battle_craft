import assert from 'node:assert/strict';
import { BUILDING_REPAIR_COST as cost, BUILDING_REPAIR_VERSION as v, repairBuildings } from './building-repair.mjs';
import { towerSpec, towerPosition } from './defense-tower.mjs';
import { createSim, step, coreMax, coreShieldMax, dimFor, economyFor, PROBE_INCOME_VERSION as old } from './sim.mjs';
const ids=['N','W','S','E'];
const create=(version=v,bots=[])=>createSim({version,seed:49,bots});
const use=(s,id)=>step(s,[{type:'repair',seat:id}]).find(e=>e.type==='building-repair');
assert.equal(v,49);assert.equal(cost,5000);
assert.equal(economyFor(v),economyFor(old));assert.equal(dimFor(v),dimFor(old));
for (const id of ids) for (const kind of ['photon','spore','sunken']) {
  const s=create(), y=s.seats[id], other=Object.values(s.seats).filter(x=>x.id!==id);
  const [a,b]=y.fixedTowers, spec=towerSpec(v,kind), label=`${id} ${kind}`;
  const [x,z]=towerPosition(id,dimFor(v));
  y.gold=cost;s.tick=20; // No scheduled grant on the next step.
  y.hp=240;y.sh=102;a.hp=1;a.sh=1;b.hp=0;b.sh=0;
  y.tower={kind,x,z,hp:10,sh:spec.shield?1:0,id:1,next:900};
  for(const o of other){o.hp=777;o.sh=222;o.fixedTowers[0].hp=22;}
  const result=use(s,id);
  assert.equal(result?.status,'applied',label);assert.equal(result.count,3,label);
  assert.equal(y.hp,coreMax(v));assert.equal(y.sh,coreShieldMax(v));
  assert.equal(a.hp,towerSpec(v,'photon').hp);assert.equal(a.sh,towerSpec(v,'photon').shield);
  assert.equal(b.hp,0);assert.equal(b.sh,0);
  assert.equal(y.tower.hp,spec.hp);assert.equal(y.tower.sh,spec.shield);assert.equal(y.tower.next,900);
  assert.equal(y.gold,0);assert.equal(y.spent,cost);
  for(const o of other){assert.equal(o.hp,777);assert.equal(o.fixedTowers[0].hp,22);assert(o.sh<223,'other shields can only regenerate naturally');}
}
const full=create();full.tick=20;full.seats.N.gold=cost;
assert.equal(use(full,'N')?.status,'full');assert.equal(full.seats.N.gold,cost);
const short=create();short.tick=20;short.seats.N.gold=cost-1;short.seats.N.hp=10;
assert.equal(use(short,'N')?.status,'short');assert.equal(short.seats.N.hp,10);assert.equal(short.seats.N.gold,cost-1);
const disabled=create();disabled.seats.N.alive=false;disabled.seats.N.hp=0;disabled.seats.N.gold=cost;
assert.equal(use(disabled,'N'),undefined);assert.equal(disabled.seats.N.hp,0);assert.equal(disabled.seats.N.gold,cost);
const oldSim=create(old);oldSim.tick=20;oldSim.seats.N.hp=550;oldSim.seats.N.gold=cost;
assert.equal(use(oldSim,'N'),undefined);assert.equal(oldSim.seats.N.hp,550);assert.equal(oldSim.seats.N.gold,cost);
const bonus=create();bonus.tick=179;bonus.seats.N.hp=100;bonus.seats.N.gold=cost-23;
assert.equal(use(bonus,'N')?.status,'applied');assert.equal(bonus.seats.N.gold,0);
const bot=create(v,['N']);bot.seats.N.hp=100;bot.seats.N.gold=cost;
assert.equal(use(bot,'N'),undefined);assert.equal(bot.seats.N.hp,100);
const double=create();double.tick=20;double.seats.N.hp=200;double.seats.N.gold=2*cost;
const e=step(double,[{type:'repair',seat:'N'},{type:'repair',seat:'N'}]).filter(e=>e.type==='building-repair');
assert.deepEqual(e.map(x=>x.status),['applied','full']);assert.equal(double.seats.N.gold,cost);
console.log('SPEED #92: four seats × three tower types, HP/shield ownership, no revival, no wasted cost, legacy and same-tick income passed');
