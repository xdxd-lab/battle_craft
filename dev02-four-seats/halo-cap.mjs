// v6-72 / F73. OpenBW 4b046d5 bwgame.h:14496 checks the shared
// active-bullet count before EACH Halo_Rockets allocation. No other weapon
// acquires a limit here. Match-wide ordering remains the existing Web engine's.
// Native hit-to-retirement observations (source frames) are in halo-cap-v672.
// Keep the post-impact slots separate from visual effects / damage / replay UI.
export const HALO_BULLET_CAP_VERSION=73;
export const HALO_ACTIVE_BULLET_LIMIT=80;
const tails=Object.freeze({
  marine:15, dragoon:14, mutalisk:1, hydralisk:8, archon:9,
  guardian:12, battlecruiser:11, scourge:1, valkyrie:20,
  firebat:1, corsair:7, photon:9, spore:1, sunken:7,
});
export function bulletTail(s) {
  if(s.specialFlight==='halo'&&!s.visible)return null; // a queued shot is not a bullet
  if(s.specialFlight==='scarab')return s.detonate===undefined?null:1; // walking Scarab is a unit
  if(s.effect==='blade-followup')return null; // iscript direct melee, no bullet
  if(s.kind==='wraith')return s.w?20:11;
  if(s.kind==='scout')return s.w?14:8;
  if(s.kind==='goliath')return s.w?20:15;
  return tails[s.kind]??null;
}
export function beginHaloCap(state,frame) {
  if(state.version<HALO_BULLET_CAP_VERSION)return null;
  // Native launches occur BEFORE its bullet updates/free. This includes slots
  // due to be retired later in the current source frame, not just after it.
  const residue=state.haloBulletResidue??[];
  let tailCount=0,j=0;
  for(const r of residue)if(r.until>=frame){residue[j++]=r;tailCount+=r.count;}
  residue.length=j;
  if(j)state.haloBulletResidue=residue;else delete state.haloBulletResidue;
  let active=tailCount;
  const add=s=>{
    // Firebat has three staggered effect objects. The native iscript
    // releases them at F/F+1/F+2, five frames before their damage.
    if(s.effect==='flame'&&frame<s.due-5)return;
    if(bulletTail(s)!==null)active++;
  };
  for(const s of state.shots)add(s);
  for(const s of state.towerShots??[])add(s);
  const retire=s=>{
    const tail=bulletTail(s);
    if(tail===null)return;
    const list=state.haloBulletResidue??=[];
    const until=frame+tail, prev=list.find(r=>r.until===until);
    if(prev)prev.count++;else list.push({until,count:1});
  };
  return {
    add,retire,count:()=>active,
    acceptHalo(){if(active>=HALO_ACTIVE_BULLET_LIMIT)return false;active++;return true;},
  };
}
