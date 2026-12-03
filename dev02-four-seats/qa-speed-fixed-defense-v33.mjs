import assert from 'node:assert/strict';
import { corePos,seatById,ccw,SEATS } from '../dev05-layout/layout.mjs';
import { createSim,dimFor,step,RULES, SPEED_FIXED_DEFENSE_FROM as V } from './sim.mjs';
import { unitStats } from './roster.mjs';
import { towerSpec, hitTower, fixedGroundBuildings } from './defense-tower.mjs';
import { createGroundOccupancy, SPEED_WEB_PX } from './ground-occupancy.mjs';

const fresh=()=>createSim({version:V,bots:[],seed:17}), dim=dimFor(V);
const pos=(id,lateral,front)=>{
  const [x,z]=corePos(id,dim),[rx,rz]=seatById(id).dir,[tx,tz]=ccw([rx,rz]);
  return [x+tx*lateral-rx*front,z+tz*lateral-rz*front];
};
const cannon=towerSpec(V,'photon');
const open=fresh(), old=createSim({version:32});
for(const {id} of SEATS){
  const seat=open.seats[id], [x,z] = corePos(id,dim);
  assert.equal(seat.fixedTowers.length,6);
  assert.equal(seat.tower,undefined);
  assert.equal(old.seats[id].fixedTowers,undefined);
  const got=seat.fixedTowers.map(t=>{
    assert.deepEqual([t.kind,t.hp,t.sh],['photon',6000,6000]);
    return [Math.round((t.x-x)/SPEED_WEB_PX),Math.round((t.z-z)/SPEED_WEB_PX)];
  });
  assert.deepEqual(got,id==='N'||id==='S'
    ? [[-128,-32],[128,-32],[-64,0],[64,0],[-128,32],[128,32]]
    : [[-32,-128],[32,-128],[0,-64],[0,64],[-32,128],[32,128]]);
}
assert.deepEqual([cannon.damage,cannon.plate,cannon.rangePx,cannon.period],[600,60,224,22]);
assert.equal(fixedGroundBuildings(open,dim).length,28);

