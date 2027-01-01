// 版本 3 的部隊步進：索敵、移動、投射物、彈跳與回盾。傷害順序固定：先抵達的投射物（依編號），再即時攻擊（依射手編號）。
import * as L from '../dev05-layout/layout.mjs';
import { motionDisplacement, WORLD_PER_PX } from './motion.mjs';
import { EXTENDED_SOURCE_ATTACK_VERSION, usesSourceCadence } from './source-attack-cadence.mjs';
import { attackReady, noteAttackFired } from './combat-phases.mjs';
import { airPair, createAirCrowd, airDisperse, clampAir } from './air-spacing.mjs';
import { hasAirShortcut, approachAirCore } from './air-reroute.mjs';
import { createGroundOccupancy } from './ground-occupancy.mjs';
import { deliveryFor, placeFixedShot, advanceFixedShot, placeSeekingShot, advanceSeekingShot,
  firstBounceTarget, unitGap, shockwaveRing, SCOURGE_CONTACT, targetPoint, sourceAtTargetPoint, sourceAtBoxPoint, sourceShockwaveDivisor, corsairFlareRoll, corsairFlarePoint } from './weapon-delivery.mjs';
import { EXPANSION_VERSION, SHOP_TRIO_VERSION, SHOP_TRIO_KINDS, KINDS, CORE, PYLON_CORE, PYLON_CORE_FROM, kindFor, plateFor, BOUNCE_RADIUS, SHIELD_REGEN, framesAt, canTarget, applyDamage, weaponOf } from './roster.mjs';

import { DEFENSE_VERSION, TOWER_VARIANTS_VERSION, TOWER, towerWeaponBox, regenerateTowerShields, hitTower, fireTowers, towerForHit, seatTowers, fixedGroundBuildings } from './defense-tower.mjs';
import { HALO_OFFSETS, HALO_RELEASE_FRAMES, refillScarab, launchScarab, advanceScarab, advanceSourceScarab, advanceHalo, haloHits, ringDamageDivisor } from './expansion-weapons.mjs';
import { hpRegenPerFrame256 } from './source-regeneration.mjs';
import { SCARAB_PREDICTION_VERSION, scarabTargetMotion } from './scarab-prediction.mjs';
import { SCARAB_ROUTING_VERSION, scarabObstacles, scarabGoalByBox, stepRoutedScarab } from './scarab-routing.mjs';
import { SCARAB_EARLY_CONTACT_VERSION, stationaryScarabFuse } from './scarab-contact.mjs';
import { PIXEL_COHERENCE_VERSION } from './pixel-coherence.mjs';
import { SPEED_SCARAB_REFILL_FROM } from './speed-scarab-refill.mjs';
import { SHOP_TRIO_CALIBRATION_VERSION } from './new-shop-trio-stats.mjs';
import { SPECIAL_POWER_VERSION } from './special-powers.mjs';
import { SCOURGE_PURSUIT_VERSION, scourgePursuitPoint, scourgeTarget } from './scourge-pursuit.mjs';
import { SPEED_PYLON_EXTENTS } from './speed-combat-stats.mjs';
import { beginHaloCap } from './halo-cap.mjs';
import { HALO_FINDER_EDGE_VERSION, haloFinderAllows } from './halo-air-finder.mjs';
export { HALO_FINDER_EDGE_VERSION } from './halo-air-finder.mjs';
export { HALO_BULLET_CAP_VERSION } from './halo-cap.mjs';
export const HALO_PENDING_TARGET_VERSION = 76; // New matches only: no unlaunched rockets for a missing/dead original target.

// v6-70: only current formats add the live paid building to ordinary ground movement.
// Older replays keep pre-v71 passage; spawn checks already use the same geometry.
const PAID_TOWER_GROUND_SOLID_FROM = 71;
export const TOWER_ESCAPE_VERSION = 78;
const dist = (ax, az, bx, bz) => Math.sqrt((ax - bx) * (ax - bx) + (az - bz) * (az - bz));
import { UNIFIED_ATTACK_RANGE_FROM, ROAD_WEAPON_SCALE_FROM, effectiveWeaponRange, weaponBoxPx, weaponBoxFromExtents, weaponScaleFor, weaponGapPx, pointWeaponGapPx, rangeInPixels, scanWeaponTargets, scanSourceTargets, prepareSourceTargetRows, SOURCE_TARGET_PRIORITY_VERSION } from './combat-reach.mjs';
import * as reachCompat from './combat-reach.mjs';
export { DRAGOON_RANGE_TRIAL_FROM, DRAGOON_TRIAL_RANGE, effectiveWeaponRange } from './combat-reach.mjs';
const DRAGOON_EDGE_RANGE_FROM = 13;
export const HALO_INVINCIBLE_FILTER_VERSION = 76; // Ineligible for BOTH rounds of Halo splash.
export const DRAGOON_TRACK_RANGE_FROM = 14;
export const SCARAB_BUILDING_SPLASH_VERSION = 56;
// #82 first enumerates the source's interior unit-finder rectangle in the
// 60-pixel square, then checks the distance to its exterior combat box.
// This is only Scarab impact eligibility. Halo's F76 finder stays separate.
export const SCARAB_SPLASH_FINDER_VERSION = 77;
const scarabFinderAllows=(box,x,z)=>box.l<=x+60&&box.r-1>=x-60&&box.t<=z+60&&box.b-1>=z-60;

export const WARBRINGER_FIDELITY_VERSION = 68;
export const DEFEAT_RESIDUAL_VERSION = 70;
export const ARCHON_STRUCTURE_SPLASH_VERSION = 72;
const residual = (state,u) => state.version>=DEFEAT_RESIDUAL_VERSION && !state.seats[u.seat].alive;

// The source's neutral units keep the original sprite owner; enemy tests use
// that owner. Retain the web body's seat, team, HP, ammo and collision box.
// Ending an order is not the same as deleting an already released projectile.
function retireDefeatedOrders(u,goal) {
  u.foe=0;u.target=null;
  delete u.fight;delete u.dragoonTrack;
  delete u.scarabOrderUntil;delete u.scourgeWaypoint;delete u.scourgeOrder;
  if(goal&&dist(u.x,u.z,goal.x,goal.z)>1e-8)u.residualGoal=goal;
  else delete u.residualGoal;
  // Neutralization stops strategic orders, not the already accepted movement
  // endpoint or the normal braking physics of a moving body.
  if(u.motion){delete u.motion.sidestep;delete u.motion.localWait;}
  if(u.airDrift)u.airDrift={x:0,z:0};
}
const SCARAB_ORDER_FRAMES = 60;

// True only if the specific target of the last release was actually lost:
// a live unit leaving reach is NOT a dead target, and must remain chaseable.
function lastScarabTargetGone(last,alive,seats) {
  if (typeof last === 'number') return !(alive.get(last)?.hp > 0);
  if (typeof last !== 'string') return false;
  if (!last.startsWith('tower:')) return !seats[last]?.alive;
  const [,seat,id] = last.split(':');
  const t = towerForHit(seats[seat],Number(id));
  return !seats[seat]?.alive || !(t?.hp > 0 && t.id === Number(id));
}
const DRAGOON_TRACK_FRAMES = 6, DRAGOON_TRACK_MARGIN = .12; // keep stance, never permission to shoot
const inDragoonRange = (u, o, range, gap = unitGap(u,o)) => gap <= range + 1e-9;
export const armorOf = u => u.armor ?? KINDS[u.kind].armor;

// 範圍傷害：以主目標位置為圓心，依部隊編號順序結算；主目標已吃整發不重複
function splash(units, center, h, spec, killer, plateOf) {
  const { radii, parts, spareSeat, spareTeam } = spec.splash;
  for (const o of units) {
    if (o === center || o.hp <= 0 || (spareSeat && o.seat === h.seat) || (spareTeam && o.team === h.team) || !canTarget(spec, KINDS[o.kind].air)) continue;
    const d = dist(center.x, center.z, o.x, o.z), ring = radii.findIndex(r => d <= r);
    if (ring < 0) continue;
    const body = { hp: o.hp, sh: o.sh, armor: armorOf(o) };
    applyDamage(body, spec.damage * parts[ring], spec.attack, 1, plateOf(o)); o.hp = body.hp; o.sh = body.sh;
    if (o.hp <= 0 && o.team !== h.team) killer.set(o.id, h.seat); // 誤傷隊友致死：計入該席損失，不算施放者擊殺
  }
}

