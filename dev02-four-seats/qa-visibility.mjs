import assert from 'node:assert/strict';
import { createSim, SHOP_TRIO_VERSION, dimFor, padWorld, step } from './sim.mjs';
import { visibleShopEvents } from './visibility.mjs';

const state = createSim({ version: SHOP_TRIO_VERSION, seed: 514, bots: [] });
const { seats } = state;
const buyer = seats.N;
const [x, z] = padWorld('N', 0, dimFor(state.version));
Object.assign(buyer.commander, { x, z });
buyer.gold = 0;
const events = step(state);
buyer.gold = 10000;
events.push(...step(state), ...step(state, [{ seat: 'N', type: 'stop' }]));
events.push({ type: 'npc-defense', seat: 'N', team: buyer.team });

const shop = events.filter(e => ['enter', 'wait', 'buy', 'leave'].includes(e.type));
assert.deepEqual(shop.map(e => e.type), ['enter', 'wait', 'buy', 'leave']);
const buy = shop[2];
assert.ok('cost' in buy && 'gold' in buy);
buy.privateNote = 'future field';
const input = { seats, events };
const before = structuredClone(input);
for (const viewer of ['N', 'W']) assert.deepEqual(visibleShopEvents(input, viewer), shop);

const { tick, type, seat, team, label, kind, count, units } = buy;
for (const viewer of ['S', 'E']) {
  assert.deepEqual(visibleShopEvents(input, viewer), [{ tick, type, seat, team, label, kind, count, units }]);
}
for (const viewer of [null, undefined, 'unknown', 'constructor', ['N']]) {
  assert.deepEqual(visibleShopEvents(input, viewer), []);
}
const allyWait = { type: 'wait', seat: 'S', team: 'B', cost: 80, gold: 10 };
const mixed = { seats, events: [shop[0], allyWait, buy] };
assert.deepEqual(visibleShopEvents(mixed, 'W'), [shop[0], buy]);
assert.deepEqual(visibleShopEvents(mixed, 'E'), [allyWait, { tick, type, seat, team, label, kind, count, units }]);
assert.deepEqual(input, before);
console.log('Shop visibility passed: self, teammate, enemies, invalid viewers and unchanged inputs.');
