import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import { weaponScaleFor } from './combat-reach.mjs';
import { unitStats } from './roster.mjs';

const version=S.SCARAB_BUILDING_SPLASH_VERSION;
function test({v=version, x=-69, z=25, primary=2, owner='enemy', prepared, target=null, expires=90, timeout=false, removeTarget=false}={}){
  const st=S.createSim({version:v,bots:[]}), seat=st.seats.N, px=weaponScaleFor(v);
  const shooter=owner==='own' ? seat : Object.values(st.seats).find(s=>s.id!=='N'&&(s.team===seat.team)===(owner==='ally'));
  assert(shooter,'fixture requires explicit ownership');
  const cx=seat.fixedTowers[2].x+64*px, cz=seat.fixedTowers[2].z;
  const buildings=[...seat.fixedTowers,seat];
  for(const s of Object.values(st.seats))for(const t of s.fixedTowers)t.next=100000;
  prepared?.({seat,buildings,cx,cz,px});
  let t=null;
  if(target==='marine'){
    t={...unitStats('marine',v),id:20,seat:'N',team:seat.team,x:cx+x*px,z:cz+z*px,dx:1,dz:0,lat:0,cd:9999};
    st.units.push(t);
  }
  const previous=buildings.map(b=>({hp:b.hp,sh:b.sh}));
  const shot={id:1,kind:'warbringer',specialFlight:'scarab',seat:shooter.id,team:shooter.team,from:1,hop:0,x:cx+x*px,z:cz+z*px,tx:cx+x*px,tz:cz+z*px,moveFrom:0,expires};
  if(!timeout)shot.detonate=0;
  if(primary===6)shot.core='N';
  else if(primary!==null)Object.assign(shot,{core:'N',tower:true,towerId:removeTarget?999:buildings[primary].id});
  else shot.target=t?.id??0;
  if(removeTarget)shot.lost=true;
  st.shots.push(shot);
  const events=[];
  for(let i=0;i<3&&st.shots.length;i++)events.push(...S.step(st));
  assert.equal(st.shots.length,0);
  return {shield:buildings.map((b,i)=>Math.max(0,previous[i].sh-b.sh)),
    hp:buildings.map((b,i)=>previous[i].hp-b.hp),remaining:buildings.map(b=>b.hp),
    events,marine:t&&unitStats('marine',v).hp-t.hp};
}
const zero=[0,0,0,0,0,0,0], mixed=[75,0,300,0,150,0,75];
assert.deepEqual(test({v:55}).shield,[0,0,300,0,0,0,0],'v6-33 replay preserves direct-only building hits');
assert.deepEqual(test().shield,mixed);
assert.deepEqual(test({owner:'ally',primary:null}).shield,mixed,'different-seat ally');
assert.deepEqual(test({owner:'own',primary:null}).shield,zero);
assert.deepEqual(test({x:-104,z:0,primary:2}).shield,[300,0,300,0,300,0,0],'three cannons: direct counts once');
assert.deepEqual(test({x:0,z:36,primary:6}).shield,[0,0,75,75,0,0,300],'direct Pylon plus two bystanders');
assert.deepEqual(test({primary:null,target:'marine'}).shield,mixed,'buildings are considered even when aimed at a unit');
assert.equal(test({primary:null,target:'marine'}).marine,300,'existing unit splash unchanged');
assert.deepEqual(test({primary:2,removeTarget:true}).shield,mixed,'committed blast checks living geometry despite missing original target');
const replaced=test({primary:2,removeTarget:true,prepared:({buildings,px})=>{buildings[2].x+=240*px;}});
assert.equal(replaced.shield[2],0,'old lock does not damage replacement outside the blast');
const timed=test({expires:0,timeout:true});
assert.deepEqual(timed.shield,zero);
assert(timed.events.some(e=>e.type==='fizzle'));
for(const hp of [90,91]){
  const r=test({prepared:({buildings})=>{buildings[4].hp=hp;buildings[4].sh=0;}});
  assert.equal(r.remaining[4],hp-90);
  assert.equal(r.events.filter(e=>e.type==='tower-fall'&&e.towerId===-5).length,hp===90?1:0);
}
const purchased=test({prepared:({seat,buildings,cx,cz,px})=>{
  const t=seat.tower={id:1,x:cx-33*px,z:cz+25*px,kind:'photon',sh:6000,hp:6000,next:100000};
  buildings.push(t);
}});
assert.equal(purchased.shield[7],300,'purchased tower included');
console.log('Scarab building splash: legacy, live rings, direct, marine, replacement, expiry, ownership, lethal and purchased cases passed.');

// A normal launch and route, not an injected detonation. The cannon is
// beside the Marine, not in the travel lane or the unit's firing range.
for(const v of [55,version]){
  const st=S.createSim({version:v,bots:[]}), px=weaponScaleFor(v);
  for(const seat of Object.values(st.seats))seat.fixedTowers=[];
  const marine={...unitStats('marine',v),id:2,seat:'S',team:st.seats.S.team,x:168*px,z:0,cd:9999,dx:1,dz:0,lat:0};
  const reaver={...unitStats('warbringer',v),id:1,seat:'N',team:st.seats.N.team,x:0,z:0,cd:0,dx:1,dz:0,lat:0,scarabs:10};
  const cannon={id:-1,kind:'photon',x:184*px,z:44*px,hp:6000,sh:6000,next:100000};
  st.seats.S.fixedTowers.push(cannon);st.units.push(reaver,marine);st.serial=2;
  let launch=null, impact=null;
  for(let i=0;i<90&&!impact;i++){
    reaver.x=0;reaver.z=0;marine.x=168*px;marine.z=0;
    for(const e of S.step(st)){
      if(e.type==='launch'&&e.kind==='warbringer')launch??=e;
      if(e.type==='impact'&&e.shot===launch?.shot)impact=e;
    }
  }
  assert(impact&&impact.target===2,'natural Scarab attacks the Marine');
  assert.equal(cannon.sh,v===55?6000:5850);
}
console.log('Normal flight to a Marine and side Cannon match the 150-shield reference.');
