// DEV02 四席固定步模擬。純資料：不碰 DOM、Three.js、Math.random、Date。版本 8 的移動才使用三角函式。
// 同一組設定與指令在任何地方重跑都得到相同狀態；呈現層只讀不寫。
import { SPEED_OFFERS, SPEED_TRIO_OFFERS } from './speed-offers.mjs';
import * as L from '../dev05-layout/layout.mjs';
import { sourceBaseArms } from './speed-base-layout.mjs';
import { ARENA, ARENA_V8 } from './arena.mjs';
import { KINDS, CORE, PYLON_CORE, PYLON_CORE_FROM, framesAt, unitStats, rosterFor, EXPANSION_VERSION, SPEED_COMBAT_STATS_FROM, MELEE_TRIO_VERSION, SHOP_TRIO_VERSION } from './roster.mjs';
import { DRAGOON_TRACK_RANGE_FROM, DRAGOON_RANGE_TRIAL_FROM, SCARAB_BUILDING_SPLASH_VERSION, WARBRINGER_FIDELITY_VERSION, DEFEAT_RESIDUAL_VERSION, ARCHON_STRUCTURE_SPLASH_VERSION, HALO_BULLET_CAP_VERSION, TOWER_ESCAPE_VERSION, stepRoster } from './combat.mjs';
export { DRAGOON_TRACK_RANGE_FROM, DRAGOON_RANGE_TRIAL_FROM, DRAGOON_TRIAL_RANGE, effectiveWeaponRange, SCARAB_BUILDING_SPLASH_VERSION, WARBRINGER_FIDELITY_VERSION, DEFEAT_RESIDUAL_VERSION, ARCHON_STRUCTURE_SPLASH_VERSION, HALO_BULLET_CAP_VERSION } from './combat.mjs';
import { UNIFIED_ATTACK_RANGE_FROM, ROAD_WEAPON_SCALE_FROM, DAT_EXTENTS, weaponScaleFor } from './combat-reach.mjs';
import { reserveAirWave, sourceAirPrefix, SPEED_AIR_SPAWN_VERSION, SPEED_AIR_PLACEMENT_VERSION } from './air-spawn.mjs';
export { SPEED_AIR_SPAWN_VERSION, SPEED_AIR_PLACEMENT_VERSION };
export { UNIFIED_ATTACK_RANGE_FROM, ROAD_WEAPON_SCALE_FROM } from './combat-reach.mjs';
import { SOURCE_ATTACK_VERSION, EXTENDED_SOURCE_ATTACK_VERSION } from './source-attack-cadence.mjs';
export { SOURCE_ATTACK_VERSION, EXTENDED_SOURCE_ATTACK_VERSION };
import { SPEED_LOCOMOTION_VERSION } from './motion.mjs';
export { SPEED_LOCOMOTION_VERSION };
import { createGroundOccupancy, movementExtents } from './ground-occupancy.mjs';

import { DEFENSE_VERSION, VISIBILITY_VERSION, DEFENSE_TUNING_VERSION, TOWER_VARIANTS_VERSION, SPEED_PURCHASED_TOWERS_FROM, ONCE_PER_TOWER_KIND_VERSION, TOWER_THREAT_VERSION, buyTower, openingTowers, fixedGroundBuildings } from './defense-tower.mjs';
import { chooseBotSpecial, BOT_TACTICS_VERSION, BOT_SPECIAL_REVIEW_TICKS } from './bot-special.mjs';
export { BOT_TACTICS_VERSION };
import { chooseDefense, hasDefenseThreat } from './bot-defense.mjs';
import { GLOBAL_SPECIAL_POWER_FROM, SPECIAL_POWER_VERSION, PLAYABLE_JUNCTION_RADIUS, scaleCoins, applySpecialPower } from './special-powers.mjs';
import { shopRetreatPath } from './shop-retreat.mjs';
import { TRIO_SHOP_HOME, TRIO_SHOP_PAD_RADIUS, trioShopPositions, trioShopDim } from './shop-trio-layout.mjs';
export { SHOP_TRIO_VERSION };
import { WARBRINGER_CAPACITY } from './expansion-weapons.mjs';
import { refillSpeedScarabs, speedScarabRefillFrame, SPEED_SCARAB_REFILL_FROM } from './speed-scarab-refill.mjs';
import { SPEED_FIXED_DEFENSE_FROM } from './speed-fixed-defense.mjs';
export { SPEED_FIXED_DEFENSE_FROM };
import { BUILDING_REPAIR_VERSION, repairBuildings } from './building-repair.mjs';
export { BUILDING_REPAIR_VERSION };
import { PROBE_CURVE_VERSION, curveDeposit } from './probe-income-curve.mjs';
export { PROBE_CURVE_VERSION };

export const HZ = 30;
export const FIELD_CONTROLS_VERSION = 18;
export const RESERVE_SPAWN_VERSION = 36;
export const LONG_SHOP_VERSION = 20;
export const SPEED_SHOP_VERSION = 22;
export const SPEED_INCOME_VERSION = 23;
export const BONUS_INCOME_VERSION = 25;
export const SPEED_PAIRED_INCOME_VERSION = 60;
export const PROBE_INCOME_VERSION = 48; // 47 was used for an unpublished attack candidate.
export const OCCUPANCY_VERSION = 28; // 26/27 only identify the A/B range-lab experiments
export const SHOP_FIX_VERSION = 21; // Keep v20 replay outcomes unchanged.
import { SCOURGE_PURSUIT_VERSION } from './scourge-pursuit.mjs';
export { SCOURGE_PURSUIT_VERSION };
import { SCARAB_ROUTING_VERSION } from './scarab-routing.mjs';
import { SCARAB_EARLY_CONTACT_VERSION } from './scarab-contact.mjs';
export { SCARAB_ROUTING_VERSION, SCARAB_EARLY_CONTACT_VERSION };
import { SCARAB_PREDICTION_VERSION } from './scarab-prediction.mjs';
export { SCARAB_PREDICTION_VERSION };
import { PIXEL_COHERENCE_VERSION } from './pixel-coherence.mjs';
export { PIXEL_COHERENCE_VERSION };
export const VERSION = 10; // 1、2：單一突擊機；3：BC01 三兵種；4：同 3，可通行道路加寬 10%；5：同 4，開場金幣×4、收入×2、陸戰隊售價×1.5；6：同 5，加刺蛇、破壞能、死靈式戰機，每席六座信標；7：同 6，加戰鬥巡洋艦、斥候、自殺蟲，九座信標、每次收入×3、基礎護甲生效；8：戰鬥巡洋艦每次 3 艘、收入 4.5 金／0.625 秒、核心耐久×3；9：佔位、空軍慢慢散開、起手；10：九兵種發射和命中（舊版保留供重播）
// 以下皆為原型數值。標 v5 者沿用 v5，其餘為本輪暫定。
export const RULES = {
  startGold: 12, incomeEvery: 30, purchaseGap: 15, // v5：12 金起始、每秒 1 金、兩次購買至少 0.5 秒
  coreHp: 120, unitHp: 3, unitSpeed: .078, unitRange: 1.62, unitCooldown: 24, unitDamage: 1, commanderSpeed: .22, // v5（核心血量 v5 為 60）
  padRadius: 1.6,     // v5 為 2.25；DEV05 信標較密
  aggro: 5,           // 平面距離內主動接敵
  spacing: .95,       // 部隊間距
  overtimeAt: 30 * 60 * 8, overtimeEvery: 60, // 8 分鐘起所有核心每 2 秒過載扣 1，保證終局
  coreRadius: 4.6, spawnRadial: ARENA.spawnRadial, laneHalf: 3.6, junction: PLAYABLE_JUNCTION_RADIUS, platform: ARENA.platformWalkRadius,
};
// 信標位置以北席本地座標相對購買區中心
const place = (pads, positions = ARENA.shopPadPositions) => pads.map((pad, i) => {
  const [x, z] = positions[i];
  return { ...pad, x, z };
});
const PADS_V2 = place([
  { cost: 5, count: 1, label: '單兵部署' }, // v5 價格
  { cost: 12, count: 3, label: '編隊部署' },
  { locked: true, label: '未開放' },
  { locked: true, label: '未開放' },
]);
// 版本 5 經濟：以版本 3、4 的值乘上倍率。7.5 金不取整；金幣只會是 0.5 的倍數，二進位浮點可精確表示。
export const ECONOMY = { startGold: RULES.startGold * 4, incomeEvery: RULES.incomeEvery / 2, costs: { marine: KINDS.marine.cost * 1.5 } };
const ECONOMY_V7 = { ...ECONOMY, income: 3 }; // 版本 7：每次發放金額×3（間隔、起始金幣不變）
// 版本 8 以舊版 15 步 × 5/4 = 18.75 步為週期，不把每次間隔單獨取整。
const ECONOMY_V8 = { ...ECONOMY_V7, income: ECONOMY_V7.income * 1.5, incomeEvery: ECONOMY_V7.incomeEvery * 1.25 };
// v16 redenominates the ongoing economy; payout cadence and purchase cooldown stay intact.
const ECONOMY_V16 = {
  ...ECONOMY_V8,
  startGold: scaleCoins(SPECIAL_POWER_VERSION, ECONOMY_V8.startGold),
  income: scaleCoins(SPECIAL_POWER_VERSION, ECONOMY_V8.income),
  costs: Object.fromEntries(rosterFor(SPECIAL_POWER_VERSION).map(kind =>
    [kind, scaleCoins(SPECIAL_POWER_VERSION, ECONOMY_V8.costs[kind] ?? KINDS[kind].cost)])),
};
const ECONOMY_V19 = {...ECONOMY_V16,costs:Object.fromEntries(rosterFor(EXPANSION_VERSION).map(kind =>
  [kind, ECONOMY_V16.costs[kind] ?? scaleCoins(EXPANSION_VERSION,KINDS[kind].cost)]))};
