// OpenBW + the 2009 SPEED SCX. Regular weapon attacks start their clock at animation entry.
// Special orders (Scourge and the Scarab launcher) keep separate rules.
export const SOURCE_ATTACK_VERSION=46;
// From start-of-cooldown to projectile creation, or direct hit for melee.
// These frames were traced on the original SCX with a stationary legal target.
export const SOURCE_WINDUP=Object.freeze({
  dragoon:[7,1], hydralisk:[4,0],
});
export const usesSourceCadence=(kind,version)=>version>=SOURCE_ATTACK_VERSION&&Object.hasOwn(SOURCE_WINDUP,kind);

// Independent deterministic stream, so attack jitter cannot perturb purchase AI.
// The offset distribution follows the engine; the match-wide RNG call order does not.
export function nextSourceCooldown(u,nominal,seed) {
  const base=u.attackRng ?? (Math.imul(u.id,0x9e3779b9)^seed);
  const next=u.attackRng=(Math.imul(base,22695477)+1)>>>0;
  return Math.max(1,nominal+((next>>>16)&3)-1);
}
