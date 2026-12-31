// DEV02 呈現層：讀取模擬狀態、把輸入換成指令。規則都在 sim.mjs。
import * as THREE from 'three';
import * as L from '../dev05-layout/layout.mjs';
import * as W from '../dev05-layout/world.js';
import * as S from './sim.mjs';
import { createMatchClock } from './match-clock.mjs';
import { createReinforcementUi } from './reinforcement-ui.mjs?v=657';
import { BUILDING_REPAIR_COST } from './building-repair.mjs';
import { ARENA_V8 as ARENA, fitArenaCamera, fitNearCamera } from './arena.mjs';
import { roadRegions, roadRegionAt, focusRoadCamera } from './road-zoom.mjs';
import * as SF from './surfaces.js';
import { createOrbitBackdrop } from './orbital-background.js?v=660';
import { commercialGeometry, commercialMaterials } from './commercial-art.js';
import { createWarbringerArtBudget } from './warbringer-art-budget.mjs';
import * as groundArt from './ground-motion-art.js';
import { advanceGroundGait, groundGaitBuffer, groundGaitPose, groundGaitVisible, usesGroundGait, withGroundGait } from './ground-motion-art.js';
import { advanceFlightBank, flightBankPose, usesFlightBank } from './flight-bank-art.js';
import { fieldUnitShape } from './field-unit-size.mjs';
import { createShopFog } from './shop-fog.js';
import { artShopSlots } from './art-shop-order.mjs';
import { trioShopSlots } from './shop-trio-layout.mjs';
import { shopFaction, initialSquadCapacity, uploadActiveInstances, firebatVisual, advanceEffectBatch, airShadowAlpha, airShadowOffset, createFrameCounters } from './visual-polish.mjs';
import { createDossier } from './dossier.js';
import { detailCommander, detailMaterials, triangles } from './detail-models.js';
import { compactDragoonModels } from './compact-dragoon.js';
import { refreshedModels, refreshedMaterials } from './unit-art-refresh.js';
import { unitModels, FLY_HEIGHT, WING_HINGE, HOVER_HEIGHT } from './unit-models.js';
import { createAudio, LEVEL_NAMES } from './audio.js';
import { createCombatAudio, viewportSound } from './combat-audio.mjs';
import MUSIC_DATA from './music-data.generated.js';
import { TRACKS, PHASE_NAMES, MUSIC_CREDITS, CREDIT_LINKS, battleDue } from './music-tracks.mjs';
import { KINDS, kindFor, rosterFor, ATTACKS, CORE, FRAME_MS, SHOP_TRIO_VERSION } from './roster.mjs';
import * as HS from './high-scene.js';
import { createCoreStatus } from './core-status.js';
import { attackPose } from './combat-phases.mjs';
import { DEFENSE_VERSION, VISIBILITY_VERSION, DEFENSE_TUNING_VERSION, TOWER, towerCost, towerSpec } from './defense-tower.mjs';
import { towerModels } from './defense-tower-view.js';
import { buildSpecialZones } from './special-zone.js';
import { fitSpecialZoneCamera, specialZoneFor, SPECIAL_BEACONS, SPECIAL_ZONE } from './special-zone-layout.mjs';
import { GLOBAL_SPECIAL_POWER_FROM, SPECIAL_POWER_VERSION, SPECIAL_POWER_COSTS, specialPowerZone, specialPowerTargets } from './special-powers.mjs';
import { createSpecialPowerUi, formatMinerals, powerResult, SPECIAL_POWER_LABELS } from './special-power-ui.js';
import { COMPACT_SPECIAL_UI_FROM, createCompactSpecialPowerUi, installCompactSpecialHud } from './compact-special-power-ui.js';
import { createDirectSpecialBeacons } from './direct-special-beacons.js';
import { createResponsiveFieldUi, CURRENT_FIELD_TOWER_LABELS, FIELD_TOWER_LABELS } from './responsive-field-ui.js?v=657';
import { PORTRAIT_OVERVIEW_VERSION, isNarrowPortrait, overviewAngles, syncPortraitOverview, setPortraitOverviewActionInset, setPortraitOverviewFog, ensureDrawingBuffer, overviewPixelRatio, portraitOverviewScale } from './portrait-overview.js';

const $ = id => document.getElementById(id), canvas = $('stage'), { scene } = W, R = S.RULES;
const ORBIT_LAB=document.documentElement.dataset.orbitBackdrop==='true';
const ORBIT_DRIFT=ORBIT_LAB&&document.documentElement.dataset.orbitDrift==='true';
const reducedOrbitMotion=ORBIT_DRIFT?matchMedia('(prefers-reduced-motion: reduce)'):null;
const ORBIT_CAMERA = document.documentElement.dataset.orbitCamera === 'true';
const PREP_CLEANUP = document.documentElement.dataset.prepCleanup === 'true';
const ORBIT_PITCH_FRAMING = document.documentElement.dataset.orbitPitchFraming === 'true';
const PERSONAL_NEAR_55 = document.documentElement.dataset.personalNearPitch === '55';
const prepView = L.parseView('team:A');
const prepAzimuth = L.viewAngles(prepView).az;
const orbitBackdrop=ORBIT_LAB?createOrbitBackdrop(scene,canvas,{fixed:new URLSearchParams(location.hash.slice(1)).get('orbit'),followCamera:ORBIT_CAMERA,drift:ORBIT_DRIFT,slowGround:document.documentElement.dataset.orbitPace==='slow-ground'}):null;
const hash = new URLSearchParams(location.hash.slice(1));
// Select the requested trial while preserving the official and offline entry points.
const requestedMatch = Number(document.documentElement.dataset.match);
const MATCH_VERSION = [8, DEFENSE_VERSION, VISIBILITY_VERSION, DEFENSE_TUNING_VERSION, S.DRAGOON_TRACK_RANGE_FROM, S.DRAGOON_RANGE_TRIAL_FROM, SPECIAL_POWER_VERSION, S.UNIFIED_ATTACK_RANGE_FROM, S.FIELD_CONTROLS_VERSION,S.EXPANSION_VERSION,S.LONG_SHOP_VERSION,S.SPEED_SHOP_VERSION,S.SPEED_INCOME_VERSION,S.BOT_TACTICS_VERSION,S.BONUS_INCOME_VERSION,S.OCCUPANCY_VERSION,S.ROAD_WEAPON_SCALE_FROM,S.PYLON_CORE_FROM,GLOBAL_SPECIAL_POWER_FROM,S.SPEED_COMBAT_STATS_FROM,S.SPEED_FIXED_DEFENSE_FROM,S.MELEE_TRIO_VERSION,S.RESERVE_SPAWN_VERSION,S.SPEED_PURCHASED_TOWERS_FROM,S.INSET_SHOP_VERSION,S.DEEP_INSET_SHOP_VERSION,S.INSET_CORE_VERSION,S.CLIPPED_PLATFORM_VERSION,S.SPEED_LOCOMOTION_VERSION,S.PORTRAIT_FIELD_VERSION,S.SOURCE_ATTACK_VERSION,S.PROBE_INCOME_VERSION,S.BUILDING_REPAIR_VERSION,S.PROBE_CURVE_VERSION,S.EXTENDED_SOURCE_ATTACK_VERSION,S.PIXEL_COHERENCE_VERSION,S.SCARAB_ROUTING_VERSION,S.SCARAB_PREDICTION_VERSION,S.SCARAB_BUILDING_SPLASH_VERSION,S.SPEED_AIR_SPAWN_VERSION,S.SCOURGE_PURSUIT_VERSION,S.SPEED_PAIRED_INCOME_VERSION,SHOP_TRIO_VERSION,S.SPEED_CENTER_CROSS_VERSION,S.SOURCE_LOCAL_COLLISION_VERSION,S.SOURCE_BASE_LAYOUT_VERSION,S.SHOP_TRIO_CALIBRATION_VERSION,S.SOURCE_REGENERATION_VERSION,S.NO_LOCAL_WAIT_VERSION,S.WARBRINGER_FIDELITY_VERSION,S.SCARAB_EARLY_CONTACT_VERSION,S.DEFEAT_RESIDUAL_VERSION,S.SPEED_AIR_PLACEMENT_VERSION,S.ARCHON_STRUCTURE_SPLASH_VERSION,S.HALO_BULLET_CAP_VERSION,S.ONCE_PER_TOWER_KIND_VERSION,S.LOSSLESS_DEPLOYMENT_VERSION,S.AIR_WEAPON_FOLLOWUP_VERSION,S.SCARAB_FIDELITY_VERSION,S.TOWER_ESCAPE_VERSION,S.TOWER_THREAT_VERSION].includes(requestedMatch) ? requestedMatch : S.VERSION;
const NEW_FIELD=MATCH_VERSION>=S.PORTRAIT_FIELD_VERSION;
const coreHudOverview=document.getElementById('cores');
const roadZoomNav=document.getElementById('road-zoom-nav');
// Retain the old page bindings only; the new court uses buttons / beacons.
const TRIO_SHOP = MATCH_VERSION >= SHOP_TRIO_VERSION;
const CALIBRATED_TRIO = MATCH_VERSION >= S.SHOP_TRIO_CALIBRATION_VERSION;
const USE_MELEE_KEYS = MATCH_VERSION >= S.MELEE_TRIO_VERSION;
const UNIT_BARS_ONLY = MATCH_VERSION >= S.RESERVE_SPAWN_VERSION;
const ART_PASS = document.documentElement.dataset.art615 === 'true';
// An entry-point art flag (not a simulation/replay format).
const WARBRINGER_GAIT = document.documentElement.dataset.warbringerGait === 'true';
const warbringerBudget=createWarbringerArtBudget();
let warbringerCount=0, warbringerStatic=false;
const hasBattleGait = kind => usesGroundGait(kind) && (kind!=='warbringer' || WARBRINGER_GAIT);
const VISUAL_POLISH = ART_PASS && document.documentElement.dataset.visualPolish === 'r13';
const FIELD_SIZE_TRIAL = ART_PASS && document.documentElement.dataset.fieldSize === 'true';
const GLOBAL_POWERS = MATCH_VERSION >= GLOBAL_SPECIAL_POWER_FROM;
const EXPANSION = MATCH_VERSION >= S.EXPANSION_VERSION;
const SHOP_HOTKEYS = USE_MELEE_KEYS ? '1234567890-=jkl' : EXPANSION ? '1234567890-=' : '123456789';
const KIND_IDS = rosterFor(Math.max(7,MATCH_VERSION));
const FIELD_CONTROLS = MATCH_VERSION >= S.FIELD_CONTROLS_VERSION;
const DEFENSE_LAB = MATCH_VERSION >= DEFENSE_VERSION;
const DRAGOON_FX = MATCH_VERSION >= DEFENSE_TUNING_VERSION;
const SPECIAL_LAB = document.documentElement.dataset.specialLab === 'true';
const SCENE_SPECIAL_DECK = SPECIAL_LAB && !FIELD_CONTROLS;
const MATCH_DIM = S.dimFor(MATCH_VERSION);
const CAMERA_DIM=MATCH_VERSION>=S.LONG_SHOP_VERSION?MATCH_DIM:ARENA;
const TOWER_MUZZLE = MATCH_DIM.visibleTower ? 1.54 : 1.25;
const classicDisplayNames = GLOBAL_POWERS ? Object.freeze({
  battlecruiser:'末日巨獸戰巡艦', guardian:'守護者飛螳', valkyrie:'女武神飛彈艇', ...(TRIO_SHOP?{warbringer:'掠奪者'}:{}),
}) : {};
const unitName = kind => classicDisplayNames[kind] ?? KINDS[kind].name;
const renamedEventLabels = new Map([['死靈戰機',unitName('wraith')],
  ...Object.keys(classicDisplayNames).map(kind=>[KINDS[kind].name,unitName(kind)])]);
const MATCH_PADS = S.padsFor(MATCH_VERSION).map(p => p.kind === 'wraith' || Object.hasOwn(classicDisplayNames,p.kind)
  ? {...p,label:unitName(p.kind)} : p);
const ART_SHOP = ART_PASS && USE_MELEE_KEYS;
const shopWide = ART_SHOP && !TRIO_SHOP ? matchMedia('(orientation: landscape)') : null;
const trioSlots=TRIO_SHOP ? trioShopSlots(MATCH_PADS) : null;
const shopSlots = () => TRIO_SHOP ? trioSlots : ART_SHOP ? artShopSlots(MATCH_PADS,SHOP_HOTKEYS,shopWide.matches?5:3)
  : MATCH_PADS.map((p,index)=>({kind:p.kind,index,key:SHOP_HOTKEYS[index]}));
const artShortcut = index => shopSlots().find(p=>p.index===index)?.key?.toUpperCase();

const pylonName = GLOBAL_POWERS ? '輸送塔' : '水晶塔';
const MINERALS = MATCH_VERSION >= SPECIAL_POWER_VERSION;
const ACTIVE_SPECIAL = MINERALS && (SPECIAL_LAB||FIELD_CONTROLS);
const DIRECT_SPECIAL = !FIELD_CONTROLS && ACTIVE_SPECIAL && MATCH_VERSION >= COMPACT_SPECIAL_UI_FROM && document.documentElement.dataset.specialControls==='direct';
const COMPACT_SPECIAL = !FIELD_CONTROLS && !DIRECT_SPECIAL && ACTIVE_SPECIAL && MATCH_VERSION >= COMPACT_SPECIAL_UI_FROM;
const liveEconomy=S.economyFor(MATCH_VERSION), matchTowerCost=towerCost(MATCH_VERSION,FIELD_CONTROLS?'photon':undefined);
const currency=MINERALS?'礦':'金', amount=MINERALS?formatMinerals:String;
const price = value => `${amount(value)} ${currency}`;
const speedIncomeText = `開局無預存礦，首輪發 ${price(liveEconomy.income)}，之後平均每 ${liveEconomy.incomeEvery / S.HZ} 對局秒發放一次${liveEconomy.pairedIncome ? '（一長一短成對入帳）' : ''}${liveEconomy.bonusIncome ? `；約 ${(liveEconomy.bonusFirstMs/1000).toFixed(1)} 秒首發額外 ${price(liveEconomy.bonusIncome)}，之後約每 ${(liveEconomy.bonusEveryMs/1000).toFixed(1)} 秒追加` : ''}${liveEconomy.probeIncome ? `；工兵採礦折算：對局第 ${liveEconomy.probeFirstTick / S.HZ} 秒起每 ${liveEconomy.probeEveryTicks / S.HZ} 秒加 ${price(liveEconomy.probeIncome)}（2009 採礦實測的固定近似）` : ''}${liveEconomy.probeCurve ? '；探測機採礦：依四席實測每秒查表（每趟 8 礦，可能同秒多筆或沒有入帳）。前 15 分鐘按原表，之後循環第 10–15 分鐘；不另派工兵。' : ''}`;
const towerNames=GLOBAL_POWERS?CURRENT_FIELD_TOWER_LABELS:FIELD_TOWER_LABELS;
const towerColours={photon:'#aeeaff',spore:'#bbf480',sunken:'#f4a090'};
const specialDeckPowers=SCENE_SPECIAL_DECK&&ACTIVE_SPECIAL?Object.fromEntries(Object.entries(SPECIAL_POWER_COSTS)
  .map(([key,cost])=>[key,{label:SPECIAL_POWER_LABELS[key],price:price(cost)}])):null;
const absoluteSpeed = document.documentElement.dataset.absoluteSpeed === 'true';
const CLOCK_RECOVERY = document.documentElement.dataset.clockRecovery === 'true';
const STABLE_PAUSE = document.documentElement.dataset.stablePause === 'true';
const HALF_SPEED = absoluteSpeed && document.documentElement.dataset.halfSpeed === 'true';
const SPEEDS = HALF_SPEED ? [1, 2, 4, 0.5] : [1, 2, 4], DEFAULT_SPEED = absoluteSpeed ? 0 : 1;
const matchClock = CLOCK_RECOVERY ? createMatchClock({hz:S.HZ}) : null;
const creditClock = (now = performance.now()) => {
  if (mode === 'play' && !document.hidden) matchClock?.sample(now, SPEEDS[speed]);
};
const CLEAR_SPAWN_SIGHTLINES = document.documentElement.dataset.clearSpawnSightlines === 'true';
let inBattle = false, state = null, record = null, seat = null, queue = [], mode = 'menu', speed = DEFAULT_SPEED, accumulator = 0, previous = 0, logRows = [];
let reinforcementFx;
let renderer, camera, dossier, towers, specialPowerUi, view = L.parseView('team:A'), angles = L.viewAngles(view), from = null, anim = 1, safe = { l: 0, t: 0, w: 16, h: 9 };