const ECONOMY_V22={...ECONOMY_V19,costs:Object.freeze(Object.fromEntries(
  Object.entries(SPEED_OFFERS).map(([kind,offer])=>[kind,offer.cost])))};
// 2009 SPEED base payout: first pass near the start, then 31 Brood War
// frames × 42 ms at Fastest; retained from v6-6.
const SPEED_INCOME_PERIOD_MS = 31 * 42;
const ECONOMY_V23 = {...ECONOMY_V22, startGold: 0, income: 35, incomeFirst: 2, incomeEvery: SPEED_INCOME_PERIOD_MS * HZ / 1000};
// Separate fixed clock approximates the 2009 observed trigger schedule;
// it neither changes +35 nor models native trigger contention.
const ECONOMY_V25 = {...ECONOMY_V23, bonusIncome:75, bonusFirstMs:1083*42, bonusEveryMs:1112*42};
// The 2009 OpenBW grouped probe mean is approximated uniformly per seat.
const ECONOMY_V48 = Object.freeze({...ECONOMY_V25, probeIncome:23, probeFirstTick:6*HZ, probeEveryTicks:HZ});
export { EXPANSION_VERSION };
const ECONOMY_V51 = Object.freeze({...ECONOMY_V25, probeCurve:true});
// #59 keeps its two-payout rhythm; 1,508 ms per pair fits the original
// sampled mean without recreating engine-wide wait-trigger scheduling.
const SPEED_PAIRED_FIRST_MS = 2 * 42, SPEED_PAIRED_CYCLE_MS = 1508, SPEED_PAIRED_SECOND_MS = 31 * 42;
const ECONOMY_V60 = Object.freeze({...ECONOMY_V51, incomeFirst: Math.ceil(SPEED_PAIRED_FIRST_MS * HZ / 1000),
  incomeEvery: SPEED_PAIRED_CYCLE_MS * HZ / 2000, pairedIncome:true});
function pairedIncomeDue(tick) {
  const age = tick * 1000 - SPEED_PAIRED_FIRST_MS * HZ;
  if (age < 0) return false;
  const phase = age % (SPEED_PAIRED_CYCLE_MS * HZ);
  const second = SPEED_PAIRED_SECOND_MS * HZ;
  return phase < 1000 || (phase >= second && phase < second + 1000);
}
const ECONOMY_V61 = Object.freeze({...ECONOMY_V60, costs:Object.freeze({
  ...ECONOMY_V60.costs, ...Object.fromEntries(Object.entries(SPEED_TRIO_OFFERS).map(([kind,p])=>[kind,p.cost])),
})});
export const economyFor = version => {
  if (version >= SHOP_TRIO_VERSION) return ECONOMY_V61;
  if (version >= SPEED_PAIRED_INCOME_VERSION) return ECONOMY_V60;
  if (version >= PROBE_CURVE_VERSION) return ECONOMY_V51;
  if (version >= PROBE_INCOME_VERSION) return ECONOMY_V48;
  if (version >= BONUS_INCOME_VERSION) return ECONOMY_V25;
  if (version >= SPEED_INCOME_VERSION) return ECONOMY_V23;
  if (version >= SPEED_SHOP_VERSION) return ECONOMY_V22;
  if (version >= EXPANSION_VERSION) return ECONOMY_V19;
  if (version >= SPECIAL_POWER_VERSION) return ECONOMY_V16;
  if (version >= 8) return ECONOMY_V8;
  if (version >= 7) return ECONOMY_V7;
  if (version >= 5) return ECONOMY;
  return { startGold: RULES.startGold, incomeEvery: RULES.incomeEvery, costs: {} };
};
export const padRadiusFor = version => version >= SHOP_TRIO_VERSION ? TRIO_SHOP_PAD_RADIUS : version >= EXPANSION_VERSION ? 1.2 : version >= 7 ? 1.35 : RULES.padRadius; // 版本 7 三欄放不下 1.6：|x|＋r＜4.5 且欄距 3＞2r
const LEGACY_WRAITH = '死靈戰機'; // 保留 v1–9 歷史重播的事件字串
const rosterPad = (version, kind) => ({ kind, cost: economyFor(version).costs[kind] ?? KINDS[kind].cost, count: version >= SPEED_SHOP_VERSION ? (SPEED_OFFERS[kind] ?? SPEED_TRIO_OFFERS[kind]).count : version >= 8 && kind === 'battlecruiser' ? 3 : KINDS[kind].count, label: kind === 'wraith' && version < 10 ? LEGACY_WRAITH : KINDS[kind].name });
// 版本 6：購買區 9×15 內兩欄三列，信標中心相距 4.4／4.8（大於兩倍 padRadius），皆在指揮官可走範圍內（暫定）
export const SIX_PAD_POSITIONS = [[2.2, 4.8], [-2.2, 4.8], [2.2, 0], [-2.2, 0], [2.2, -4.8], [-2.2, -4.8]];
// 版本 7：三欄三列，欄 x＝3／0／−3、列 z＝4.8／0／−4.8（由上而下、由左而右），中心相距 3／4.8（暫定）
export const NINE_PAD_POSITIONS = [4.8, 0, -4.8].flatMap(z => [3, 0, -3].map(x => [x, z]));
const padsAt = (version, positions) => place(rosterFor(version).map(kind => rosterPad(version, kind)), positions);
const rosterPads = version => version >= 7 ? padsAt(version, NINE_PAD_POSITIONS)
  : version >= 6 ? padsAt(version, SIX_PAD_POSITIONS)
  : place([...rosterFor(version).map(kind => rosterPad(version, kind)), { locked: true, label: '未開放' }]);
const PADS_V3 = rosterPads(3), PADS_V5 = rosterPads(5), PADS_V6 = rosterPads(6), PADS_V7 = rosterPads(7), PADS_V8 = rosterPads(8), PADS_V10 = rosterPads(10);
const PADS_V16 = rosterPads(SPECIAL_POWER_VERSION);
const TWELVE_PAD_POSITIONS = [5.4, 1.8, -1.8, -5.4].flatMap(z => [3, 0, -3].map(x => [x, z]));
const PADS_V19 = padsAt(EXPANSION_VERSION, TWELVE_PAD_POSITIONS);
// Keep v18's nine physical beacons in place. Extend the outer end a single
// row pitch, parallel to the road, without moving the court away from its lane.
const SHOP_ROW_PITCH=4.8;
const LONG_PAD_POSITIONS=[7.2,2.4,-2.4,-7.2].flatMap(z=>[3,0,-3].map(x=>[x,z]));
const PADS_V20=padsAt(LONG_SHOP_VERSION, LONG_PAD_POSITIONS);
const PADS_V22=padsAt(SPEED_SHOP_VERSION, LONG_PAD_POSITIONS);
// Centre moves one half pitch out so all existing world beacons stay put.
const MELEE_PAD_POSITIONS=[...LONG_PAD_POSITIONS.map(([x,z])=>[x,z+2.4]),...[3,0,-3].map(x=>[x,-9.6])];
const PADS_V37=padsAt(MELEE_TRIO_VERSION, MELEE_PAD_POSITIONS);
const TRIO_SHOP_PADS=rosterFor(SHOP_TRIO_VERSION).map(kind=>rosterPad(SHOP_TRIO_VERSION,kind));
const TRIO_SHOP_POSITIONS=trioShopPositions(TRIO_SHOP_PADS);
const PADS_V61=place(TRIO_SHOP_PADS,TRIO_SHOP_POSITIONS);
export const padsFor = version => {
  if (version >= SHOP_TRIO_VERSION) return PADS_V61;
  if (version >= MELEE_TRIO_VERSION) return PADS_V37;
  if (version >= SPEED_SHOP_VERSION) return PADS_V22;
  if (version >= LONG_SHOP_VERSION) return PADS_V20;
  if (version >= EXPANSION_VERSION) return PADS_V19;
  if (version >= SPECIAL_POWER_VERSION) return PADS_V16;
  if (version >= 10) return PADS_V10;
  if (version >= 8) return PADS_V8;
  if (version >= 7) return PADS_V7;
  if (version >= 6) return PADS_V6;
  if (version >= 5) return PADS_V5;
  if (version >= 3) return PADS_V3;
  return PADS_V2;
};
export const PADS = padsFor(VERSION); // 新對局使用
export { PYLON_CORE_FROM, SPEED_COMBAT_STATS_FROM, MELEE_TRIO_VERSION };
export const coreShieldMax = version => version>=PYLON_CORE_FROM ? PYLON_CORE.shield : 0;
export const coreMax = version => version>=PYLON_CORE_FROM ? PYLON_CORE.hp : version >= 8 ? CORE.hp * 3 : version >= 3 ? CORE.hp : RULES.coreHp;
const HOME_V2 = { x: .9, z: 0 }, HOME_V6 = { x: 0, z: 0 }, HOME_V7 = { x: 0, z: 2.4 }; // 版本 6 置中，避開中列信標；版本 7 中央是信標，改站上、中兩列之間
const homeFor = version => {
  if (version >= SHOP_TRIO_VERSION) return TRIO_SHOP_HOME;
  if (version >= MELEE_TRIO_VERSION) return {x:0,z:7.2};
  if (version >= LONG_SHOP_VERSION) return {x:0,z:4.8};
  if (version >= EXPANSION_VERSION) return {x:0,z:0};
  if (version >= 7) return HOME_V7;
  if (version >= 6) return HOME_V6;
  return HOME_V2;
};
const boundsOf = dim => [
  .6 - dim.shopWidth / 2, dim.shopWidth / 2 - .6,
  .6 - dim.shopDepth / 2, dim.shopDepth / 2 - .6,
];
const GEOMETRY = {
  1: { dim: L.DIM, shopBounds: [-4, 5.8, -4.2, 4.2] },
  2: { dim: ARENA, shopBounds: boundsOf(ARENA) },
};
GEOMETRY[3] = GEOMETRY[2];
GEOMETRY[4] = { ...GEOMETRY[2], dim: { ...ARENA, laneHalf: RULES.laneHalf * 1.1 } };
GEOMETRY[5] = GEOMETRY[4];
GEOMETRY[6] = { ...GEOMETRY[5], dim: { ...GEOMETRY[5].dim, shopPadPositions: SIX_PAD_POSITIONS } };
GEOMETRY[7] = { ...GEOMETRY[5], dim: { ...GEOMETRY[5].dim, shopPadPositions: NINE_PAD_POSITIONS } };
GEOMETRY[8] = { ...GEOMETRY[7], dim: { ...GEOMETRY[7].dim, ...ARENA_V8, shopPadPositions: NINE_PAD_POSITIONS } };
GEOMETRY[9] = GEOMETRY[8]; // development-only combat candidate; NEW MATCH keeps 8 until the candidate is released
GEOMETRY[10] = GEOMETRY[9];
GEOMETRY[DEFENSE_VERSION] = GEOMETRY[10];
GEOMETRY[VISIBILITY_VERSION] = {...GEOMETRY[10],dim:{...GEOMETRY[10].dim,visibleTower:true,dragoonLaneClearance:true}};
GEOMETRY[DEFENSE_TUNING_VERSION] = {...GEOMETRY[VISIBILITY_VERSION],dim:{...GEOMETRY[VISIBILITY_VERSION].dim,dragoonClearanceScale:1.2}};
GEOMETRY[DRAGOON_TRACK_RANGE_FROM] = GEOMETRY[DEFENSE_TUNING_VERSION]; // 保留 v13 佔位，重騎兵加入短暫的瞄準保持
GEOMETRY[DRAGOON_RANGE_TRIAL_FROM] = GEOMETRY[DRAGOON_TRACK_RANGE_FROM]; // 只試射程，移動佔位不變
GEOMETRY[SPECIAL_POWER_VERSION] = GEOMETRY[DRAGOON_RANGE_TRIAL_FROM];
GEOMETRY[UNIFIED_ATTACK_RANGE_FROM] = GEOMETRY[SPECIAL_POWER_VERSION]; // Geometry of the map and movement stays v16.
GEOMETRY[FIELD_CONTROLS_VERSION] = GEOMETRY[UNIFIED_ATTACK_RANGE_FROM];
GEOMETRY[EXPANSION_VERSION] = {...GEOMETRY[FIELD_CONTROLS_VERSION],dim:{...GEOMETRY[FIELD_CONTROLS_VERSION].dim,shopPadPositions:TWELVE_PAD_POSITIONS}};
const LONG_SHOP_DIM={...GEOMETRY[EXPANSION_VERSION].dim,
  shopDepth:ARENA.shopDepth+SHOP_ROW_PITCH,shopRadial:ARENA.shopRadial+SHOP_ROW_PITCH/2,
  shopPadPositions:LONG_PAD_POSITIONS,padRadius:padRadiusFor(LONG_SHOP_VERSION)};
