import { seatTowers, towerSpec } from './defense-tower.mjs';

export const BUILDING_REPAIR_VERSION = 49;
export const BUILDING_REPAIR_COST = 5000;

// SPEED TRIG #92 sets the buyer's Buildings in MRGN 79/80 to full HP/shields.
// Our matching combat structures are the live Pylon and its surviving towers.
export function repairBuildings(state, seat, core, emit) {
  if (state.version < BUILDING_REPAIR_VERSION || !seat?.alive || seat.hp <= 0 || state.bots[seat.id]) return;
  if (seat.gold < BUILDING_REPAIR_COST) {
    emit('building-repair', seat.id, {status:'short', cost:BUILDING_REPAIR_COST, gold:seat.gold});
    return;
  }
  const buildings = [{body:seat, hp:core.hp, shield:core.shield}];
  for (const tower of seatTowers(seat)) {
    if (!tower || tower.hp <= 0) continue;
    const spec = towerSpec(state.version,tower.kind);
    if (spec) buildings.push({body:tower, hp:spec.hp, shield:spec.shield});
  }
  const damaged = buildings.filter(({body,hp,shield})=>body.hp<hp || (body.sh??0)<shield);
  // Web adaptation: a no-effect click cannot consume minerals.
  if (!damaged.length) {
    emit('building-repair', seat.id, {status:'full'});
    return;
  }
  for (const {body,hp,shield} of damaged) {
    body.hp=hp;
    body.sh=shield;
  }
  seat.gold-=BUILDING_REPAIR_COST;
  seat.spent+=BUILDING_REPAIR_COST;
  emit('building-repair', seat.id, {status:'applied', count:damaged.length, cost:BUILDING_REPAIR_COST, gold:seat.gold});
}