// ---------- 場景物件 ----------
const deploymentUnit = kind => ['battlecruiser','valkyrie','corsair'].includes(kind) ? '艘' : ['guardian','warbringer','ultralisk','zergling'].includes(kind) ? '隻' : kind==='goliath'?'台':'名';
const MAX = 128, CORE_MAX = S.coreMax(MATCH_VERSION), CORE_SHIELD = S.coreShieldMax(MATCH_VERSION), dummy = new THREE.Object3D(), markerGroup = new THREE.Group(), padGroup = new THREE.Group(), fallGroup = new THREE.Group();
const FIXED_SHOP_MODELS = document.documentElement.dataset.shopStatic === 'true';
const padModels = new THREE.Group(); // 信標上的兵種展示模型：不在單位點選清單內；點到時視同走向該信標
scene.add(markerGroup, padGroup, fallGroup, padModels);
// 各兵種呈現參數：點選球心高度與半徑、血條高度（不含飛行高度）、命中煙團高度與大小
const LOOK = {
  marine: { pick: [.9, 1.3], top: 2.15, puff: [1.1, .3] }, dragoon: { pick: [.9, 1.8], top: 2.25, puff: [1.1, .55] }, mutalisk: { pick: [.58, 1.8], top: 1.75, puff: [1.8, .3] },
  hydralisk: { pick: [.8, 1.3], top: 1.95, puff: [1.1, .3] }, archon: { pick: [1.05, 1.5], top: 2.45, puff: [1.1, .9] }, wraith: { pick: [.4, 1.6], top: 1.2, puff: [FLY_HEIGHT + .4, .45] },
  battlecruiser: { pick: [.4, 2.1], top: 1.55, puff: [FLY_HEIGHT + .4, .5] }, scout: { pick: [.4, 1.5], top: 1.1, puff: [FLY_HEIGHT + .4, .45] }, scourge: { pick: [.45, 1.0], top: 1.0, puff: [FLY_HEIGHT + .4, .3] },
  guardian: {pick:[.85,1.85],top:1.85,puff:[.8,.43]},
  valkyrie: {pick:[.6,1.85],top:1.7,puff:[FLY_HEIGHT+.45,.33]},
  zealot: {pick:[.95,1.45],top:2.35,puff:[1.05,.4]},
  firebat: {pick:[.9,1.45],top:2.15,puff:[.5,.5]},
  ultralisk: {pick:[1.0,2.2],top:2.5,puff:[.75,.55]},
  warbringer: {pick:[.7,1.85],top:1.78,puff:[.28,.76]},
  corsair:{pick:[.50,1.55],top:1.25,puff:[FLY_HEIGHT+.35,.42]},
  goliath:{pick:[.9,1.36],top:2.05,puff:[.8,.40]},
  zergling:{pick:[.48,1.0],top:1.1,puff:[.52,.27]},
};
// Flight height comes from existing render rules; shadow scale is visual only.
const flightShadow = {
  mutalisk:[1.6,.76], wraith:[1.45,1.02], battlecruiser:[2.25,1.48],
  scout:[1.56,1.04], scourge:[.87,.71], guardian:[1.24,1.05], valkyrie:[1.8,1.0],corsair:[1.62,.94],
};
const [airShadowX,airShadowZ]=airShadowOffset(FLY_HEIGHT);
function makeAirShadowAlphaMap(){
  const side=32,data=new Uint8Array(side*side*4);
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    const v=airShadowAlpha(2*i/(side-1)-1,2*j/(side-1)-1), ix=4*(i+j*side);
    data[ix]=data[ix+1]=data[ix+2]=v;data[ix+3]=255;
  }
  const map=new THREE.DataTexture(data,side,side);
  map.magFilter=map.minFilter=THREE.LinearFilter;map.needsUpdate=true;
  return map;
}
const liftOf = (spec, t = 0, id = 0) => spec.air ? FLY_HEIGHT : spec.hover ? HOVER_HEIGHT + Math.sin(t * .12 + id) * .06 : 0;
let pylonModels, coreStatus, shopFog, squads, commanders, barBack, barFill, shots, puffs, orbs, orbGlow, glaives, darts, missiles, bolts, cruiserPulse, shadows, turretOrbs, acid, halo, scarab, goliathRocket;
const inst = (geo, mat, n = MAX) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
let bodyTriangles;
const looks = {}, wingedKinds = new Set();
const CLASSIC_GOLIATH=document.documentElement.dataset.goliathArt==='classic';
const artMaterials=(kind,id,quality='std')=>{
  const {primary,secondary}=L.seatById(id);
  return (ART_PASS && commercialMaterials(kind,primary,secondary,quality)) || (DEFENSE_LAB && refreshedMaterials(kind,primary));
};
function buildActors() {
  const commander = {
    hull: new THREE.CylinderGeometry(.5, .75, 1.7, 8).translate(0, .95, 0),
    dark: new THREE.CylinderGeometry(.4, .4, .6, 12).translate(0, 2.1, 0),
    lamp: new THREE.BoxGeometry(.6, .16, .3).translate(0, 2.15, .28),
  };
  const build = q => Object.fromEntries(KIND_IDS.map(k => [k, (ART_PASS&&commercialGeometry(k,q)) || ((MATCH_VERSION>=VISIBILITY_VERSION && k==='dragoon' && compactDragoonModels[q]) || (DEFENSE_LAB && refreshedModels[q][k]) || unitModels[q][k])()]));
  looks.std = { ...build('std'), commander }; looks.high = { ...build('high'), commander: detailCommander() };
  if(WARBRINGER_GAIT)for(const q of ['std','high'])groundArt.bakeWarbringerWave(looks[q].warbringer);
  for(const kind of KIND_IDS)if(Object.keys(looks.std[kind]).some(p=>p.endsWith(':L')||p.endsWith(':R')))wingedKinds.add(kind);
  squads = {}; commanders = {};
  for (const s of L.SEATS) {
    const M = W.seatMats[s.id];
    squads[s.id] = Object.fromEntries(KIND_IDS.map(k => {
      const capacity = VISUAL_POLISH ? initialSquadCapacity(k) : MAX;
      const gait = ART_PASS && hasBattleGait(k) ? groundGaitBuffer(capacity) : null;
      return [k, Object.keys(looks.std[k]).map(part => { // 第一個部件必須是本體（點選與高度以它為準）
      const [material, tag] = part.split(':'), base = (artMaterials(k,s.id) || { hull: M.paint, dark: W.MAT.black, lamp: M.glow })[material];
      const x = inst(looks.std[k][part], gait ? withGroundGait(base,k) : base, capacity);
      if(gait)x.instanceColor = gait;
      if (ART_PASS) x.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      x.castShadow = !(DEFENSE_LAB&&k==='archon') && (!ART_PASS || !['seatPrimary','seatSecondary','lamp'].includes(material)); Object.assign(x.userData, { part, material, side: tag === 'L' ? -1 : tag === 'R' ? 1 : 0 }); return x;
    })];}));
    const c = new THREE.Group(), add = (g, m, y, z = 0) => { const x = new THREE.Mesh(g, m); x.position.set(0, y, z); x.castShadow = true; c.add(x); return x; };
    add(commander.hull, M.paint, 0); add(commander.dark, W.MAT.steel, 0); add(commander.lamp, M.glow, 0);
    const ring = add(new THREE.TorusGeometry(1, .1, 6, 24), M.glow, .16); ring.rotation.x = Math.PI / 2; ring.castShadow = false;
    scene.add(c); commanders[s.id] = c;
  }
  const flat = color => new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false, depthTest: false, transparent: true });
  barBack = inst(new THREE.PlaneGeometry(1, 1), flat(0x05080b), 2048); barFill = inst(new THREE.PlaneGeometry(1, 1), flat(0xffffff), 2048);
  barBack.renderOrder = 6; barFill.renderOrder = 7;
  shots = inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), 128); puffs = inst(new THREE.SphereGeometry(.5, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: .7 }), 128);
  shots.live = []; puffs.live = [];
  // 投射物：重騎兵光球與飛螳彈體，位置完全取自模擬狀態
  orbs = inst(new THREE.IcosahedronGeometry(.34, 2), new THREE.MeshBasicMaterial({ toneMapped: false }), 128);
  if (DRAGOON_FX) {
    orbGlow=inst(new THREE.SphereGeometry(.51,12,8), new THREE.MeshBasicMaterial({
      color:0x55cbff,transparent:true,opacity:.24,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false
    }),128);
  }
  glaives = inst(new THREE.OctahedronGeometry(.34).scale(1, .35, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), 128);
  darts = inst(new THREE.ConeGeometry(.07, .5, 5).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false }), 128); // 刺蛇骨刺
  missiles = inst(new THREE.BoxGeometry(.1, .1, .55), new THREE.MeshBasicMaterial({ toneMapped: false }), 128); // 死靈式戰機對空飛彈
  cruiserPulse = inst(new THREE.BoxGeometry(.16,.16,.72), new THREE.MeshBasicMaterial({ toneMapped:false }), 128);
  if(FIELD_CONTROLS)turretOrbs=inst(new THREE.SphereGeometry(.18,10,8),new THREE.MeshBasicMaterial({toneMapped:false}),MATCH_DIM.speedFixedDefense?128:64);
  bolts = inst(new THREE.CapsuleGeometry(.09, .3, 3, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false }), 128); // 斥候對空反物質飛彈（一次兩發，畫成一枚）
  if(EXPANSION){
    const mat=()=>new THREE.MeshBasicMaterial({toneMapped:false});
    acid=inst(new THREE.IcosahedronGeometry(.2,1),mat());
    halo=inst(new THREE.CapsuleGeometry(.065,.27,3,6).rotateX(Math.PI/2),mat(),384);
    scarab=inst(new THREE.CapsuleGeometry(.14,.26,4,7).rotateX(Math.PI/2),mat());
  }
  if(TRIO_SHOP) goliathRocket=inst(new THREE.CapsuleGeometry(.065,.27,3,6).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({toneMapped:false}),192);
  shadows = inst(new THREE.CircleGeometry(.55, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x02060a, transparent: true, opacity: .42, depthWrite: false, ...(VISUAL_POLISH?{alphaMap:makeAirShadowAlphaMap()}:{}) }), 256);
}
const relOf = id => L.relation(view.kind === 'plan' || !seat ? view : { kind: 'seat', id: seat }, id);
const relColor = id => L.RELATIONS[relOf(id)]?.color ?? '#c8d2da';
const relName = id => seat ? { self: '我席', ally: '隊友', enemy: '敵方' }[relOf(id)] : L.TEAMS[L.seatById(id).team].name;
const seatName = id => `${L.seatById(id).name}席`;