GEOMETRY[LONG_SHOP_VERSION]={
  dim:LONG_SHOP_DIM,shopBounds: boundsOf(LONG_SHOP_DIM),
};
GEOMETRY[BONUS_INCOME_VERSION] = GEOMETRY[BOT_TACTICS_VERSION] = GEOMETRY[SPEED_INCOME_VERSION] = GEOMETRY[SPEED_SHOP_VERSION] = GEOMETRY[SHOP_FIX_VERSION] = GEOMETRY[LONG_SHOP_VERSION];
GEOMETRY[OCCUPANCY_VERSION] = {...GEOMETRY[BONUS_INCOME_VERSION],
  dim:{...GEOMETRY[BONUS_INCOME_VERSION].dim,dragoonLaneClearance:false,speedRoadRatio:true,speedAirCrowd:true}};
GEOMETRY[ROAD_WEAPON_SCALE_FROM] = GEOMETRY[OCCUPANCY_VERSION];
GEOMETRY[PYLON_CORE_FROM] = {...GEOMETRY[ROAD_WEAPON_SCALE_FROM],dim:{...GEOMETRY[ROAD_WEAPON_SCALE_FROM].dim,pylonCore:true}};
GEOMETRY[GLOBAL_SPECIAL_POWER_FROM] = GEOMETRY[PYLON_CORE_FROM];
GEOMETRY[SPEED_COMBAT_STATS_FROM] = GEOMETRY[GLOBAL_SPECIAL_POWER_FROM];
GEOMETRY[SPEED_FIXED_DEFENSE_FROM] = {...GEOMETRY[SPEED_COMBAT_STATS_FROM],
  dim:{...GEOMETRY[SPEED_COMBAT_STATS_FROM].dim,speedFixedDefense:true}};
const meleeDim={...GEOMETRY[SPEED_FIXED_DEFENSE_FROM].dim,meleeTrio:true,shopDepth:LONG_SHOP_DIM.shopDepth+SHOP_ROW_PITCH,
  shopRadial:LONG_SHOP_DIM.shopRadial+SHOP_ROW_PITCH/2,shopPadPositions:MELEE_PAD_POSITIONS};
GEOMETRY[MELEE_TRIO_VERSION]={dim:meleeDim,
  shopBounds: boundsOf(meleeDim)};
GEOMETRY[RESERVE_SPAWN_VERSION]=GEOMETRY[SPEED_FIXED_DEFENSE_FROM];
GEOMETRY[SPEED_PURCHASED_TOWERS_FROM]={...GEOMETRY[MELEE_TRIO_VERSION],
  dim:{...GEOMETRY[MELEE_TRIO_VERSION].dim,speedPurchasedTowers:true}};
export { SPEED_PURCHASED_TOWERS_FROM };
// New trial only: shift the entire court inward by half a beacon row.
// Keep local paths, bounds, and pad positions unchanged for old replays.
export const INSET_SHOP_VERSION = 40;
const insetShopBase = GEOMETRY[SPEED_PURCHASED_TOWERS_FROM];
GEOMETRY[INSET_SHOP_VERSION] = {...insetShopBase,
  dim:{...insetShopBase.dim,shopRadial:insetShopBase.dim.shopRadial-SHOP_ROW_PITCH/2}};
// Separate trial revision: eight units total from the v39 court origins.
export const DEEP_INSET_SHOP_VERSION = 41;
GEOMETRY[DEEP_INSET_SHOP_VERSION] = {...insetShopBase,
  dim:{...insetShopBase.dim,shopRadial:insetShopBase.dim.shopRadial-8}};
// Keep the road deck's existing end so the relocated octagon fills its shoulders.
export const INSET_CORE_VERSION = 42;
const coreInsetBase = GEOMETRY[DEEP_INSET_SHOP_VERSION];
GEOMETRY[INSET_CORE_VERSION] = {...coreInsetBase, dim:{...coreInsetBase.dim,
  roadDeckDistance:coreInsetBase.dim.coreDistance,
  coreDistance:coreInsetBase.dim.coreDistance-2.3}};
// Private mobile layout experiment; no changes to the road length or locomotion.
export const CLIPPED_PLATFORM_VERSION = 43;
const clipBase = GEOMETRY[INSET_CORE_VERSION];
GEOMETRY[CLIPPED_PLATFORM_VERSION] = {...clipBase, dim:{...clipBase.dim,
  shopRadial:clipBase.dim.shopRadial-4,
  coreOuterCut:clipBase.dim.corePlatformRadius/2,
  cornerFixtureInset:5.8}};
// Public v6-22 keeps its original battlefield. This release combines the
// tested v43 battlefield with v6-22's source-aligned locomotion.
GEOMETRY[SPEED_LOCOMOTION_VERSION]=GEOMETRY[MELEE_TRIO_VERSION];
export const PORTRAIT_FIELD_VERSION=45;
GEOMETRY[PORTRAIT_FIELD_VERSION]=GEOMETRY[CLIPPED_PLATFORM_VERSION];
GEOMETRY[SOURCE_ATTACK_VERSION]=GEOMETRY[PORTRAIT_FIELD_VERSION];
GEOMETRY[PROBE_INCOME_VERSION]=GEOMETRY[SOURCE_ATTACK_VERSION];
GEOMETRY[BUILDING_REPAIR_VERSION]=GEOMETRY[PROBE_INCOME_VERSION];
GEOMETRY[PROBE_CURVE_VERSION]=GEOMETRY[BUILDING_REPAIR_VERSION];
GEOMETRY[EXTENDED_SOURCE_ATTACK_VERSION]=GEOMETRY[PROBE_CURVE_VERSION];
GEOMETRY[PIXEL_COHERENCE_VERSION]=GEOMETRY[EXTENDED_SOURCE_ATTACK_VERSION];
GEOMETRY[SCARAB_ROUTING_VERSION]=GEOMETRY[PIXEL_COHERENCE_VERSION];
GEOMETRY[SCARAB_PREDICTION_VERSION]=GEOMETRY[SCARAB_ROUTING_VERSION];
GEOMETRY[SCARAB_BUILDING_SPLASH_VERSION]=GEOMETRY[SCARAB_PREDICTION_VERSION];
GEOMETRY[SPEED_AIR_SPAWN_VERSION]=GEOMETRY[SCARAB_BUILDING_SPLASH_VERSION];
GEOMETRY[SCOURGE_PURSUIT_VERSION]=GEOMETRY[SPEED_AIR_SPAWN_VERSION];
GEOMETRY[SPEED_PAIRED_INCOME_VERSION]=GEOMETRY[SCOURGE_PURSUIT_VERSION];
const trioDim=trioShopDim(GEOMETRY[SPEED_PAIRED_INCOME_VERSION].dim,TRIO_SHOP_POSITIONS);
GEOMETRY[SHOP_TRIO_VERSION]={dim:trioDim,shopBounds: boundsOf(trioDim)};
// v6-44: a square intersection and no corner bulges on the ground.
export const SPEED_CENTER_CROSS_VERSION=62;
GEOMETRY[SPEED_CENTER_CROSS_VERSION]={...GEOMETRY[SHOP_TRIO_VERSION],dim:{
  ...trioDim, laneWidth:2*trioDim.laneHalf, centerCross2026:true,
}};
// v6-45 isolates the source-inspired ground collision response from old replays.
export const SOURCE_LOCAL_COLLISION_VERSION=63;
GEOMETRY[SOURCE_LOCAL_COLLISION_VERSION]={...GEOMETRY[SPEED_CENTER_CROSS_VERSION],
  dim:{...GEOMETRY[SPEED_CENTER_CROSS_VERSION].dim,sourceLocalCollision:true}};
