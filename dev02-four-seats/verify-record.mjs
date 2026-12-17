// Validate the exported JSON before passing it to the unchanged replay engine.
import { createSim, replay, SEAT_IDS, padsFor, FIELD_CONTROLS_VERSION } from './sim.mjs';
import { DEFENSE_VERSION, TOWER_VARIANTS_VERSION, towerSpec } from './defense-tower.mjs';
import { SPECIAL_POWER_VERSION, SPECIAL_POWER_COSTS } from './special-powers.mjs';
import { BUILDING_REPAIR_VERSION } from './building-repair.mjs';

export const MAX_BYTES = 4 * 1024 * 1024;
const MAX_TICKS = 30 * 60 * 30; // replay()'s default horizon
const fail = (code, message) => ({ ok: false, code, message });
const integer = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const fields = (x, keys) => Object.keys(x).length === keys.length && keys.every(k => Object.hasOwn(x, k));

function validCommand(c, version) {
  const shape = (...args) => fields(c, ['tick', 'seat', 'type', ...args]);
  switch (c.type) {
    case 'goal':
    case 'dir':
      return shape('x', 'z') && Number.isFinite(c.x) && Number.isFinite(c.z);
    case 'stop':
      return shape();
    case 'shop':
      return version >= FIELD_CONTROLS_VERSION && shape('index') &&
        Number.isInteger(c.index) && !!padsFor(version)[c.index]?.kind;
    case 'tower':
      if (version < DEFENSE_VERSION) return false;
      return version < TOWER_VARIANTS_VERSION ? shape()
        : shape('kind') && typeof c.kind === 'string' && !!towerSpec(version, c.kind);
    case 'special':
      return version >= SPECIAL_POWER_VERSION && shape('power') &&
        typeof c.power === 'string' && Object.hasOwn(SPECIAL_POWER_COSTS, c.power);
    case 'repair':
      return version >= BUILDING_REPAIR_VERSION && shape();
    default:
      return false;
  }
}

export function verifyRecord(json) {
  if (typeof json !== 'string') return fail('format', '請提供 JSON 文字。');
  if (json.length > MAX_BYTES || new TextEncoder().encode(json).length > MAX_BYTES)
    return fail('size', '紀錄超過 4 MiB。');
  let record;
  try { record = JSON.parse(json); }
  catch { return fail('json', '無法解析 JSON，請選擇下載的對局紀錄。'); }
  if (!object(record) || !fields(record, ['version', 'seed', 'bots', 'commands', 'ticks', 'digest']))
    return fail('format', '紀錄欄位不完整或含有未知欄位。');
  const { version, seed, bots, commands, ticks, digest } = record;
  if (!Number.isSafeInteger(version)) return fail('version', '模擬版本必須是整數。');
  if (!integer(seed, 0, 0xffffffff)) return fail('seed', '種子必須是 32 位元無號整數。');
  if (!Array.isArray(bots) || bots.length > SEAT_IDS.length ||
      !bots.every(id => SEAT_IDS.includes(id)) || new Set(bots).size !== bots.length)
    return fail('bots', '電腦席位無效或重複。');
  if (!integer(ticks, 0, MAX_TICKS)) return fail('ticks', '可驗證的步數為 0 至 54000。');
  if (typeof digest !== 'string' || !/^[0-9a-f]{8}$/.test(digest))
    return fail('digest', '摘要必須是 8 位小寫十六進位字串。');
  if (!Array.isArray(commands)) return fail('commands', '指令必須是陣列。');
  // Supported simulation IDs have gaps. Let createSim check its own registry.
  try { createSim({ version, seed, bots }); }
  catch (e) {
    if (e instanceof RangeError) return fail('version', '不支援這個模擬版本。');
    throw e;
  }
  let previous = 1;
  for (const [i, c] of commands.entries()) {
    // Multiple inputs on the same tick are ordered, including a second tap to cancel.
    if (!object(c) || !integer(c.tick, previous, ticks) || !SEAT_IDS.includes(c.seat) ||
        bots.includes(c.seat) || !validCommand(c, version))
      return fail('command', `第 ${i + 1} 筆指令的步數、席位、類型或參數無效。`);
    previous = c.tick;
  }
  const { state, final, log } = replay(record);
  if (state.tick !== ticks) return fail('ended', `對局已在第 ${state.tick} 步結束，紀錄步數超出終局。`);
  // A seat can act on its last tick, before core damage is resolved.
  const falls = new Map(log.filter(e => e.type === 'fall').map(e => [e.seat, e.tick]));
  const late = commands.findIndex(c => falls.has(c.seat) && c.tick > falls.get(c.seat));
  if (late >= 0) return fail('command', `第 ${late + 1} 筆指令來自已失守的席位。`);
  const summary = { version, seed, ticks, expected: digest, actual: final };
  return final === digest
    ? { ok: true, ...summary, winner: state.winner }
    : { ...fail('mismatch', '摘要不符。不同執行環境的數值差異也可能影響結果。'), ...summary };
}