let compactPadLabels = false;
function buildPads() {
  W.clear(padGroup);
  for (const o of [...padModels.children]) padModels.remove(o); // 幾何與材質共用 looks／seatMats，不釋放
  for (const id of S.SEAT_IDS) MATCH_PADS.forEach((p, i) => { // 四席每座信標都立對應兵種的展示模型（觀戰與他席也看得到）；圈與標籤只畫自己的席位
    if (!p.kind) return;
    const M = W.seatMats[id], g = new THREE.Group(), [lx, lz] = MATCH_DIM.shopPadPositions[i], spec = KINDS[p.kind];
    for (const [part, geo] of Object.entries(looks.std[p.kind])) { const m = new THREE.Mesh(geo, (artMaterials(p.kind,id) || { hull: M.paint, dark: W.MAT.black, lamp: M.glow })[part.split(':')[0]]); m.castShadow = !(DEFENSE_LAB&&p.kind==='archon'); m.userData.pad = i; m.userData.clearMaterial = m.material; m.userData.clearShadow = m.castShadow; g.add(m); }
    const [wx, wz] = S.toWorld(id, lx, lz, MATCH_DIM), home = L.seatById(id).dir;
    g.position.set(wx, .42 + (spec.air ? .5 : spec.hover ? .2 : 0), wz); g.scale.setScalar(TRIO_SHOP ? .77 : compactPadLabels ? 1.4 : 1.15); // 橫式矮螢幕再放大，維持可辨
    if(CALIBRATED_TRIO){
      const oldScale=fieldUnitShape(p.kind,true), newScale=fieldUnitShape(p.kind,true,true);
      g.scale.set(g.scale.x*newScale[0]/oldScale[0],g.scale.y*newScale[1]/oldScale[1],g.scale.z*newScale[2]/oldScale[2]);
    }
    g.userData.facing = Math.atan2(-home[0], -home[1]); g.userData.pad = i; g.userData.seat = id; padModels.add(g);
    if (FIXED_SHOP_MODELS) g.rotation.y = g.userData.facing;
  });
  if (!seat) return;
  MATCH_PADS.forEach((p, i) => {
    const [x, z] = S.padWorld(seat, i, MATCH_DIM);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(S.padRadiusFor(MATCH_VERSION), .09, 6, 32), new THREE.MeshBasicMaterial({ color: p.locked ? 0x6a747c : 0xffe9a8, toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.set(x, .42, z); ring.userData.pad = i; padGroup.add(ring);
    const t = W.label(compactPadLabels && !TRIO_SHOP ? 108 : 300, 108, (g, w, h) => {
      g.fillStyle = 'rgba(7,11,15,.84)'; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 14); g.fill(); g.lineWidth = 5; g.strokeStyle = p.locked ? '#6a747c' : '#ffe9a8'; g.stroke();
      const code = ART_SHOP ? artShortcut(i) : String(i + 1);
      const lines = TRIO_SHOP ? (compactPadLabels ? [p.label] : [p.label,price(p.cost)]) : compactPadLabels ? [p.locked ? '—' : code]
        : p.locked ? ['未開放'] : [`${code}｜${p.label}`, price(p.cost)];
      g.fillStyle = p.locked ? '#9eabb4' : '#fff';
      g.font = `800 ${compactPadLabels && !TRIO_SHOP ? 76 : 42}px ${W.FONT}`;
      lines.forEach((line,n)=>{const y=h/2+2+(n-(lines.length-1)/2)*46;if(TRIO_SHOP)g.fillText(line,w/2,y,w-20);else g.fillText(line,w/2,y);});
    });
    const six = MATCH_PADS.length > 4, nine = MATCH_PADS.length > 6; // 六信標排三列：標籤放低、縮小；九信標三欄欄距 3，標籤再縮到 2.76 寬，左右不重疊
    t.position.set(x, six ? 2.8 : 3.4, z);
    if (TRIO_SHOP) t.scale.set(2.35, .89, 1);
    else if (compactPadLabels) t.scale.set(2.65, 2.55, 1).multiplyScalar(nine ? .62 : six ? .7 : 1);
    else t.scale.set(p.locked ? 2.9 : 4.6, p.locked ? 1.05 : 1.66, 1).multiplyScalar(nine ? .6 : six ? .8 : 1);
    padGroup.add(t);
  });
}
function padModelAt(e) {
  pointRay(e); picks.length = 0; ray.intersectObjects(padModels.children.filter(g => g.visible && g.userData.seat === seat), true, picks); // 只有自己席位的模型可點
  return picks.length ? picks[0].object.userData.pad : -1;
}
function markFallen(id) {
  const [x, z] = L.corePos(id,MATCH_DIM);
  const t = W.label(300, 120, (g, w, h) => { g.fillStyle = 'rgba(40,6,10,.92)'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd0d0'; g.font = `800 64px ${W.FONT}`; g.fillText('✕ 失守', w / 2, h / 2 + 3); });
  t.position.set(x, 6, z); t.scale.set(7, 2.8, 1); fallGroup.add(t);
}

// ---------- 鏡頭 ----------
let fittedView, fittedSafe, overview = false, portraitAtlas = 0, poseRevision=0;
const roadFocusRegions = roadRegions(MATCH_DIM);
let roadFocus = null, roadPress = null;
function setRoadFocus(region) {
  if (roadFocus === region) return;
  roadFocus = region;
  if(!roadZoomNav)return;
  roadZoomNav.hidden = !region;
  $('road-zoom-lower').disabled = region?.id === seat;
  // Refresh safe framing immediately; the navigation row changes the HUD height.
  if (renderer) resize();
  fittedView = null;
}
if(roadZoomNav)$('road-zoom-lower').onclick = () => {
  if (!roadFocus || view.kind !== 'seat' || view.id !== seat) return;
  setRoadFocus(roadFocusRegions.find(region => region.id === seat));
  pose();
  canvas.focus({preventScroll:true});
};
if(roadZoomNav)$('road-zoom-reset').onclick = () => {
  setRoadFocus(null);
  pose();
  canvas.focus({preventScroll:true});
};
const markerProjection = new THREE.Vector3(), markerTop = new THREE.Vector3();
function keepMarkersReadable() {
  const { clientWidth: w, clientHeight: h } = canvas;
  const left = $('bar').getBoundingClientRect(), right = $('panel').getBoundingClientRect();
  const margin = 8;
  for (const marker of markerGroup.children) {
    marker.position.copy(marker.userData.anchor);
    markerProjection.copy(marker.position).project(camera);
    if (Math.abs(markerProjection.x) > 1 || Math.abs(markerProjection.z) > 1) continue;
    markerTop.copy(camera.up).applyQuaternion(camera.quaternion).multiplyScalar(marker.scale.y / 2).add(marker.position).project(camera);
    const halfH = (markerTop.y - markerProjection.y) * h / 2;
    const halfW = halfH * marker.scale.x / marker.scale.y;
    let x = (markerProjection.x + 1) * w / 2;
    const y = Math.max(halfH + 10, (1 - markerProjection.y) * h / 2);
    if (marker.scale.y === L.MARKER_SIZE.h) {
      // Move the label inward along the same horizontal line when a HUD column hides it.
      const overlap = box => y + halfH > box.top && y - halfH < box.bottom;
      if (overlap(left)) x = Math.max(x, left.right + halfW + margin);
      if (overlap(right)) x = Math.min(x, right.left - halfW - margin);
      x = THREE.MathUtils.clamp(x, halfW + margin, w - halfW - margin);
    }
    markerProjection.set(x * 2 / w - 1, 1 - y * 2 / h, markerProjection.z);
    marker.position.copy(markerProjection.unproject(camera));
  }
}
const hasPersonalNearPitch = () => PERSONAL_NEAR_55 && view.kind === 'seat' && !overview;
function setView(v, jump) {
  const hadPersonalNearPitch = hasPersonalNearPitch();
  roadPress = null;
  setRoadFocus(null);
  if (!jump) { from = { ...angles }; anim = 0; } else { anim = 1; from = null; }
  view = v;
  if (renderer && hadPersonalNearPitch !== hasPersonalNearPitch()) resize();
  const preparing = ORBIT_CAMERA && mode === 'menu';
  if (renderer) {
    // The preparation camera still uses Team A's orientation, not its allegiance.
    const markerView = preparing && PREP_CLEANUP ? {kind:'plan'} : !preparing && seat ? {kind:'seat',id:seat} : v;
    W.buildMarkers(markerGroup, markerView, preparing ? null : seat, MATCH_DIM, {hideAllShopLabels:UNIT_BARS_ONLY});
    for (const marker of markerGroup.children) marker.userData.anchor = marker.position.clone();
  }
  if (ORBIT_CAMERA) $('view').disabled = preparing;
  $('view').textContent = preparing ? '預備視角' : v.kind === 'seat' ? '隊伍視角' : seat ? '個人視角' : v.id === 'A' ? '乙隊視角' : '甲隊視角';
}
function nextView() {
  if (ORBIT_CAMERA && mode === 'menu') return;
  if (!seat) return setView(L.parseView(view.id === 'A' ? 'team:B' : 'team:A'));
  setView(L.parseView(view.kind === 'seat' ? `team:${L.seatById(seat).team}` : `seat:${seat}`));
}
function pose() {
  if (anim === 1 && fittedView === view && fittedSafe === safe) return;
  fittedView = anim === 1 ? view : null; fittedSafe = safe; poseRevision++;
  const to = L.viewAngles(view), k = anim * anim * (3 - 2 * anim);
  if (hasPersonalNearPitch()) to.el = 55 * Math.PI / 180;
  if (from && anim < 1) { const turn = Math.atan2(Math.sin(to.az - from.az), Math.cos(to.az - from.az)); angles = { az: from.az + turn * k, el: from.el + (to.el - from.el) * k }; } else angles = to;
  if (ORBIT_CAMERA) {
    const pitchBlend = ORBIT_PITCH_FRAMING && !overview
      ? THREE.MathUtils.clamp((angles.el * 180 / Math.PI - 49) / 6, 0, 1) : 0;
    orbitBackdrop?.orient(angles.az - prepAzimuth, pitchBlend);
  }
  const base=overview?(a,aspect)=>fitArenaCamera(a,aspect,CAMERA_DIM):(a,aspect)=>fitNearCamera(a,aspect,seat,{includeCore:FIELD_CONTROLS,dim:CAMERA_DIM});
  W.poseCamera(camera,portraitAtlas?overviewAngles(angles):angles,safe,(a,aspect)=>{
    const fit=base(a,aspect);
    return SCENE_SPECIAL_DECK ? fitSpecialZoneCamera(fit,a,aspect,MATCH_DIM,{seat,overview}) : fit;
  });
  focusRoadCamera(camera, roadFocus);
  camera.updateMatrixWorld();
  $('needle').style.transform = `rotate(${W.northAngle(camera)}rad)`; camera.updateMatrixWorld();
  keepMarkersReadable();
}
function setFraming(full) {
  roadPress = null;
  setRoadFocus(null);
  overview = full;
  fittedView = null;
  $('framing').textContent = full ? '切近景' : '切全景';
  if (renderer && (PERSONAL_NEAR_55 || (MATCH_VERSION >= PORTRAIT_OVERVIEW_VERSION && isNarrowPortrait(canvas.clientWidth, canvas.clientHeight)))) resize();
}
// 訊息列一律貼在購兵列上緣之上（九鈕兩列、三列高度隨畫面變），不壓到按鈕文字
function placeMsg(scale = 1) {
  const dock=FIELD_CONTROLS?specialPowerUi?.root:null;
  const top = dock ? (dock.hidden ? innerHeight-10 : dock.getBoundingClientRect().top)
    : $('shop').childElementCount ? $('shop').getBoundingClientRect().top : innerHeight - 10;
  const panel=$('panel');
  if(dock)document.documentElement.style.setProperty('--v18-dock-inset',`${Math.ceil(innerHeight-top+6*scale)}px`);
  $('msg').style.bottom = `${Math.ceil(innerHeight - top + 6 * scale)}px`;
  panel.style.maxHeight = innerWidth > innerHeight ? `${Math.max(120, Math.floor(top - 52 - panel.getBoundingClientRect().top))}px` : ''; // 橫式：介紹面板止於購兵列與兩行訊息之上
  return innerHeight - top;
}
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  if (PERSONAL_NEAR_55) document.documentElement.toggleAttribute('data-personal-near-active',hasPersonalNearPitch());
  orbitBackdrop?.fit();
  if (MATCH_VERSION >= PORTRAIT_OVERVIEW_VERSION) {
    portraitAtlas = syncPortraitOverview(overview,w,h);
    setPortraitOverviewFog(scene.fog,portraitAtlas);
  }
  // Read the scaled dock from the very first frame of a personal view; draw()
  // may not have set it yet in a compressed Android desktop-site viewport.
  if (hasPersonalNearPitch() && specialPowerUi?.root && !specialPowerUi.root.hidden) {
    specialPowerUi.root.style.setProperty('--field-ui',String(Math.max(1,portraitOverviewScale(w,h))));
  }
  const shopH = placeMsg(portraitAtlas || 1);
  if (MATCH_VERSION >= PORTRAIT_OVERVIEW_VERSION) setPortraitOverviewActionInset(portraitAtlas,shopH);
  const compact = h <= 560 || portraitAtlas;
  if (compact !== compactPadLabels) { compactPadLabels = compact; buildPads(); }
  const portrait = h > w, bar = $('bar').getBoundingClientRect(), panel = $('panel').getBoundingClientRect(), open = $('panel').open && w >= 1100 && !compact;
  let bottom = portraitAtlas ? shopH + 42 * portraitAtlas : Math.max(portrait ? 170 : h > 560 ? 116 : 90, shopH + (SCENE_SPECIAL_DECK && portrait ? 72 : 34)); // 保留購兵列與其上方一行訊息，最下列信標不被遮（九鈕：直式三列、橫式兩列）
  const drop = portraitAtlas ? 0 : Math.round(h * (compact ? .018 : .026));
  if (hasPersonalNearPitch() && portrait) {
    const noticeTop = $('msg').getBoundingClientRect().top;
    const collapsedDossierTop = !$('panel').open && panel.top > h / 2 ? panel.top : Infinity;
    // Keep the near-camera fit above actual bottom UI, including a wrapped
    // announcement. Account for the projection drop applied below as well.
    bottom = Math.max(bottom, h - Math.min(noticeTop,collapsedDossierTop) + 6 + drop);
  }
  let l = portraitAtlas ? 7 * portraitAtlas : portrait ? 0 : bar.right + 8, r = portraitAtlas ? 7 * portraitAtlas : portrait || !open ? 0 : w - panel.left + 8; const t = portrait ? bar.bottom + 8 * (portraitAtlas || 1) : 0;
  if (!portrait && w - 2 * Math.max(l, r) > h * 1.25) l = r = Math.max(l, r);
  safe = { l, t, w: Math.max(80, w - l - r), h: Math.max(80, h - t - bottom) };
  if (MATCH_VERSION >= PORTRAIT_OVERVIEW_VERSION) ensureDrawingBuffer(renderer,w,h,overviewPixelRatio(pixelRatio(),portraitAtlas));
  else { renderer.setPixelRatio(pixelRatio()); renderer.setSize(w,h,false); }
  // Shift the whole projection so the floor, markers, and input ray stay aligned.
  camera.aspect = safe.w / safe.h; camera.fov = L.FOV;
  camera.setViewOffset(safe.w, safe.h, -safe.l, -safe.t - drop, w, h);
  safe = { ...safe, t: safe.t + drop };
}

// ---------- 輸入 → 指令（每個模擬步取最後一個） ----------
function seatContext() {
  const own = state?.seats[seat];
  const context = {
    seat, match: record, mode: document.hidden ? 'background' : mode,
    alive: !!own?.alive, gold: own?.gold ?? 0,
  };
  if (FIELD_CONTROLS) {
    context.shopChoice = own?.shopChoice;
    context.pad = own?.pad;
    if(MATCH_VERSION>=S.ONCE_PER_TOWER_KIND_VERSION)context.usedTowerKinds=own?.usedTowerKinds;
    if(MATCH_VERSION>=S.LOSSLESS_DEPLOYMENT_VERSION)context.pendingDeployment=own?.pendingDeployment??0;
    context.tower = own?.tower?.hp > 0 ? own.tower.kind : null;
  }
  return context;
}

function command(c) {
  if(mode!=='play' || !seat || !state.seats[seat].alive)return;
  const input={seat,...c};
  if(FIELD_CONTROLS){
    // Keep two shop taps even in the same simulation step: the second is
    // cancellation. Separate one-shot purchases from commander input.
    if(c.type==='special'||c.type==='tower'||c.type==='repair')queue=queue.filter(q=>q.type!==c.type);
    queue.push(input);
    return;
  }
  // A special ability must not erase an unrelated movement input
  // (or be erased by the next input) before the deterministic step records it.
  queue=(COMPACT_SPECIAL||DIRECT_SPECIAL)?[...queue.filter(q=>(q.type==='special')!==(c.type==='special')),input]:[input];
}
const keys = new Set(), KEY = { w: [0, 1], arrowup: [0, 1], s: [0, -1], arrowdown: [0, -1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0] };
function sendKeys() { // 螢幕方向依目前鏡頭換成世界方向
  let x = 0, y = 0; for (const k of keys) { x += KEY[k][0]; y += KEY[k][1]; }
  const { right, forward } = L.basisOf(L.viewAngles(view)), n = Math.hypot(forward[0], forward[2]) || 1, q = v => Math.round(v * 1000) / 1000;
  const dx = q(right[0] * x + forward[0] / n * y), dz = q(right[2] * x + forward[2] / n * y);
  command({ type: 'dir', x: dx, z: dz });
}
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.1), hit = new THREE.Vector3();
const roadPlane=new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const specialPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-(SPECIAL_ZONE.deck+.24));
const pointer = new THREE.Vector2(), probe = new THREE.Mesh(), instance = new THREE.Matrix4(), partMatrix = new THREE.Matrix4(), bounds = new THREE.Sphere(), picks = [];
let mouse = null, hoverAt = 0;
function pointRay(e) {
  const b = canvas.getBoundingClientRect();
  pointer.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
  ray.setFromCamera(pointer, camera);
}
function specialAt(e) {
  if(!seat || mode!=='play' || !state?.seats[seat]?.alive)return null;
  pointRay(e);
  if(!ray.ray.intersectPlane(specialPlane,hit))return null;
  const idx=specialZoneFor(seat,MATCH_DIM).ringPositions.findIndex(([x,z])=>Math.hypot(hit.x-x,hit.z-z)<=SPECIAL_ZONE.beaconRadius+.27);
  return idx<0?null:SPECIAL_BEACONS[idx].id;
}
const beaconPoint=new THREE.Vector3();
function screenMapPoint(x,y,z,w=canvas.clientWidth,h=canvas.clientHeight){
  const p=beaconPoint.set(x,y,z).project(camera);
  return Math.abs(p.z)<1?[(p.x+1)*w/2,(1-p.y)*h/2]:null;
}
function coreBalanceProjection(id){
  const [cx,cz]=L.corePos(id,MATCH_DIM), radial=L.seatById(id).dir;
  const [dx,dz]=radial, [tx,tz]=L.ccw(radial).map(v=>-v), edge=MATCH_DIM.corePlatformRadius+.65;
  const w=canvas.clientWidth,h=canvas.clientHeight, shell=[];
  for(const y of [1,W.PYLON_FIELD_STATUS.anchorY])for(let i=0;i<8;i++){
    const a=i*Math.PI/4, p=screenMapPoint(cx+Math.cos(a)*3.1,y,cz+Math.sin(a)*3.1,w,h);
    if(p)shell.push(p);
  }
  const keepClear=shell.length ? {left:Math.min(...shell.map(p=>p[0])),right:Math.max(...shell.map(p=>p[0])),
    top:Math.min(...shell.map(p=>p[1])),bottom:Math.max(...shell.map(p=>p[1]))}:null;
  return {bank:screenMapPoint(cx+dx*edge+tx*1.5,1.7,cz+dz*edge+tz*1.5,w,h),keepClear};
}
function specialProjection(id){
  return {...coreBalanceProjection(id),pads:specialZoneFor(id,MATCH_DIM).ringPositions.map(([x,z])=>screenMapPoint(x,SPECIAL_ZONE.deck+.28,z))};
}
function openSpecialAt(e) {
  if(!specialPowerUi || DIRECT_SPECIAL || FIELD_CONTROLS)return false; // direct activation is a completed tap only
  const power=specialAt(e);
  return power ? (COMPACT_SPECIAL?specialPowerUi.showHint(power):specialPowerUi.open(power)):false;
}
function unitAt(e) {
  pointRay(e);
  let best = Infinity, kind = null;
  function check(mesh, matrix, name) {
    probe.geometry = mesh.geometry; probe.material = mesh.material; probe.matrixWorld.copy(matrix);
    picks.length = 0;
    probe.raycast(ray, picks);
    for (const hit of picks) if (hit.distance < best) { best = hit.distance; kind = name; }
  }
  for (const id of S.SEAT_IDS) {
    const c = commanders[id];
    if (c.visible) {
      bounds.center.copy(c.position).y += 1.12; bounds.radius = 1.55;
      if (ray.ray.intersectsSphere(bounds)) for (const mesh of c.children.slice(0, 3)) check(mesh, mesh.matrixWorld, 'commander');
    }
    for (const k of KIND_IDS) {
      const meshes = squads[id][k];
      for (let i = 0; i < meshes[0].count; i++) {
        meshes[0].getMatrixAt(i, instance);
        const [sx,sy,sz]=fieldUnitShape(k,FIELD_SIZE_TRIAL,CALIBRATED_TRIO);
        bounds.center.setFromMatrixPosition(instance).y += LOOK[k].pick[0]*sy; bounds.radius = LOOK[k].pick[1]*Math.max(1,sx,sy,sz);
        if (ray.ray.intersectsSphere(bounds)) for (const mesh of meshes) { mesh.getMatrixAt(i, partMatrix); check(mesh, partMatrix, k); }
      }
    }
  }
  return kind;
}
const roadPressMoved = (press, event) => Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8;
canvas.addEventListener('pointermove', e => {
  if (roadPress?.id === e.pointerId && roadPressMoved(roadPress, e)) roadPress = null;
  if (e.pointerType === 'mouse') { mouse = e; hoverAt = 0; }
});
canvas.addEventListener('pointerleave', () => { roadPress = null; mouse = null; dossier?.hover(null); });
canvas.addEventListener('pointercancel', () => { roadPress = null; });
canvas.addEventListener('pointerup', e => {
  const press = roadPress;
  if (press?.id !== e.pointerId) return;
  roadPress = null;
  if (roadPressMoved(press, e)) return;
  setRoadFocus(press.region);
  pose();
});
canvas.addEventListener('pointerdown', e => {
  // A second finger cancels the pending road tap, never changing the camera.
  roadPress = null;
  if (!e.isPrimary || e.button !== 0) return;
  canvas.focus();
  if (!state || mode === 'menu') return;
  if (openSpecialAt(e)) return; // explains or opens the legacy UI; never arms or casts
  if (!display.engineering) {
    const kind = unitAt(e);
    if (kind) { dossier.select(kind); return; }
  }
  if (seat && mode === 'play') { const i = padModelAt(e); if (i >= 0) return gotoPad(i); }
  if (!seat) return;
  pointRay(e);
  if (!ray.ray.intersectPlane(plane, hit)) return;
  const inputDim=MATCH_VERSION>=S.LONG_SHOP_VERSION?MATCH_DIM:ARENA;
  const [x, z] = S.toLocal(seat, hit.x, hit.z,inputDim);
  if (Math.abs(x) <= inputDim.shopWidth / 2 && Math.abs(z) <= inputDim.shopDepth / 2) {
    if (mode === 'play') command({ type: 'goal', x: hit.x, z: hit.z });
    return;
  }
  if (roadZoomNav && view.kind === 'seat' && view.id === seat) {
    // Use the road surface rather than the elevated commander-goal plane.
    if (!ray.ray.intersectPlane(roadPlane, hit)) return;
    const region = roadRegionAt(roadFocusRegions, hit.x, hit.z);
    if (region || roadFocus) {
      roadPress = { id: e.pointerId, x: e.clientX, y: e.clientY, region };
      return;
    }
  }
  if (mode === 'play') say('只能在自己的購買區移動。', 'info');
});
addEventListener('keydown', e => {
  if(specialPowerUi?.isOpen?.())return;
  const k = e.key.toLowerCase();
  if (STABLE_PAUSE) {
    const active = document.activeElement;
    const pauseKey = (k === 'escape' || e.code === 'Escape')
      || ((k === ' ' || k === 'spacebar' || e.code === 'Space') && !active?.closest('button, summary, a[href], [role="button"]'));
    if ((mode === 'play' || mode === 'paused') && pauseKey && !e.defaultPrevented && !e.isComposing
        && !e.ctrlKey && !e.metaKey && !e.altKey && !active?.isContentEditable
        && !active?.closest('input, textarea, select, [role="textbox"]')) {
      e.preventDefault();
      if (!e.repeat) pause();
      return;
    }
  } else if (k === ' ' && mode !== 'menu' && !document.activeElement?.closest('button, summary')) { e.preventDefault(); return pause(); }
  if (mode !== 'play' || document.activeElement?.closest('#panel')) return;
  if (KEY[k]) { e.preventDefault(); if (!e.repeat && !keys.has(k)) { keys.add(k); sendKeys(); } }
  else if (k === 'v' && !e.repeat) { if(COMPACT_SPECIAL)specialPowerUi?.close(); nextView(); }
  else if (!TRIO_SHOP && !e.repeat && !e.isComposing && !e.ctrlKey && !e.metaKey && !e.altKey && k.length===1) {
    const i=ART_SHOP ? shopSlots().find(slot=>slot.key===k)?.index : SHOP_HOTKEYS.indexOf(k);
    if(MATCH_PADS[i]&&!MATCH_PADS[i].locked){ e.preventDefault(); if (ART_SHOP || (USE_MELEE_KEYS && i >= 12)) toggleShopPad(i); else gotoPad(i); }
  }
});
addEventListener('keyup', e => { if (keys.delete(e.key.toLowerCase())) sendKeys(); });
function releaseInput(discardPending) {
  keys.clear();
  queue = discardPending ? [] : queue.filter(c => c.type !== 'dir');
  // 方向歸零進入輸入紀錄，且不取消已生效的點擊目的地。
  if (seat && state.seats[seat].dir) queue.push({ seat, type: 'dir', x: 0, z: 0 });
}
function loseFocus() {
  if(COMPACT_SPECIAL)specialPowerUi?.close();
  if (mode !== 'play' && mode !== 'paused') return;
  mouse = null; dossier?.hover(null);
  releaseInput(true);
  if (mode === 'play' && display.engineering) pause();
}
addEventListener('blur', loseFocus);