export const SOURCE_BASE_LAYOUT_VERSION=64;
GEOMETRY[SOURCE_BASE_LAYOUT_VERSION]={...GEOMETRY[SOURCE_LOCAL_COLLISION_VERSION],
  dim:{...GEOMETRY[SOURCE_LOCAL_COLLISION_VERSION].dim,baseArms:sourceBaseArms}};
import { SHOP_TRIO_CALIBRATION_VERSION } from './new-shop-trio-stats.mjs';
export { SHOP_TRIO_CALIBRATION_VERSION };
GEOMETRY[SHOP_TRIO_CALIBRATION_VERSION]=GEOMETRY[SOURCE_BASE_LAYOUT_VERSION];
import { SOURCE_REGENERATION_VERSION } from './source-regeneration.mjs';
export { SOURCE_REGENERATION_VERSION };
GEOMETRY[SOURCE_REGENERATION_VERSION]=GEOMETRY[SHOP_TRIO_CALIBRATION_VERSION];
// v6-50 starts from sim 66 but skips the local ally-wait path in new games only.
export const NO_LOCAL_WAIT_VERSION=67;
GEOMETRY[NO_LOCAL_WAIT_VERSION]={...GEOMETRY[SOURCE_REGENERATION_VERSION],
  dim:{...GEOMETRY[SOURCE_REGENERATION_VERSION].dim,sourceLocalCollision:false}};
GEOMETRY[WARBRINGER_FIDELITY_VERSION]=GEOMETRY[NO_LOCAL_WAIT_VERSION];
GEOMETRY[SCARAB_EARLY_CONTACT_VERSION]=GEOMETRY[WARBRINGER_FIDELITY_VERSION];
GEOMETRY[DEFEAT_RESIDUAL_VERSION]=GEOMETRY[SCARAB_EARLY_CONTACT_VERSION];
GEOMETRY[SPEED_AIR_PLACEMENT_VERSION]=GEOMETRY[DEFEAT_RESIDUAL_VERSION];
GEOMETRY[ARCHON_STRUCTURE_SPLASH_VERSION]=GEOMETRY[SPEED_AIR_PLACEMENT_VERSION];
GEOMETRY[HALO_BULLET_CAP_VERSION]=GEOMETRY[ARCHON_STRUCTURE_SPLASH_VERSION];
export { ONCE_PER_TOWER_KIND_VERSION };
GEOMETRY[ONCE_PER_TOWER_KIND_VERSION]=GEOMETRY[HALO_BULLET_CAP_VERSION];
// F75 / v6-74: explicit fairness exception for purchases under congestion.
// Paid units never vanish because the virtual source or landing zone is full.
export const LOSSLESS_DEPLOYMENT_VERSION=75;
GEOMETRY[LOSSLESS_DEPLOYMENT_VERSION]=GEOMETRY[ONCE_PER_TOWER_KIND_VERSION];
// F76 / v6-75: source-supported air weapon corrections; no movement geometry change.
export const AIR_WEAPON_FOLLOWUP_VERSION=76;
GEOMETRY[AIR_WEAPON_FOLLOWUP_VERSION]=GEOMETRY[LOSSLESS_DEPLOYMENT_VERSION];
// F77 / v6-76: live-target pre-stride Scarab contact, and independent
// #82 finder boundary. No change to movement or placement geometry.
export const SCARAB_FIDELITY_VERSION=77;
GEOMETRY[SCARAB_FIDELITY_VERSION]=GEOMETRY[AIR_WEAPON_FOLLOWUP_VERSION];
// F78 / v6-77: walk out of a newly overlapping paid tower.
export { TOWER_ESCAPE_VERSION };
GEOMETRY[TOWER_ESCAPE_VERSION]=GEOMETRY[SCARAB_FIDELITY_VERSION];
// F79 / v6-78: towers engage ground-capable enemies before air-to-air-only ones.
export { TOWER_THREAT_VERSION };
GEOMETRY[TOWER_THREAT_VERSION]=GEOMETRY[TOWER_ESCAPE_VERSION];
export const dimFor = version => GEOMETRY[version].dim;
export const DIM = dimFor(VERSION); // 新對局的場地（呈現層用）
export const SEAT_IDS = L.SEATS.map(s => s.id);

// 北席本地座標 ⇄ 世界座標（90° 旋轉，浮點無誤差）
function turn([x, z], n) { for (let i = 0; i < n; i++) [x, z] = L.ccw([x, z]); return [x, z]; }
export const toWorld = (seat, x, z, dim = ARENA) => turn([x - dim.shopTangent, z - dim.shopRadial], L.seatIndex(seat));
export function toLocal(seat, x, z, dim = ARENA) { const [a, b] = turn([x, z], (4 - L.seatIndex(seat)) % 4); return [a + dim.shopTangent, b + dim.shopRadial]; }
export const padWorld = (seat, i, dim = ARENA) => toWorld(seat, ...dim.shopPadPositions[i], dim);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function clampShop(seat, x, z, { dim, shopBounds: [x0, x1, z0, z1] }) {
  const [a, b] = toLocal(seat, x, z, dim);
  return toWorld(seat, clamp(a, x0, x1), clamp(b, z0, z1), dim);
}
const dist = (ax, az, bx, bz) => Math.sqrt((ax - bx) * (ax - bx) + (az - bz) * (az - bz));

const nextRandom = v => { v ^= v << 13; v ^= v >>> 17; v ^= v << 5; return v >>> 0; };

// 32 位元整數雜湊：種子與席位的每個位元都影響結果，不會超出浮點精度
function mix(seed, i) { let h = Math.imul(seed ^ Math.imul(i + 1, 0x9e3779b9), 0x85ebca6b); h = Math.imul(h ^ h >>> 15, 0xc2b2ae35); return (h ^ h >>> 16) >>> 0 || 1; }

// bots：由電腦控制的席位；其餘席位只聽 commands
export function createSim({ seed = 1, bots = SEAT_IDS, version = VERSION } = {}) {
  if (!Object.hasOwn(GEOMETRY, version)) throw new RangeError(`不支援的模擬版本：${version}`);
  const { dim } = GEOMETRY[version];
  const state = { version, seed: seed >>> 0, tick: 0, mode: 'play', winner: null, serial: 0, units: [], seats: {}, bots: {} };
  if (version>=LOSSLESS_DEPLOYMENT_VERSION)state.paidDeployments=[];
  for (const s of L.SEATS) {
    const home = homeFor(version), [x, z] = toWorld(s.id, home.x, home.z, dim);
    state.seats[s.id] = { id: s.id, team: s.team, alive: true, gold: economyFor(version).startGold, hp: coreMax(version), commander: { x, z, dx: 0, dz: 0 }, goal: null, dir: null, pad: -1, nextBuy: 0, waiting: false, buys: 0, spent: 0, deployed: 0, lost: 0, kills: 0 };
    if(version>=ONCE_PER_TOWER_KIND_VERSION)state.seats[s.id].usedTowerKinds=[];
    if(version>=LOSSLESS_DEPLOYMENT_VERSION)Object.assign(state.seats[s.id],{paidUnits:0,pendingDeployment:0,forfeitedDeployment:0});
    if (version>=PYLON_CORE_FROM) state.seats[s.id].sh=coreShieldMax(version);
    if (version>=SPEED_FIXED_DEFENSE_FROM) state.seats[s.id].fixedTowers=openingTowers(s.id,dim,version);
    if (version >= FIELD_CONTROLS_VERSION) Object.assign(state.seats[s.id],{shopChoice:null,shopPath:null});
  }
  if (version >= 3) Object.assign(state, { shots: [], shotSerial: 0 });
  if (version >= TOWER_VARIANTS_VERSION) state.towerShots = [];
  SEAT_IDS.forEach((id, i) => { if (bots.includes(id)) state.bots[id] = { rng: mix(state.seed, i), pad: -1, until: 0, left: 0, seen: 0 }; });
  return state;
}