export function stepRoster(state, emit, dim, { RULES: R, waypoint, clampWalk }) {
  const units = state.units, alive = new Map(units.map(u => [u.id, u])), frame = framesAt(state.tick), frames = frame - framesAt(state.tick - 1), experimental = state.version >= 9, faithful = state.version >= 10;
  const ownershipChanges = state.version >= SPECIAL_POWER_VERSION;
  const variantTowers=state.version>=TOWER_VARIANTS_VERSION;
  const plateOf = state.version >= 7 ? u => plateFor(u.kind,state.version) : () => 0; // 基礎護甲自版本 7 起生效
  const pylonCore = state.version >= PYLON_CORE_FROM;
  advanceRecovery(state, frame, frames, variantTowers, pylonCore);
  // Unit positions do not move between intent, wind-up and release. Build one
  // box per live entity rather than quantizing / allocating per target pair.
  const unified = state.version >= UNIFIED_ATTACK_RANGE_FROM;
  const scaled = state.version>=ROAD_WEAPON_SCALE_FROM, reachVersion = state.version;
  const boxes = unified ? new Map(units.map(u=>[u.id,weaponBoxPx(u.kind,u.x,u.z,reachVersion)])) : null;
  // Area-hit radii and the towers' own defensive weapons are separate balance rules.
  const impactBoxes = scaled ? new Map(units.map(u=>[u.id,weaponBoxPx(u.kind,u.x,u.z)])) : boxes;
  const coherent=state.version>=PIXEL_COHERENCE_VERSION, playPx=coherent?weaponScaleFor(state.version):WORLD_PER_PX;
  const fixed=!!dim.speedFixedDefense, physicalCoreRadius= fixed ? 16.5*weaponScaleFor(reachVersion) : R.coreRadius;
  const newStructures = fixed ? Object.fromEntries(Object.values(state.seats).map(s=>{
    if(!s.alive)return [s.id,null];
    const [x,z]=L.corePos(s.id,dim);
    return [s.id,{
      core:weaponBoxFromExtents(SPEED_PYLON_EXTENTS,x,z,reachVersion),
      towers:seatTowers(s).filter(t=>t?.hp>0).map(t=>({t,box:towerWeaponBox(t,reachVersion)})),
    }];
  })) : null;
  const towerBoxes=variantTowers&&!fixed?Object.fromEntries(Object.values(state.seats)
    .filter(s=>s.alive&&s.tower?.hp>0).map(s=>[s.id,towerWeaponBox(s.tower,reachVersion)])):null;
  const airCrowd = dim.speedAirCrowd ? createAirCrowd(units.filter(u=>KINDS[u.kind].air)) : null;
  // Do not build candidate rows when everyone retains their lock; build once
  // on the first full modern scan, then discard them before the next step.
  let sourceRows;
  let byTeam;
  const stepRows=state.version!==79 ? ()=>sourceRows??=prepareSourceTargetRows(units,boxes) : team=>{
    if(team===undefined || !reachCompat.prepareSourceTargetBlocks)return sourceRows??=prepareSourceTargetRows(units,boxes);
    const cached=byTeam?.get(team);
    if(cached)return cached;
    const rows=(sourceRows??=prepareSourceTargetRows(units,boxes)).filter(r=>r.unit.team!==team);
    const result=reachCompat.prepareSourceTargetBlocks(rows);
    (byTeam??=new Map()).set(team,result);
    return result;
  };
  const aggroPx = unified ? rangeInPixels(R.aggro,reachVersion) : 0;
  // Count actual live projectiles, not OpenBW's known stale hero outside_count.
  // Most shooters have stock. Only construct the outbound index when a dry
  // Warbringer has a live launch order that could otherwise end immediately.
  let scarabsAtStart;
  const hasOutbound = from => (scarabsAtStart ??= new Set(
    state.shots.filter(q => q.specialFlight === 'scarab').map(q => q.from)
  )).has(from);
  // 第一階段：全部依同一份位置決定目標與移動
  const plan = units.map(u => {
    if(residual(state,u)){
      // Source AttackMove can finish its move_target after neutralization.
      // This is only the endpoint actually planned on the loss step, never a
      // new enemy position, waypoint(), or a route to a different opponent.
      const g=u.residualGoal;
      return {mx:g?g.x-u.x:0,mz:g?g.z-u.z:0,sx:0,sz:0,hit:null,core:null,residual:true};
    }
    const spec = kindFor(u.kind,state.version);
    const edgeRange = state.version >= DRAGOON_EDGE_RANGE_FROM && u.kind === 'dragoon';
    const groundRange = edgeRange || scaled ? effectiveWeaponRange(state.version, u.kind) : spec.range;
    const locked = experimental && typeof u.fight?.target === 'number' ? alive.get(u.fight.target) : null;
    let foe = null, best = Infinity, reachable = null, reachableGap = Infinity, reachableCenter = Infinity, inReachByBox = false;
    if (unified) {
      ({foe, inReach:inReachByBox} = state.version>=SCOURGE_PURSUIT_VERSION && u.kind==='scourge'
        ? scourgeTarget(u,units,alive,boxes,frame,frames,playPx,state.version)
        : state.version>=SOURCE_TARGET_PRIORITY_VERSION
          ? scanSourceTargets(u,units,boxes,locked,alive.get(u.foe),stepRows)
          : scanWeaponTargets(u,units,boxes,aggroPx,locked,reachVersion));
    } else { // Exact pre-v17 lock and selection rules for historical replays.
      for (const o of units) {
        if (o.team === u.team || !canTarget(spec,KINDS[o.kind].air)) continue;
        const d = dist(u.x,u.z,o.x,o.z);
        if (d < best || (d === best && o.id < foe.id)) { best = d; foe = o; }
        if (!edgeRange || d > R.aggro || o.hp <= 0) continue;
        // Movement reserves a separate, larger footprint. Only DAT weapon boxes
        // decide whether to halt and aim, so a crowd cannot force aimless chasing.
        const gap = unitGap(u,o);
        if (inDragoonRange(u,o,groundRange,gap) && (gap < reachableGap || (gap === reachableGap &&
          (d < reachableCenter || (d === reachableCenter && o.id < reachable.id))))) {
          reachable = o; reachableGap = gap; reachableCenter = d;
        }
      }
      if (best > R.aggro) foe = null;
      if (edgeRange && reachable) { foe = reachable; best = reachableCenter; }
      if (locked && locked.team !== u.team && canTarget(spec, KINDS[locked.kind].air)) {
        const d = dist(u.x, u.z, locked.x, locked.z);
        // A still-reachable wind-up is not cancelled just because a different
        // enemy passes in front. Outside true weapon range it cannot release.
        if (edgeRange ? locked.hp > 0 && d <= R.aggro && inDragoonRange(u,locked,groundRange) : d <= weaponOf(u.kind,KINDS[locked.kind].air,state.version).range) {
          foe = locked; best = d;
        }
      }
    }
    const stableDragoon = edgeRange && state.version >= DRAGOON_TRACK_RANGE_FROM;
    const p = { mx: 0, mz: 0, sx: 0, sz: 0, hit: null, core: null };
    u.foe = foe ? foe.id : 0;
    const contact=faithful && spec.suicide;
    const inReach=unified ? inReachByBox : foe && (!stableDragoon || foe.hp>0) && (contact ? unitGap(u,foe)<=SCOURGE_CONTACT : edgeRange ? inDragoonRange(u,foe,groundRange) : best<=weaponOf(u.kind,KINDS[foe.kind].air,state.version).range);
    if (inReach) {
      p.hit=foe;
      if(experimental && !contact)p.hitRange=scaled
        ? effectiveWeaponRange(reachVersion,u.kind,KINDS[foe.kind].air)
        : edgeRange ? groundRange : weaponOf(u.kind,KINDS[foe.kind].air,state.version).range;
      if(unified && p.hitRange!==undefined){p.weaponBoxRange=boxes.get(foe.id);p.reachVersion=reachVersion;}
      if(stableDragoon && frames) {
        const track = u.dragoonTrack ??= { target:foe.id, seen:frame };
        track.target=foe.id; track.seen=frame;
      }
    } else if(stableDragoon && u.dragoonTrack && frame-u.dragoonTrack.seen<=DRAGOON_TRACK_FRAMES) {
      const tracked=alive.get(u.dragoonTrack.target);
      // Wait through a small, brief range excursion rather than requesting a
      // fresh sidestep through the firing line. Keep the original hitbox range
      // for every release and take a genuinely reachable alternative first.
      if(tracked?.hp>0 && tracked.team!==u.team && (unified ? weaponGapPx(boxes.get(u.id),boxes.get(tracked.id))<=rangeInPixels(groundRange+DRAGOON_TRACK_MARGIN,reachVersion) : unitGap(u,tracked)<=groundRange+DRAGOON_TRACK_MARGIN)) {
        p.dragoonHold=tracked.id;
        p.attackAngle=Math.atan2(tracked.z-u.z,tracked.x-u.x);
        u.foe=tracked.id;
      }
    }
    if (!p.hit && p.dragoonHold===undefined && foe) { p.mx = foe.x - u.x; p.mz = foe.z - u.z; }
    else if (!p.hit && p.dragoonHold===undefined && u.target && fixed) {
      const structure=newStructures[u.target], airShortcut=hasAirShortcut(state,u);
      const [cx,cz]=L.corePos(u.target,dim);
      const here=boxes.get(u.id), limit=rangeInPixels(groundRange,reachVersion);
      let aimBox=null;
      if(structure && canTarget(spec,false)){
        let selected=null, nearest=Infinity;
        for(const entry of structure.towers){
          const gap=weaponGapPx(here,entry.box);
          if(gap>limit)continue;
          if(u.fight?.target==='tower:'+u.target+':'+entry.t.id){selected=entry;break;}
          if(gap<nearest){selected=entry;nearest=gap;}
        }
        if(selected){
          p.core=u.target;p.tower=true;p.towerId=selected.t.id;aimBox=selected.box;
        }else if(weaponGapPx(here,structure.core)<=limit){
          p.core=u.target;aimBox=structure.core;
        }
      }
      if(spec.air && aimBox){
        p.airStructureRange={allows:(x,z)=>weaponGapPx(weaponBoxPx(u.kind,x,z,reachVersion),aimBox)<=limit};
      }
      if(!aimBox){
        if(spec.air && !canTarget(spec,false) && dist(u.x,u.z,cx,cz)<=dim.platformWalkRadius){/* air-only units wait at the platform edge */}
        else{
          const [wx,wz]=airShortcut?[cx,cz]:waypoint(u,dim);
          p.mx=wx-u.x;p.mz=wz-u.z;
        }
      }
    }
    else if (!p.hit && p.dragoonHold===undefined && u.target) {
      const [cx, cz] = L.corePos(u.target, dim);
      const tower=state.version>=DEFENSE_VERSION?state.seats[u.target]?.tower:null;
      const airShortcut=hasAirShortcut(state,u);
      // Mobile enemies still take priority. In its firing envelope the turret is a
      // separate target, not a pool of extra core health or a global damage shield.
      const towerRangePx=variantTowers&&tower?.hp>0?rangeInPixels(groundRange,reachVersion):0;
      if(tower?.hp>0&&canTarget(spec,false)&&(variantTowers
        ? towerBoxes[u.target]&&weaponGapPx(boxes.get(u.id),towerBoxes[u.target])<=towerRangePx
        : dist(u.x,u.z,tower.x,tower.z)<=groundRange+TOWER.hitRadius)){
        p.core=u.target;p.tower=true;
        if(variantTowers)p.towerId=tower.id;
        // Dispersion must not take a firing aircraft out of the same real
        // rectangle-based range used to acquire the tower.
        if(airShortcut){
          const box=towerBoxes[u.target];
          p.airStructureRange={allows:(x,z)=>weaponGapPx(weaponBoxPx(u.kind,x,z,reachVersion),box)<=towerRangePx};
        }
      }
      // A mobile engagement above this fallback pauses the route.
      else if(airShortcut)approachAirCore(p,u,cx,cz,dim.platformWalkRadius,R.coreRadius,groundRange);
      else if (dist(u.x, u.z, cx, cz) <= R.coreRadius + groundRange) { if (canTarget(spec, false)) p.core = u.target; } // 只打空中者（自殺蟲）到核心旁待命
      else { const [wx, wz] = waypoint(u, dim); p.mx = wx - u.x; p.mz = wz - u.z; }
    }
    if (state.version>=WARBRINGER_FIDELITY_VERSION && u.kind==='warbringer' && u.scarabOrderUntil !== undefined) {
      // A launch starts an order timer, not a blanket movement freeze. The
      // native empty-inside-and-outside order_done path precedes the timer.
      if (frame >= u.scarabOrderUntil || (!u.scarabs && !hasOutbound(u.id))) {
        delete u.scarabOrderUntil;
      } else if (!foe && !p.core && lastScarabTargetGone(u.fight?.lastTarget,alive,state.seats)) {
        // No substitute in this controlled case. Don't consume the queued
        // route merely because the fired-at unit/building disappeared.
        p.mx=0; p.mz=0;
      }
    }
    if (state.version>=SCOURGE_PURSUIT_VERSION && u.kind==='scourge') {
      const follow=scourgePursuitPoint(u,foe,frame,frames,playPx,dim.coreDistance+dim.platformWalkRadius,state.version);
      if (follow) { p.mx=follow.x-u.x; p.mz=follow.z-u.z; }
    }
    if (airCrowd && spec.air) [p.sx,p.sz] = airCrowd(u);
    else if (!airCrowd || !experimental) for (const o of units) { // 歷史版保留舊隊形分離
      if (o === u || KINDS[o.kind].air !== spec.air) continue;
      if (experimental) { if (spec.air) { const [x,z] = airPair(u,o); p.sx += x; p.sz += z; } continue; }
      const d = dist(u.x, u.z, o.x, o.z);
      if (d >= R.spacing) continue;
      if (d < 1e-6) { const q = u.id < o.id ? 1 : -1, [ox, oz] = L.ccw(L.seatById(u.seat).dir); p.sx += ox * q; p.sz += oz * q; }
      else { const k = (R.spacing - d) / R.spacing / d; p.sx += (u.x - o.x) * k; p.sz += (u.z - o.z) * k; }
    }
    return p;
  });
  // 第二階段：飛行中的投射物前進
  const arrived = [], flying = [];
  const haloCap=beginHaloCap(state,frame);
  function permitHalo(rocket,launcher){
    if(!haloCap)return true;
    if(!haloCap.acceptHalo())return false;
    // A rejected allocation does not advance the per-ship scatter index.
    rocket.offset=launcher.haloIndex??0;
    launcher.haloIndex=(rocket.offset+1)%HALO_OFFSETS.length;
    const [ox,oz]=HALO_OFFSETS[rocket.offset], px=rocket.pixelScale??WORLD_PER_PX;
    rocket.tx=rocket.anchorX+ox*px;rocket.tz=rocket.anchorZ+oz*px;
    delete rocket.anchorX;delete rocket.anchorZ;
    if(!launcher.haloVolleySound){
      launcher.haloVolleySound=true;emit('launch',rocket.seat,{from:rocket.from,shot:rocket.id,kind:rocket.kind},true);
    }
    return true;
  }
  const routed=state.version>=SCARAB_ROUTING_VERSION;
  const scarabTerrain=routed&&state.shots.some(s=>s.specialFlight==='scarab')?
    scarabObstacles(Object.entries(newStructures??{}).flatMap(([id,q])=>q?
      [{id,box:q.core},...q.towers.map(({t,box})=>({id:id+':'+t.id,box}))]:[]),state.version):null;
  const predictScarabs=frames && state.version>=SCARAB_PREDICTION_VERSION && scarabTerrain;
  const pursuitInputs=predictScarabs ? new Map() : null;
  const unitPlans=predictScarabs ? new Map(units.map((u,i)=>[u.id,plan[i]])) : null;
  for (const s of state.shots) {
    if (s.specialFlight==='halo') {
      if(frames&&frame>=s.releaseFrame&&!s.visible){
        const launcher=alive.get(s.from);
        if(!launcher || launcher.hp<=0 || launcher.seat!==s.seat)continue;
        if(state.version>=HALO_PENDING_TARGET_VERSION){
          const original=alive.get(s.target);
          if(!original||original.hp<=0)continue;
        }
        if(haloCap&&!permitHalo(s,launcher))continue;
        const a=launcher.motion?.heading??Math.atan2(s.tz-launcher.z,s.tx-launcher.x);
        const px=s.pixelScale??WORLD_PER_PX;
        s.x=launcher.x+Math.cos(a)*20*px;s.z=launcher.z+Math.sin(a)*20*px;
        s.heading=a+s.side*Math.PI/2;
      }
      const t=alive.get(s.target);
      (frames&&advanceHalo(s,t?.hp>0?t:null,frame)?arrived:flying).push(s);
      continue;
    }
    if (s.specialFlight==='scarab') {
      if(!frames){flying.push(s);continue;}
      const t=alive.get(s.target), tower=s.tower?towerForHit(state.seats[s.core],s.towerId):null;
      const destination=s.core
        ? s.tower ? tower?.hp>0&&tower.id===s.towerId?{...tower,radius:TOWER.hitRadius}:null
          : state.seats[s.core]?.alive?{x:s.tx,z:s.tz,radius:physicalCoreRadius}:null
        : t?.hp>0&&t.team!==s.team?t:null;
      const scarabBox=fixed&&destination&&s.core
        ? tower ? towerWeaponBox(tower,coherent?state.version:undefined) : weaponBoxFromExtents(SPEED_PYLON_EXTENTS,s.tx,s.tz,coherent?state.version:undefined)
        : t&&(coherent?boxes:impactBoxes)?.get(t.id);
      const clip=(x,z)=>clampWalk(x,z,dim);
      if(pursuitInputs && !s.core && destination && !pursuitInputs.has(t.id))
        pursuitInputs.set(t.id,scarabTargetMotion(t,unitPlans.get(t.id),state.version));
      const wasArmed=s.detonate!==undefined;
      const end=routed?stepRoutedScarab(s,destination,scarabBox,frame,clip,state.version,scarabTerrain,
        s.tower?s.core+':'+s.towerId:s.core,pursuitInputs?.get(s.target))
        :coherent?advanceSourceScarab(s,destination,scarabBox,frame,clip,state.version)
        :advanceScarab(s,destination,scarabBox,frame,clip);
      if(end==='fly'){
        if(s.contactFrom!==undefined && frame<s.moveFrom){
          const due=stationaryScarabFuse(s,destination,scarabBox,frame,clip,state.version,scarabTerrain,
            s.tower?s.core+':'+s.towerId:s.core,pursuitInputs?.get(s.target));
          if(due!==undefined)s.detonate=due;
        }
        if(haloCap&&!wasArmed&&s.detonate!==undefined)haloCap.add(s);
        flying.push(s);
      }
      else if(end==='explode')arrived.push(s);
      else emit('fizzle',s.seat,{shot:s.id,kind:s.kind,x:s.x,z:s.z,target:s.target},true);
      continue;
    }
    if (s.effect) {
      if(s.effect==='blade-followup' && (!alive.get(s.from) || alive.get(s.from).seat!==s.seat))continue;
      (frame>=s.due ? arrived : flying).push(s); continue;
    }
    if (s.seekingFlight) {
      const t=!s.core&&alive.get(s.target);
      if(t){s.tx=t.x;s.tz=t.z;}
      (advanceSeekingShot(s,deliveryFor(state.version,s.kind,!!s.w),frames)?arrived:flying).push(s);
      continue;
    }
    if (s.fixedFlight) {
      (advanceFixedShot(s,deliveryFor(state.version,s.kind,s.airTarget),frames) ? arrived : flying).push(s);
      continue;
    }
    const foe = s.core ? null : alive.get(s.target);
    if (foe) { s.tx = foe.x; s.tz = foe.z; }
    const speed = weaponOf(s.kind, !!s.w,state.version).projectile, d = dist(s.x, s.z, s.tx, s.tz), left = d - (s.tower ? TOWER.hitRadius : s.core ? physicalCoreRadius : 0);
    if (left <= speed) {
      if (d > 0 && left > 0) { s.x += (s.tx - s.x) / d * left; s.z += (s.tz - s.z) / d * left; }
      arrived.push(s);
    } else { s.x += (s.tx - s.x) / d * speed; s.z += (s.tz - s.z) / d * speed; flying.push(s); }
  }
  state.shots = flying;
  // 第三階段：開火
  const instant = [];
  const activeScarabs = state.version>=EXPANSION_VERSION ? new Set(flying.filter(q=>q.specialFlight==='scarab').map(q=>q.from)) : null;
  units.forEach((u, i) => {
    const p = plan[i];
    if(p.residual)return;
    if (!p.hit && !p.core) { if (experimental) attackReady(u,p,frame,frames,usesSourceCadence(u.kind,state.version)?state.version:9,state.seed); return; }
    const vsAir = !p.core && !!kindFor(u.kind,state.version).vsAir && KINDS[p.hit.kind].air, spec = weaponOf(u.kind, vsAir,state.version);
    const tower=p.tower?towerForHit(state.seats[p.core],p.towerId):null;
    const [x, z] = tower ? [tower.x,tower.z] : p.core ? L.corePos(p.core, dim) : [p.hit.x, p.hit.z];
    const radius=p.tower?TOWER.hitRadius:p.core?physicalCoreRadius:0;
    const mark=p.tower?{tower:true,...(variantTowers?{towerId:p.towerId}:{})}:{};
    const delivery = deliveryFor(state.version,u.kind,!p.core && KINDS[p.hit.kind].air);
    if (u.kind==='warbringer' && (!u.scarabs||activeScarabs?.has(u.id))) {
      p.attackAngle=Math.atan2(z-u.z,x-u.x);
      return; // stay in position when dry; locomotion still turns toward the target
    }
    if (experimental) {
      p.attackAngle = Math.atan2(z-u.z,x-u.x);
      p.interval = spec.cooldown;
      if(routed&&u.kind==='warbringer')p.attackArc=Math.PI/128 + 1e-9;
      else if(faithful) p.attackArc=u.kind==='valkyrie'?Math.PI/4:delivery?.angle;
      if (!attackReady(u,p,frame,frames,state.version,state.seed)) return;
      noteAttackFired(u,p,frame);
    } else if (u.cd) return;
    if(!usesSourceCadence(u.kind,state.version))u.cd = spec.cooldown;
    const shotsBefore=state.shots.length, arrivedBefore=arrived.length, instantBefore=instant.length;
    if (u.kind==='zealot') {
      // iscript 163: two attackmelee opcodes two source frames apart.
      const hit={kind:u.kind,from:u.id,seat:u.seat,team:u.team,target:p.core?0:p.hit.id,core:p.core,...mark,hop:0,hits:1};
      instant.push(hit);
      state.shots.push({...hit,id:++state.shotSerial,effect:'blade-followup',due:frame+2,x,z});
      emit('shot',u.seat,{from:u.id,x,z,...(p.core?{core:p.core,...mark}:{to:p.hit.id}),atTarget:true},true);
    } else if (u.kind==='firebat') {
      // iscript 69 places three shifted, stationary splash bursts along its heading.
      const angle=u.motion?.heading??Math.atan2(z-u.z,x-u.x);
      [24,52,80].forEach((offset,i)=>{
        const ahead=offset*weaponScaleFor(state.version);
        state.shots.push({id:++state.shotSerial,kind:u.kind,from:u.id,seat:u.seat,team:u.team,
          target:p.core?0:p.hit.id,core:null,hop:0,effect:'flame',due:frame+5+i,
          x:u.x+Math.cos(angle)*ahead,z:u.z+Math.sin(angle)*ahead});
      });
    } else if(u.kind==='valkyrie'){
      const next=u.haloIndex??0;
      if(haloCap){u.haloIndex=next;u.haloVolleySound=false;}
      const extendedAttack=state.version>=EXTENDED_SOURCE_ATTACK_VERSION, px=extendedAttack?weaponScaleFor(state.version):WORLD_PER_PX;
      for(let k=0;k<HALO_RELEASE_FRAMES.length;k++){
        const offset=(next+k)%HALO_OFFSETS.length, [dx,dz]=HALO_OFFSETS[offset];
        const releaseFrame=frame+HALO_RELEASE_FRAMES[k], id=++state.shotSerial;
        const side=(k%2?-1:1)*(extendedAttack&&((u.attackRng>>>17)&1)?-1:1), bearing=u.motion?.heading??p.attackAngle;
        const rocket={id,kind:u.kind,seat:u.seat,team:u.team,from:u.id,target:p.hit.id,core:null,hop:0,specialFlight:'halo',offset,
          visible:releaseFrame===frame,releaseFrame,expires:releaseFrame+255,side,heading:bearing+side*Math.PI/2,...(extendedAttack?{pixelScale:px}:{}),speed:0,
          x:u.x+Math.cos(bearing)*20*px,z:u.z+Math.sin(bearing)*20*px,tx:x+dx*px,tz:z+dz*px,airTarget:true};
        if(haloCap){
          // Reserve the legacy shot IDs/pair schedule; only a successful
          // source-frame release acquires a bullet slot, offset and sound.
          rocket.anchorX=x;rocket.anchorZ=z;
          if(releaseFrame===frame&&!permitHalo(rocket,u))continue;
        }
        if(extendedAttack&&frames&&releaseFrame===frame&&advanceHalo(rocket,p.hit,frame))arrived.push(rocket);
        else state.shots.push(rocket);
        if(!haloCap&&k===0)emit('launch',u.seat,{from:u.id,shot:id,kind:u.kind},true);
      }
      if(!haloCap)u.haloIndex=(next+HALO_RELEASE_FRAMES.length)%HALO_OFFSETS.length;
    } else if(u.kind==='warbringer'){
      if(state.version>=WARBRINGER_FIDELITY_VERSION) u.scarabOrderUntil=frame+SCARAB_ORDER_FRAMES;
      if(state.version>=SPEED_SCARAB_REFILL_FROM) u.scarabs--;
      else launchScarab(u,frame);
      const id=++state.shotSerial;
      const lead=Math.min(25*playPx,Math.max(0,Math.hypot(x-u.x,z-u.z)-radius-10*playPx));
      const [sx,sz]=clampWalk(u.x+Math.cos(p.attackAngle)*lead,u.z+Math.sin(p.attackAngle)*lead,dim);
      const initialBox=routed?(tower?towerWeaponBox(tower,state.version):p.core
        ? weaponBoxFromExtents(SPEED_PYLON_EXTENTS,x,z,state.version):boxes.get(p.hit.id)):null;
      state.shots.push({id,kind:u.kind,seat:u.seat,team:u.team,from:u.id,target:p.core?0:p.hit.id,core:p.core,...mark,hop:0,
        specialFlight:'scarab',...(routed?{scarabGoal:scarabGoalByBox([sx,sz],initialBox,playPx),scarabHeading:Math.PI/2-p.attackAngle}:{}),expires:frame+90,...(coherent?{moveFrom:frame+4}:{}),...(state.version>=SCARAB_EARLY_CONTACT_VERSION?{contactFrom:frame+2}:{}),x:sx,z:sz,tx:x,tz:z});
      emit('launch',u.seat,{from:u.id,shot:id,kind:u.kind},true);
    } else if (delivery?.mode === 'latched') {
      const shot = {id:++state.shotSerial,kind:u.kind,seat:u.seat,team:u.team,from:u.id,target:p.core?0:p.hit.id,core:p.core,...mark,hop:0,prev:null,...(vsAir?{w:1}:{})};
      placeFixedShot(shot,delivery,u.x,u.z,x,z,radius,!p.core&&KINDS[p.hit.kind].air);
      emit('launch',u.seat,{from:u.id,shot:shot.id,kind:u.kind},true);
      // The launch frame already takes the first movement step in the source traces.
      if (advanceFixedShot(shot,delivery,frames)) arrived.push(shot);
      else state.shots.push(shot);
    } else if(delivery?.mode==='home'||delivery?.mode==='bounce'){
      const sideOptions=(u.kind==='scout'||(state.version>=SHOP_TRIO_VERSION&&u.kind==='goliath'))&&vsAir ? [-1,1] : [0], pair=state.shotSerial+1;
      for(const side of sideOptions){
        const shot={id:++state.shotSerial,kind:u.kind,seat:u.seat,team:u.team,from:u.id,target:p.core?0:p.hit.id,core:p.core,...mark,hop:0,prev:null,...(vsAir?{w:1}:{}),...(side?{salvo:pair,side,hits:1}:{})};
        if (ownershipChanges && delivery.mode === 'bounce') shot.launchTick = state.tick;
        placeSeekingShot(shot,delivery,u,x,z,radius,side);
        emit('launch',u.seat,{from:u.id,shot:shot.id,kind:u.kind,...(side?{salvo:pair,secondary:side===1}:{})},true);
        if(advanceSeekingShot(shot,delivery,frames)) arrived.push(shot);
        else state.shots.push(shot);
      }
    } else if(delivery?.mode==='corsair-flare'){
      // Neutron Flare appears inside the targeted air unit and deals damage
      // on release, with no travelling projectile or extra impact tick.
      const [ix,iz]=state.version>=SHOP_TRIO_CALIBRATION_VERSION
        ? corsairFlarePoint(u,p.hit,state.version,state.seed,state.shotSerial+1)
        : sourceAtTargetPoint(u,p.hit,state.version);
      const shot={id:++state.shotSerial,kind:u.kind,seat:u.seat,team:u.team,from:u.id,target:p.hit.id,core:null,hop:0,effect:'corsair-flare',x:ix,z:iz};
      emit('launch',u.seat,{from:u.id,shot:shot.id,kind:u.kind,effect:shot.effect,x:ix,z:iz,target:shot.target},true);
      instant.push(shot);
    } else if(delivery?.mode==='effect'||delivery?.mode==='suicide'){
      const useSourceArea=u.kind==='archon'&&state.version>=ARCHON_STRUCTURE_SPLASH_VERSION;
      const bounds=useSourceArea?(p.core?(tower?towerWeaponBox(tower,state.version):newStructures[p.core].core):boxes.get(p.hit.id)):null;
      const [ix,iz]=useSourceArea?sourceAtBoxPoint(u,bounds,playPx):delivery.mode==='suicide' ? [u.x,u.z] : p.core?[x,z]:targetPoint(u,p.hit,state.version);
      const shot={id:++state.shotSerial,kind:u.kind,seat:u.seat,team:u.team,from:u.id,target:p.core?0:p.hit.id,core:p.core,...mark,hop:0,effect:delivery.mode,x:ix,z:iz,due:frame+delivery.delay};
      if (ownershipChanges && delivery.mode === 'effect') shot.launchTick = state.tick;
      state.shots.push(shot);
      if(delivery.mode==='suicide'){u.hp=0;u.boom=1;}
      emit('launch',u.seat,{from:u.id,shot:shot.id,kind:u.kind,effect:shot.effect,x:ix,z:iz,target:shot.target},true);
    } else if (spec.projectile && delivery?.mode !== 'atTarget') {
      const split = experimental && u.kind === 'scout' && vsAir;
      const pair = state.shotSerial + 1, heading = Math.atan2(z-u.z,x-u.x);
      // Measured releases occur together with two offset bodies. Each flies and
      // reaches a moving target independently; no made-up fixed second-hit delay.
      for (const side of split ? [-1,1] : [0]) {
        const fore = split ? 8*WORLD_PER_PX : 0, lateral = side*9*WORLD_PER_PX;
        const [sx,sz] = split ? [u.x+Math.cos(heading)*fore-Math.sin(heading)*lateral, u.z+Math.sin(heading)*fore+Math.cos(heading)*lateral] : [u.x,u.z];
        const shot = { id: ++state.shotSerial, kind: u.kind, seat: u.seat, team: u.team, from: u.id, x: sx, z: sz, tx: x, tz: z, target: p.core ? 0 : p.hit.id, core: p.core, ...mark, hop: 0, prev: null, ...(vsAir ? { w:1 } : {}), ...(split ? { salvo:pair, side, hits:1 } : {}) };
        state.shots.push(shot);
        emit('launch',u.seat,{from:u.id,shot:shot.id,kind:u.kind,...(split ? {salvo:pair,secondary:side===1} : {})},true);
      }
    } else {
      instant.push({ from: u.id, kind: u.kind, seat: u.seat, team: u.team, target: p.core ? 0 : p.hit.id, core: p.core, ...mark, hop: 0 });
      if (spec.suicide) { u.hp = 0; u.boom = 1; } // 自殺蟲：出手即自爆，同步其他對它的攻擊落空；計入己席損失、不算對方擊殺
      const shopTrio=state.version>=SHOP_TRIO_VERSION&&SHOP_TRIO_KINDS.includes(u.kind);
      const [ix,iz]=delivery?.mode==='atTarget'&&!p.core
        ? u.kind==='goliath'&&shopTrio?sourceAtTargetPoint(u,p.hit,state.version):targetPoint(u,p.hit)
        : [x,z];
      emit('shot', u.seat, { from: u.id, x:ix, z:iz, ...(p.core ? { core: p.core, ...mark } : { to: p.hit.id }), ...(delivery?.mode === 'atTarget' ? {atTarget:true} : {}), ...(shopTrio?{kind:u.kind}:{}) }, true);
    }
    if(haloCap&&u.kind!=='valkyrie'){
      for(let n=shotsBefore;n<state.shots.length;n++)haloCap.add(state.shots[n]);
      for(let n=arrivedBefore;n<arrived.length;n++)haloCap.add(arrived[n]);
      for(let n=instantBefore;n<instant.length;n++)haloCap.add(instant[n]);
    }
  });
  // 第四階段：依固定順序結算傷害
  const coreDamage = {}, killer = new Map();
  // Area hits can kill a different allied seat without awarding a kill.
  // Direct multi-hit weapons below have their own credit and shield rules.
  function damageUnit(t, h, spec, divisor) {
    const body = { hp: t.hp, sh: t.sh, armor: armorOf(t) };
    const damage = applyDamage(body, spec.damage, spec.attack, divisor, plateOf(t));
    t.hp = body.hp;
    t.sh = body.sh;
    if (t.hp <= 0 && t.team !== h.team) killer.set(t.id, h.seat);
    return damage;
  }
  function damageCore(id, spec, divisor) {
    const core=state.seats[id];
    if(!core.alive)return null;
    const body={hp:0,sh:pylonCore?core.sh:0,armor:CORE.armor};
    const dealt=applyDamage(body,spec.damage,spec.attack,divisor,pylonCore?PYLON_CORE.plate:0);
    if(pylonCore)core.sh=body.sh;
    coreDamage[id]=(coreDamage[id]||0)+dealt.body; // Apply all hull damage together.
    return dealt;
  }
  for (const h of [...arrived, ...instant.sort((a, b) => a.from - b.from)]) {
    const spec = weaponOf(h.kind, !!h.w,state.version), divisor = 3 ** h.hop;
    const sourceShock=h.kind==='archon'&&h.effect==='effect'&&state.version>=ARCHON_STRUCTURE_SPLASH_VERSION;
    let dealt = null;
    if(h.expired){
      emit('fizzle',h.seat,{shot:h.id,kind:h.kind,hop:h.hop,x:h.x,z:h.z,target:h.target},true);
      continue;
    }
    if(h.effect==='flame'){
      const spot=weaponBoxFromExtents([0,0,0,0],h.x,h.z,state.version);
      spot.r=spot.l;spot.b=spot.t;
      function divisorFor(box){return ringDamageDivisor(weaponGapPx(box,spot),[15,20,25]);}
      for(const t of units){
        if(t.hp<=0||t.seat===h.seat||KINDS[t.kind].air)continue;
        const q=divisorFor(boxes.get(t.id));if(!q)continue;
        const damage = damageUnit(t, h, spec, q);
        dealt ??= damage;
      }
      for(const [id,structures] of Object.entries(newStructures)){
        if(id===h.seat||!structures)continue;
        const coreDivisor=divisorFor(structures.core);
        if(coreDivisor)dealt=damageCore(id,spec,coreDivisor)??dealt;
        for(const {t,box} of structures.towers){
          const q=divisorFor(box);
          if(q)dealt=hitTower(state,id,spec.damage,spec.attack,q,emit,t.id)??dealt;
        }
      }
    } else if(h.specialFlight){
      const air=h.specialFlight==='halo';
      const sourceScarabFinder=h.specialFlight==='scarab'&&state.version>=SCARAB_SPLASH_FINDER_VERSION;
      const ix=sourceScarabFinder?Math.floor(h.x/playPx+1e-10):0;
      const iz=sourceScarabFinder?Math.floor(h.z/playPx+1e-10):0;
      const nearby=[];
      for(const t of units){
        if(t.hp<=0||KINDS[t.kind].air!==air||t.seat===h.seat)continue;
        // Keep a previously hostile target from being hit after a control transfer.
        if(t.id===h.target&&t.team===h.team)continue;
        if(air&&state.version>=HALO_INVINCIBLE_FILTER_VERSION&&t.invincible)continue;
        // v52 corrected only the primary Halo target. v53 opts into aligned
        // special-effect radii on all targets; older replays retain their boxes.
        const impactScale=coherent?playPx:air&&t.id===h.target?h.pixelScale:undefined;
        const box=(impactScale?boxes:impactBoxes).get(t.id);
        if(air&&state.version>=HALO_FINDER_EDGE_VERSION&&!haloFinderAllows(box,h.x,h.z,impactScale))continue;
        if(sourceScarabFinder&&!scarabFinderAllows(box,ix,iz))continue;
        const gap=pointWeaponGapPx(box,h.x,h.z,impactScale);
        if(gap<=(air?100:60))nearby.push({unit:t,gap});
      }
      const targets=air?haloHits(h,nearby,state.seed):nearby.map(o=>({unit:o.unit,divisor:ringDamageDivisor(o.gap,[20,40,60])}));
      for(const {unit:t,divisor:q} of targets){
        if(t.hp<=0)continue;
        const damage = damageUnit(t, h, spec, q);
        dealt ??= damage;
      }
      if(!air&&state.version>=SCARAB_BUILDING_SPLASH_VERSION){
        // Same launch-owner exclusion as Scarab unit splash. Different-seat
        // allies are eligible. Resolve the live boxes, not the old target ID:
        // the direct target is included once, and a replacement can only be
        // hurt by having its own box inside the blast.
        for(const [id,structures] of Object.entries(newStructures)){
          if(id===h.seat||!structures)continue;
          const corePart=sourceScarabFinder&&!scarabFinderAllows(structures.core,ix,iz)?0:
            ringDamageDivisor(pointWeaponGapPx(structures.core,h.x,h.z,playPx),[20,40,60]);
          if(corePart){
            const hit=damageCore(id,spec,corePart);
            if(hit&&(dealt===null||(id===h.core&&!h.tower)))dealt=hit;
          }
          for(const {t,box} of structures.towers){
            const part=sourceScarabFinder&&!scarabFinderAllows(box,ix,iz)?0:
              ringDamageDivisor(pointWeaponGapPx(box,h.x,h.z,playPx),[20,40,60]);
            if(!part)continue;
            const hit=hitTower(state,id,spec.damage,spec.attack,part,emit,t.id);
            if(hit&&(dealt===null||(id===h.core&&h.tower&&t.id===h.towerId)))dealt=hit;
          }
        }
      }else if(!air&&h.tower&&(!routed||!h.lost))dealt=hitTower(state,h.core,spec.damage,spec.attack,1,emit,h.towerId)??dealt;
      else if(!air&&!h.tower&&h.core&&(!routed||!h.lost))dealt=damageCore(h.core,spec,1)??dealt;
    } else if (h.tower && !sourceShock) {
      dealt=hitTower(state,h.core,spec.damage,spec.attack,divisor,emit,h.towerId);
    } else if (h.core && !sourceShock) {
      dealt=damageCore(h.core,spec,divisor);
    } else if(h.effect==='corsair-flare'){
      // OpenBW weapon 100's air-splash: the direct hit appears within the
      // 5-px inner ring; other air units only take half/quarter damage.
      // Own seat is excluded, but a different allied seat is not.
      const [inner,mid,outer]=spec.airSplashPx;
      const calibrated=state.version>=SHOP_TRIO_CALIBRATION_VERSION;
      const ix=Math.floor(h.x/playPx+1e-10), iz=Math.floor(h.z/playPx+1e-10);
      const gap=t=>{
        const ob=boxes.get(t.id);
        // Source unit-finder prefilters this air blast by the interior unit
        // rectangle in a half-open search square before the distance check.
        if(calibrated&&(ob.l>ix+outer||ob.r-1<ix-outer||ob.t>=iz+outer||ob.b-1<iz-outer))return Infinity;
        return pointWeaponGapPx(ob,h.x,h.z,playPx);
      };
      const eligibility=t=>t.hp>0&&t.seat!==h.seat&&KINDS[t.kind].air&&(!calibrated||!t.invincible);
      const primary=alive.get(h.target);
      let fullTarget=null;
      // The visual target point is in this box. Even if an earlier attack
      // killed the primary during this damage batch, the blast still reaches neighbors.
      // A unit killed earlier in this same impact pass still occupies the
      // source's finder for the direct-hit choice. Do not redirect full damage
      // merely because its HP hit zero before this flare was resolved.
      const holdsInner=primary&&primary.seat!==h.seat&&!primary.invincible&&KINDS[primary.kind].air&&gap(primary)<=inner;
      if(calibrated ? holdsInner : primary&&eligibility(primary)&&gap(primary)<=inner) {
        fullTarget=primary;
      } else if(calibrated) {
        // Air-splash can pick a new *damage recipient* inside this existing
        // flare when its primary disappeared. This is not a new attack or
        // target lock, and the point/radius must not move with the recipient.
        const fallback=units.filter(t=>eligibility(t)&&gap(t)<=outer).sort((a,b)=>a.id-b.id);
        if(fallback.length){
          fullTarget=fallback[corsairFlareRoll(state.seed,h.id,58)%fallback.length];
        }
      }
      if(fullTarget?.hp>0)dealt = damageUnit(fullTarget, h, spec, 1);
      for(const t of units){
        if(t.id===h.target||!eligibility(t))continue;
        const d=gap(t);
        if(d>outer)continue;
        const damage = damageUnit(t, h, spec, d <= mid ? 2 : 4);
        if(!dealt)dealt=damage;
      }
    } else if(h.effect==='effect'){
      // The impact point stays put during the 3-frame effect, and the damage test
      // uses geometry, not a mandatory full hit on the original target.
      for(const t of units){
        if(t.hp<=0||t.seat===h.seat||!canTarget(spec,KINDS[t.kind].air))continue;
        // Collateral rules are unchanged except for newly friendly converts
        // since this shockwave was released.
        if (ownershipChanges && t.team === h.team && t.controlledAt > h.launchTick) continue;
        if(sourceShock && t.invincible)continue;
        let q;
        if(sourceShock){
          q=sourceShockwaveDivisor(boxes.get(t.id),h.x,h.z,playPx);
          if(!q)continue;
        }else{
          const ring=shockwaveRing(t,h.x,h.z,state.version);
          if(ring<0)continue;
          q=2 ** ring;
        }
        const d = damageUnit(t, h, spec, q);
        if(t.id===h.target||dealt===null)dealt=d;
      }
      // Resolve the fixed blast once across living mobile and stationary
      // targets. Own seat is immune; an allied player is a different owner.
      if(sourceShock)for(const [seat,structures] of Object.entries(newStructures)){
        if(!structures||seat===h.seat)continue;
        const corePart=sourceShockwaveDivisor(structures.core,h.x,h.z,playPx);
        if(corePart){
          const d=damageCore(seat,spec,corePart);
          if(d&&(dealt===null||h.core===seat&&!h.tower))dealt=d;
        }
        for(const {t,box} of structures.towers){
          if(t.hp<=0)continue;
          const part=sourceShockwaveDivisor(box,h.x,h.z,playPx);
          if(!part)continue;
          const d=hitTower(state,seat,spec.damage,spec.attack,part,emit,t.id);
          if(d&&(dealt===null||h.core===seat&&h.tower&&h.towerId===t.id))dealt=d;
        }
      }
    } else {
      const t = alive.get(h.target);
      if (t && t.hp > 0 && (!ownershipChanges || t.team !== h.team)) {
        const body = { hp: t.hp, sh: t.sh, armor: armorOf(t) };
        dealt = applyDamage(body, spec.damage, spec.attack, divisor, plateOf(t));
        for (let k = 1; k < (h.hits ?? spec.hits ?? 1); k++) { const d2 = applyDamage(body, spec.damage, spec.attack, divisor, plateOf(t)); dealt = { shield: dealt.shield + d2.shield, body: dealt.body + d2.body }; } // 斥候對空一次兩發，各自套盾與護甲
        t.hp = body.hp; t.sh = body.sh;
        if (t.hp <= 0) killer.set(t.id, h.seat);
        if (spec.splash) splash(units, t, h, spec, killer, plateOf);
      }
    }
    if (h.id) emit(dealt || (routed&&h.specialFlight==='scarab') ? 'impact' : 'fizzle', h.seat, { shot: h.id, kind: h.kind, hop: h.hop, x: h.x, z: h.z, target: h.core || h.target, ...(h.tower?{tower:true}:{}), ...(h.effect==='corsair-flare'?{effect:h.effect}:{}), ...(dealt ?? {}) }, true);
  }
  // Bounce decisions see all impact damage, but precede tower fire and movement.
  queueBounces(state, arrived, alive, dim, ownershipChanges, physicalCoreRadius);
  if(haloCap){
    // A bouncing Glaive is still one active object, not a new retirement
    // at each intermediate impact. Keep only the final impact sprite tail.
    const continuing=new Set(state.shots.filter(s=>s.kind==='mutalisk').map(s=>s.id));
    for(const s of arrived)if(!continuing.has(s.id))haloCap.retire(s);
    for(const s of instant)haloCap.retire(s);
  }
  if(state.version>=DEFENSE_VERSION)fireTowers(state,units,killer,emit,impactBoxes,frame,frames,boxes,alive,haloCap?.retire);
  // The same-step fall is decided after combat and movement in stepCores.
  // Capture the actual pre-move endpoint only when there will be a fall: no
  // new per-unit allocation or state fields on ordinary, all-live steps.
  let retiring;
  if(state.version>=DEFEAT_RESIDUAL_VERSION){
    const falling=Object.keys(coreDamage).filter(id=>state.seats[id].alive&&coreDamage[id]>=state.seats[id].hp);
    if(falling.length){
      retiring=new Map();
      units.forEach((u,i)=>{
        if(!falling.includes(u.seat))return;
        const p=plan[i];
        retiring.set(u.id,p.mx||p.mz?{x:u.x+p.mx,z:u.z+p.mz}:null);
      });
    }
  }
  moveUnits(state, plan, dim, { frame, frames, experimental, R, clampWalk });
  removeCasualties(state, killer, emit);
  if(retiring)for(const u of state.units)if(retiring.has(u.id))retireDefeatedOrders(u,retiring.get(u.id));
  return coreDamage;
}