let backgroundTimer;
function stopBackgroundClock() {
  clearInterval(backgroundTimer);
  backgroundTimer = undefined;
}
document.addEventListener('visibilitychange', () => {
  audio.sync();
  if(document.hidden){combatAudio?.clear(); reinforcementFx?.reset();}
  if (CLOCK_RECOVERY) {
    const now = performance.now();
    if (document.hidden) {
      if (mode === 'play') matchClock.sample(now, SPEEDS[speed]);
      matchClock.rebase();
      loseFocus();
    } else {
      previous = 0;
      matchClock.rebase(mode === 'play' ? now : null);
    }
    return;
  }
  if (!document.hidden) {
    stopBackgroundClock();
    previous = 0;
    return;
  }
  loseFocus();
  if (mode !== 'play' || backgroundTimer !== undefined) return;
  // 隱藏分頁常停掉動畫幀。以計時器繼續跑固定步，只補最多一秒，避免頁面解凍時大量追趕。
  let last = performance.now();
  backgroundTimer = setInterval(() => {
    const now = performance.now();
    advance(Math.min(1, (now - last) / 1000));
    last = now;
    if (mode !== 'play') stopBackgroundClock();
  }, 250);
});
if (CLOCK_RECOVERY) {
  addEventListener('pagehide', () => { creditClock(); matchClock.rebase(); previous = 0; });
  addEventListener('pageshow', () => { matchClock.rebase(!document.hidden && mode === 'play' ? performance.now() : null); previous = 0; });
}
function gotoPad(i) { if (!seat) return; const [x, z] = S.padWorld(seat, i, MATCH_DIM); command({ type: 'goal', x, z }); }
function toggleShopPad(index) {
  if (!FIELD_CONTROLS) return gotoPad(index);
  keys.clear();
  command({type:'shop',index});
}

