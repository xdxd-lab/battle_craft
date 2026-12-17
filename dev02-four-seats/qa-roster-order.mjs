import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createSim, step } from './sim.mjs';
import { unitStats } from './roster.mjs';

// Dense mid-lane fight: include a damaged shield, regenerating HP, deaths,
// bouncing projectiles and simultaneous air/ground movement.
function trace(version) {
  const state = createSim({ version, seed: 20261218, bots: [] });
  const kinds = ['mutalisk', 'dragoon', 'marine'];
  if (version >= 7) kinds.push('scout', 'scourge', 'archon');
  if (version >= 61) kinds.push('firebat', 'corsair', 'goliath', 'zergling', 'valkyrie');
  for (const [seat, target, sign] of [['N', 'S', -1], ['S', 'N', 1]]) {
    kinds.forEach((kind, i) => {
      const unit = { id: ++state.serial, seat, team: state.seats[seat].team,
        x: (i % 3 - 1) * 0.7, z: sign * (0.5 + Math.floor(i / 3) * 0.75),
        cd: 0, lat: 0, target, foe: 0, dx: 0, dz: -sign, ...unitStats(kind, version) };
      if (kind === 'marine') unit.hp = 1;
      if (kind === 'dragoon') unit.sh = 2;
      state.units.push(unit);
    });
  }
  const hash = createHash('sha256');
  let deaths = 0, bounces = 0;
  for (let i = 0; i < 180; i++) {
    const events = step(state);
    for (const e of events) {
      if (e.type === 'death') deaths++;
      if (e.type === 'impact' && e.hop > 0) bounces++;
    }
    // Include transient effects and retain object key order on every tick.
    hash.update(JSON.stringify([events, state]));
  }
  assert(deaths > 0 && bounces > 0, `v${version} must exercise removal and bounce`);
  return hash.digest('hex');
}

// Captured before refactoring at 5f4af9d with Node 20.18.0 (see #76).
const original = new Map([
  [3, 'e49cb762b5156a57ee9b9f40704786a671c792e94fc315f4a0ede88258490b63'],
  [8, 'def0dd9f51e6f95d37e387cbaaa0273bccdccd0bf0ada7a92315a60dcfb1d342'],
  [17, '5aeb984367ff218da2c5d1b18f06fc108bb52e593124a29354dae432a99d9f41'],
  [67, '93af1f0dd84e168f831d67452bdf4fc8becc446a4d3eecd822927c53f49ef4f6'],
]);
for (const [version, expected] of original) {
  assert.equal(trace(version), expected, `v${version} roster state or event order changed`);
}
console.log('Roster: 180 full steps each for v3, v8, v17 and v67 match 5f4af9d.');