function advanceRecovery(state, frame, frames, variantTowers, pylonCore) {
  const units = state.units;
  for (const u of units) {
    if(state.version<SPEED_SCARAB_REFILL_FROM && u.kind==='warbringer' && frames)refillScarab(u,frame);
    const body=kindFor(u.kind,state.version), max=body.shield;
    if(frames && u.hp>0 && u.hp<body.hp){
      const regen=hpRegenPerFrame256(u.kind,state.version,body.regenHpPerFrame256);
      if(regen)u.hp=Math.min(body.hp,u.hp+regen*frames/256);
    }
    if (u.sh < max) u.sh = Math.min(max, u.sh + SHIELD_REGEN * frames / 256);
    u.cd = Math.max(0, u.cd - frames);
  }
  if(variantTowers)regenerateTowerShields(state,frames);
  if(pylonCore&&frames)for(const core of Object.values(state.seats)){
    if(core.alive && core.sh<PYLON_CORE.shield)core.sh=Math.min(PYLON_CORE.shield,core.sh+SHIELD_REGEN*frames/256);
  }
}

function queueBounces(state, arrived, alive, dim, ownershipChanges, physicalCoreRadius) {
  const units = state.units;
  // 第五階段：彈跳。射手仍存活才續彈；排除本跳與上一跳目標，取最近者，同距取小編號
  for (const s of arrived) {
    const spec = KINDS[s.kind], owner = alive.get(s.from);
    if (s.hop >= spec.bounces || !owner || owner.hp <= 0) continue;
    // A shot keeps its launch-side ownership. No continuation if its source
    // switched sides or the contact has become a friendly fizzle.
    if (ownershipChanges && (owner.seat !== s.seat || owner.controlledAt > s.launchTick ||
      (!s.core && alive.get(s.target)?.team === s.team))) continue;
    const here = s.core || s.target;
    let next = null, best = Infinity;
    if(s.seekingFlight==='bounce'){
      const o=firstBounceTarget(units,s,t=>t.team!==s.team&&t.hp>0&&t.id!==here&&t.id!==s.prev&&canTarget(spec,KINDS[t.kind].air),state.version);
      if(o)next={target:o.id,core:null,tx:o.x,tz:o.z};
    }
    if(!s.seekingFlight) for (const o of units) {
      if (o.team === s.team || o.hp <= 0 || o.id === here || o.id === s.prev || !canTarget(spec, KINDS[o.kind].air)) continue;
      const d = dist(s.x, s.z, o.x, o.z);
      if (d <= BOUNCE_RADIUS && (d < best || (d === best && o.id < next.target))) { best = d; next = { target: o.id, core: null, tx: o.x, tz: o.z }; }
    }
    if (!next) for (const c of L.SEATS) {
      const v = state.seats[c.id];
      if (!v.alive || v.team === s.team || c.id === here || c.id === s.prev) continue;
      const [cx, cz] = L.corePos(c.id, dim), d = dist(s.x, s.z, cx, cz) - physicalCoreRadius;
      if (d <= BOUNCE_RADIUS && d < best) { best = d; next = { target: 0, core: c.id, tx: cx, tz: cz }; }
    }
    if (next) { const {tower, towerId, ...shot}=s; state.shots.push({ ...shot, ...next, id: s.seekingFlight ? s.id : ++state.shotSerial, hop: s.hop + 1, prev: here }); }
  }
}