// ---------- 指令 ----------
// { seat, type: 'goal', x, z } | { seat, type: 'dir', x, z } | { seat, type: 'stop' }：只能移動指揮官
function apply(state, c, geometry) {
  const s = state.seats[c?.seat];
  if (!s || !s.alive) return;
  if (state.version >= FIELD_CONTROLS_VERSION && c.type === 'shop') {
    if (state.bots[s.id] || !Number.isInteger(c.index) || !padsFor(state.version)[c.index]?.kind) return;
    const {dim} = geometry;
    const active = s.shopChoice ?? s.pad;
    if (active === c.index) {
      s.shopChoice = -1;
      const path=shopRetreatPath(toLocal(s.id,s.commander.x,s.commander.z,dim),dim.shopPadPositions,padRadiusFor(state.version),state.version>=LONG_SHOP_VERSION?dim:state.version>=EXPANSION_VERSION)
        .map(([a,b])=>{const [x,z]=toWorld(s.id,a,b,dim);return {x,z};});
      s.goal=path.shift();s.shopPath=path.length?path:null;
    } else {
      s.shopChoice = c.index;
      s.shopPath=null;
      const [x,z] = padWorld(s.id,c.index,dim);
      s.goal = {x,z};
    }
    s.dir = null;
    return;
  }
  if (c.type === 'stop') { s.goal = s.dir = null; if(state.version >= FIELD_CONTROLS_VERSION)s.shopPath=null; if(state.version>=SHOP_TRIO_VERSION)s.shopChoice=-1; return; }
  if (!Number.isFinite(c.x) || !Number.isFinite(c.z)) return;
  if(state.version >= FIELD_CONTROLS_VERSION && (c.type==='goal' || (c.type==='dir' && (c.x || c.z)))) s.shopChoice=s.shopPath=null;
  if (c.type === 'goal') {
    const [x,z]=clampShop(s.id,c.x,c.z,geometry);
    s.goal={x,z};s.dir=null;
    // Pointing at a cell (or at bare floor) may cross other beacons.
    // Only the destination beacon may buy; manual directional walking
    // keeps the standard walk-through behaviour.
    if(state.version>=SHOP_TRIO_VERSION)s.shopChoice=beaconAt(s.id,x,z,padsFor(state.version),geometry.dim,padRadiusFor(state.version));
  }
  if (c.type === 'dir') { const n = dist(c.x, c.z, 0, 0); s.dir = n ? { x: c.x / n, z: c.z / n } : null; if (n) s.goal = null; } // 放開方向鍵不取消點擊目標
}

// 電腦只決定走向哪座信標，購兵走同一套規則；只看自己的資料
// 版本 6 電腦選信標的累計機率（%，暫定）：陸戰隊 26、重騎兵 16、飛螳 14、刺蛇 20、破壞能 10、死靈式戰機 14
const BOT_V6 = [26, 42, 56, 76, 86, 100];
// 版本 7（暫定）：陸戰隊 18、重騎兵 12、飛螳 10、刺蛇 14、破壞能 8、死靈式戰機 10、戰鬥巡洋艦 6、斥候 10、自殺蟲 12
const BOT_V7 = [18, 30, 40, 54, 62, 72, 78, 88, 100];
const BOT_V19 = [15,25,34,45,52,60,66,75,84,89,95,100];
// Version 61 can use every available pad, not only the former 12.
// Air-only Corsair purchases remain uncommon in untargeted attacks.
const BOT_V61 = [12,20,27,36,41,47,52,59,66,70,74,78,81,84,87,91,96,100];
// Before v21 defenders retreated to z=2.4 even when the shop home differed.
function homeGoal(seat, version, dim) {
  const homeZ = version >= SHOP_FIX_VERSION ? homeFor(version).z : 2.4;
  const [x, z] = toWorld(seat, 0, homeZ, dim);
  return { seat, type: 'goal', x, z };
}

function defenseOrder(state, s, b, dim, emit) {
  const now=state.tick;
  if(now>=(b.checkDefense??0)){
    b.checkDefense=now+10; // Check roughly 3 times/sec, not once per combat step.
    const [x,z]=L.corePos(s.id,dim), radius=13;
    const threats=state.units.filter(u=>u.hp>0&&u.team!==s.team&&dist(x,z,u.x,u.z)<=radius)
      .map(({id,kind,x,z})=>({id,kind,x,z}));
    const pads=padsFor(state.version).map((p,index)=>{const [x,z]=padWorld(s.id,index,dim);return {...p,index,x,z};});
    const [ex,ez]=turn([0,-L.spawnRadial(s.id,dim)],L.seatIndex(s.id));
    const plan=chooseDefense({version:state.version,core:{x,z},commander:s.commander,gold:s.gold,threats,pads,radius,heldPad:b.pad,
      entry:{x:ex,z:ez},coreRadius:RULES.coreRadius,padRadius:padRadiusFor(state.version),commanderSpeed:RULES.commanderSpeed});
    if(plan && (b.defense || now>=(b.defenseRest??0))){
      if(!b.defense||plan.pad!==b.pad){
        b.defense=true;b.pad=plan.pad;b.seen=s.buys;b.left=plan.exchanges;
        emit('npc-defense',s.id,{kind:plan.kind,threat:plan.threatId,limit:plan.exchanges});
        const p=pads[plan.pad];return {seat:s.id,type:'goal',x:p.x,z:p.z};
      }
    } else if(b.defense || (!plan && hasDefenseThreat({core:{x,z},threats,radius}))) {
      b.defense=false;b.pad=-1;b.defenseRest=b.until=now+10;
      return homeGoal(s.id, state.version, dim);
    }
  }
  if(!b.defense)return null;
  if(s.buys-b.seen<b.left)return false;
  b.defense=false;b.pad=-1;b.defenseRest=b.until=now+12;b.checkDefense=b.defenseRest;
  return homeGoal(s.id, state.version, dim);
}

function botCommands(state, dim, emit) {
  const out = [];
  for (const id of SEAT_IDS) {
    const b = state.bots[id], s = state.seats[id];
    if (!b || !s.alive) continue;
    const roll = n => { b.rng = nextRandom(b.rng); return b.rng % n; };
    if (state.tick === 1) { b.until = 60 + roll(60); if(state.version<DEFENSE_VERSION)continue; }
    if(state.version>=DEFENSE_VERSION){
      const order=defenseOrder(state,s,b,dim,emit);
      if(order){out.push(order);continue;}
      if(order===false||state.tick===1)continue;
    }
    if (b.pad >= 0) {
      if (s.buys - b.seen < b.left) continue;
      b.pad = -1; b.until = state.tick + roll(60);
      const home = homeFor(state.version), [x, z] = toWorld(id, home.x, home.z, dim); out.push({ seat: id, type: 'goal', x, z });
    } else if (state.tick >= b.until) {
      if (state.version >= 6) { const n = roll(100); b.pad = (state.version >= SHOP_TRIO_VERSION ? BOT_V61 : state.version >= EXPANSION_VERSION ? BOT_V19 : state.version >= 7 ? BOT_V7 : BOT_V6).findIndex(c => n < c); b.left = b.pad ? 1 : 1 + roll(3); }
      else if (state.version >= 3) { const n = roll(100); b.pad = n < 45 ? 0 : n < 73 ? 1 : 2; b.left = b.pad ? 1 : 1 + roll(3); }
      else { b.pad = roll(100) < 35 ? 0 : 1; b.left = b.pad ? 1 + roll(2) : 1 + roll(3); }
      b.seen = s.buys;
      const [x, z] = padWorld(id, b.pad, dim); out.push({ seat: id, type: 'goal', x, z });
    }
  }
  return out;
}

// ---------- 購兵（v5 recruit／checkBeacon 改成以席位為參數） ----------
export function targetOf(state, seat) { // 對側核心；失守後改為另一個仍在的敵方核心
  const opp = L.opposite(seat).id;
  if (state.seats[opp].alive) return opp;
  return SEAT_IDS.find(id => state.seats[id].team !== state.seats[seat].team && state.seats[id].alive) ?? null;
}
// Reservation is a pure placement query: no debit, IDs, unit creation or movement.
function reserveGroundRecruit(state,s,p,dim,firstId,blockers,partial=null) {
  const index=L.seatIndex(s.id), spawn=L.spawnRadial(s.id,dim), core=L.coreRadial(s.id,dim);
  const allDrafts = Array.from({length:p.count}, (_,i) => {
    // Keep wider Dragoons in ranks toward the road instead of putting the
    // end of a large batch behind the first rank and against the solid core.
    const rank = Math.floor(i/4), width = Math.min(4,p.count-rank*4);
    const draft = dim.speedRoadRatio
      ? [(i%4-(width-1)/2)*1.08,-spawn+rank*1.08]
      : dim.dragoonLaneClearance && p.kind==='dragoon' && p.count>1
      ? [(i%4-(width-1)/2)*.98*(dim.dragoonClearanceScale??1),-spawn+rank*.97*(dim.dragoonClearanceScale??1)]
      : state.version>=SPEED_SHOP_VERSION
        ? [(i%4-(width-1)/2)*1.1,-spawn+rank*.7]
        : [((s.deployed+i)%5-2)*1.25,-spawn-i*.4];
    const [x,z] = turn(draft,index);
    return {id:firstId+i,seat:s.id,kind:p.kind,x,z};
  });
  const drafts=partial ? allDrafts.filter(d=>partial.ids.has(d.id)) : allDrafts;
  if(partial&&drafts.every(d=>partial.failed.has(`${d.seat}:${d.kind}:${d.x}:${d.z}`)))
    return drafts.map(()=>null);
  // In legacy formats do not spend, increment serials or start the cooldown when the whole wave
  // cannot fit. Since seats are visited in order, earlier successful waves reserve their own space.
  const occupancy = createGroundOccupancy(blockers,dim,RULES,fixedGroundBuildings(state,dim,{includePurchased:state.version>=SHOP_TRIO_CALIBRATION_VERSION}));
  let spots = partial ? null : occupancy.reserveWave(drafts);
  if (!spots && state.version>=RESERVE_SPAWN_VERSION) {
    // Only after normal placement fails: try a short strip toward this
    // seat's Pylon, stopping before the innermost pair of cannon footprints.
    // The same terrain and collision check applies to each fallback centre.
    const extra = [];
    for (let row=0;row<7;row++) {
      // The original anchor is closer to the tower. Translate the existing
      // overflow strip relative to its Pylon, not past it with the new anchor.
      const radial=dim.baseArms ? core+(3.225-(dim.coreDistance-dim.spawnRadial))+row*.43 : spawn+3.225+row*.43;
      for (let col=0;col<=14;col++) {
        const side=col===0?0:Math.ceil(col/2)*(col%2?1:-1)*.43;
        const [x,z]=turn([side,-radial],index);
        extra.push({x,z});
      }
    }
    spots=occupancy.reserveWave(drafts,extra,partial?.failed??null);
  }
  return spots;
}

