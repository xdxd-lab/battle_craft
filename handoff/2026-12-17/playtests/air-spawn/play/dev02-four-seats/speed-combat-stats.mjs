// 2009 Gamez SPEED (verified SCX and CHK hashes in the accompanying research).
// UNIT/weapon values are paired by the actual unit generated in TRIG, not a
// shop label or an ordinary melee unit that looks similar.
export const SPEED_COMBAT_STATS_FROM = 32;

// Unit rows: generated ID, HP, shields, armor, ground or sole weapon, air weapon.
// Weapon rows: weapon ID, UNIx base damage, UNIx damage increment, engine cooldown.
// UNIx damage increments are retained as evidence, not applied at level zero.
const rows = {
  marine:        [20,  300,0, 0,[  1,  50,0,15]],
  dragoon:       [78,  720,0, 0,[ 67, 180,0,22]],
  mutalisk:      [55,  750,0, 0,[ 49, 125,0,30]],
  hydralisk:     [53,  500,0, 0,[ 39, 100,0,15]],
  archon:        [76, 1250,0, 0,[ 71, 125,0,20]],
  wraith:        [21,  720,0, 0,[ 18, 180,0,30],[ 17,  60,0,22]],
  battlecruiser: [28, 1400,0, 0,[ 23, 175,3,22],[ 24, 200,3,22]],
  scout:         [88,  800,0, 0,[114,  60,0,30],[115,  90,0,22]],
  scourge:       [47, 7500,0,10,[ 55,2000,0, 1]],
  guardian:      [44, 1500,0, 5,[ 46, 600,2,30]],
  valkyrie:      [58,  500,0, 2,[103, 105,1,64]],
  zealot:         [77,  800,0, 0,[ 65, 100,0,22]],
  firebat:        [10,  600,0, 0,[ 26,  75,0,22]],
  ultralisk:      [48, 1200,0, 0,[ 41, 200,0,15]],
  warbringer:    [81, 1200,0, 0,[ 82, 300,0,null]], // Scarab damage; its own 1-frame weapon is not the launcher's interval.
};
export const SPEED_PYLON_EXTENTS = Object.freeze([16,12,16,20]);
const explosiveWeapons = new Set([17,24,39,67,103,115]);
const asWeapon = ([weaponId, damage, upgradeDamage, cooldown]) => Object.freeze({
  weaponId, damage, upgradeDamage, attack: weaponId===26 ? "C" : explosiveWeapons.has(weaponId) ? "E" : "N", ...(cooldown!==null?{cooldown}:{}),
});
export const SPEED_COMBAT_STATS = Object.freeze(Object.fromEntries(
  Object.entries(rows).map(([kind,[unitId,hp,shield,plate,ground,air]])=>[
    kind,Object.freeze({unitId,hp,shield,plate,ground:asWeapon(ground),...(air?{air:asWeapon(air)}:{})}),
  ]),
));
export const SPEED_TOWER_STATS = Object.freeze({
  photon:Object.freeze({hp:6000,shield:6000,plate:60,damage:600}),
  spore:Object.freeze({hp:6000,shield:0,plate:60,damage:800}),
  sunken:Object.freeze({hp:6000,shield:0,plate:60,damage:1200}),
});

// PUPx: one-level effects already researched by all four seats. The damage,
// body armor, and shield-armor techs start at zero and have no purchase route.
const preloaded = new Set([16,17,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,
  36,37,38,39,40,41,42,43,44,47,49,51,52,53,54]);
export const speedStartingLevel = techId => +preloaded.has(techId);

// DAT base ranges by actual generated ID, in source pixels.
// ID 81 is the launcher's range, not the weapon range of the Scarab itself.
const sourceRanges = {
  20:[160,160], 78:[128,128], 55:[96,96], 53:[160,160], 76:[64,64],
  21:[160,160], 28:[192,192], 88:[128,128], 47:[0,3], 44:[256,0],
  58:[0,192], 81:[256,0],
  77:[15,0], 10:[32,0], 48:[25,0],
  0:[128,128], 66:[128,128], 38:[128,128], 3:[192,160], 17:[160,160],
};
const rangeResearch = {0:[16,32],66:[33,64],38:[30,32],3:[54,96]};
export function speedRangeParts(unitId,air,levelOf=speedStartingLevel){
  const basePx=sourceRanges[unitId][+air];
  const researched=unitId===3&&!air?undefined:rangeResearch[unitId];
  const researchPx=researched ? researched[1] * +(levelOf(researched[0])>0) : 0;
  // Fenix and Alan Schezar do not double-count the owner's respective tech.
  const intrinsicPx=unitId===78?64:unitId===17&&air?96:0;
  return {basePx,researchPx,intrinsicPx,effectivePx:basePx+researchPx+intrinsicPx};
}

const weaponTech={1:7,67:13,49:12,39:11,71:13,18:9,17:9,23:9,24:9,
  114:14,115:14,55:60,46:12,103:9,82:35,65:13,26:7,41:10};
const bodyArmorTech={20:0,78:5,55:4,53:3,76:5,21:2,28:2,88:6,47:4,44:4,58:2,81:5,77:5,10:0,48:3};
export function speedAttackParts(spec,levelOf=speedStartingLevel){
  const base=spec.damage, research=spec.upgradeDamage*levelOf(weaponTech[spec.weaponId]);
  return {base,research,effective:base+research};
}
export function speedArmorParts(spec,levelOf=speedStartingLevel){
  const base=spec.plate, research=levelOf(bodyArmorTech[spec.unitId])+(spec.unitId===48?2*+(levelOf(52)>0):0);
  return {base,research,effective:base+research,shieldArmor:levelOf(15),shieldCapacity:spec.shield};
}
