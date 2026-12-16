import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import {unitStats} from './roster.mjs';
import {GLOBAL_SPECIAL_POWER_FROM as V, SPECIAL_POWER_COSTS as PRICE, specialPowerTargets} from './special-powers.mjs';

for (const power of ['clear','control']) for (const version of [V-1,V]) {
  const s=S.createSim({version,bots:[]}), n=s.seats.N, dim=S.dimFor(version);
  const put=(kind,seat,x,z,extra={})=>{
    const u={id:++s.serial,kind,seat,team:s.seats[seat].team,x,z,target:null,cd:999,lat:0,foe:0,dx:0,dz:0,...unitStats(kind),...extra};
    s.units.push(u);return u;
  };
  const middle=put('hydralisk','S',0,5);
  const road=put('scout','E',0,26);
  const home=put('scout','S',0,dim.coreDistance-1);
  const offroad=put('wraith','E',15,8);
  const immune=put('scout','S',14,7,{immune:true});
  const invincible=put('scout','S',14,8,{invincible:true});
  const atOurGate=put('scout','E',0,-(dim.coreDistance-2));
  const ally=put('marine','W',-2,11), own=put('battlecruiser','N',0,-5);
  const enemyTower=s.seats.S.tower={kind:'photon',x:3,z:dim.coreDistance,hp:60,sh:0,next:99999};
  const originalOwners=new Map(s.units.map(u=>[u.id,[u.seat,u.team]]));
  const ids=(version===V?[middle,road,home,offroad,atOurGate]:power==='clear'?[middle,road]:[middle]).map(u=>u.id);
  const targets=()=>specialPowerTargets(s,'N',power,dim).map(u=>u.id);
  const command={type:'special',seat:'N',power};
  const use=()=>S.step(s,[command]).find(e=>e.type==='special');
  assert.deepEqual(targets(),ids);
  n.gold=PRICE[power]-1;
  assert.equal(use().status,'insufficient');
  assert.equal(n.spent,0);
  // The following simulation step pays opening income before processing commands.
  n.gold=PRICE[power]-35;
  const effect=use();
  assert.deepEqual([effect.status,effect.units,n.spent,n.gold],['applied',ids,PRICE[power],0]);
  for (const u of [middle,road,home,offroad,atOurGate,immune,invincible,ally,own]){
    if(!ids.includes(u.id)){
      assert(s.units.includes(u));
      assert.deepEqual([u.seat,u.team],originalOwners.get(u.id));
    }
    else if(power==='clear')assert(!s.units.includes(u));
    else assert(s.units.includes(u)&&u.seat==='N'&&u.team===n.team);
  }
  assert.equal(s.seats.S.tower,enemyTower);
  assert.equal(s.seats.S.hp,9999);
  assert.equal(s.seats.S.commander.hp,undefined);
  assert.equal(use().status,'empty');
  assert.equal(n.spent,PRICE[power]);
}
console.log('v31 global ground/air, near-home/off-road, allied and immune protection, no charge on failure, and v30 scope.');
