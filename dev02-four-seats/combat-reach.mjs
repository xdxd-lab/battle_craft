// Combat geometry only. These rectangles never depend on a mesh, camera,
// damage class, flying height, heading or the enlarged ground movement footprint.
import { SPEED_WEB_PX } from './ground-occupancy.mjs';
import { WORLD_PER_PX } from './motion.mjs';
import { SHOP_TRIO_VERSION, SHOP_TRIO_STATS } from './new-shop-trio-stats.mjs';
import { KINDS, KIND_IDS, canTarget, weaponOf } from './roster.mjs';
import { SPEED_COMBAT_STATS,SPEED_COMBAT_STATS_FROM,speedRangeParts } from './speed-combat-stats.mjs';
export const UNIFIED_ATTACK_RANGE_FROM = 17;
export const DRAGOON_RANGE_TRIAL_FROM = 15;
export const DRAGOON_TRIAL_RANGE = 3.204;
export const SCOURGE_CONTACT_PX = 3;
export const ROAD_WEAPON_SCALE_FROM = 29;
export const weaponScaleFor = (version=0) => version>=ROAD_WEAPON_SCALE_FROM ? SPEED_WEB_PX : WORLD_PER_PX;
const speedRanges = Object.freeze(Object.fromEntries(Object.entries({
  marine:[160,160], dragoon:[192,192], mutalisk:[96,96], hydralisk:[160,160],
  archon:[64,64], wraith:[160,160], battlecruiser:[192,192], scout:[128,128],
  zealot:[15,0], firebat:[32,0], ultralisk:[25,0],
  scourge:[0,3], guardian:[256,0], valkyrie:[0,192], warbringer:[256,0],
}).map(([kind,px])=>[kind,Object.freeze(px)])));
export const effectiveWeaponRange = (version, kind, air = false) =>
  version >= ROAD_WEAPON_SCALE_FROM ? reachPx(kind,air,version)*weaponScaleFor(version) :
  version >= UNIFIED_ATTACK_RANGE_FROM && kind === 'scourge' ? (air ? SCOURGE_CONTACT_PX * WORLD_PER_PX : 0) :
  version >= DRAGOON_RANGE_TRIAL_FROM && kind === 'dragoon' ? DRAGOON_TRIAL_RANGE : weaponOf(kind, air).range;

// Source units.dat left/up/right/down, in source pixels around the sprite anchor.
// See research/BC-V6-WEAPON-BOXES-17.md for file hash, tested unit IDs and OpenBW lines.
export const DAT_EXTENTS = Object.freeze(Object.fromEntries(Object.entries({
  marine:[8,9,8,10], dragoon:[15,15,16,16], mutalisk:[22,22,21,21],
  hydralisk:[10,10,10,12], archon:[16,16,15,15], wraith:[19,15,18,14],
  battlecruiser:[37,29,37,29], scout:[18,16,17,15], scourge:[12,12,11,11],
  zealot:[11,5,11,13], firebat:[11,13,11,14], ultralisk:[19,16,18,15],
  guardian:[22,22,21,21], valkyrie:[24,16,24,20], warbringer:[16,16,15,15],
  ...Object.fromEntries(Object.entries(SHOP_TRIO_STATS).map(([k,v])=>[k,v.extents])),
}).map(([kind, d]) => [kind, Object.freeze(d)])));

// Map our continuous coordinates onto an integer sprite position, as after a
// fixed-point move in BW. The tiny tolerance only cancels conversion roundoff
// when generating an exact source pixel from a JS float, including below zero.
const pixel = (world,scale=WORLD_PER_PX) => Math.floor(world / scale + 1e-10);
export function weaponBoxPx(kind, x, z, version) { return weaponBoxFromExtents(DAT_EXTENTS[kind],x,z,version); }
export function weaponBoxFromExtents([l,t,r,b], x, z, version) {
  const scale=weaponScaleFor(version), px = pixel(x,scale), pz = pixel(z,scale);
  // OpenBW unit_sprite_bounding_box uses the OUTER box: +1 at right/bottom.
  return {l:px-l, t:pz-t, r:px+r+1, b:pz+b+1};
}
// OpenBW xy_length(int,int). Perform EACH division as nonnegative integer
// division, not one final rounding of a Euclidean or floating approximation.
export function bwLengthPx(dx, dz) {
  const hi = Math.max(dx,dz), lo = Math.min(dx,dz);
  return Math.floor(hi / 4) < lo
    ? hi - Math.floor(hi/16) + Math.floor(3*lo/8) - Math.floor(hi/64) + Math.floor(3*lo/256)
    : hi;
}
export function weaponGapPx(a,b) {
  return bwLengthPx(Math.max(0, a.l-b.r, b.l-a.r), Math.max(0, a.t-b.b, b.t-a.b));
}
export function pointWeaponGapPx(box,x,z,scale=WORLD_PER_PX) {
  const px=pixel(x,scale), pz=pixel(z,scale);
  return bwLengthPx(Math.max(0, box.l-px, px-box.r), Math.max(0, box.t-pz, pz-box.b));
}
export const rangeInPixels = (range,version) => Math.floor(range / weaponScaleFor(version) + 1e-10);
export const worldGap = (a,b,version) => weaponGapPx(weaponBoxPx(a.kind,a.x,a.z,version), weaponBoxPx(b.kind,b.x,b.z,version))*weaponScaleFor(version);

