// Classic completed units with the DAT "Regenerates HP" flag, backed by the
// actual SPEED shop IDs. Do not infer from race/display names alone.
export const SOURCE_REGENERATION_VERSION = 66;
export const SOURCE_HP_REGEN_256 = 4;
export const SOURCE_HP_REGEN_KINDS = Object.freeze({
  mutalisk:55, hydralisk:53, scourge:47, guardian:44, ultralisk:48, zergling:54,
});
export const SOURCE_TOWER_HP_REGEN_KINDS = Object.freeze({spore:144,sunken:146});
export function hpRegenPerFrame256(kind, version, oldValue=0) {
  return version >= SOURCE_REGENERATION_VERSION && Object.hasOwn(SOURCE_HP_REGEN_KINDS,kind) ? SOURCE_HP_REGEN_256 : oldValue;
}