// ---------- 事件文字 ----------
const time = tick => { const s = Math.floor(tick / S.HZ); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
function say(text, level) { $('msg').textContent = text; $('msg').dataset.level = level; }
function write(e) {
  // A compatibility replay retains its old event label; render with the current name.
  if (renamedEventLabels.has(e.label)) e = {...e,label:renamedEventLabels.get(e.label)};
  const mine = e.seat && e.seat === seat, who = e.seat && seatName(e.seat);
  if(mine&&e.type==='buy'&&Number.isInteger(e.arrived)) {
    if(e.arrived)reinforcementFx?.event({...e,count:e.arrived,units:e.arrivedUnits},{seat,mode,hidden:document.hidden});
  } else if (mine && ((e.type === 'buy' && !e.staged) || e.type === 'deploy'))
    reinforcementFx?.event(e.type === 'deploy' ? {...e,type:'buy'} : e,{seat,mode,hidden:document.hidden});
  const text = {
    start: () => ['info', seat ? `對局開始，你是${seatName(seat)}。走到購買區的信標上會自動購兵。` : '觀戰開始，四席皆由電腦控制。'],
    enter: () => mine && ['info', `進入${e.label}信標，停留期間持續自動購兵。`],
    leave: () => mine && ['info', `離開${e.label}信標，停止購兵。`],
    wait: () => mine && ['warn', `${MINERALS?'礦量':'金幣'}不足（需 ${price(e.cost)}）；保持站立，存夠會自動購買。`],
    buy: () => Number.isInteger(e.arrived)&&e.pending>0
      ? mine ? ['info', `已付 ${price(e.cost)}，購得 ${e.count} ${deploymentUnit(e.kind)}${unitName(e.kind)}。已進場 ${e.arrived}，待入場 ${e.pending}。${e.kind==='warbringer'?'等待補彈，再依空位進場。':'空位釋出後逐批進場，不再扣礦。'}剩 ${price(e.gold)}。`]
        : e.arrived ? ['info', `${who}部署 ${e.arrived} ${deploymentUnit(e.kind)}${unitName(e.kind)}。`] : null
      : ['info', `${who}花 ${price(e.cost)}，${e.staged?'購得':'部署'} ${e.count} ${deploymentUnit(e.kind)}${unitName(e.kind)}。${e.staged&&mine?'等待補彈後進場。':''}${mine ? `剩 ${price(e.gold)}。` : ''}`],
    deploy: () => mine && ['info', `${e.count} ${deploymentUnit(e.kind)}${unitName(e.kind)}已進場。${e.pending>0?`該批尚有 ${e.pending} 待入場。`:''}`],
    'deployment-forfeit': () => mine&&['warn',`本席已失守，${e.count} ${deploymentUnit(e.kind)}${unitName(e.kind)}未能進場。`],
    'tower-build': () => ['info', `${who}花 ${price(e.cost)}${e.replaced?'替換為':'建成'}${towerNames[e.kind]??'主城砲塔'}。`],
    special: () => {
      const message=powerResult(e,GLOBAL_POWERS);
      return message&&(mine||e.status==='applied')?[e.status==='applied'?'info':'warn',mine?message:`${who}使用${message}`]:null;
    },
    'building-repair': () => e.status==='applied'
      ? ['info', `${who}花 ${price(e.cost)}，修復 ${e.count} 座本席建築至滿血滿盾。`]
      : mine ? ['warn', e.status==='full'?'本席沒有需要修復的建築，未扣礦。':`建築修復需要 ${price(e.cost)}，礦量不足。`] : null,
    'tower-fall': () => ['warn', `${who}${e.towerId<0?'固定光砲':'主城砲塔'}被摧毀。`],
    'npc-defense': () => ['info', `${who}轉為守城，前往${unitName(e.kind)}信標。`],
    core: () => [e.level === 'critical' ? 'critical' : 'warn', `${who}核心${{ first: '開始受損', half: '剩一半', critical: '危急' }[e.level]}，${Math.ceil(e.hp)}／${CORE_MAX}。`],
    fall: () => ['critical', `${who}核心失守，停止購兵；${state.version>=S.DEFEAT_RESIDUAL_VERSION?'殘兵留在戰場，不再新索敵或主動作戰。':'存活部隊續戰。'}`],
    reroute: () => ['warn', `${who}的 ${e.count} 名部隊經中央改攻${seatName(e.to)}。`],
    overtime: () => ['critical', `核心過載：所有核心每 2 秒扣 ${CORE.overtimeDamage}。`],
    end: () => ['critical', e.winner === 'draw' ? '平手：兩隊最後核心同一步失守。' : `${L.TEAMS[e.winner].name}獲勝。`],
  }[e.type]?.();
  if (!text) return;
  const [level, body] = text, row = document.createElement('div'); row.className = `log ${level}`;
  const t = document.createElement('time'), n = document.createElement('b'), b = document.createElement('span');
  t.textContent = time(e.tick); n.textContent = e.seat ? relName(e.seat) : '系統'; n.style.color = e.seat ? relColor(e.seat) : '#9eabb4'; b.textContent = body; row.append(t, n, b);
  $('log').prepend(row); while ($('log').children.length > 80) $('log').lastElementChild.remove();
  if (mine || !e.seat || level !== 'info') say(`${time(e.tick)}　${body}`, level);
}

// ---------- 對局 ----------
function start(id, seed = (Date.now() ^ (Math.random() * 2 ** 32)) >>> 0) {
  reinforcementFx?.reset();
  orbitBackdrop?.match(surfaceTier());
  if(COMPACT_SPECIAL||DIRECT_SPECIAL||FIELD_CONTROLS)specialPowerUi?.close();
  combatAudio?.clear();
  if(combatAudio)audio.stopEffects();
  seat = L.seatById(id) ? id : null;
  record = { version: MATCH_VERSION, seed, bots: S.SEAT_IDS.filter(x => x !== seat), commands: [] };
  state = S.createSim(record); queue = []; keys.clear(); accumulator = 0; mode = 'play'; speed = DEFAULT_SPEED; logRows = [];
  inBattle = false; audio.setPhase('opening', true); // 每局重新隨機選開場曲
  mouse = null; dossier.reset();
  $('log').replaceChildren(); W.clear(fallGroup); shots.live = []; puffs.live = []; prevPos = new Map(); gaitTravel.clear(); flightBank.clear(); prevShots = new Map(); prevTurretShots = new Map();
  if(WARBRINGER_GAIT){warbringerCount=0;warbringerBudget.reset();}
  buildPads(); setFraming(false); setView(L.parseView(seat ? `seat:${seat}` : 'team:A'), true); shopUi(); $('cover').hidden = true; canvas.focus(); hud();
  if(FIELD_CONTROLS)resize(); // Pack the first frame after the dock becomes visible.
  matchClock?.reset(document.hidden ? null : performance.now());
}
function pause() { if(COMPACT_SPECIAL)specialPowerUi?.close(); if (mode === 'play') {
  if (CLOCK_RECOVERY) { creditClock(); matchClock.rebase(); }
  mode = 'paused'; releaseInput(false);
  say('已暫停。', 'info'); } else if (mode === 'paused') {
    mode = 'play';
    matchClock?.rebase(document.hidden ? null : performance.now());
    say('繼續。', 'info');
  } accumulator = 0; hud(); }
let prevPos = new Map(), prevShots = new Map(), prevTurretShots=new Map();
const gaitTravel=new Map(), gaitPoseScratch=[0,0], flightBank=new Map();
const heightOf = u => u && KINDS[u.kind].air ? FLY_HEIGHT + .6 : u && KINDS[u.kind].hover ? HOVER_HEIGHT + 1.05 : .8;
function tick() {
  const now = queue; queue = [];
  for (const c of now) record.commands.push({ tick: state.tick + 1, ...c });
  prevPos = new Map(state.units.map(u => [u.id, [u.x, u.z]]));
  prevShots = new Map(state.shots.map(s => [s.id, [s.x, s.z]]));
  if(FIELD_CONTROLS)prevTurretShots=new Map((state.towerShots??[]).map(s=>[s.id,[s.x,s.z]]));
  const before = new Map(state.units.map(u => [u.id, u]));
  const soundFrame=combatAudio&&audio.effectsEnabled()?performance.now():null;
  for (const e of S.step(state, now)) {
    if(soundFrame!==null)combatAudio.event(e,before,seat,soundFrame);
    if(e.type==='tower-fire'){
      if(!e.delivery){
        shots.live.push({a:[e.x,TOWER_MUZZLE,e.z], b:[e.tx,heightOf(before.get(e.to)),e.tz],life:.18,color:'#aeeaff'});
        puffs.live.push({x:e.tx,z:e.tz,y:heightOf(before.get(e.to)),size:.42,life:.18,color:'#aeeaff'});
      }
      continue;
    }
    if(e.type==='tower-impact'||e.type==='tower-fizzle'){
      const y=e.targetAir?FLY_HEIGHT+.55:.8, shade=towerColours[e.kind]??'#aeeaff';
      if(e.delivery==='atTarget'&&e.type==='tower-impact')shots.live.push({a:[e.tx,.04,e.tz],b:[e.tx,1.55,e.tz],life:.26,color:shade});
      puffs.live.push({x:e.tx,z:e.tz,y,size:e.type==='tower-impact'?.52:.32,life:.18,color:shade});
      continue;
    }
    if(e.type==='launch'&&!e.secondary){
      if(!combatAudio)audio.play(({guardian:'hydralisk',valkyrie:'wraith',warbringer:'archon',firebat:'archon'})[e.kind]??e.kind);
      if(DRAGOON_FX && e.kind==='dragoon'){
        const u=before.get(e.from);
        if(u)puffs.live.push({x:u.x+(u.dx||0)*.44,z:u.z+(u.dz||0)*.44,y:1.30,size:.40,life:.18,color:'#beedff'});
      }
      if(e.effect==='corsair-flare')puffs.live.push({x:e.x,z:e.z,y:FLY_HEIGHT+.4,size:.60,life:.16,color:'#bdc8ff'});
      if(e.effect==='effect')puffs.live.push({x:e.x,z:e.z,y:heightOf(before.get(e.target)),size:LOOK[e.kind].puff[1]*.48,life:.13,color:L.seatById(e.seat).secondary});
    }
    if (e.type === 'shot') {
      const u = before.get(e.from);
      if (u) {
        if(!combatAudio)audio.play(({zealot:'dragoon',ultralisk:'scourge'})[u.kind]??u.kind);
        const y = e.tower ? TOWER_MUZZLE : e.core ? 2.5 : heightOf(before.get(e.to)), ink=L.seatById(e.seat).secondary;
        if (u.kind==='zealot'||u.kind==='ultralisk'||u.kind==='zergling') {
          puffs.live.push({x:e.x,z:e.z,y,size:LOOK[u.kind].puff[1],life:.15,color:u.kind==='zealot'?'#99f9ff':'#e1c4ae'});
        } else if (u.kind==='goliath' && e.atTarget) {
          const dx=e.x-u.x,dz=e.z-u.z,n=Math.hypot(dx,dz)||1;
          const sideGap=CLASSIC_GOLIATH ? .460 : .22, muzzle=CLASSIC_GOLIATH ? .92 : 0, level=CLASSIC_GOLIATH ? 1.22 : 1.42;
          for(const side of [-sideGap,sideGap]) shots.live.push({a:[u.x+dx/n*muzzle-dz/n*side,level,u.z+dz/n*muzzle+dx/n*side],b:[u.x+dx/n*(muzzle+.76)-dz/n*side,level-.02,u.z+dz/n*(muzzle+.76)+dx/n*side],life:.1,color:'#ffc26e'});
          puffs.live.push({x:e.x,z:e.z,y,size:.31,life:.17,color:'#ffc26e'});
        } else if (e.atTarget) {
          // Needle Spines: a brief muzzle visual plus target effect, not a beam spanning the gap.
          const dx=e.x-u.x,dz=e.z-u.z,n=Math.hypot(dx,dz)||1;
          for(const spread of [-.14,0,.14]) shots.live.push({a:[u.x+dx/n*.27,.86,u.z+dz/n*.27],b:[u.x+dx/n*.63-dz/n*spread,.91,u.z+dz/n*.63+dx/n*spread],life:.12,color:ink});
          puffs.live.push({x:e.x,z:e.z,y,size:LOOK[u.kind].puff[1],life:.22,color:ink});
        } else {
          shots.live.push({ a:[u.x,heightOf(u),u.z],b:[e.x,y,e.z],life:.12,color:ink });
          if (KINDS[u.kind].splash && !e.core) puffs.live.push({x:e.x,z:e.z,y,size:LOOK[u.kind].puff[1],life:.3,color:ink});
        }
      }
      continue;
    }
    if (VISUAL_POLISH && e.kind==='firebat' && (e.type==='impact'||e.type==='fizzle')) {
      puffs.live.push({x:e.x,z:e.z,y:.45,size:.58,life:.23,color:'#ffddb0',flame:true});
      continue;
    }
    if (e.type === 'impact') {
      const y=e.tower?TOWER_MUZZLE:e.kind==='battlecruiser'||(e.kind==='wraith'&&MATCH_VERSION>=10) ? (typeof e.target==='string'?2.5:heightOf(before.get(e.target))) : LOOK[e.kind].puff[0];
      puffs.live.push({x:e.x,z:e.z,y,size:LOOK[e.kind].puff[1],life:.25,color:DRAGOON_FX&&e.kind==='dragoon'?'#a7ebff':e.kind==='firebat'?'#ffa34a':e.kind==='corsair'?'#b7c2ff':e.kind==='goliath'?'#ffc26e':L.seatById(e.seat).secondary});
      continue;
    }
    if (e.transient) continue;
    if (e.type === 'death') puffs.live.push(e.boom ? { x: e.x, z: e.z, y: FLY_HEIGHT + .4, size: 1.5, life: .45, color: L.seatById(e.seat).secondary } : { x: e.x, z: e.z, y: .9, size: 1, life: .4, color: L.seatById(e.seat).primary }); // 自殺蟲自爆：空中較大的爆團
    if (e.type === 'fall') markFallen(e.seat);
    logRows.push(e); write(e);
  }
  if (ART_PASS && gaitTravel.size) {
    for (const id of gaitTravel.keys()) if (!prevPos.has(id)) gaitTravel.delete(id);
  }
  if (ART_PASS) {
    for (const id of flightBank.keys()) if (!prevPos.has(id)) flightBank.delete(id);
    for (const u of state.units) {
      const gait=hasBattleGait(u.kind) && (u.kind!=='warbringer'||!warbringerStatic), bank=usesFlightBank(u.kind);
      if (!gait&&!bank) continue;
      const p=prevPos.get(u.id), dx=p?u.x-p[0]:0, dz=p?u.z-p[1]:0;
      if (gait) {
        const prior=gaitTravel.get(u.id);
        const step=Math.hypot(dx,dz);
        if(u.kind!=='warbringer') gaitTravel.set(u.id,advanceGroundGait(u.kind,prior,step));
        else if(portraitAtlas || step>1.5) { if(prior)gaitTravel.delete(u.id); } // no gait on teleports/compact map
        else if(step>.002 || prior?.weight>0 || prior?.fromWeight>0)
          gaitTravel.set(u.id,advanceGroundGait(u.kind,prior,step)); // rest: no per-step pose allocation
      }
      if (bank) {
        const active=!u.motion||u.motion.speed>0;
        flightBank.set(u.id,advanceFlightBank(u.kind,flightBank.get(u.id),active?dx:0,active?dz:0,u.seat));
      }
    }
  }
  if (!inBattle && battleDue(state, CORE_MAX, S.HZ)) { inBattle = true; audio.setPhase('battle'); } // 激戰：只切一次，維持到對局結束
  while (shots.live.length > 120) shots.live.shift(); while (puffs.live.length > 120) puffs.live.shift();
  if (state.mode === 'end') finish();
}
function finish() {
  reinforcementFx?.reset();
  if(COMPACT_SPECIAL||DIRECT_SPECIAL||FIELD_CONTROLS)specialPowerUi?.close();
  mode = 'end'; keys.clear(); audio.stopEffects(); record.ticks = state.tick; record.digest = S.digest(state); // 終局立即停掉殘留戰鬥音效；模擬已停，不再觸發新音效，音樂照設定續播
  const won = state.winner === 'draw' ? '平手' : !seat ? `${L.TEAMS[state.winner].name}獲勝` : L.seatById(seat).team === state.winner ? '勝利' : '敗北';
  $('card').innerHTML = `<h3 id="result">${won}</h3><p>${time(state.tick)}　種子 ${state.seed}</p><table><tr><th>席位</th><th>核心</th><th>購買</th><th>花費</th><th>部署</th>${MATCH_VERSION>=S.LOSSLESS_DEPLOYMENT_VERSION?'<th>未入場</th>':''}<th>損失</th><th>擊破</th></tr>${L.SEATS.map(s => { const v = state.seats[s.id]; return `<tr><td>${s.name}席（${relName(s.id)}）</td><td>${v.alive ? Math.ceil(v.hp) : '失守'}</td><td>${v.buys}</td><td>${v.spent}</td><td>${v.deployed}</td>${MATCH_VERSION>=S.LOSSLESS_DEPLOYMENT_VERSION?`<td>${v.pendingDeployment+v.forfeitedDeployment}</td>`:''}<td>${v.lost}</td><td>${v.kills}</td></tr>`; }).join('')}</table><div class="row"><button class="go" id="restart">再來一局</button><button id="look">查看戰場</button></div>`;
  $('restart').onclick = menu; $('look').onclick = () => { $('cover').hidden = true; }; $('cover').hidden = false;
}
function syncMatchReadout() {
  if (!PREP_CLEANUP) return;
  const preparing = mode === 'menu' || !state;
  const readout = $('match-readout');
  if (readout && readout.hidden !== preparing) readout.hidden = preparing;
  // A seat is not selected yet. Keep the preceding sim and record intact for export.
  if (preparing && !$('pause').disabled) $('pause').disabled = true;
  if ($('speed').disabled !== preparing) $('speed').disabled = preparing;
}
function menu() {
  reinforcementFx?.reset();
  roadPress = null;
  setRoadFocus(null);
  specialPowerUi?.close();
  matchClock?.reset();
  mode = 'menu'; combatAudio?.clear(); audio.stopEffects(); audio.setPaused(false); $('cover').hidden = false;
  syncMatchReadout();
  if (ORBIT_CAMERA) { setFraming(false); setView(prepView, true); }
  $('card').innerHTML = `<h3>${ORBIT_CAMERA?'預備視角｜':''}選一席開始</h3><p>甲隊（北＋西）對乙隊（南＋東），其餘席位由電腦控制。走到自己購買區的信標上會自動購兵，${MINERALS?'礦不夠':'錢不夠'}就站著等，存夠自動買，繼續站著會再買。攻下對方兩座核心即獲勝。${PREP_CLEANUP?`共有 ${MATCH_PADS.filter(p=>!p.locked).length} 種可購部隊。`:TRIO_SHOP?'十八個購兵信標，新增海盜攻擊機、巨人與異形蟲。':USE_MELEE_KEYS?'十五座信標包含本版新增的狂戰士、火蝙蝠與雷獸。':EXPANSION?`十二座信標沿用九種兵，再加入${unitName('guardian')}、${unitName('valkyrie')}和英雄掠奪者。`:'九座信標分別購買陸戰隊、重騎兵、飛螳、刺蛇、破壞能、死靈式戰機、戰鬥巡洋艦、斥候、自殺蟲。'}</p><div id="pick">${L.SEATS.map(s => `<button data-seat="${s.id}"><i style="background:${s.primary};border-color:${s.secondary}"></i><b>${s.name}席</b><small>${L.TEAMS[s.team].name}</small></button>`).join('')}</div><button data-seat="none">觀戰（四席皆電腦）</button><p>${PREP_CLEANUP?'選席後，可點下方的兵種按鈕或場上的信標選兵，也可用 WASD／方向鍵移動指揮官':TRIO_SHOP?'點下方的兵種按鈕或場上的信標選兵，也可用 WASD／方向鍵移動指揮官':`點購買區地面、按數字鍵 1–9${EXPANSION?'、0、-、=':''}${ART_SHOP?' 或 J、K、L（以出兵格上的代號為準）':USE_MELEE_KEYS?' 或 J（狂戰士）、K（火蝙蝠）、L（雷獸）':''}或用 WASD／方向鍵移動指揮官`}；V 切換視角，空白鍵暫停。${PREP_CLEANUP?'購兵區上方兩列是特殊能力與砲塔，下方是兵種，礦量在兩組按鈕之間。再按一次已選的兵種即可停止買兵。':FIELD_CONTROLS?(MATCH_VERSION>=S.LONG_SHOP_VERSION?'特殊能力與砲塔在下方，礦量在砲塔按鈕下側。再按一次已選的兵種即可停止買兵。':'特殊能力與砲塔都使用畫面下方的按鈕，礦量顯示在自己主城旁。再按一次已選的兵種，指揮官會退到信標之間，停止買兵。'):DIRECT_SPECIAL?'本席礦量在主城旁。點自己的清除／控制信標，礦量足夠就直接發動。':COMPACT_SPECIAL?'礦夠才能啟用特殊信標；可按確認、再按同一招，或等 3 秒。':ACTIVE_SPECIAL?'特殊信標需手動選擇，再確認使用。':''}</p><p><small>場景配件含 3D Garden 模型改造，適用 <a href="https://www.3dgarden.app/licence" target="_blank" rel="noopener" style="color:#99d9f4">3D Garden 授權</a>；地表貼圖來自 Poly Haven（CC0）。</small></p><p id="music-credits"><small>背景音樂：${MUSIC_CREDITS.join('；')}。</small></p>${ART_PASS?'<p><a href="./unit-art-gallery.html" style="color:#99d9f4">美術對照：新舊模型與四席配色</a></p>':''}<p class="credit-links">${CREDIT_LINKS.map(l => `<a href="${l.href}" target="_blank" rel="noopener">${l.label}</a>`).join('')}</p>`;
  for (const b of $('card').querySelectorAll('[data-seat]')) b.onclick = () => start(b.dataset.seat, hash.has('seed') ? +hash.get('seed') >>> 0 : undefined);
}
function shopButtons() {
  $('shop').innerHTML = seat ? shopSlots().map(({index:i,key}) => {
    const p=MATCH_PADS[i];
    if(p.locked)return '';
    if (TRIO_SHOP) return `<button type="button" data-pad="${i}" data-faction="${shopFaction[p.kind]}" aria-label="${p.label} ${price(p.cost)}，每批 ${p.count} ${deploymentUnit(p.kind)}"><b>${p.label}</b><small><span>${amount(p.cost)}礦</span><i>×${p.count}${deploymentUnit(p.kind)}</i></small></button>`;
    const code=key.toUpperCase();
    return `<button data-pad="${i}"${VISUAL_POLISH ? ` data-faction="${shopFaction[p.kind]}"` : ''} aria-keyshortcuts="${code}"><b>${code}　${p.label}</b><small>${price(p.cost)}<i> → ${p.count} ${deploymentUnit(p.kind)}</i></small></button>`;
  }).join('') : '';
  for (const b of $('shop').querySelectorAll('button')) {
    if(FIELD_CONTROLS)b.setAttribute('aria-pressed','false');
    if(MATCH_VERSION<S.LONG_SHOP_VERSION)b.onclick = () => { toggleShopPad(+b.dataset.pad); canvas.focus(); };
  }
  placeMsg();
}
function shopUi() {
  shopButtons();
  const label=MINERALS?'礦量':'金幣';
  $('gold-label').textContent=seat?`${seatName(seat)}${label}`:label;
  if(MINERALS)$('gold-label').title=liveEconomy.incomeFirst ? speedIncomeText : `起始 ${price(liveEconomy.startGold)}；每 ${liveEconomy.incomeEvery/S.HZ} 秒增加 ${price(liveEconomy.income)}`;
  if(coreHudOverview) {
  $('cores').innerHTML = L.SEATS.map(s => `<div class="core" id="core-${s.id}"><b style="background:${s.primary};border-color:${s.secondary}">${s.name}</b><div class="hp" style="color:${relColor(s.id)}"><i></i>${CORE_SHIELD?'<i class="shield"></i>':''}</div><span style="color:${relColor(s.id)}">${CORE_SHIELD?'<strong class="hull"></strong><small></small>':''}</span></div>`).join('');
  }
}
function hud() {
  if (!state) return;
  specialPowerUi?.update();
  if(DEFENSE_LAB&&!FIELD_CONTROLS&&$('tower-buy')){
    const button=$('tower-buy'), own=state.seats[seat];
    button.hidden=!own;
    if(own){const t=own.tower;
      const label=t ? t.hp ? `砲塔 ${Math.ceil(t.hp)}／${TOWER.hp}` : '砲塔已毀' : `建砲塔 ${price(matchTowerCost)}`;
      if(button.textContent!==label)button.textContent=label;
      button.disabled=!own.alive||!!t||own.gold<matchTowerCost||mode!=='play';
    }
  }
  if(mode==='paused')combatAudio?.clear();
  audio.setPaused(mode === 'paused');
  if (!PREP_CLEANUP || mode !== 'menu') {
    $('clock').textContent = time(state.tick); $('gold').textContent = seat ? amount(state.seats[seat].gold) : '—';
  }
  syncMatchReadout();
  if(coreHudOverview) {
  for (const s of L.SEATS) { const v = state.seats[s.id], e = $('core-' + s.id); e.classList.toggle('down', !v.alive); e.querySelector('i').style.width = `${v.hp / CORE_MAX * 100}%`; const hull = `${relName(s.id)} ${Math.ceil(v.hp)}`; if(CORE_SHIELD){
      e.classList.add('pylon-hud');e.querySelector('.shield').style.width=`${v.sh/CORE_SHIELD*100}%`;
      e.querySelector('.hull').textContent=hull;e.querySelector('small').textContent=`盾 ${Math.ceil(v.sh)}`;
    }else e.querySelector('span').textContent=hull; }
  }
  // Keep in-world Pylons in sync even without the separate four-seat HUD.
  if (pylonModels) for (const s of L.SEATS) {
    if (pylonModels[s.id]) pylonModels[s.id].visible = state.seats[s.id].alive;
  }
  for (const b of $('shop').querySelectorAll('button')) {
    const own=state.seats[seat], selected=(FIELD_CONTROLS?(own.shopChoice??own.pad):own.pad)===+b.dataset.pad;
    b.classList.toggle('on',selected);
    if(FIELD_CONTROLS&&b.getAttribute('aria-pressed')!==String(selected))b.setAttribute('aria-pressed',String(selected));
    b.disabled=!own.alive||(FIELD_CONTROLS?mode!=='play':mode==='end');
  }
  const pauseButton = $('pause'), pauseLabel = mode === 'paused' ? '繼續' : '暫停';
  const pauseDisabled = mode === 'end' || mode === 'menu';
  // Keep the native button's label and disabled state stable between input events.
  if (!STABLE_PAUSE || pauseButton.textContent !== pauseLabel) pauseButton.textContent = pauseLabel;
  if (!STABLE_PAUSE || pauseButton.disabled !== pauseDisabled) pauseButton.disabled = pauseDisabled;
  const label = `${SPEEDS[speed] / SPEEDS[DEFAULT_SPEED]}×`;
  $('speed').textContent = label;
  $('speed').setAttribute('aria-label', `遊戲速度 ${label}，切換速度`);
}

// ---------- 顯示設定：只影響呈現，不進模擬與紀錄；保存失敗時照常遊玩 ----------
const DISPLAY_KEY = 'battle_craft.dev02.display';
const display = { bars: true, log: true, engineering: false, quality: 'high', music: 2, sfx: 2 };
try { Object.assign(display, JSON.parse(localStorage.getItem(DISPLAY_KEY) || '{}')); } catch { /* 無法讀取時用預設值 */ }
delete display.surface; // 舊版另存的地表忽略：地表一律由畫質決定
if (display.quality !== 'std') display.quality = 'high';
let savedQuality = display.quality;
if (['std', 'high'].includes(hash.get('quality'))) display.quality = hash.get('quality'); // 網址參數只在本次生效
for (const k of ['bars', 'log']) display[k] = display[k] !== false;
display.engineering = display.engineering === true;
for (const k of ['music', 'sfx']) if (![0, 1, 2, 3].includes(display[k])) display[k] = 2;
// 聲音：瀏覽器要求互動後才能出聲，第一次點擊或按鍵才建立 AudioContext
const nowPlaying = t => { const e = $('now-playing'); e.hidden = !t; e.textContent = t ? `♪ ${PHASE_NAMES[t.phase]}｜${t.title} — ${t.author}（${t.license}）` : ''; e.title = t?.credit ?? ''; }; // 顯示目前曲名
// 發聲模組與素材取得分離：線上只載選中的曲，離線直接解內嵌曲。
const soundProjection=new THREE.Vector3();
function projectCombatSound(x,z,kind){
  const y=KINDS[kind]?.air?FLY_HEIGHT+.4:.65;
  const p=soundProjection.set(x,y,z).project(camera);
  if(combatAudioFocus)return viewportSound(p.x,p.y,p.z);
  return {visible:p.z>=-1&&p.z<=1&&Math.abs(p.x)<=1&&Math.abs(p.y)<=1,pan:Math.max(-1,Math.min(1,p.x))*.75};
}
const combatAudioMode=document.documentElement.dataset.combatAudio;
const combatAudioFocus=combatAudioMode==='focus';
const combatAudio=combatAudioMode?createCombatAudio({focus:combatAudioFocus}):null;
const audio = createAudio(display, { trio:TRIO_SHOP, grouped:!!combatAudio, focus:combatAudioFocus, tracks: TRACKS.map(t => {
  const asset = MUSIC_DATA[t.id];
  return asset.startsWith('../') ? { ...t, load: async () => {
    const result = await fetch(asset);
    if (!result.ok) throw new Error(`HTTP ${result.status}`);
    return result.arrayBuffer();
  } } : { ...t, data: asset };
}), onTrack: nowPlaying });
for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => audio.unlock(), true);
function applyDisplay(save) {
  document.body.classList.toggle('no-bars', !UNIT_BARS_ONLY && !display.bars); document.body.classList.toggle('no-log', !display.log);
  $('opt-engineering').setAttribute('aria-pressed', display.engineering);
  $('opt-bars').setAttribute('aria-pressed', display.bars); $('opt-log').setAttribute('aria-pressed', display.log);
  $('opt-bars').textContent = `${UNIT_BARS_ONLY ? '部隊血條' : '血條'}：${display.bars ? '開' : '關'}`; $('opt-log').textContent = `事件紀錄：${display.log ? '開' : '關'}`;
  $('panel-title').textContent = !display.engineering ? '單位介紹' : display.log ? '戰況紀錄與暫定規則' : '暫定規則';
  const inactive = $(display.engineering ? 'dossier' : 'engineering-panel');
  if (inactive.contains(document.activeElement)) $('panel-title').focus();
  $('engineering-panel').hidden = !display.engineering;
  if ($('save').hasAttribute('data-record-export')) $('save').hidden = !display.engineering;
  $('dossier').hidden = display.engineering;
  dossier?.hover(null);
  if (barBack) barBack.visible = barFill.visible = UNIT_BARS_ONLY || display.bars;
  for (const [k, name] of [['music', '音樂'], ['sfx', '音效']]) { $(`opt-${k}`).textContent = `${name}：${LEVEL_NAMES[display[k]]}`; $(`opt-${k}`).setAttribute('aria-pressed', display[k] > 0); }
  audio.sync();
  if (save) try { localStorage.setItem(DISPLAY_KEY, JSON.stringify({ ...display, quality: savedQuality })); } catch { /* 無法保存時只在本次生效 */ }
}
// 滑鼠點擊後把焦點還給戰場；鍵盤啟動（detail 為 0）時焦點留在按鈕，可連按切換或 Tab 到下一個
$('opt-bars').onclick = e => { display.bars = !display.bars; applyDisplay(true); if (e.detail) canvas.focus(); };
$('opt-log').onclick = e => { display.log = !display.log; applyDisplay(true); if (e.detail) canvas.focus(); };
$('opt-engineering').onclick = e => { display.engineering = !display.engineering; applyDisplay(true); if (e.detail) canvas.focus(); };
for (const k of ['music', 'sfx']) $(`opt-${k}`).onclick = e => { display[k] = (display[k] + 1) % LEVEL_NAMES.length; audio.unlock(); applyDisplay(true); if (e.detail) canvas.focus(); };
let surfaceBusy = false, surfaceCall = 0;
const surfaceTier = () => display.quality === 'high' ? 'max' : 'std';
async function applySurface() { // 失敗時回程序材質並提示，不影響對局；連按時只由最後一次收尾
  const my = ++surfaceCall; surfaceBusy = true;
  void orbitBackdrop?.apply(surfaceTier());
  try { await SF.setSurface(surfaceTier(),{deckOnly:ORBIT_LAB}); } catch { if (my === surfaceCall) say('地表材質載入失敗，已改用內建材質。', 'warn'); }
  if (my === surfaceCall) surfaceBusy = false;
}
applyDisplay(false);

