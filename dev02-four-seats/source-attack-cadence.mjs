// OpenBW + the 2009 SPEED SCX. Regular weapon attacks start their clock at animation entry.
// Special orders (Scourge and the Scarab launcher) keep separate rules.
import { SHOP_TRIO_VERSION, SHOP_TRIO_WINDUP } from './new-shop-trio-stats.mjs';
export const SOURCE_ATTACK_VERSION=46;
// CLI-only candidate. Existing pages still select their original version.
export const EXTENDED_SOURCE_ATTACK_VERSION=52;
// From start-of-cooldown to projectile creation, or direct hit for melee.
// These frames were traced on the original SCX with a stationary legal target.
export const SOURCE_WINDUP=Object.freeze({
  dragoon:[7,1], hydralisk:[4,0],
});
// 2009 SPEED, pinned OpenBW stationary goldens. Offsets are from the
// cooldown start to first release (or first direct melee hit); NOT impact delays.
export const EXTENDED_SOURCE_WINDUP=Object.freeze({
  marine:[2,0], mutalisk:[0,0], archon:[4,4], wraith:[0,0],
  battlecruiser:[0,0], scout:[0,0], guardian:[0,0], valkyrie:[0,0],
  zealot:[3,2], firebat:[0,0], ultralisk:[4,4],
});
export function sourceWindupFor(kind,version) {
  if(version<SOURCE_ATTACK_VERSION)return undefined;
  if(version>=SHOP_TRIO_VERSION&&Object.hasOwn(SHOP_TRIO_WINDUP,kind))return SHOP_TRIO_WINDUP[kind];
  if(Object.hasOwn(SOURCE_WINDUP,kind))return SOURCE_WINDUP[kind];
  if(version>=EXTENDED_SOURCE_ATTACK_VERSION && Object.hasOwn(EXTENDED_SOURCE_WINDUP,kind))
    return EXTENDED_SOURCE_WINDUP[kind];
}
export const usesSourceCadence=(kind,version)=>!!sourceWindupFor(kind,version);

// Independent deterministic stream, so attack jitter cannot perturb purchase AI.
// The offset distribution follows the engine; the match-wide RNG call order does not.
export function nextSourceCooldown(u,nominal,seed) {
  const base=u.attackRng ?? (Math.imul(u.id,0x9e3779b9)^seed);
  const next=u.attackRng=(Math.imul(base,22695477)+1)>>>0;
  return Math.max(1,nominal+((next>>>16)&3)-1);
}