// A staged wave occupies no battlefield space. Reserving its provisional footprints
// only for later Warbringer purchases keeps multiple paid waves from overselling one entrance.
function recruitmentBlockers(state) {
  if (!state.scarabStaging?.length) return state.units;
  return state.units.concat(state.scarabStaging.flatMap(w=>w.units));
}

function transferPaidWarbringers(state,beforePurchases,dim,emit) {
  if (!state.scarabStaging?.length) return;
  const retained=[], blockedSeats=new Set();
  for (const wave of state.scarabStaging) {
    const seat=state.seats[wave.seat], units=wave.units;
    if (!seat.alive) continue; // never redeploy a defeated owner's staging stock
    if (units[0].id>beforePurchases) { retained.push(wave);continue; } // #35 was later than this same pulse
    for(const u of units) u.scarabs=WARBRINGER_CAPACITY; // #4 executes in staging, even when transfer is blocked
    if (blockedSeats.has(wave.seat)) {retained.push(wave);continue;}
    const spots=reserveGroundRecruit(state,seat,{kind:'warbringer',count:units.length},dim,units[0].id,state.units);
    if (!spots) {blockedSeats.add(wave.seat);retained.push(wave);continue;}
    for(let i=0;i<units.length;i++) {
      const u=units[i];u.x=spots[i].x;u.z=spots[i].z;u.target=targetOf(state,seat.id);
    }
    // IDs are assigned at creation (#35). Preserve their ordering relative to
    // later ordinary purchases; insertion never reorders existing combatants.
    const at=state.units.findIndex(u=>u.id>units[0].id);
    if(at<0) state.units.push(...units);
    else state.units.splice(at,0,...units);
    seat.deployed+=units.length;
    emit('deploy',seat.id,{kind:'warbringer',count:units.length,units:units.map(u=>u.id)});
  }
  state.scarabStaging=retained;
}
// A paid wave is off-field stock, not a body that can be targeted or pushed.
// It owns immutable IDs and original rank indices. The pending roster has no
// virtual shared-world placement limit and no hidden expiration/cap.
function landingAirBlockers(state,ox,oz,scale) {
  const localPix=(n,anchor)=>Math.round((n-anchor)/scale);
  return state.units.filter(u=>KINDS[u.kind]?.air&&u.hp>0&&DAT_EXTENTS[u.kind])
    .map(u=>({x:localPix(u.x,ox),z:localPix(u.z,oz),extents:DAT_EXTENTS[u.kind]}));
}
function newDeploymentPass() { return {groundFailed:new Set(), airFailed:new Set()}; }

function landPaidWave(state,wave,dim,pass) {
  const s=state.seats[wave.seat], kind=wave.kind, air=KINDS[kind].air;
  if(!s.alive || !wave.units.length)return [];
  let spots;
  if(air) {
    const key=`${s.id}:${kind}`;
    if(pass.airFailed.has(key))return [];
    const scale=weaponScaleFor(state.version), [ox,oz]=turn([0,-L.spawnRadial(s.id,dim)],L.seatIndex(s.id));
    const prefix=sourceAirPrefix({count:wave.units.length,extents:DAT_EXTENTS[kind],blockers:landingAirBlockers(state,ox,oz,scale)});
    if(!prefix.length){pass.airFailed.add(key);return [];}
    spots=prefix.map(([x,z])=>({x:ox+x*scale,z:oz+z*scale}));
    // A new placement changes the source's first-blocker search; only memoize
    // failures within an unchanged occupancy snapshot.
    pass.airFailed.clear();
    if(prefix.length<wave.units.length)pass.airFailed.add(key);
  } else {
    spots=reserveGroundRecruit(state,s,{kind,count:wave.requested},dim,wave.firstId,state.units,
      {ids:new Set(wave.units.map(u=>u.id)),failed:pass.groundFailed});
  }
  const landed=[],remaining=[];
  for(let i=0;i<wave.units.length;i++){
    const u=wave.units[i],spot=spots?.[i];
    if(!spot){remaining.push(u);continue;}
    u.x=spot.x;u.z=spot.z;u.target=targetOf(state,s.id);
    landed.push(u);
  }
  if(landed.length) {
    // Pending IDs can be older than already-arrived troops. Never change the
    // order of the existing combatants; merge the new ones by their paid IDs.
    const existing=state.units;
    if(!existing.length||existing[existing.length-1].id<landed[0].id)existing.push(...landed);
    else {
      const inserted=[];
      let i=0,j=0;
      while(i<existing.length&&j<landed.length)inserted.push(existing[i].id<landed[j].id?existing[i++]:landed[j++]);
      state.units=inserted.concat(existing.slice(i),landed.slice(j));
    }
    wave.units=remaining;s.deployed+=landed.length;s.pendingDeployment-=landed.length;
  }
  return landed.map(u=>u.id);
}
function buyPaidWave(state,s,p,emit,dim) {
  const target=targetOf(state,s.id), latBase=s.paidUnits, firstId=state.serial+1, units=[];
  s.gold-=p.cost;s.spent+=p.cost;s.buys++;s.paidUnits+=p.count;s.pendingDeployment+=p.count;
  for(let i=0;i<p.count;i++){
    const id=++state.serial;
    units.push({id,seat:s.id,team:s.team,hp:RULES.unitHp,cd:0,lat:((latBase+i)%5-2)*1.25,target,foe:0,dx:0,dz:0,
      ...unitStats(p.kind,state.version),...(p.kind==='warbringer'?{scarabs:0}:{})});
  }
  const wave={seat:s.id,kind:p.kind,firstId,requested:p.count,units};
  const ids=units.map(u=>u.id);
  // Unblocked ordinary purchases keep the existing immediate Web timing.
  // Older stock on the same layer gets the next placement opportunity first.
  // The two layers do not share capacity. Warbringer always waits for #4 refill.
  const backlog=state.paidDeployments.some(w=>w.seat===s.id&&KINDS[w.kind].air===KINDS[p.kind].air&&
    (w.kind!=='warbringer'||w.units[0].scarabs===WARBRINGER_CAPACITY));
  const landed=p.kind==='warbringer'||backlog ? [] : landPaidWave(state,wave,dim,newDeploymentPass());
  if(wave.units.length)state.paidDeployments.push(wave);
  const pending=wave.units.length;
  // F75 explicit paid IDs, and this purchase's immediate landing subset.
  // A later deploy event reports only newly placed IDs, not another payment.
  emit('buy',s.id,{cost:p.cost,count:p.count,gold:s.gold,label:p.label,units:ids,kind:p.kind,
    ...(pending?{staged:true}:{}),arrived:landed.length,arrivedUnits:landed,pending});
  return true;
}
function transferPaidDeployments(state,beforePurchases,dim,emit){
  if(!state.paidDeployments.length)return;
  const pass=newDeploymentPass(), retained=[];
  for(const wave of state.paidDeployments) {
    const s=state.seats[wave.seat];
    if(!s.alive)throw new Error('defeated seat retained paid stock');
    // A purchase that happened this pulse is after the corresponding native
    // transfer opportunity. Preserve Warbringer's original refill gate.
    if(wave.firstId>beforePurchases){retained.push(wave);continue;}
    if(wave.kind==='warbringer')for(const u of wave.units)u.scarabs=WARBRINGER_CAPACITY;
    const ids=landPaidWave(state,wave,dim,pass);
    if(ids.length)emit('deploy',s.id,{kind:wave.kind,count:ids.length,units:ids,pending:wave.units.length});
    if(wave.units.length)retained.push(wave);
  }
  state.paidDeployments=retained;
}
function cancelDefeatedDeployments(state,fallen,emit){
  const keep=[];
  for(const w of state.paidDeployments){
    if(!fallen.includes(w.seat)){keep.push(w);continue;}
    const s=state.seats[w.seat], count=w.units.length;
    s.pendingDeployment-=count;s.forfeitedDeployment+=count;
    emit('deployment-forfeit',w.seat,{kind:w.kind,count,units:w.units.map(u=>u.id),reason:'defeat'});
  }
  state.paidDeployments=keep;
}
function recruit(state, s, p, emit, dim) {
  if (s.gold < p.cost) return false;
  if(state.version>=LOSSLESS_DEPLOYMENT_VERSION)return buyPaidWave(state,s,p,emit,dim);
  const ids = [], target = targetOf(state,s.id), index = L.seatIndex(s.id);
  const spawn=L.spawnRadial(s.id,dim);
  const staged=state.version>=WARBRINGER_FIDELITY_VERSION && p.kind==='warbringer';
  let spots = null;
  if (state.version >= 9 && !KINDS[p.kind].air) {
    spots=reserveGroundRecruit(state,s,p,dim,state.serial+1,staged ? recruitmentBlockers(state) : state.units);
    if (!spots) return false;
  }
  if (state.version >= SPEED_AIR_SPAWN_VERSION && KINDS[p.kind].air) {
    const scale=weaponScaleFor(state.version);
    const [ox,oz]=turn([0,-spawn],index);
    const localPix=(n,anchor)=>Math.round((n-anchor)/scale);
    const blockers=state.units.filter(u=>KINDS[u.kind]?.air&&u.hp>0&&DAT_EXTENTS[u.kind])
      .map(u=>({x:localPix(u.x,ox),z:localPix(u.z,oz),extents:DAT_EXTENTS[u.kind]}));
    const wave=reserveAirWave({count:p.count,extents:DAT_EXTENTS[p.kind],blockers,version:state.version});
    if(!wave)return false; // A full-slot purchase waits without spending or partial births.
    spots=wave.map(([x,z])=>({x:ox+x*scale,z:oz+z*scale}));
  }
  const units=staged?[]:state.units;
  const latBase=s.deployed+(state.scarabStaging?.reduce((n,w)=>n+(w.seat===s.id?w.units.length:0),0)??0);
  s.gold -= p.cost; s.spent += p.cost; s.buys++;
  for (let i = 0; i < p.count; i++) {
    const id = ++state.serial, lat = ((latBase+i) % 5 - 2) * 1.25; if(!staged)s.deployed++;
    // A SPEED air wave deploys in five-wide rows in the same simulation tick.
    const airDraft=state.version>=SPEED_SHOP_VERSION
      ? [i%5*1.25-2.5,-spawn+Math.floor(i/5)*.4] : [lat,-spawn-i*.4];
    const [x, z] = spots ? [spots[i].x,spots[i].z] : turn(airDraft, index);
    units.push({ id, seat: s.id, team: s.team, x, z, hp: RULES.unitHp, cd: 0, lat, target, foe: 0, dx: 0, dz: 0, ...(p.kind ? unitStats(p.kind,state.version) : {}), ...(p.kind==='warbringer' ? (state.version>=SPEED_SCARAB_REFILL_FROM ? {scarabs:0} : {scarabs:WARBRINGER_CAPACITY,scarabDue:null}) : {}) });
    ids.push(id);
  }
  if(staged) (state.scarabStaging??=[]).push({seat:s.id,units});
  emit('buy', s.id, { cost: p.cost, count: p.count, gold: s.gold, label: p.label, units: ids, ...(staged?{staged:true}:{}), ...(p.kind ? { kind: p.kind } : {}) });
  return true;
}
function beaconAt(seat,px,pz,PADS,dim,r) {
  for (let i=0;i<PADS.length;i++) {
    if (PADS[i].locked) continue;
    const [x,z]=padWorld(seat,i,dim);
    if(dist(x,z,px,pz)<=r)return i;
  }
  return -1;
}
const padAt=(s,PADS,dim,r)=>beaconAt(s.id,s.commander.x,s.commander.z,PADS,dim,r);
function checkBeacon(state, s, emit, dim) {
  const PADS = padsFor(state.version);
  // Cancel takes effect before the commander moves. Even if the straight path
  // touches a neighbouring beacon, a retreat is never a purchase order.
  let i = s.shopChoice === -1 ? -1 : padAt(s, PADS, dim, padRadiusFor(state.version));
  // With the longer court, an explicit shop button can cross several older
  // circles. Buy only at the chosen destination; free movement is unchanged.
  // null means free movement (also used by NPCs), not an order for pad 0.
  // v20 is kept exactly as recorded for existing replays.
  const restrictToChoice=state.version>=SHOP_FIX_VERSION ? Number.isInteger(s.shopChoice) && s.shopChoice>=0 : s.shopChoice>=0;
  if(state.version>=LONG_SHOP_VERSION && restrictToChoice && s.shopChoice!==i)i=-1;
  if (i !== s.pad) {
    if (s.pad >= 0) emit('leave', s.id, { label: PADS[s.pad].label });
    s.pad = i; s.nextBuy = state.tick; s.waiting = false;
    if (i >= 0) emit('enter', s.id, { label: PADS[i].label });
  }
  if (i < 0) return;
  // A defensive path may cross another circle. Don't spend the saved gold on a
  // different unit before reaching the chosen defensive pad.
  const bot=state.version>=DEFENSE_VERSION?state.bots[s.id]:null;
  if((bot?.defense&&i!==bot.pad) || bot?.defenseRest>state.tick)return;
  const p = PADS[i];
  if (s.gold < p.cost) { if (!s.waiting) { s.waiting = true; emit('wait', s.id, { cost: p.cost, gold: s.gold }); } return; }
  if (state.tick < s.nextBuy) return;
  if (recruit(state, s, p, emit, dim)) { s.nextBuy = state.tick + RULES.purchaseGap; s.waiting = false; }
}
function moveCommander(s, geometry) {
  const c = s.commander; let dx = 0, dz = 0, len = 1, step = RULES.commanderSpeed;
  if (s.dir) { dx = s.dir.x; dz = s.dir.z; }
  else if (s.goal) {
    dx = s.goal.x - c.x; dz = s.goal.z - c.z; len = dist(dx, dz, 0, 0);
    if (len <= step) {
      c.x=s.goal.x;c.z=s.goal.z;s.goal=s.shopPath?.shift()??null;
      if(s.shopPath?.length===0)s.shopPath=null;
      return;
    }
  }
  else return;
  [c.x, c.z] = clampShop(s.id, c.x + dx / len * step, c.z + dz / len * step, geometry);
  c.dx = dx / len; c.dz = dz / len;
}