// ---------- 畫質：模型、場景層、解析度一起切換；只換呈現 ----------
const heroMats = {};
let actorGeometryTier;
const battleMeshCounts = parts => Object.values(parts).reduce((n,g)=>n+triangles(g),0);
// On narrow portrait overview, the whole map is squeezed into the viewport.
// Keep the high scene, lighting, materials and canvas; only switch the troop meshes.
function syncArtBattleMeshes() {
  const tier = portraitAtlas ? 'std' : display.quality;
  if (tier === actorGeometryTier) return;
  actorGeometryTier = tier;
  for (const k of KIND_IDS) {
    bodyTriangles[k] = battleMeshCounts(looks[tier][k]);
    for (const {id} of L.SEATS) for (const mesh of squads[id][k]) mesh.geometry = looks[tier][k][mesh.userData.part];
  }
}
function applyQuality() {
  const high = display.quality === 'high', look = looks[display.quality];
  const soldierLook = ART_PASS && portraitAtlas ? looks.std : look;
  bodyTriangles = Object.fromEntries([...KIND_IDS, 'commander'].map(k => [k, battleMeshCounts(k==='commander'?look[k]:soldierLook[k])]));
  actorGeometryTier = ART_PASS && portraitAtlas ? 'std' : display.quality;
  for (const s of L.SEATS) {
    const M = W.seatMats[s.id];
    const pick = (paint, dark) => high ? (heroMats[s.id + dark.uuid] ??= detailMaterials(paint, dark)) : [paint, dark];
    const [dh, dd] = pick(M.paint, W.MAT.black), [ch, cd] = pick(M.paint, W.MAT.steel);
    for (const k of KIND_IDS) for (const mesh of squads[s.id][k]) { mesh.geometry = soldierLook[k][mesh.userData.part];
      const base = (artMaterials(k,s.id,display.quality) || { hull: dh, dark: dd, lamp: M.glow })[mesh.userData.material];
      mesh.material = mesh.instanceColor ? withGroundGait(base,k) : base; }
    for (const [i, part, mat] of [[0, 'hull', ch], [1, 'dark', cd], [2, 'lamp', M.glow]]) { const m = commanders[s.id].children[i]; m.geometry = look.commander[part]; m.userData.clearMaterial = mat; m.material = mat; }
  }
  HS.setHighScene(high,{orbit:ORBIT_LAB,dim:MATCH_DIM,omitAnnex:TRIO_SHOP,compactAnnex:document.documentElement.dataset.orbitAnnex === 'compact', hideCorePipes:CLEAR_SPAWN_SIGHTLINES}); dossier?.refresh();
  $('opt-quality').textContent = `畫質：${high ? '高' : '標準'}`; $('opt-quality').setAttribute('aria-pressed', high);
}
// 高細節在低密度螢幕以 1.5 倍超取樣，上限 2
const pixelRatio = () => Math.min(display.quality === 'high' ? Math.max(devicePixelRatio || 1, 1.5) : devicePixelRatio || 1, 2);
$('opt-quality').onclick = e => {
  display.quality = display.quality === 'high' ? 'std' : 'high'; savedQuality = display.quality;
  applyQuality(); applyDisplay(true); resize(); applySurface(); if (e.detail) canvas.focus();
};

// ---------- 繪製 ----------
const rollAxis=new THREE.Vector3(0,0,1), localRoll=new THREE.Quaternion();
const color = new THREE.Color(), wingMatrix = new THREE.Matrix4(), leftWing = new THREE.Matrix4(), rightWing = new THREE.Matrix4(), hingeMatrix = new THREE.Matrix4(), root = new THREE.Vector3(), moved = new THREE.Vector3();
function hinge(side, angle) { // 繞翅根旋轉：T(h)·Rz·T(-h)
  hingeMatrix.makeRotationZ(side * angle); root.set(side * WING_HINGE[0], WING_HINGE[1], 0); moved.copy(root).applyMatrix4(hingeMatrix);
  return hingeMatrix.setPosition(root.sub(moved));
}
function wingTilts() { // 供核對：每隻飛螳右翅相對本體的角度
  const body = new THREE.Matrix4(), right = new THREE.Matrix4();
  return S.SEAT_IDS.flatMap(id => { const meshes = squads[id].mutalisk, r = meshes.find(m => m.userData.part === 'hull:R'); return Array.from({ length: r.count }, (_, i) => { meshes[0].getMatrixAt(i, body); r.getMatrixAt(i, right); const e = body.invert().multiply(right).elements; return Math.round(Math.atan2(e[1], e[0]) * 1000) / 1000; }); });
}
let visibleUnitBars=0, visibleStructureBars=0;
const drawCounters=createFrameCounters(S.SEAT_IDS,KIND_IDS);
const barRight=new THREE.Vector3();
const tracerDir=new THREE.Vector3(), tracerStart=new THREE.Vector3(), tracerForward=new THREE.Vector3(0,0,1);
function placeTracer(e){
  const d=tracerDir.fromArray(e.b).sub(tracerStart.fromArray(e.a)), n=d.length()||1;
  dummy.position.copy(tracerStart).addScaledVector(d,.5);
  dummy.quaternion.setFromUnitVectors(tracerForward,d.divideScalar(n));
  dummy.scale.set(.1,.1,n);
}
const uploadDrawn = (mesh, n) => {
  mesh.count = n;
  uploadActiveInstances(mesh.instanceMatrix,n,VISUAL_POLISH);
  uploadActiveInstances(mesh.instanceColor,n,VISUAL_POLISH);
};
let personalHudRects=null, personalHudSafe=null;
function coreHudLayout(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const personal=view.kind==='seat'?view.id:null;
  if(!personal)return {w,h,safe,personal,poseToken:poseRevision};
  if(personalHudSafe!==safe || !personalHudRects){
    const canvasRect=canvas.getBoundingClientRect();
    const rect=o=>{
      if(!o || o.hidden)return null;
      const b=o.getBoundingClientRect();
      return b.width&&b.height ? {left:b.left-canvasRect.left-4,right:b.right-canvasRect.left+4,
        top:b.top-canvasRect.top-4,bottom:b.bottom-canvasRect.top+4}:null;
    };
    const dock=rect(specialPowerUi?.root);
    personalHudRects={bounds:{left:6,top:6,right:w-6,bottom:Math.min(h-6,(dock?.top??h)-8)},
      obstacles:[$('bar'),$('panel'),$('needle')].map(rect).filter(Boolean)};
    personalHudSafe=safe;
  }
  return {w,h,safe,personal,poseToken:poseRevision,...personalHudRects};
}
// Only on a detail-mode transition. Null instanceColor + the cached original
// material use the exact static program, without uploading a gait buffer.
// Retain each JS buffer across switches; release GPU bindings on downgrade.
function syncWarbringerBudget(frameMs){
  const limited=warbringerBudget.sample(warbringerCount,frameMs,mode==='play'&&!document.hidden&&!portraitAtlas);
  const want=!!portraitAtlas||limited;
  if(want===warbringerStatic)return;
  warbringerStatic=want;
  for(const {id} of L.SEATS){
    const slots=squads[id].warbringer, cap=slots[0].instanceMatrix.count;
    const retained=slots[0].userData.savedCrawlerBuffer;
    const gait=want?null:(retained?.count===cap?retained:groundGaitBuffer(cap));
    if(want)slots[0].userData.savedCrawlerBuffer=slots[0].instanceColor;
    for(const mesh of slots){
      if(want)mesh.dispose();
      mesh.instanceColor=gait;
      const base=artMaterials('warbringer',id,display.quality)[mesh.userData.material];
      mesh.material=want?base:withGroundGait(base,'warbringer');
    }
  }
  // Start the next visible stride from neutral rather than resuming a stale
  // high-amplitude pose. Only a transition visits these records.
  for(const u of state?.units??[])if(u.kind==='warbringer')gaitTravel.delete(u.id);
}
function drawProjectiles(k) {
  const PROJ = { dragoon: [orbs, 1.3], mutalisk: [glaives, FLY_HEIGHT + .5], hydralisk: [darts, 1.2], wraith: [missiles, FLY_HEIGHT + .3], scout: [bolts, FLY_HEIGHT + .3], battlecruiser: [cruiserPulse, FLY_HEIGHT + .35] }, flying = { dragoon: 0, mutalisk: 0, hydralisk: 0, wraith: 0, scout: 0, battlecruiser: 0 };
  if(EXPANSION){Object.assign(PROJ,{guardian:[acid,FLY_HEIGHT+.5],valkyrie:[halo,FLY_HEIGHT+.45],warbringer:[scarab,.22]});Object.assign(flying,{guardian:0,valkyrie:0,warbringer:0});}
  if(goliathRocket){PROJ.goliath=[goliathRocket,1.40];flying.goliath=0;}
  for (const s of mode === 'end' ? [] : state?.shots ?? []) { // 終局後模擬停止，飛行中的投射物不再畫出
    if(s.effect||s.visible===false)continue;
    if(!PROJ[s.kind])continue;
    const [mesh, y] = PROJ[s.kind], i = flying[s.kind]; if (i >= mesh.instanceMatrix.count) continue; flying[s.kind]++;
    const p = prevShots.get(s.id) ?? [s.x, s.z], x = p[0] + (s.x - p[0]) * k, z = p[1] + (s.z - p[1]) * k;
    const pct=s.fixedFlight && s.length>0 ? 1-s.remaining/s.length : 0;
    const targetY=s.tower?TOWER_MUZZLE:s.airTarget ? FLY_HEIGHT+.6 : s.core ? 2.5 : .8;
    const drop=s.kind==='guardian'?Math.min(1,Math.hypot(s.tx-x,s.tz-z)/2):null;
    const height=s.kind==='goliath' ? THREE.MathUtils.lerp(y,targetY,Math.max(pct,Math.min(1,(s.age??0)/5))) : s.fixedFlight ? THREE.MathUtils.lerp(y,targetY,pct) : drop!==null ? THREE.MathUtils.lerp(targetY,y,drop) : y;
    if (orbGlow && mesh===orbs) {
      // The hit simulation begins at the centre; visibly present the orb at the
      // raised muzzle, fading that offset as it leaves the model.
      const dx=s.tx-x,dz=s.tz-z,n=Math.hypot(dx,dz),offset=Math.min(n*.45,.36)*Math.max(0,1-(s.age??0)/6);
      dummy.position.set(x+(n?dx/n*offset:0),height+.17,z+(n?dz/n*offset:0));
    } else dummy.position.set(x,height,z);
    const followsDirection=mesh===darts||mesh===missiles||mesh===bolts||mesh===cruiserPulse||mesh===halo||mesh===scarab||mesh===goliathRocket;
    dummy.quaternion.setFromAxisAngle(THREE.Object3D.DEFAULT_UP,followsDirection?(s.scarabHeading??Math.atan2(s.tx-s.x,s.tz-s.z)):(state.tick+k)*.7);
    if (s.fixedFlight && s.kind==='wraith' && !s.airTarget) dummy.scale.set(.45,.45,1.35);
    else dummy.scale.setScalar(s.hop ? 1-s.hop*.22 : 1);
    dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    mesh.setColorAt(i,color.set(orbGlow&&mesh===orbs ? '#d2f8ff' : s.kind==='guardian'?'#b1ed6e':s.kind==='valkyrie'?'#ffc16b':s.kind==='warbringer'?'#9cfff8':s.kind==='goliath'?'#ffc26e':L.seatById(s.seat).secondary));
    if(orbGlow&&mesh===orbs)orbGlow.setMatrixAt(i,dummy.matrix);
  }
  if(orbGlow)uploadDrawn(orbGlow,flying.dragoon);
  for (const [kind, [mesh]] of Object.entries(PROJ)) uploadDrawn(mesh,flying[kind]);
}
function drawTurretShots(k) {
  let n=0;
  for(const s of (mode==='end'?[]:state?.towerShots??[])){
    if(s.delivery!=='home'||n===64)continue;
    const [px,pz]=prevTurretShots.get(s.id)??[s.x,s.z];
    dummy.position.set(px+(s.x-px)*k,s.air?FLY_HEIGHT*.78:TOWER_MUZZLE,pz+(s.z-pz)*k);
    dummy.quaternion.identity();dummy.scale.setScalar(s.kind==='spore'?1.32:1);dummy.updateMatrix();
    turretOrbs.setMatrixAt(n,dummy.matrix);turretOrbs.setColorAt(n++,color.set(towerColours[s.kind]));
  }
  uploadDrawn(turretOrbs,n);
}
function drawTowerMarker() {
  const marker=$('tower-marker'), t=state?.seats[seat]?.tower;
  const point=t?.hp>0 && new THREE.Vector3(t.x,2.05,t.z).project(camera);
  // Fixed CSS pixels keep our tower label legible from a phone's far camera.
  const show=state?.seats[seat]?.alive&&point&&Math.abs(point.x)<1&&Math.abs(point.y)<1&&Math.abs(point.z)<1;
  marker.hidden=!show;
  if(show){
    marker.style.left=`${(point.x+1)*canvas.clientWidth/2}px`;marker.style.top=`${(1-point.y)*canvas.clientHeight/2}px`;
    if(FIELD_CONTROLS){
      const label=towerNames[t.kind]??'砲塔';
      if(marker.textContent!==label)marker.textContent=label;
    }
  }
}
function drawPadModels(k) {
  for (const g of padModels.children) {
    const {seat:id,pad,facing}=g.userData;
    if (!FIXED_SHOP_MODELS) g.rotation.y = facing + ((state?.tick ?? 0) + k) * .017;
    const veiled = shopFog?.hidden(id) ?? false;
    // A hostile shelf remains visible, but never reveals its active beacon via an empty slot.
    g.visible = veiled || state?.seats[id]?.pad !== pad;
    if (shopFog && g.userData.veiled !== veiled) {
      g.userData.veiled = veiled;
      for (const part of g.children) {
        part.material = shopFog.shade(part.userData.clearMaterial,veiled);
        part.castShadow = !veiled && part.userData.clearShadow;
      }
    }
  }
}
function draw(dt, k, frameMs) {
  if (ART_PASS) {
    syncArtBattleMeshes();
    if(WARBRINGER_GAIT)syncWarbringerBudget(frameMs);
    groundGaitVisible.value=portraitAtlas?0:1;
  }
  let bars = 0, shade = 0; const counts = drawCounters.reset();
  barRight.set(1,0,0).applyQuaternion(camera.quaternion);
  const bar = (x, y, z, w, h, f, c) => {
    if (bars >= barBack.instanceMatrix.count) return;
    dummy.quaternion.copy(camera.quaternion); dummy.position.set(x, y, z); dummy.scale.set(w + .16, h + .16, 1); dummy.updateMatrix(); barBack.setMatrixAt(bars, dummy.matrix);
    dummy.position.addScaledVector(barRight, -w * (1 - f) / 2); dummy.scale.set(Math.max(.001, w * f), h, 1); dummy.updateMatrix(); barFill.setMatrixAt(bars, dummy.matrix); barFill.setColorAt(bars, color.set(c)); bars++;
  };
  for (const u of state?.units ?? []) {
    const slots=squads[u.seat][u.kind], needed=counts[u.seat][u.kind]+1;
    if (needed > slots[0].instanceMatrix.count) {
      if(MATCH_VERSION<S.SPEED_SHOP_VERSION)continue;
      const gait=slots[0].instanceColor ? groundGaitBuffer(slots[0].instanceMatrix.count*2) : null;
      if(gait)gait.array.set(slots[0].instanceColor.array);
      for(const m of slots){
        const old=m.instanceMatrix, grown=new Float32Array(old.array.length*2);
        grown.set(old.array);m.dispose(); // release the old GPU buffer first
        m.instanceMatrix=new THREE.InstancedBufferAttribute(grown,16);
        if (ART_PASS) m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        if(gait)m.instanceColor=gait;
      }
    }
    const spec = kindFor(u.kind,state.version), lift = liftOf(spec, state.tick + k, u.id);
    const [sx,sy,sz]=fieldUnitShape(u.kind,FIELD_SIZE_TRIAL,CALIBRATED_TRIO);
    const p=prevPos.get(u.id), x=p ? p[0]+(u.x-p[0])*k : u.x, z=p ? p[1]+(u.z-p[1])*k : u.z, i=counts[u.seat][u.kind]++;
    const gait=slots[0].instanceColor;
    if(gait&&!portraitAtlas){
      const [phase,weight]=groundGaitPose(u.kind,u.id,gaitTravel.get(u.id),k,gaitPoseScratch);
      gait.setXYZ(i,phase,weight,0);
    }
    const home = L.seatById(u.seat).dir, dx = u.dx || u.dz ? u.dx : -home[0], dz = u.dx || u.dz ? u.dz : -home[1];
    const yaw=Math.atan2(dx,dz);
    if (spec.air && shade < 256) {
      const profile = ART_PASS ? flightShadow[u.kind] : null;
      if (profile) {
        dummy.position.set(x+(VISUAL_POLISH?airShadowX:.24), .12, z+(VISUAL_POLISH?airShadowZ:-.31));
        dummy.quaternion.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
        dummy.scale.set(profile[0]*sx, 1, profile[1]*sz);
      } else {
        dummy.position.set(x, .12, z); dummy.quaternion.identity(); dummy.scale.setScalar(1);
      }
      dummy.updateMatrix(); shadows.setMatrixAt(shade++, dummy.matrix);
    }
    const recoil = state.version >= 9 ? attackPose(u, (state.tick + k) * 1000 / (S.HZ * FRAME_MS)) : 0;
    dummy.position.set(x - dx * recoil, .04 + lift, z - dz * recoil);
    dummy.quaternion.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
    if (ART_PASS&&!portraitAtlas) {
      const roll=flightBankPose(flightBank.get(u.id),k);
      if(roll)dummy.quaternion.multiply(localRoll.setFromAxisAngle(rollAxis,roll));
    }
    dummy.scale.set(sx,sy,sz); dummy.updateMatrix();
    // 拍翅取模擬 tick（暫停即停），以單位編號錯開相位
    const flap=wingedKinds.has(u.kind) ? Math.sin(((state.tick+k)*.5+u.id*1.7))*.5 : 0;
    if (ART_PASS) {
      let leftReady = false, rightReady = false;
      for (const m of slots) {
        const side = m.userData.side;
        if (side === -1 && !leftReady) { leftWing.multiplyMatrices(dummy.matrix, hinge(-1, flap)); leftReady = true; }
        if (side === 1 && !rightReady) { rightWing.multiplyMatrices(dummy.matrix, hinge(1, flap)); rightReady = true; }
        m.setMatrixAt(i, side === -1 ? leftWing : side === 1 ? rightWing : dummy.matrix);
      }
    } else {
      for (const m of slots) m.setMatrixAt(i, m.userData.side ? wingMatrix.multiplyMatrices(dummy.matrix, hinge(m.userData.side, flap)) : dummy.matrix);
    }
    const top = LOOK[u.kind].top * sy + lift;
    if ((!UNIT_BARS_ONLY || display.bars) && (!UNIT_BARS_ONLY || bars < barBack.instanceMatrix.count-64)){
      bar(x, top, z, 1.1, .16, u.hp / spec.hp, relColor(u.seat));
      if (spec.shield) bar(x, top + .36, z, 1.1, .13, u.sh / spec.shield, '#6fe8ff');
    }
    if(u.kind==='warbringer' && u.scarabs!==undefined && (!UNIT_BARS_ONLY || bars < barBack.instanceMatrix.count-64)) bar(x,top+.66,z,1.1,.10,u.scarabs/10,'#f3d488');
  }
  coreStatus.update(state, (state?.tick ?? 0) + k, camera, UNIT_BARS_ONLY || display.bars, compactPadLabels, relColor,
    NEW_FIELD?coreHudLayout():null);
  shopFog?.update(seat,view,(state?.tick??0)/S.HZ,!!state && mode!=='menu');
  if(WARBRINGER_GAIT)warbringerCount=counts.N.warbringer+counts.S.warbringer+counts.E.warbringer+counts.W.warbringer;
  const troopBars=bars;
  for (const s of L.SEATS) {
    for (const kind of KIND_IDS) {
      const list=squads[s.id][kind], gait=list[0].instanceColor, n=counts[s.id][kind];
      if(gait&&n&&!portraitAtlas){
        gait.clearUpdateRanges();gait.addUpdateRange(0,n*3);gait.needsUpdate=true;
      }
      list.forEach(m => {
      m.count = counts[s.id][kind];
      if (ART_PASS) {
        if (!m.count) return;
        // Instance slots are packed from zero on every frame. Empty tails are never drawn.
        m.instanceMatrix.clearUpdateRanges();
        m.instanceMatrix.addUpdateRange(0, m.count * 16);
      }
      m.instanceMatrix.needsUpdate = true;
      });
    }
    const v = state?.seats[s.id];
    for(const [id,g] of Object.entries(towers?.fixedBy[s.id]??{})){
      const t=v?.fixedTowers?.[-Number(id)-1];
      g.visible=!!(v?.alive&&t?.hp>0);
      if(g.visible){
        const spec=towerSpec(state.version,t.kind);
        if(UNIT_BARS_ONLY||t.hp<spec.hp)bar(t.x,1.85,t.z,.8,.12,t.hp/spec.hp,relColor(s.id));
        if(spec.shield&&(UNIT_BARS_ONLY||t.sh<spec.shield))bar(t.x,2.04,t.z,.8,.10,t.sh/spec.shield,'#6fe8ff');
      }
    }
    if (!v) { commanders[s.id].visible = false; continue; }
    if(towers){
      const t=v.tower,g=towers.by[s.id];g.visible=!!(v.alive&&t?.hp>0);
      if(g.visible){
        towers.show(s.id,t.kind);
        const spec=t.kind?towerSpec(MATCH_VERSION,t.kind):TOWER, y=MATCH_DIM.visibleTower?2.24:1.86;
        bar(t.x,y,t.z,1,.14,t.hp/spec.hp,relColor(s.id));
        if(spec.shield)bar(t.x,y+.23,t.z,1,.11,t.sh/spec.shield,'#6fe8ff');
      }
    }
    const c = commanders[s.id]; c.visible = v.alive; const veiled = shopFog?.hidden(s.id) ?? false;
    c.children[3].visible = !veiled;
    if (shopFog) for (let i=0;i<3;i++) {
      const piece = c.children[i];
      piece.material = shopFog.shade(piece.userData.clearMaterial,veiled);
    }
    c.position.set(v.commander.x, .1, v.commander.z);
    if (v.commander.dx || v.commander.dz) c.rotation.y = Math.atan2(v.commander.dx, v.commander.dz);
    const [bx,by,bz]=coreStatus.barAt(s.id);
    const hudScale=coreStatus.barScale(s.id);
    bar(bx,by,bz,6*hudScale,.55*hudScale,v.hp/CORE_MAX,relColor(s.id));
    if(CORE_SHIELD)bar(...coreStatus.shieldAt(s.id),6*hudScale,.29*hudScale,v.sh/CORE_SHIELD,'#72e9ff');
  }
  visibleUnitBars=display.bars?troopBars:0; visibleStructureBars=barBack.visible?bars-troopBars:0;
  uploadDrawn(shadows,shade);
  drawProjectiles(k);
  if(turretOrbs)drawTurretShots(k);
  uploadDrawn(barBack,bars); uploadDrawn(barFill,bars);
  const fx = (mesh, place) => {
    if(VISUAL_POLISH)advanceEffectBatch(mesh.live,dt,mesh.instanceMatrix.count);
    else mesh.live=mesh.live.filter(e=>(e.life-=dt)>0);
    for(let i=0;i<mesh.live.length;i++){
      const e=mesh.live[i];
      place(e);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
      mesh.setColorAt(i,color.set(e.flame?firebatVisual(e.life):e.color));
    }
    uploadDrawn(mesh,mesh.live.length);
  };
  fx(shots,placeTracer);
  fx(puffs, e => { dummy.position.set(e.x, e.y, e.z); dummy.quaternion.identity(); const scale=(.6 + Math.max(0, .4 - e.life) * 5) * e.size; dummy.scale.set(scale,e.flame?scale*.55:scale,scale); });
  for (const o of padGroup.children) if (!o.isSprite) o.scale.setScalar(state?.seats[seat]?.pad === o.userData.pad ? 1.12 : 1);
  if(!NEW_FIELD && DEFENSE_LAB && MATCH_DIM.visibleTower)drawTowerMarker();
  drawPadModels(k);
  if(DIRECT_SPECIAL||FIELD_CONTROLS)specialPowerUi?.draw({left:safe.l+2,right:safe.l+safe.w-2,top:safe.t+2,bottom:safe.t+safe.h-2},poseRevision);
  renderer.render(scene, camera);
}
function advance(dt) {
  if (mode !== 'play') return;
  accumulator += dt * SPEEDS[speed];
  while (accumulator >= 1 / S.HZ && mode === 'play') {
    accumulator -= 1 / S.HZ;
    tick();
  }
  hud();
}