const mobileThresholds = Object.fromEntries(KIND_IDS.map(kind => [kind,
  [false,true].map(air => rangeInPixels(effectiveWeaponRange(UNIFIED_ATTACK_RANGE_FROM,kind,air)))]));
const speedSourceReach=Object.freeze(Object.fromEntries(Object.entries(SPEED_COMBAT_STATS).map(([kind,s])=>
  [kind,[speedRangeParts(s.unitId,false).effectivePx,speedRangeParts(s.unitId,true).effectivePx]])));
export const reachPx = (kind, air, version=0) =>
  version>=SHOP_TRIO_VERSION&&Object.hasOwn(SHOP_TRIO_STATS,kind) ? SHOP_TRIO_STATS[kind].weapons[air?"air":"ground"]?.rangePx??0 :
  version>=SPEED_COMBAT_STATS_FROM ? speedSourceReach[kind][+air] : version>=ROAD_WEAPON_SCALE_FROM ? speedRanges[kind][+air] : mobileThresholds[kind][+air];
export function scanWeaponTargets(u, units, boxes, aggroPx, locked, version=0) {
  const spec=KINDS[u.kind], here=boxes.get(u.id);
  // Hold a reachable wind-up. For a new target choose nearest reachable box
  // first (then nearest pursuable box); IDs make equal geometry deterministic.
  // This is the Web targeting policy, not BW's entire order/priority system.
  let active=null, nearest=null, bestGap=Infinity, nearestGap=Infinity;
  for (const o of units) {
    const air=KINDS[o.kind].air;
    if (o.hp<=0 || o.team===u.team || !canTarget(spec,air)) continue;
    const gap=weaponGapPx(here,boxes.get(o.id));
    const reach=reachPx(u.kind,air,version);
    // Keep the old pursuit limit, but never filter a legal firing position.
    if (gap>(version>=ROAD_WEAPON_SCALE_FROM ? Math.max(aggroPx,reach) : aggroPx)) continue;
    if (gap<=reach) {
      if (o===locked) return {foe:o, inReach:true};
      if (gap<bestGap || (gap===bestGap && o.id<active.id)) {active=o;bestGap=gap;}
    } else if (gap<nearestGap || (gap===nearestGap && o.id<nearest.id)) {nearest=o;nearestGap=gap;}
  }
  return {foe:active??nearest, inReach:active!==null};
}

// Measured with OpenBW 4b046d5, Blizzard's DAT and the SPEED roster IDs.
// This is the shared mobile acquisition envelope, not the range of either gun.
// OpenBW first uses max(DAT, floor(base ground/air weapon range / 32)), then
// applies intrinsic hero increases: Fenix +2 tiles; Alan Schezar +3 tiles.
export const SOURCE_TARGET_PRIORITY_VERSION = 62;
export const SOURCE_ACQUIRE_TILES = Object.freeze({
  marine:5, dragoon:6, mutalisk:3, hydralisk:5, archon:3, wraith:5,
  battlecruiser:6, scout:4, scourge:3, guardian:8, valkyrie:6, warbringer:8,
  zealot:3, firebat:3, ultralisk:3, corsair:9, goliath:8, zergling:3,
});
const threatTiers = Object.freeze(Object.fromEntries(Object.entries(KINDS).map(([kind,spec])=>
  [kind,[canTarget(spec,false)?0:spec.targets.length?2:3,canTarget(spec,true)?0:spec.targets.length?2:3]])));
const acquirePx = Object.freeze(Object.fromEntries(Object.entries(SOURCE_ACQUIRE_TILES).map(([kind,t])=>[kind,32*t])));
// Only used with integer rectangles from weaponBoxPx/weaponBoxFromExtents.
function boxInsideAcquire(here,other,max) {
  const dx=Math.max(0,here.l-other.r,other.l-here.r);
  if (dx>max) return false;
  const dz=Math.max(0,here.t-other.b,other.t-here.b);
  if (dz>max) return false;
  return !(bwLengthPx(dx,dz)>max);
}
const sourceMobileReach = Object.freeze(Object.fromEntries(Object.entries(KINDS).map(([kind])=>
  [kind,[reachPx(kind,false,SOURCE_TARGET_PRIORITY_VERSION),reachPx(kind,true,SOURCE_TARGET_PRIORITY_VERSION)]])));

