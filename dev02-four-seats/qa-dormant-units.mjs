import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DORMANT_IDS,DORMANT_UNITS } from './dormant-units.mjs';
const rows=file=>readFileSync(new URL('../research/reserve/'+file,import.meta.url),'utf8').trim().split(/\r?\n/).map(s=>s.split(','));
assert.deepEqual(DORMANT_IDS,['zergling','goliath','vulture']);
assert.deepEqual(Object.keys(DORMANT_UNITS),DORMANT_IDS);
const channels=[['zergling',20,'ground',1],['goliath',20,'ground',0],['goliath',88,'air',23],['vulture',20,'ground',10]];
let sequences=0;
for(const [kind,tid,side,latency] of channels){
  const u=DORMANT_UNITS[kind],w=u.weapons[side];
  assert.equal(u.purchasable,false);
  assert.equal(u.sourcePurchase.minerals,u.cost);
  for(const seedSuffix of ['','-s17']){
    const data=rows(u.unitId+'-'+tid+seedSuffix+'.csv'), fields=k=>data.filter(r=>r[0]===k).map(r=>r.slice(1).map(Number));
    const [body]=fields('BODY'),[weap]=fields('W'),[geometry]=fields('META');
    assert.deepEqual(body.slice(0,4),[u.unitId,u.hp,u.shield,u.plate]);
    assert.deepEqual(body.slice(5,9),u.extents);
    assert.deepEqual(weap.slice(0,7),[w.weaponId,w.damage,w.damageBonusPerUpgrade,({N:3,C:2,E:1})[w.attack],w.baseCooldown,w.cooldown,w.hits]);
    assert.deepEqual(weap.slice(9,11),[w.baseRangePx,w.rangePx]);
    assert.equal(geometry[3],w.rangePx);
    assert.equal(w.range,w.rangePx*9.5/320);
    const starts=fields('START'), releases=fields('RELEASE'),hits=fields('HIT');
    assert(starts.length>=5);
    for(let i=0;i<5;i++){
      const start=starts[i][0], releaseAt=start+(i?w.repeatOffsetFrames:w.firstOffsetFrames);
      if(kind!=='zergling') assert.equal(releases.filter(r=>r[0]===releaseAt).length,w.hits);
      const impactFrame=kind==='zergling'?start+latency:releaseAt+latency;
      // A MISS does not invalidate a correctly fired missile. This fixed seed
      // and geometry recorded exactly one no-damage missile in salvo #3.
      const observedHits=(kind==='goliath'&&side==='air'&&seedSuffix==='-s17'&&i===2)?1:w.hits;
      assert.equal(hits.filter(r=>r[0]===impactFrame&&r[1]===w.weaponId&&r[2]===w.damage).length,observedHits);
    }
    sequences++;
  }
}
for(const kind of DORMANT_IDS){
  const u=DORMANT_UNITS[kind], walk=rows(u.unitId+'-walk.csv').filter(row=>row[0]==='STEP').map(row=>Number(row[4])/256);
  if(u.motion.stride)assert.deepEqual(walk.slice(2,2+u.motion.stride.length),u.motion.stride);
  else{assert.equal(Math.max(...walk),u.motion.max);assert.equal(walk[2],u.motion.accel);}
}
assert.equal(DORMANT_UNITS.zergling.weapons.air,null);
assert.equal(DORMANT_UNITS.vulture.weapons.air,null);
assert.equal(DORMANT_UNITS.goliath.turretId,18);
assert.equal(DORMANT_UNITS.goliath.weapons.air,DORMANT_UNITS.goliath.vsAir);
assert.equal(DORMANT_UNITS.goliath.acquireTiles,8);
console.log('Reserve objects: 3 bodies/movement profiles, 4 weapon channels × 2 seeds × 5 attacks matched fixture frames/damage; zero shop registration in this module.');
