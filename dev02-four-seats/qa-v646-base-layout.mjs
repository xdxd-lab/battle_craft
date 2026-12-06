import assert from 'node:assert/strict';
import * as S from './sim.mjs';
import * as L from '../dev05-layout/layout.mjs';
import { KINDS } from './roster.mjs';
import { DAT_EXTENTS } from './combat-reach.mjs';
import { reserveAirWave } from './air-spawn.mjs';
import { fixedGroundBuildings,towerPosition } from './defense-tower.mjs';
import { createGroundTerrain, groundOverlap,SPEED_WEB_PX as px } from './ground-occupancy.mjs';
import { roadRegions,roadRegionAt } from './road-zoom.mjs';

const V=process.argv.includes('--v647') ? S.SHOP_TRIO_CALIBRATION_VERSION : S.SOURCE_BASE_LAYOUT_VERSION, D=S.dimFor(V), legacy=S.dimFor(63);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} ≠ ${b}`);
const same=(a,b)=>a.forEach((v,i)=>near(v,b[i]));
const refs={N:[1120,1024,2176],W:[1136,1040,2224],S:[1152,1056,2176],E:[1184,1088,2224]};
const translate=([x,z])=>[1504+x/px,1248+z/px];
const regions=roadRegions(D), terrain=createGroundTerrain(D,S.RULES);
for(const id of S.SEAT_IDS){
  const [core,arrival,opposite]=refs[id], [dx,dz]=L.seatById(id).dir;
  const radial=(x,z)=>x*dx+z*dz, lane=(x,z)=>dx*z-dz*x;
  const anchor=[dx*arrival*px,dz*arrival*px];
  const own=L.corePos(id,D);
  near(radial(...own),core*px);near(lane(...own),0);
  near(Math.hypot(own[0]-anchor[0],own[1]-anchor[1]),96*px);
  near(Math.hypot(...L.corePos(L.opposite(id).id,D).map((v,i)=>v-anchor[i])),opposite*px);
  same(towerPosition(id,D),own.map((v,i)=>v+[dx,dz][i]*64*px));
  assert.equal(roadRegionAt(regions,...regions.find(r=>r.id===id).center).id,id);
  // Keep the protected platform connected to the 9.5-unit road with both central paths.
  for(const side of [-1,1])for(let r=core*px-7;r<=core*px+1;r+=.19)
    assert(terrain.fits('dragoon',dx*r-dz*side,dz*r+dx*side),id+' passable approach');
  const state=S.createSim({version:V,bots:[],seed:421});
  const cannons=state.seats[id].fixedTowers;
  assert.equal(cannons.length,6);
  const actual=cannons.map(t=>[Math.round((radial(t.x,t.z)-core*px)/px),Math.round(lane(t.x,t.z)/px)].join(',')).sort();
  assert.deepEqual(actual,['-32,-128','-32,128','0,-64','0,64','32,-128','32,128'].sort());
  for(const kind of ['photon','spore','sunken']){
    state.seats[id].gold=500;
    const e=S.step(state,[{type:'tower',seat:id,kind}]).find(e=>e.type==='tower-build');
    assert.equal(e.kind,kind);same([e.x,e.z],towerPosition(id,D));
  }
  for(const offer of S.padsFor(V)){
    const s=S.createSim({version:V,bots:[],seed:421}), home=s.seats[id];
    const i=S.padsFor(V).indexOf(offer), [x,z]=S.padWorld(id,i,D);
    same([x,z],S.padWorld(id,i,legacy));
    Object.assign(home.commander,{x,z});home.gold=offer.cost;
    const buy=S.step(s).find(e=>e.type==='buy');assert.equal(buy.count,offer.count,id+' '+offer.kind);
    assert.equal(home.spent,offer.cost);
    const born=s.units.filter(u=>buy.units.includes(u.id));assert.equal(born.length,offer.count);
    if(KINDS[offer.kind].air){
      // Placement uses globally aligned DAT footprints; do not rotate offsets.
      const wave=reserveAirWave({count:offer.count,extents:DAT_EXTENTS[offer.kind]});
      for(let j=0;j<wave.length;j++){
        const [x,z]=wave[j].map((r,i)=>anchor[i]+r*px);
        assert(Math.hypot(x-born[j].x,z-born[j].z)<8*px,id+' '+offer.kind);
      }
    }else{
      const buildings=fixedGroundBuildings(s,D);
      for(const a of born){
        assert(terrain.fits(a.kind,a.x,a.z));
        for(const b of born)if(a.id!==b.id)assert(!groundOverlap(a,b,D));
        // All clear at spawn: normal placement should remain centered on the
        // measured lane, not use the rear overflow strip.
        assert(Math.abs(lane(a.x,a.z))<=4.75,id+" "+offer.kind+" lateral "+lane(a.x,a.z));
        assert(radial(a.x,a.z)<=core*px,id+" "+offer.kind+" radial "+radial(a.x,a.z));
      }
      assert(buildings.some(b=>b.id==='core:'+id && b.x===own[0]&&b.z===own[1]));
    }
  }
  console.log(id,'pylon',translate(own),'landing',translate(anchor),'opposite',opposite,'px');
}
const index=S.padsFor(63).findIndex(p=>p.kind==='dragoon');
const record=version=>({version,bots:[],seed:421,ticks:400,commands:['W','N'].map(seat=>({tick:1,seat,type:'shop',index}))
  .concat(['W','N'].map(seat=>({tick:300,seat,type:'stop'})))});
for(const v of [63,V]){
  const r=record(v), live=S.createSim(r);
  for(let t=1;t<=r.ticks;t++)S.step(live,r.commands.filter(c=>c.tick===t));
  const result=S.replay(JSON.parse(JSON.stringify(r)));
  assert.equal(result.final,S.digest(live));
  if(v===63)assert.deepEqual([result.final,result.events],['69174cf7','d401adaa']);
  console.log('replay',v,result.final,result.events);
}
const states=[63,V].map(version=>S.createSim({version,bots:[],seed:421}));
for(let i=0;i<7200;i++)for(const s of states)S.step(s);
assert.deepEqual(...states.map(s=>Object.values(s.seats).map(h=>h.gold)));
console.log('PASS: 4 × 18 batches, opening and bought towers, walkable approaches, replay and economy');