// Mobile AttackMove approximation. OpenBW filters essentially the same aimable
// targets (with additional fog, invisibility, disabled-unit and worker rules
// not represented by the web roster). Its equal-tier score is integer sprite
// center distance, not box gap. Web resolves exact ties by replay-stable ID.
// No targeting change here for autonomous towers, the scripted structure
// fallback, Scourge's own state machine or a Scarab after launch.
// These records live only during the planning pass. Retain the unit reference:
// HP and allegiance are eligibility checks, not frozen snapshot fields. Keep
// roster order; Scourge and legacy acquisition take their original paths.
export function prepareSourceTargetRows(units, boxes) {
  return units.map(unit=>{
    const box=boxes.get(unit.id), extent=DAT_EXTENTS[unit.kind];
    return {unit, box, cx:box.l+extent[0], cz:box.t+extent[1],
      air:KINDS[unit.kind].air, tiers:threatTiers[unit.kind]};
  });
}
// Research-only exact row-group rejection. Preserve all live checks, roster order,
 // the original integer distance, and every acquired target.
 export function prepareSourceTargetBlocks(rows) {
   const blocks=[];
   for(let i=0;i<rows.length;i+=32) {
     const end=Math.min(rows.length,i+32);
     let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
     for(let j=i;j<end;j++){const x=rows[j].box;l=Math.min(l,x.l);t=Math.min(t,x.t);r=Math.max(r,x.r);b=Math.max(b,x.b);}
     blocks.push({rows:rows.slice(i,end),box:{l,t,r,b}});
   }
   return blocks;
 }
 const sourceEligible=(spec,team,t)=>!!t&&t.hp>0&&t.team!==team&&canTarget(spec,KINDS[t.kind].air);
export function scanSourceTargets(u, units, boxes, locked, previous, stepRows) {
  const spec=KINDS[u.kind], team=u.team, here=boxes.get(u.id), max=acquirePx[u.kind], reach=sourceMobileReach[u.kind];
  const domain=+spec.air;
  if (sourceEligible(spec,team,locked)&&weaponGapPx(here,boxes.get(locked.id))<=reach[+KINDS[locked.kind].air])
    return {foe:locked,inReach:true};
  const prevGap=sourceEligible(spec,team,previous)?weaponGapPx(here,boxes.get(previous.id)):Infinity;
  const keep=prevGap<=max;
  const prevInRange=keep&&prevGap<=reach[+KINDS[previous.kind].air];
  const prevRank=keep?threatTiers[previous.kind][domain]:Infinity;
  // Do not exchange an existing valid top threat for a closer one simply
  // because it stepped nearer. Release/wind-up still use actual weapon range.
  if(prevInRange&&prevRank===0)return {foe:previous,inReach:true};
  let best=null, bestRank=Math.max(prevRank,prevInRange?0:1);
  let bestDist=Infinity, bestBox=null;
  const [ul,ut]=DAT_EXTENTS[u.kind], cx=here.l+ul, cz=here.t+ut;
  const hitsAir=canTarget(spec,true), hitsGround=canTarget(spec,false);
  // Standalone probes may call without a shared per-step provider.
  const supply=stepRows ? stepRows(team) : prepareSourceTargetRows(units,boxes);
  // The baseline provider returns rows. The candidate provider returns ordered
  // contiguous groups. Bounding the union is conservative even at inclusive
  // contact and even with strongly different extents.
  const groups=supply.length && supply[0].rows ? supply : [{rows:supply,box:null}];
  for(const group of groups) {
    const b=group.box;
    if(b && Math.max(0,here.l-b.r,b.l-here.r)>max)continue;
    if(b && Math.max(0,here.t-b.b,b.t-here.b)>max)continue;
    for(const row of group.rows){
    const o=row.unit;
    if(!(o.hp>0) || o.team===team || !(row.air?hitsAir:hitsGround))continue;
    const tier=row.tiers[domain];
    // Retain a still-acquired non-top target unless a better threat appears.
    if(tier>bestRank || (keep&&!best&&tier===bestRank))continue;
    if(!boxInsideAcquire(here,row.box,max))continue;
    const center=bwLengthPx(Math.abs(row.cx-cx),Math.abs(row.cz-cz));
    if(tier<bestRank || center<bestDist || (center===bestDist&&o.id<best.id)){
      best=o;bestRank=tier;bestDist=center;bestBox=row.box;
    }
  }
  }
  return best ? {foe:best,inReach:weaponGapPx(here,bestBox)<=reach[+KINDS[best.kind].air]} : {foe:keep?previous:null,inReach:prevInRange};
}
