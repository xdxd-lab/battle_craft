// Rendering and shop presentation only. None of these values enters the simulation.
export const shopFaction = Object.freeze({
  marine:'terran',wraith:'terran',battlecruiser:'terran',firebat:'terran',valkyrie:'terran',
  dragoon:'protoss',archon:'protoss',scout:'protoss',warbringer:'protoss',zealot:'protoss',
  corsair:'protoss',goliath:'terran',zergling:'zerg',
  mutalisk:'zerg',hydralisk:'zerg',scourge:'zerg',guardian:'zerg',ultralisk:'zerg',
});
export const initialSquadCapacity = kind => kind === 'scourge' ? 48 : 16;

export function uploadActiveInstances(attr, n, activeOnly) {
  if (!attr || (activeOnly && !n)) return;
  if (activeOnly) {
    attr.clearUpdateRanges();
    attr.addUpdateRange(0, n * attr.itemSize);
  }
  attr.needsUpdate = true;
}

// From an orange bright front to a low ember. Use the existing impact mesh.
export function firebatVisual(life) {
  const age = Math.max(0, Math.min(1, 1 - life / .23));
  return age < .24 ? '#ffddb0' : age < .57 ? '#ff982c' : '#a64b2f';
}

// Keep cosmetic effects stable and within their real instance capacity.
// In a crowded volley, newer events are better feedback than fading tails.
export function advanceEffectBatch(effects, dt, capacity) {
  let live=0;
  for(let i=0;i<effects.length;i++){
    const e=effects[i];
    e.life-=dt;
    if(e.life>0)effects[live++]=e;
  }
  const retained=Math.min(live,capacity);
  if(live>retained)effects.copyWithin(0,live-retained,live);
  effects.length=retained;
  return retained;
}

// Cheap ground cue for flyers: one shared radial alpha texture on the
// existing 20-triangle disc. Preserve a dark core; soften overlapping edges.
export function airShadowAlpha(x,y){
  const radius=Math.hypot(x,y);
  const t=Math.max(0,Math.min(1,(radius-.42)/.58));
  return Math.round(255*(1-t*t*(3-2*t)));
}

// The scene's key is at (-30, 62, 24). Shorten its ideal projection for
// readability so the offset separates planes without resembling another unit.
export function airShadowOffset(lift){
  const drop=lift*.38/62;
  return [30*drop,-24*drop];
}

// Each draw starts at slot zero without recreating all seat/kind buckets.
export function createFrameCounters(seats,kinds){
  const rows=seats.map(seat=>[seat,Object.fromEntries(kinds.map(kind=>[kind,0]))]);
  const counts=Object.fromEntries(rows);
  return {reset(){
    for(const [,row] of rows)for(const kind of kinds)row[kind]=0;
    return counts;
  }};
}