function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const frameMs = previous ? now - previous : 0;
  const dt = Math.min(.1, frameMs / 1000);
  previous = now;
  if (CLOCK_RECOVERY) {
    if (mode === 'play') {
      creditClock();
      matchClock.drain({step:tick, playing:()=>mode === 'play'});
      hud();
    }
  } else advance(dt);
  if (anim < 1) anim = Math.min(1, anim + dt / .7);
  if(ORBIT_DRIFT && mode!=='paused' && !reducedOrbitMotion.matches)
    orbitBackdrop.advance(Math.min(.25,Math.max(0,frameMs/1000)));
  pose();
  if(combatAudio?.hasPending()&&state){
    if(!audio.effectsEnabled()||!['play','end'].includes(mode))combatAudio.clear();
    else {
      camera.updateMatrixWorld();
      combatAudio.flush({now:performance.now(),tick:state.tick,units:state.units,ended:mode==='end',play:audio.play,
        project:projectCombatSound});
    }
  }
  draw(dt, mode === 'play' ? Math.min(1, CLOCK_RECOVERY ? matchClock.debtTicks : accumulator * S.HZ) : 1,frameMs);
  dossier?.frame?.(now,frameMs);
  if (mouse && state && mode !== 'menu' && !display.engineering && (!NEW_FIELD || $('panel').open) && now >= hoverAt) {
    const moved = hoverAt === 0;
    hoverAt = now + 75;
    const onStage = document.elementFromPoint(mouse.clientX, mouse.clientY) === canvas;
    const kind = onStage ? unitAt(mouse) : null;
    if (!NEW_FIELD && kind && moved) $('panel').open = true;
    dossier.hover(kind);
  }
}

