import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as S from './sim.mjs';
import {movementScaleFor,SPEED_WEB_PX,WORLD_PER_PX} from './motion.mjs';
import {towerPosition,towerSpec} from './defense-tower.mjs';
import {corePos,SEATS} from '../dev05-layout/layout.mjs';
import {roadRegions,roadRegionAt} from './road-zoom.mjs';
import {dossierTechRows} from './dossier-tech.mjs';
const V=S.PORTRAIT_FIELD_VERSION,D=S.dimFor(V), legacy=S.SPEED_LOCOMOTION_VERSION;
assert.equal(V,45);
assert.deepEqual(D,S.dimFor(43));
assert.deepEqual(S.dimFor(legacy),S.dimFor(37));
assert.equal(movementScaleFor(V),SPEED_WEB_PX);
assert.equal(movementScaleFor(43),WORLD_PER_PX);
assert.ok(Math.abs(D.shopRadial-20.8)<1e-9);
assert.equal(D.coreOuterCut,3.5);
assert.equal(S.padsFor(V).length,15);
for(const {id,dir:[dx,dz]} of SEATS) {
  const [x,z]=corePos(id,D), [a,b]=towerPosition(id,D);
  assert.ok(Math.abs(a-x-dx*1.9)<1e-9 && Math.abs(b-z-dz*1.9)<1e-9);
  assert.deepEqual(towerPosition(id,S.dimFor(legacy)),towerPosition(id,S.dimFor(37)));
}
for(const kind of ['photon','sunken','spore']) {
  assert.ok(Math.abs(towerSpec(V,kind).range-6.65)<1e-9);
  assert.deepEqual(towerSpec(legacy,kind),towerSpec(37,kind));
}
const roads=roadRegions(D);
assert.equal(roads.length,5);
assert.equal(roadRegionAt(roads,0,0),roads.find(r=>r.id==='C'));
assert.equal(roadRegionAt(roads,40,40),null);
for(const {kind} of S.padsFor(V)) {
  const rows=dossierTechRows(kind,V);
  assert.equal(rows.length,kind==='ultralisk'?1:0,kind);
}
const page=readFileSync(new URL('./battle_craft-v6-23.html',import.meta.url),'utf8');
assert.ok(page.includes('data-match="45"') && page.includes('id="road-zoom-nav"') && !page.includes('id="cores"'));
const rec={seed:20261202,version:V,ticks:2700,bots:S.SEAT_IDS,commands:[]};
const a=S.replay(rec),b=S.replay(rec);
assert.deepEqual([a.final,a.events,a.marks],[b.final,b.events,b.marks]);
assert.ok(a.state.units.length || a.state.done);
console.log('v6-23: map, old/new movement and towers, dossier, five roads and deterministic match verified');