// ---------- 部隊 ----------
function clampWalk(x, z, dim) { // 道路、交會區、核心平台之內；核心本體不可穿越
  const R = RULES, half = dim.laneHalf ?? R.laneHalf;
  for (const s of L.SEATS) {
    const [cx,cz]=L.corePos(s.id,dim), d=dist(x,z,cx,cz);
    if (d < R.platform && (dim.coreOuterCut==null || s.dir[0]*(x-cx)+s.dir[1]*(z-cz)<=dim.coreOuterCut)) { if (dim.speedFixedDefense || d >= R.coreRadius || !d) return [x, z]; return [cx + (x - cx) / d * R.coreRadius, cz + (z - cz) / d * R.coreRadius]; }
  }
  const r = dist(x, z, 0, 0), ax = Math.abs(x), az = Math.abs(z);
  const n=L.coreRadial("N",dim), s=L.coreRadial("S",dim), w=L.coreRadial("W",dim), e=L.coreRadial("E",dim);
  if ((!dim.centerCross2026 && r <= R.junction) || (ax <= half && z >= -n && z <= s) || (az <= half && x >= -w && x <= e)) return [x, z];
  // 出界時取位移最小的合法位置
  const lane = ax < az ? [clamp(x, -half, half), clamp(z, -n, s)] : [clamp(x, -w, e), clamp(z, -half, half)];
  if (dim.centerCross2026) return lane;
  const hub = [x / r * R.junction, z / r * R.junction];
  return dist(x, z, ...hub) < dist(x, z, ...lane) ? hub : lane;
}
function waypoint(u, dim) { // 已在目標核心的軸線走廊就直行，否則先經中央折向
  const [tx, tz] = L.corePos(u.target, dim), [ox, oz] = L.ccw(L.seatById(u.target).dir);
  const off = u.x * ox + u.z * oz;
  if(dim.speedFixedDefense&&Math.hypot(u.x-tx,u.z-tz)<dim.platformWalkRadius)return [tx + ox * u.lat, tz + oz * u.lat];
  if (dim.centerCross2026 && !KINDS[u.kind].air && Math.abs(off)<=dim.laneHalf+1.2) {
    const sh=movementExtents(u.kind,dim);
    if(sh){
      const [l,t,r,b]=sh, half=dim.laneHalf;
      const [lo,hi]=ox<0?[r,l]:ox>0?[l,r]:oz<0?[b,t]:[t,b];
      // A footprint in the crossing arm cannot turn onto the destination arm
      // until it fits its width. Aim straight across to its existing lane offset
      // first; aiming diagonally at the destination can graze a concave corner.
      if(off-lo < -half+.05 || off+hi > half-.05)
        return [ox ? tx+ox*u.lat : u.x, oz ? tz+oz*u.lat : u.z];
    }
  }
  if (Math.abs(off) > (dim.laneHalf ?? RULES.laneHalf) + .3) return [0, 0];
  return [tx + ox * u.lat, tz + oz * u.lat];
}
function stepUnits(state, emit, dim) {
  const R = RULES, units = state.units, plan = [], damage = new Map(), by = new Map(), coreDamage = {};
  // 第一階段：全部依同一份位置決定目標與移動
  for (const u of units) {
    let foe = null, best = Infinity;
    for (const o of units) { if (o.team === u.team) continue; const d = dist(u.x, u.z, o.x, o.z); if (d < best || (d === best && o.id < foe.id)) { best = d; foe = o; } }
    if (best > R.aggro) foe = null;
    const p = { mx: 0, mz: 0, hit: null, core: null };
    u.foe = foe ? foe.id : 0;
    if (foe && best <= R.unitRange) p.hit = foe;
    else if (foe) { p.mx = foe.x - u.x; p.mz = foe.z - u.z; }
    else if (u.target) {
      const [cx, cz] = L.corePos(u.target, dim);
      if (dist(u.x, u.z, cx, cz) <= R.coreRadius + R.unitRange) p.core = u.target;
      else { const [wx, wz] = waypoint(u, dim); p.mx = wx - u.x; p.mz = wz - u.z; }
    }
    // 隊形分離
    let sx = 0, sz = 0;
    for (const o of units) {
      if (o === u) continue; const d = dist(u.x, u.z, o.x, o.z);
      if (d >= R.spacing) continue;
      if (d < 1e-6) { const q = u.id < o.id ? 1 : -1, [ox, oz] = L.ccw(L.seatById(u.seat).dir); sx += ox * q; sz += oz * q; } // 完全重疊時以編號左右分開
      else { const k = (R.spacing - d) / R.spacing / d; sx += (u.x - o.x) * k; sz += (u.z - o.z) * k; }
    }
    p.sx = sx; p.sz = sz; plan.push(p);
  }
  // 第二階段：傷害先累計、移動一起套用
  units.forEach((u, i) => {
    const p = plan[i];
    if (u.cd > 0) u.cd--;
    if ((p.hit || p.core) && !u.cd) {
      u.cd = R.unitCooldown;
      if (p.hit) { damage.set(p.hit.id, (damage.get(p.hit.id) || 0) + R.unitDamage); if (!by.has(p.hit.id)) by.set(p.hit.id, []); by.get(p.hit.id).push(u.seat); emit('shot', u.seat, { from: u.id, x: p.hit.x, z: p.hit.z }, true); }
      else { coreDamage[p.core] = (coreDamage[p.core] || 0) + R.unitDamage; const [cx, cz] = L.corePos(p.core, dim); emit('shot', u.seat, { from: u.id, x: cx, z: cz, core: p.core }, true); }
    }
    let x = u.x, z = u.z; const n = dist(p.mx, p.mz, 0, 0);
    if (n > 0) { const k = Math.min(R.unitSpeed, n) / n; x += p.mx * k; z += p.mz * k; u.dx = p.mx / n; u.dz = p.mz / n; }
    else if (p.hit) { const d = dist(p.hit.x, p.hit.z, u.x, u.z) || 1; u.dx = (p.hit.x - u.x) / d; u.dz = (p.hit.z - u.z) / d; }
    const m = dist(p.sx, p.sz, 0, 0);
    if (m > 0) { const k = Math.min(.05, m * .05) / m; x += p.sx * k; z += p.sz * k; }
    p.to = clampWalk(x, z, dim);
  });
  units.forEach((u, i) => { [u.x, u.z] = plan[i].to; });
  state.units = units.filter(u => {
    u.hp -= damage.get(u.id) || 0;
    if (u.hp > 0) return true;
    const killers = [...new Set(by.get(u.id))].sort((a, b) => L.seatIndex(a) - L.seatIndex(b));
    state.seats[u.seat].lost++; for (const k of killers) state.seats[k].kills++;
    emit('death', u.seat, { unit: u.id, x: u.x, z: u.z, by: killers }); return false;
  });
  stepCores(state, coreDamage, emit);
}
function stepCores(state, coreDamage, emit) {
  const fallen = [], overtime = state.version>=PYLON_CORE_FROM ? -1 : state.tick - RULES.overtimeAt;
  if (overtime === 0) emit('overtime', null, {});
  for (const id of SEAT_IDS) {
    const s = state.seats[id], hit = (coreDamage[id] || 0) + (overtime > 0 && overtime % RULES.overtimeEvery === 0 ? state.version >= 3 ? CORE.overtimeDamage : 1 : 0);
    if (!hit || !s.alive) continue;
    const prev = s.hp; s.hp = Math.max(0, s.hp - hit);
    for (const [at, level] of [[1, 'first'], [.5, 'half'], [.25, 'critical']]) {
      const mark = coreMax(state.version) * at; if (at === 1 ? prev === mark && s.hp < mark : prev > mark && s.hp <= mark) emit('core', id, { level, hp: s.hp });
    }
    if (s.hp === 0) fallen.push(id);
  }
  if (!fallen.length) return;
  // 同一步失守的核心一起生效，再改派、再判終局
  for (const id of fallen) { const s = state.seats[id]; s.alive = false; s.goal = s.dir = null; s.pad = -1; s.waiting = false; emit('fall', id, { gold: s.gold }); }
  if(state.version>=LOSSLESS_DEPLOYMENT_VERSION)cancelDefeatedDeployments(state,fallen,emit);
  if (state.scarabStaging?.length) state.scarabStaging=state.scarabStaging.filter(w=>!fallen.includes(w.seat));
  const standing = t => SEAT_IDS.some(id => state.seats[id].team === t && state.seats[id].alive);
  const a = standing('A'), b = standing('B');
  if (!a || !b) { state.mode = 'end'; state.winner = a ? 'A' : b ? 'B' : 'draw'; emit('end', null, { winner: state.winner }); return; }
  for (const id of SEAT_IDS) {
    if(state.version>=DEFEAT_RESIDUAL_VERSION&&!state.seats[id].alive)continue;
    let count = 0; const to = targetOf(state, id);
    for (const u of state.units) if (u.seat === id && fallen.includes(u.target)) { u.target = to; count++; }
    if (count) emit('reroute', id, { to, count });
  }
}