// A real swept ground body can enter from the road and traverse either aisle.
// Both friend and opponent use exactly the same footprint/routing constraints.
for (const id of ['N','W','S','E']) for (const side of [-1,1]) for (const team of ['A','B']){
  const freshState=fresh(), [x,z]=pos(id,side*4.2,6.8);
  const a={id:1,kind:'dragoon',team,x,z};
  const b=createGroundOccupancy([a],dim,RULES,fixedGroundBuildings(freshState,dim));
  let points=0,at=[x,z];
  for (const [l,f] of [[side*4.2,2.2],[side*5.02,2.2],[side*5.02,0],[side*5.02,-2.2],[0,-2.2]]){
    const to=pos(id,l,f), origin=at;
    for(let i=1;i<=40;i++){
      const expected=origin.map((x,j)=>x+(to[j]-x)*i/40);
      const step=b.resolve([{id:1,dx:expected[0]-at[0],dz:expected[1]-at[1],allowSidestep:false}],points++).get(1);
      assert.ok(Math.hypot(step.x-expected[0],step.z-expected[1])<1e-7,JSON.stringify({id,side,team,l,f,i,step,expected}));
      at=[step.x,step.z];
    }
  }
  // The Pylon itself still cannot be crossed.
  const [cx,cz]=corePos(id,dim);
  const ax=b.resolve([{id:1,dx:cx-at[0],dz:cz-at[1],allowSidestep:false}],points).get(1);
  assert.ok(Math.hypot(ax.x-cx,ax.z-cz)>.55);
}
// The two side guns cannot be passed through, but a destroyed gun frees its square.
{
  const state=fresh(), t=state.seats.N.fixedTowers[2], [x,z]=pos('N',1.9,2);
  const a={id:1,kind:'dragoon',team:'A',x,z}, attempt=()=>createGroundOccupancy([a],dim,RULES,fixedGroundBuildings(state,dim))
    .resolve([{id:1,dx:t.x-x,dz:t.z-z,allowSidestep:false}]).get(1);
  assert.ok(Math.hypot(attempt().x-t.x,attempt().z-t.z)>.6);
  t.hp=0;
  assert.ok(Math.hypot(attempt().x-t.x,attempt().z-t.z)<1e-9);
}
// Fixed IDs are independent from both the other five cannons and purchasable slot.
{
  const state=fresh(), seat=state.seats.N;
  seat.gold=1000;
  step(state,[{seat:'N',type:'tower',kind:'photon'}]);
  assert.equal(seat.tower.id,1);
  const events=[], emit=(type,id,data)=>events.push({type,id,...data});
  assert.deepEqual(hitTower(state,'N',6100,'N',1,emit,-1),{shield:6000,body:40});
  assert.deepEqual([seat.fixedTowers[0].hp,seat.fixedTowers[0].sh],[5960,0]);
  assert.equal(seat.fixedTowers[1].sh,6000);
  assert.equal(seat.tower.sh,6000);
  step(state,[{seat:'N',type:'tower',kind:'spore'}]);
  assert.equal(seat.tower.id,2);
  assert.equal(hitTower(state,'N',1,'N',1,emit,1),null);
  assert.equal(seat.fixedTowers.length,6);
  assert.ok(seat.fixedTowers[0].sh>0);
  hitTower(state,'N',20000,'N',1,emit,-1);
  assert.equal(events.at(-1).towerId,-1);
  assert.equal(events.at(-1).type,'tower-fall');
}
// Run actual combat: projectile fire goes only into hostile air/ground units.
// Separately verify an Archon can move in from the road and strike the Pylon.
const deploy=(state,id,kind,lateral,front,site)=>{
  const [x,z]=pos(site,lateral,front),[cx,cz]=corePos(site,dim), n=Math.hypot(cx-x,cz-z);
  const u={id:++state.serial,kind,seat:id,team:state.seats[id].team,x,z,lat:lateral,cd:0,
    dx:(cx-x)/n,dz:(cz-z)/n,target:site,foe:0,...unitStats(kind,V)};
  state.units.push(u);return u;
};
{
  const state=fresh(), hostile=deploy(state,'S','battlecruiser',0,6.9,'N'), ally=deploy(state,'W','battlecruiser',-1,4.9,'N');
  hostile.hp=10000; ally.target=null;
  const events=[];
  for(let i=0;i<50;i++)events.push(...step(state,[]));
  const hits=events.filter(e=>e.seat==='N'&&e.type==='tower-impact'&&e.towerId<0);
  assert.ok(hits.some(e=>e.to===hostile.id&&e.body===600&&e.targetAir));
  assert.ok(hits.every(e=>e.to!==ally.id));
}
{
  const state=fresh();
  // Isolate the tower geometry: disable firing and remove only the two cannons
  // which otherwise absorb hits before a ground Archon can aim at the Pylon.
  for(const t of state.seats.N.fixedTowers)t.next=10000;
  state.seats.N.fixedTowers[2].hp=state.seats.N.fixedTowers[3].hp=0;
  const a=deploy(state,'S','archon',0,6.5,'N'), events=[];
  for(let i=0;i<180;i++)events.push(...step(state,[]));
  assert.ok(Math.hypot(a.x,a.z+dim.coreDistance)<4.6,'Approach enters the old circular exclusion');
  assert.ok(events.some(e=>e.type==='impact'&&e.seat==='S'&&e.target==='N'&&!e.tower));
  assert.ok(state.seats.N.sh<9999,'Pylon shields take attack');
}
{
  const state=fresh();
  for(const t of state.seats.N.fixedTowers)t.next=10000;
  const ally=deploy(state,'W','archon',0,6.5,'N'), foe=deploy(state,'S','warbringer',0,1.8,'N');
  ally.target=null;foe.cd=10000;
  const events=[];
  for(let i=0;i<140;i++)events.push(...step(state,[]));
  assert.ok(Math.hypot(ally.x,ally.z+dim.coreDistance)<4.6,'Allied Archon can pursue into its own platform');
  assert.ok(events.some(e=>e.type==='impact'&&e.seat==='W'&&e.target===foe.id));
}
console.log('v33: 24 source-position opening cannons, both-team/sides ingress, solid structures, independent purchases, attacks and Pylon hit pass');