function moveUnits(state, plan, dim, { frame, frames, experimental, R, clampWalk }) {
  // Keep units in plan order until every destination has been resolved.
  const units = state.units;
  const groundIntents = [];
  const escapeGrid=frames && state.version>=TOWER_ESCAPE_VERSION && units.some(u=>u.hp>0&&!KINDS[u.kind].air)
    ? createGroundOccupancy(units,dim,R,fixedGroundBuildings(state,dim,{includePurchased:true,escapePurchased:true})) : null;
  units.forEach((u, i) => {
    const p = plan[i];
    let x = u.x, z = u.z; const n = dist(p.mx, p.mz, 0, 0);
    if (experimental && u.hp <= 0) { p.to = [x,z]; return; }
    // Even a stationary attacker or residual body can be covered. This
    // temporary movement aim never changes the unit's orders or targets.
    const idleResidual=p.residual&&!u.residualGoal&&!(u.motion?.speed>0);
    const covered=escapeGrid?.coveredByTower(u.id);
    if(!covered&&idleResidual){
      p.to=[x,z];
      // Keep stationary ground bodies in the same rotation of collision
      // intents; they remain occupied space for allies and enemies.
      if(frames&&!KINDS[u.kind].air)groundIntents.push({id:u.id,dx:0,dz:0,allowSidestep:false});
      return;
    }
    if (state.version >= 8) {
      const [vx, vz] = covered ? [0,0] : motionDisplacement(u,p,frames,state.version);
      x += vx; z += vz;
    } else if (n > 0) { const k = Math.min(R.unitSpeed, n) / n; x += p.mx * k; z += p.mz * k; u.dx = p.mx / n; u.dz = p.mz / n; }
    else if (p.hit) { const d = dist(p.hit.x, p.hit.z, u.x, u.z) || 1; u.dx = (p.hit.x - u.x) / d; u.dz = (p.hit.z - u.z) / d; }
    if (experimental && KINDS[u.kind].air) {
      const [fx,fz] = p.residual?[0,0]:airDisperse(u,p,frames,frame,x,z);
      x += fx; z += fz; p.to = clampAir(x,z,dim);
    } else if (experimental) {
      p.to = [u.x,u.z];
      if(!frames)return;
      const intent={
        id: u.id, dx: x-u.x, dz: z-u.z, side: u.motion?.sidestep ?? 0,
        allowSidestep: n > .03 && !p.hit && !p.core, lookAhead: Math.min(.62,n),
        ...(dim.sourceLocalCollision ? {goalX:u.x+p.mx,goalZ:u.z+p.mz}:{}),
      };
      groundIntents.push(intent);
      if(covered){
        // Wait for our turn in the collision order before changing heading
        // or walk phase. A clear route can still require time to turn.
        intent.prepareEscape=escape=>{
          if(!escape&&idleResidual){intent.allowSidestep=false;intent.side=0;return;}
          intent.escape=escape;
          const [vx,vz]=motionDisplacement(u,escape ? escape.exits[0] : p,frames,state.version);
          intent.dx=(u.x+vx)-u.x; intent.dz=(u.z+vz)-u.z;
        };
      }
      return; // an accepted ground centre must not be overwritten by the centre-only clamp
    } else {
      const m = dist(p.sx, p.sz, 0, 0);
      if (m > 0) { const k = Math.min(.05, m * .05) / m; x += p.sx * k; z += p.sz * k; }
      p.to = clampWalk(x, z, dim);
    }
    // Do not store velocity against a blocked arena edge. Formation offsets still run on
    // all web ticks, and the historical <=7 branch does not gain motion state.
    if (frames && u.motion && (Math.abs(p.to[0] - x) > 1e-8 || Math.abs(p.to[1] - z) > 1e-8)) u.motion.speed = 0;
  });
  const ground = groundIntents.length ? (escapeGrid ?? createGroundOccupancy(units,dim,R,fixedGroundBuildings(state,dim,{includePurchased:state.version>=PAID_TOWER_GROUND_SOLID_FROM}))).resolve(groundIntents,frame) : null;
  units.forEach((u, i) => {
    const q = ground?.get(u.id);
    if (!q) { [u.x, u.z] = plan[i].to; }
    else {
    u.x = q.x; u.z = q.z;
    if (u.motion) {
      u.motion.sidestep=q.side;
      if (q.mode==='blocked' || q.mode==='wait-free') u.motion.speed=0;
      if(dim.sourceLocalCollision) {
        if(q.localWait) u.motion.localWait=q.localWait;
        else if(u.motion.localWait) delete u.motion.localWait;
      }
    }
    }
    if(plan[i].residual&&u.residualGoal&&dist(u.x,u.z,u.residualGoal.x,u.residualGoal.z)<=1e-8)
      delete u.residualGoal;
  });
}

function removeCasualties(state, killer, emit) {
  state.units = state.units.filter(u => {
    if (u.hp > 0) return true;
    const by = killer.get(u.id);
    state.seats[u.seat].lost++; if (by) state.seats[by].kills++;
    emit('death', u.seat, { unit: u.id, kind: u.kind, x: u.x, z: u.z, by: by ? [by] : [], ...(u.boom ? { boom: 1 } : {}) }); return false;
  });
}