// ---------- 一步 ----------
// 回傳本步事件；shot 為呈現用暫態事件（transient），不列入紀錄
export function step(state, commands = []) {
  if (state.mode !== 'play') return [];
  const events = [], emit = (type, seat, data, transient = false) => events.push({ tick: state.tick, type, seat, team: seat ? state.seats[seat].team : null, ...data, ...(transient ? { transient: true } : {}) });
  state.tick++;
  if (state.tick === 1) emit('start', null, { seed: state.seed });
  const geometry = GEOMETRY[state.version], { dim } = geometry;
  for (const c of commands) apply(state, c, geometry);
  for (const c of botCommands(state, dim, emit)) apply(state, c, geometry);
  const live = SEAT_IDS.map(id => state.seats[id]).filter(s => s.alive);
  live.forEach(s => moveCommander(s, geometry));
  const econ = economyFor(state.version);
  // 累計期數每跨一個整數就發放，步號 19／38／57／75 循環，平均精確為 18.75 步。
  const incomeAge = state.tick - (econ.incomeFirst ?? 0);
  const pays = econ.pairedIncome ? pairedIncomeDue(state.tick) : state.version >= SPEED_INCOME_VERSION
    ? incomeAge >= 0 && Math.floor(incomeAge * 1000 / (SPEED_INCOME_PERIOD_MS * HZ)) >
      Math.floor((incomeAge - 1) * 1000 / (SPEED_INCOME_PERIOD_MS * HZ))
    : state.version >= 8
    ? Math.floor(state.tick / econ.incomeEvery) > Math.floor((state.tick - 1) / econ.incomeEvery)
    : state.tick % econ.incomeEvery === 0;
  if (pays) for (const s of live) s.gold += econ.income ?? 1;
  if (econ.bonusIncome !== undefined) {
    // Integer milliseconds × HZ; keep the fractional step remainder across payouts.
    const age = state.tick*1000 - econ.bonusFirstMs*HZ, period = econ.bonusEveryMs*HZ;
    if (age>=0 && Math.floor(age/period)!==Math.floor((age-1000)/period)) {
      for (const s of live) s.gold += econ.bonusIncome;
    }
  }
  if (econ.probeCurve && state.tick % HZ === 0) {
    for (const s of live) s.gold += curveDeposit(s.id, state.tick / HZ);
  } else if (econ.probeIncome !== undefined && state.tick >= econ.probeFirstTick &&
      (state.tick - econ.probeFirstTick) % econ.probeEveryTicks === 0) {
    for (const s of live) s.gold += econ.probeIncome;
  }
  if (state.version >= DEFENSE_VERSION) for (const c of commands) {
    if (c?.type === 'tower') buyTower(state,state.seats[c.seat],dim,emit,c.kind);
    else if (c?.type === 'repair' && state.version >= BUILDING_REPAIR_VERSION)
      repairBuildings(state,state.seats[c.seat],{hp:coreMax(state.version),shield:coreShieldMax(state.version)},emit);
    else if (state.version >= SPECIAL_POWER_VERSION && c?.type === 'special')
      applySpecialPower(state,c.seat,c.power,dim,targetOf,emit);
  }
  if (state.version >= BOT_TACTICS_VERSION && state.tick % BOT_SPECIAL_REVIEW_TICKS === 0) {
    const pads=padsFor(state.version), max=coreMax(state.version);
    for (const s of live) {
      if (!state.bots[s.id]) continue;
      const [x,z]=L.corePos(s.id,dim), ally=live.find(t=>t.id!==s.id&&t.team===s.team);
      const [ax,az]=ally?L.corePos(ally.id,dim):[];
      const power=chooseBotSpecial(state,s,dim,{x,z},ally?{id:ally.id,x:ax,z:az,hp:ally.hp}:null,pads,max);
      if (power) applySpecialPower(state,s.id,power,dim,targetOf,emit,{allowBot:true});
    }
  }
  const beforePurchases=state.serial;
  for (const s of live) checkBeacon(state, s, emit, dim);
  if (state.version >= 3) stepCores(state, stepRoster(state, emit, dim, { RULES, waypoint, clampWalk }), emit);
  else stepUnits(state, emit, dim);
  if (state.version>=SPEED_SCARAB_REFILL_FROM) {
    const frame=framesAt(state.tick);
    // #4 follows combat, but precedes the original purchase trigger #35.
    if(frame!==framesAt(state.tick-1)&&speedScarabRefillFrame(frame)) {
      refillSpeedScarabs(state,beforePurchases,WARBRINGER_CAPACITY);
      if(state.version>=LOSSLESS_DEPLOYMENT_VERSION) {
        if(state.mode==='play')transferPaidDeployments(state,beforePurchases,dim,emit);
      } else if(state.version>=WARBRINGER_FIDELITY_VERSION) transferPaidWarbringers(state,beforePurchases,dim,emit);
    }
  }
  return events;
}

// ---------- 狀態摘要（FNV-1a，供重跑比對） ----------
export function digest(value) {
  const text = JSON.stringify(value); let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16).padStart(8, '0');
}
// 依紀錄重跑：record = { seed, bots, commands: [{ tick, seat, type, ...payload }], ticks? }
export function replay(record, maxTicks = 30 * 60 * 30) {
  const state = createSim(record), log = [], marks = []; let i = 0;
  const limit = record.ticks ?? maxTicks;
  while (state.mode === 'play' && state.tick < limit) {
    const now = []; while (i < record.commands.length && record.commands[i].tick === state.tick + 1) now.push(record.commands[i++]);
    for (const e of step(state, now)) if (!e.transient) log.push(e);
    if (state.tick % 30 === 0) marks.push(digest(state));
  }
  return { state, log, marks, final: digest(state), events: digest(log) };
}
