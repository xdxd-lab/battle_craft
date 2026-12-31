import assert from 'node:assert/strict';
import { replay } from './sim.mjs';
import { MAX_BYTES, verifyRecord } from './verify-record.mjs';

const base = { version: 67, seed: 0, bots: ['N', 'W', 'E'], ticks: 5, commands: [] };
const command = (type, args = {}) => ({ tick: 1, seat: 'S', type, ...args });
const shop = command('shop', { index: 0 });
function exported(options) {
  const record = { ...base, ...options };
  return { ...record, digest: replay(record).final };
}
const sample = exported({ commands: [shop, shop] });
const check = r => verifyRecord(JSON.stringify(r));
const invalid = (code, patch) => {
  const result = check({ ...sample, ...patch });
  assert.equal(result.ok, false);
  assert.equal(result.code, code, JSON.stringify(patch));
};

for (const [version, commands] of [
  [1, [command('stop')]], [8, [command('goal', { x: -1.2, z: 0 })]],
  [11, [command('tower')]], [16, [command('special', { power: 'clear' })]],
  [18, [shop, shop, command('tower', { kind: 'photon' })]],
  [67, [command('dir', { x: 0, z: 0 }), command('repair'), command('special', { power: 'control' }), shop]],
  [68, [shop, command('stop')]], [69, [shop, command('stop')]], [70, [shop, command('stop')]], [71, [shop, command('stop')]], [72, [shop, command('stop')]], [73, [shop, command('stop')]], [74, [shop, command('stop')]], [75, [shop, command('stop')]], [76, [shop, command('stop')]], [77, [shop, command('stop')]], [78, [shop, command('stop')]], [79, [shop, command('stop')]],
]) {
  const record = exported({ version, commands, seed: 0xffffffff });
  const result = check(record);
  assert.equal(result.ok, true);
  assert.equal(result.actual, record.digest);
}
assert(check(exported({ ticks: 0 })).ok);
assert(check(sample).ok);
assert.equal(verifyRecord('{').code, 'json');
assert.equal(verifyRecord(' '.repeat(MAX_BYTES + 1)).code, 'size');
for (const x of [null, [], 'text', {}, sample, 1]) assert.equal(verifyRecord(x).ok, false);
invalid('format', { digest: undefined });
invalid('format', { unknown: 1 });
for (const version of [0, 26, 27, 80, '67', 1.2]) invalid('version', { version });
for (const seed of [-1, 1.5, 2**32, '1', null]) invalid('seed', { seed });
for (const bots of [['N', 'N'], ['Q'], null, 'N']) invalid('bots', { bots });
for (const ticks of [-1, 54001, 1.5, '5']) invalid('ticks', { ticks });
invalid('digest', { digest: '0000000G' });
invalid('commands', { commands: {} });
for (const c of [
  null, [], { ...shop, tick: 0 }, { ...shop, tick: 1.5 }, { ...shop, tick: 6 },
  { ...shop, seat: 'N' }, { ...shop, seat: 'Z' }, { ...shop, index: 999 },
  { ...shop, index: '1' }, { ...shop, extra: true }, command('goal', { x: 1 }),
  command('dir', { x: null, z: 1 }), command('tower'), command('tower', { kind: '__proto__' }),
  command('special', { power: 'constructor' }), command('bogus'),
]) invalid('command', { commands: [c] });
invalid('command', { commands: [{ ...shop, tick: 2 }, shop] });
for (const [version, c] of [[10, command('tower')], [15, command('special', { power: 'clear' })],
  [17, shop], [48, command('repair')]]) invalid('command', { version, commands: [c] });
invalid('mismatch', { seed: 1 });
invalid('mismatch', { commands: [shop] });
// A defeated seat's ignored input could otherwise leave a matching digest.
const idle = { version: 1, seed: 20261126, bots: ['N', 'W', 'E'], commands: [] };
const match = replay(idle);
const fall = match.log.find(e => e.type === 'fall' && e.seat === 'S');
assert(fall && fall.tick < match.state.tick);
const lastInput = { ...idle, ticks: match.state.tick, digest: match.final };
invalid('command', { ...lastInput, commands: [command('stop', { tick: fall.tick + 1 })] });
const ended = replay({ version: 1, bots: [], seed: 1, commands: [] });
assert.equal(ended.state.mode, 'end');
const full = { version: 1, bots: [], seed: 1, commands: [], ticks: ended.state.tick, digest: ended.final };
assert(check(full).ok);
invalid('ended', { ...full, ticks: full.ticks + 1 });
console.log('Record verification: historical and current exports, input validation, digest and end tick passed.');