const pauseControl = $('pause');
let pauseMouseId = null, pauseMouseHandled = false;
if (STABLE_PAUSE) {
  // A completed primary mouse gesture can still toggle pause if WebKit
  // does not synthesize a click. Do not activate on down, drag-out or cancel.
  addEventListener('pointerdown', e => {
    pauseMouseHandled = false;
    pauseMouseId = e.isPrimary && e.pointerType === 'mouse' && e.button === 0 &&
      !pauseControl.disabled && pauseControl.contains(e.target) ? e.pointerId : null;
  }, true);
  addEventListener('pointerup', e => {
    if (pauseMouseId !== e.pointerId) return;
    pauseMouseId = null;
    if (e.button !== 0 || pauseControl.disabled ||
        !pauseControl.contains(document.elementFromPoint(e.clientX, e.clientY))) return;
    pauseMouseHandled = true;
    pause();
  }, true);
  addEventListener('pointercancel', e => { if (pauseMouseId === e.pointerId) pauseMouseId = null; }, true);
  addEventListener('blur', () => { pauseMouseId = null; });
}
pauseControl.onclick = e => {
  if (STABLE_PAUSE && e.detail > 0 && pauseMouseHandled) {
    pauseMouseHandled = false;
    canvas.focus();
    return; // The preceding mouse release toggled exactly once.
  }
  pause();
  // A keyboard/assistive-technology click keeps focus on the same control.
  if (!STABLE_PAUSE || e.detail) canvas.focus();
};
$('speed').onclick = () => { if (CLOCK_RECOVERY) creditClock(); speed = (speed + 1) % SPEEDS.length; hud(); canvas.focus(); };
$('view').onclick = () => { nextView(); canvas.focus(); };
$('framing').onclick = e => { setFraming(!overview); if (e.detail) canvas.focus(); };
$('again').onclick = () => { if (mode === 'play') pause(); menu(); };
$('save').onclick = () => { if (!record) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...record, ticks: state.tick, digest: S.digest(state) })], { type: 'application/json' })); a.download = `battle_craft-dev02-${record.seed}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); };
const battlecruiserPad = MATCH_PADS.find(p => p.kind === 'battlecruiser');
$('rules').innerHTML = [`${liveEconomy.incomeFirst ? speedIncomeText : `起始 ${price(liveEconomy.startGold)}、每 ${liveEconomy.incomeEvery / S.HZ} 秒 ${MINERALS?'+':''}${price(liveEconomy.income)}`}；陸戰隊 ${price(MATCH_PADS.find(p=>p.kind==='marine').cost)}；購買間隔 0.5 秒沿用 v5。${MATCH_VERSION >= S.SPEED_COMBAT_STATS_FROM?'兵價、批量、兵種與砲塔耐久、護盾、護甲及武器基礎傷害採 2009 SPEED；待定細節不宣稱已還原。':MATCH_VERSION >= S.SPEED_SHOP_VERSION ? '兵價與批量採 2009 SPEED 主購買信標；兵種戰鬥屬性未整套替換成原圖客製英雄值。' : '兵價與批量以此版本為準。'}`, MATCH_VERSION>=S.ARCHON_STRUCTURE_SPLASH_VERSION?'版本 6：每席六座信標，加刺蛇、破壞能、死靈式戰機。破壞能震波依命中位置傷及周邊空地部隊、輸送塔與砲塔；依距離造成 100／50／25%，不傷己席，會波及其他席的隊友。死靈式戰機對地普通、對空指向性爆炸，隱形未實作。':'版本 6：每席六座信標，加刺蛇、破壞能、死靈式戰機。破壞能濺射依距離 100／50／25%，不傷己席、可傷隊友（暫定）；死靈式戰機對地普通、對空指向性爆炸，隱形未實作。', `版本 7：每席九座信標，加${unitName('battlecruiser')}（基礎護甲 ${kindFor('battlecruiser',MATCH_VERSION).plate??3}，大和砲未實作）、斥候（對空兩發飛彈）、自殺蟲（只打空中，接觸自爆、不算對方擊殺）；基礎護甲先扣在盾之後、體型倍率之前，至少 0.5。`, `${MINERALS?'':'版本 8：'}${unitName('battlecruiser')}每次花 ${price(battlecruiserPad.cost)}部署 ${battlecruiserPad.count} 艘，核心耐久為版本 7 的 3 倍；舊重播依原版規則計算。`, CORE_SHIELD ? `神民${pylonName}：${CORE_MAX} 耐久、${CORE_SHIELD} 可回復護盾、100 基礎護甲。無過載扣血。` : `核心 ${CORE_MAX}，視為重裝甲；損壞外觀依血量分 75／50／25% 三段（暫定，純視覺，不燃燒扣血）。部隊射程與名義武器冷卻見單位介紹。冷卻不等於命中間隔，起手、飛行和齊射各有自己的時間。`, `攻擊標籤：${Object.entries(ATTACKS).filter(([k])=>k!=='C'||MATCH_VERSION>=S.MELEE_TRIO_VERSION).map(([,a])=>a.name).join('、')}。指向性爆炸對小／中／大（輕／中／重）本體 50／75／100%，盾先扣且不套體型倍率；範圍傷害另計，指向性爆炸本身不濺射；彈跳倍率暫同普通，跳兩次為 1/3、1/9。`, '護盾先吸收原始傷害且至少 1 點才吸收；回盾每原版 frame 7/256 點（以 42 毫秒換算，未驗證），受擊不中斷。', MATCH_VERSION>=S.ROAD_WEAPON_SCALE_FROM?'部隊沿原軸攻向對側；框距 5 內主動追擊，已在武器射程內的敵兵不受此限。':'部隊沿原軸攻向對側；平面距離 5 內主動接敵。', FIELD_CONTROLS?'對側核心失守後，地面部隊經中央改道，空軍可斜飛去攻另一座敵方核心。':'對側核心失守後，存活部隊經中央改攻另一座敵方核心。', MATCH_VERSION>=S.DEFEAT_RESIDUAL_VERSION?'失守席停止購兵；殘兵不再新索敵或開火，可走完原有行進點，仍可受傷並佔位。已發動的攻擊照原流程結算。':'失守席停止購兵，存活部隊續戰。', '兩隊最後核心同一步失守為平手。', ...(!CORE_SHIELD?[`8 分鐘起所有核心每 2 秒過載扣 ${CORE.overtimeDamage}；過載不清護盾。`]:[]), MATCH_VERSION>=S.INSET_SHOP_VERSION?'敵方購兵區有半透明黑霧，可隔著霧看見移動的指揮官與旋轉的候選兵模；友方購兵區和戰場道路不遮。尚未做房間連線。':'迷霧、房間連線未做；四席購買區皆可見。',...(MATCH_VERSION>=S.SPEED_FIXED_DEFENSE_FROM?['每席開局 6 座固定光砲；加購砲塔使用獨立位置。雙方地面部隊可走進輸送塔旁，但不能穿過建築。','英雄掠奪者按地圖節拍免費補滿 10 發聖甲蟲。']:[]),...(MATCH_VERSION>=S.INSET_SHOP_VERSION?['個人視角：點道路地面可放大該路段至 1.5 倍；再點另一段換焦點，按「切到下路」可直達下方道路，點路外空地或按「返回原視角」可復原。點部隊仍優先看說明；隊伍視角不使用這個縮放。']:[]),...(MATCH_VERSION>=S.ONCE_PER_TOWER_KIND_VERSION?['每席三種額外砲塔各限購一次。買另一種會替換舊塔；換掉或被摧毀都不會恢復該種類的購買資格。']:[]),...(MATCH_VERSION>=S.SPEED_PURCHASED_TOWERS_FROM?['三種加購砲塔共用一格，位於輸送塔背向中央道路的一側。四席都照 2009 原圖的 64 px 偏移。']:[]),...(MATCH_VERSION>=S.LOSSLESS_DEPLOYMENT_VERSION?['礦量足夠即購得整隊，地面會照既有備用空位規則、空軍照既有合法落位規則進場；暫時放不下的已付部隊保留待發，不多扣、不減少，待空位釋出再入場。掠奪者仍按原有補彈節拍進場；失守或終局不再發兵。']:MATCH_VERSION>=S.RESERVE_SPAWN_VERSION?['地面出兵區放不下整批時，會朝己方輸送塔找最近的備用空位；仍放不下就等候，不扣礦。']:[]),...(ACTIVE_SPECIAL?[`${FIELD_CONTROLS?'特殊能力（直接按下方的按鈕，礦量足夠就發動）':DIRECT_SPECIAL?'特殊信標（點本席主城旁的信標，礦量足夠就直接發動）':COMPACT_SPECIAL?'特殊信標（3 秒後自動確認，亦可按確認、連按同一招或取消）':'特殊信標需手動確認'}：敵對兵清除 ${price(SPECIAL_POWER_COSTS.clear)}，敵對兵控制 ${price(SPECIAL_POWER_COSTS.control)}。${GLOBAL_POWERS?'作用於全地圖的非免疫敵方地面及空中部隊，不影響友軍、主城、砲塔或指揮官。無可用目標或礦量不足時不扣礦。':'只選中央與道路上的敵方部隊，控制為主路長度的 70%。'}`]:SPECIAL_LAB?['特殊信標（未開放）：各席主城順時鐘側有「全場清除」與「控制單位」。兩招都未定價，不能購買或發動。']:[])].map(t => `<li>${t}</li>`).join('');
if (TRIO_SHOP) $('rules').insertAdjacentHTML('afterbegin','<li>購兵區和按鈕為 5 欄 4 列，兩格留空。點兵種選兵，再點同一個停止；本版不設選兵快捷鍵。</li>');
if (MATCH_VERSION>=S.SPEED_AIR_SPAWN_VERSION) $('rules').insertAdjacentHTML('beforeend', MATCH_VERSION>=S.LOSSLESS_DEPLOYMENT_VERSION?'<li>空軍依原圖像素框與碰框邊界找位；購買時扣礦，暫時放不下的空軍待有空位再進場。</li>':MATCH_VERSION>=S.SPEED_AIR_PLACEMENT_VERSION?'<li>空軍進場依原圖像素框與碰框邊界找位；仍須整批有空位才進場、扣礦。地面進場與空軍進場後散位不變。</li>':'<li>空軍從出兵區中央向外找空位；整批放不下時等待、不扣礦。地面部隊仍沿用原規則。</li>');
if (MATCH_VERSION>=S.SCOURGE_PURSUIT_VERSION) $('rules').insertAdjacentHTML('beforeend', '<li>自殺蟲追移動目標時會朝前方航點飛；實際靠近才自爆。</li>');
if (MATCH_VERSION>=S.WARBRINGER_FIDELITY_VERSION) $('rules').insertAdjacentHTML('beforeend', '<li>掠奪者購買後先待命，下個地圖補彈點免費補到 10 發，才會進場。不會自動逐顆製造。發射後若失去最後目標、又無替代目標，有庫存或仍有聖甲蟲在外時，原行軍會等發射後的指令計時結束；內外皆空可提早離開。</li>');
if (MATCH_VERSION>=S.BUILDING_REPAIR_VERSION) $('rules').insertAdjacentHTML('beforeend',
  `<li>建築修復：${price(BUILDING_REPAIR_COST)}，本席尚存輸送塔、固定光砲及加購砲塔回滿生命與原有護盾。無需修復時不扣礦；不復活，不修盟友，不影響自然回盾。</li>`);
if (CLOCK_RECOVERY) $('rules').insertAdjacentHTML('afterbegin',
  '<li>倍速：1× → 2× → 4× → 0.5×。前景畫面卡頓會分幀補跑對局步數；暫停或切到背景時不推進、不發礦。</li>');
try {
  ({ renderer, camera } = W.createWorld(canvas, { commander: false, dim: MATCH_DIM, pylonArt: document.documentElement.dataset.pylonArt === "true", pylonFieldProportions:NEW_FIELD, orbitBackdrop:ORBIT_LAB, hideSpawnGate:CLEAR_SPAWN_SIGHTLINES }));
  if(NEW_FIELD)shopFog=createShopFog(scene,MATCH_DIM);
  if(CORE_SHIELD)pylonModels=Object.fromEntries(L.SEATS.map(s=>[s.id,W.scene.getObjectByName(`pylon-core-${s.id}`)]));
  if (SCENE_SPECIAL_DECK) scene.add(buildSpecialZones(MATCH_DIM,{powers:specialDeckPowers}));
  if (DEFENSE_LAB) {
    towers=towerModels(MATCH_DIM,{variants:FIELD_CONTROLS});scene.add(towers.root);
    const b=$('tower-buy');
    if(b&&!FIELD_CONTROLS){
      b.title=`單席一座，拆毀後不能重買。試驗價 ${price(matchTowerCost)}。`;
      b.onclick=()=>{command({type:'tower'});canvas.focus();};
    }
    if(FIELD_CONTROLS){
      if(b)b.hidden=true;
      installCompactSpecialHud($('bar'));
      specialPowerUi=createResponsiveFieldUi({
        shop:$('shop'),costs:SPECIAL_POWER_COSTS,
        towerLabels:towerNames,
        towerCosts:Object.fromEntries(Object.keys(towerNames).map(kind=>[kind,towerCost(MATCH_VERSION,kind)])),
        projection:coreBalanceProjection,globalPowers:GLOBAL_POWERS,trioShop:TRIO_SHOP,
        shopPads:TRIO_SHOP&&document.documentElement.dataset.shopAffordance==='true'?MATCH_PADS:null,
        compactSpending:document.documentElement.dataset.compactSpending==='true',
        onPointerAction:GLOBAL_POWERS?()=>canvas.focus({preventScroll:true}):undefined,
        context:seatContext,
        cast:power=>command({type:'special',power}),purchaseTower:kind=>command({type:'tower',kind}),
        repairCost:MATCH_VERSION>=S.BUILDING_REPAIR_VERSION?BUILDING_REPAIR_COST:null,
        repair:()=>command({type:'repair'}),
        onShop:MATCH_VERSION>=S.LONG_SHOP_VERSION?(index,pointer)=>{toggleShopPad(index);if(pointer)canvas.focus({preventScroll:true});}:undefined,
        notice:text=>say(text,'warn'),scale:()=>portraitOverviewScale(canvas.clientWidth,canvas.clientHeight),
      });
      if(document.documentElement.dataset.reinforcementFx==='true'){
        reinforcementFx=createReinforcementUi({dock:specialPowerUi.root,shop:$('shop'),pads:MATCH_PADS,unitName,deploymentUnit});
      }
    }else if(DIRECT_SPECIAL){
      installCompactSpecialHud($('bar'));
      specialPowerUi=createDirectSpecialBeacons({
        canvas,costs:SPECIAL_POWER_COSTS,projection:specialProjection,canvasPower:specialAt,
        context:seatContext,
        cast:power=>command({type:'special',power}),notice:text=>say(text,'warn'),
        scale:()=>portraitOverviewScale(canvas.clientWidth,canvas.clientHeight),
      });
    }else if(COMPACT_SPECIAL){
      specialPowerUi=createCompactSpecialPowerUi({
        bar:$('bar'),costs:SPECIAL_POWER_COSTS,
        context:seatContext,
        targets:power=>specialPowerTargets(state,seat,power,MATCH_DIM).length,
        cast:power=>command({type:'special',power}),notice:message=>say(message,'info'),
      });
      addEventListener('pagehide',()=>specialPowerUi.close());
      document.addEventListener('click',e=>{
        // Shop / tower purchases and commander movement legitimately change
        // resources while the prompt is pending. Settings do not.
        if(e.target.closest('#bar button:not(#tower-buy),#panel summary,#save')
          && !e.target.closest('.compact-special'))specialPowerUi.close();
      },true);
    }else if(ACTIVE_SPECIAL)specialPowerUi=createSpecialPowerUi({
      towerButton:b,costs:SPECIAL_POWER_COSTS,zone:power=>({...specialPowerZone(power,MATCH_DIM),coreDistance:MATCH_DIM.coreDistance,corePlatformRadius:MATCH_DIM.corePlatformRadius}),
      context:()=>{const own=state?.seats[seat];return {seat,mode,alive:!!own?.alive,gold:own?.gold??0};},
      targets:power=>state&&seat?specialPowerTargets(state,seat,power,MATCH_DIM).length:0,
      cast:power=>command({type:'special',power}),release:()=>releaseInput(false),
      scale:()=>portraitOverviewScale(canvas.clientWidth,canvas.clientHeight),
    });
  }
  buildActors(); coreStatus = createCoreStatus(CORE_MAX,!!CORE_SHIELD,NEW_FIELD?W.PYLON_FIELD_STATUS:null,NEW_FIELD?MATCH_DIM:ARENA);
  if (innerHeight < 560 || innerWidth < 1100) $('panel').open = false;
  const basePortrait = kind => ({geometries:looks.high[kind],materials:commercialMaterials(kind,'#2d73cb','#a9ccff','high')});
  let portraitRequest = 0;
  const modelFor = document.documentElement.dataset.dossierFinish==='r4' ? async kind => {
    const seq = ++portraitRequest, base = basePortrait(kind);
    const {polishedDossierModelAsync} = await import('./dossier-model-finish.js');
    return polishedDossierModelAsync(kind, base, {stale:()=>seq!==portraitRequest});
  } : basePortrait;
  dossier = createDossier(renderer, $('dossier'), $('panel'), () => display.quality, MATCH_VERSION>=10, DEFENSE_LAB, MATCH_VERSION>=VISIBILITY_VERSION, MATCH_PADS.map((p,i)=>TRIO_SHOP ? p : ART_SHOP?{...p,shortcut:()=>artShortcut(i)}:USE_MELEE_KEYS&&i>=12?{...p,shortcut:SHOP_HOTKEYS[i].toUpperCase()}:p),currency,MATCH_VERSION,ART_PASS,
    document.documentElement.dataset.sharedDossier==='true' ? {
      dense:NEW_FIELD,
      async modelFor(kind,{stale=()=>false}={}) {
        if(!NEW_FIELD)return modelFor(kind);
        const base={geometries:looks.high[kind],materials:commercialMaterials(kind,'#2d73cb','#a9ccff','high')};
        // Only the requested high-quality profile loads the denser builder.
        if(CLASSIC_GOLIATH && kind==='goliath')return stale()?null:base;
        const {ultraDossierModelAsync}=await import('./dossier-model-ultra.js');
        return stale()?null:ultraDossierModelAsync(kind,base,{stale});
      }
    } : null);
  shopWide?.addEventListener('change',()=>{shopButtons();buildPads();dossier?.refresh();if(state)hud();resize();});
  applyDisplay(false); applyQuality();
  applySurface();
  const watch = new ResizeObserver(resize); [canvas, $('panel'), $('bar'), ...(PERSONAL_NEAR_55?[$('msg')]:[]), ...(FIELD_CONTROLS&&specialPowerUi?.root?[specialPowerUi.root]:[])].forEach(o => watch.observe(o)); $('panel').addEventListener('toggle', resize);
  if (MATCH_VERSION >= PORTRAIT_OVERVIEW_VERSION) window.visualViewport?.addEventListener('resize',resize);
  shopUi(); setView(view, true); resize(); menu(); hud(); requestAnimationFrame(frame);
} catch (err) {
  console.error(err);
  if(orbitBackdrop){
    canvas.style.background='center / cover no-repeat url("./orbit-art/'+orbitBackdrop.info().wanted+'-'+surfaceTier()+'.webp")';
    $('cover').style.background='#05080b38';
    $('card').innerHTML='<h3>此瀏覽器無法啟動 3D</h3><p>仍可預覽這款背景；遊玩需支援 WebGL。</p><a href="https://github.com/xdxd-lab/battle_craft#readme">看四款背景</a>';
  }else $('card').innerHTML='<h3>無法啟動 3D</h3><p>此裝置或瀏覽器無法使用 WebGL，這一版沒有 2D 備援。</p>';
}
// 供自動核對：唯讀快照
window.__dev02 = { ...(WARBRINGER_GAIT?{warbringerGait:()=>({count:warbringerCount,static:warbringerStatic,limited:warbringerBudget.limited,atlas:!!portraitAtlas,buffers:L.SEATS.filter(({id})=>!!squads[id].warbringer[0].instanceColor).length})}:{}), ...(orbitBackdrop?{orbit:orbitBackdrop.info}:{}), ...(shopFog?{shopFog:shopFog.info}:{}), ...(dossier?.frameInfo ? {dossier:dossier.frameInfo} : {}), ...(SCENE_SPECIAL_DECK?{specialZones:()=>S.SEAT_IDS.map(id=>{const z=specialZoneFor(id,MATCH_DIM);return {id,positions:z.ringPositions,sign:z.sign};})}:{}), audio: () => ({...audio.info(),combat:combatAudio?.info()??null}), wings: wingTilts, cores: () => coreStatus.info(), coreReach: () => coreStatus.reach(), snapshot: () => state && JSON.parse(JSON.stringify(state)), record: () => record && JSON.parse(JSON.stringify(record)), log: () => JSON.parse(JSON.stringify(logRows)), digest: () => state && S.digest(state), mode: () => mode, surface: () => ({ active: SF.surface(), busy: surfaceBusy, bytes: SF.bytes, textures: renderer.info.memory.textures }), display: () => ({ ...display, barsDrawn: UNIT_BARS_ONLY ? visibleUnitBars : !!barBack?.visible && barBack.count, structureBarsDrawn:visibleStructureBars, markers:markerGroup.children.length, logShown: !($('engineering-panel').hidden || !$('panel').open || !display.log), logRows: $('log').children.length }), view: () => L.viewKey(view), framing: () => overview ? 'overview' : 'near', quality: () => ({ active: display.quality, pixelRatio: renderer.getPixelRatio(), canvas: [renderer.domElement.width, renderer.domElement.height], props: { ...HS.props }, sceneVisible: HS.group.visible }), info: () => ({ heights: Object.fromEntries(KIND_IDS.map(k => [k, [...new Set(S.SEAT_IDS.flatMap(id => { const mesh = squads[id][k][0]; return Array.from({ length: mesh.count }, (_, i) => Math.round(mesh.instanceMatrix.array[i * 16 + 13] * 100) / 100); }))]])), shadows: shadows.count, projectiles: { dragoon: orbs.count, mutalisk: glaives.count, hydralisk: darts.count, wraith: missiles.count, scout: bolts.count, ...(MATCH_VERSION>=10 ? {battlecruiser:cruiserPulse.count} : {}), ...(EXPANSION?{guardian:acid.count,valkyrie:halo.count,warbringer:scarab.count}:{}) }, drawn: Object.fromEntries(KIND_IDS.map(k => [k, S.SEAT_IDS.reduce((n, id) => n + squads[id][k][0].count, 0)])), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, bodyTriangles: { ...bodyTriangles } }),
  screen: (x, z, y = .1) => { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x + 1) / 2 * canvas.clientWidth, (1 - v.y) / 2 * canvas.clientHeight]; }, pad: i => S.padWorld(seat, i, MATCH_DIM), padModels: () => padModels.children.map(g => ({ seat: g.userData.seat, pad: g.userData.pad, kind: MATCH_PADS[g.userData.pad].kind, visible: g.visible, yaw: g.rotation.y })), padModel: i => { const m = padModels.children.find(o => o.userData.pad === i && o.userData.seat === seat); return m && [m.position.x, m.position.y + .8, m.position.z]; }, inside: () => { pose(); const b = [1e9, 1e9, -1e9, -1e9]; for (const p of L.framePoints(view, ARENA)) { const [x, y] = window.__dev02.screen(p[0], p[2], p[1]); b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b[0] >= safe.l - 1 && b[1] >= safe.t - 1 && b[2] <= safe.l + safe.w + 1 && b[3] <= safe.t + safe.h + 1; } };

if (PERSONAL_NEAR_55) window.__dev02.cameraElevation = () =>
  THREE.MathUtils.radToDeg(Math.asin(-camera.getWorldDirection(new THREE.Vector3()).y));
