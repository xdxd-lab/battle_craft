import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import { corePos } from '../dev05-layout/layout.mjs';
import { chooseDefense } from './bot-defense.mjs';
import { unitStats } from './roster.mjs';
import { specialPowerZone, SPECIAL_POWER_COSTS as PRICE } from './special-powers.mjs';
const v=S.BOT_TACTICS_VERSION, dim=S.dimFor(v);
const fresh=(gold,version=v)=>{
  const s=S.createSim({version,bots:['N'],seed:27});
  s.tick=29;s.seats.N.gold=gold;s.seats.N.hp=850;
  return s;
};
const units=(s,seat,kind,n,z,target='N')=>{
  for(let i=0;i<n;i++)s.units.push({id:++s.serial,kind,seat,team:s.seats[seat].team,x:(i%7-3)*.2,z:z+Math.floor(i/7)*.04,target,cd:999,lat:0,foe:0,dx:0,dz:0,...unitStats(kind)});
};
const targetsInside=-specialPowerZone('control',dim).reach+.3;
const clearOnly=-(specialPowerZone('control',dim).reach+.9);
const tick=(s,commands=[])=>S.step(s,commands).filter(e=>e.type==='special');
{
  const s=fresh(PRICE.clear);
  units(s,'S','battlecruiser',30,clearOnly);
  const [e]=tick(s);
  assert.deepEqual([e.power,e.status,e.count,e.cost],['clear','applied',30,4500]);
  assert.equal(s.seats.N.gold,0);assert.equal(s.units.length,0);
}
{
  const s=fresh(PRICE.control);
  units(s,'S','battlecruiser',65,targetsInside);
  units(s,'W','marine',3,targetsInside,'S');
  const clone=structuredClone(s);
  const [e]=tick(s);
  assert.deepEqual([e.power,e.status,e.count,e.cost],['control','applied',65,6000]);
  assert.equal(s.seats.N.gold,0);assert(s.units.filter(u=>u.seat==='N').every(u=>u.team===s.seats.N.team));
  assert.equal(s.units.filter(u=>u.seat==='W').length,3);
  tick(clone);assert.equal(S.digest(s),S.digest(clone));
}
for(const fixture of ['few','outside','notEnough','allies','groundCannotBeHit','legacy','playerSpoof']){
  const s=fresh(fixture==='notEnough'?4499:6000,fixture==='legacy'?23:v);
  if(fixture==='few')units(s,'S','marine',3,targetsInside);
  if(fixture==='outside')units(s,'S','battlecruiser',60,-dim.coreDistance);
  if(fixture==='notEnough'||fixture==='legacy')units(s,'S','battlecruiser',40,clearOnly);
  if(fixture==='allies')units(s,'W','battlecruiser',65,targetsInside);
  if(fixture==='groundCannotBeHit')units(s,'S','scourge',200,targetsInside);
  if(fixture==='playerSpoof'){s.tick=28;units(s,'S','battlecruiser',65,targetsInside);}
  assert.deepEqual(tick(s,fixture==='playerSpoof'?[{type:'special',seat:'N',power:'control'}]:[]),[],fixture);
  assert.equal(s.seats.N.spent,0,fixture);
}
for(const [kind, enemy] of [['guardian','marine'],['valkyrie','battlecruiser'],['warbringer','marine']]){
  const [x,z]=corePos('N',dim), core={x,z};
  const pad=S.padsFor(v).find(p=>p.kind===kind);
  const marine=S.padsFor(v).find(p=>p.kind==='marine');
  const plan=chooseDefense({version:v,core,commander:core,gold:pad.cost,
    threats:[{id:1,kind:enemy,x,z:z+8}],pads:[{...marine,x,z,ticksToPad:1e6},{...pad,x,z}]});
  assert.equal(plan?.kind,kind,kind+' must have a finite attack-time estimate');
}
assert.deepEqual(S.economyFor(v),S.economyFor(23));
assert.deepEqual(S.padsFor(v),S.padsFor(23));
console.log('NPC: emergency clear, valuable control, ordinary defense/no legal group/no funds/no bot-command spoof; sim23 behavior and economy retained.');
