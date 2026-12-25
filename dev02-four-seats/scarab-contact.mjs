// Format 69: before the first stride, ask the existing resolver if the live shot
// can arm *without moving*. Only the fuse deadline may be committed. Do not
// change the resolver, share a mutable route cache, or apply a trial movement.
import {stepRoutedScarab} from './scarab-routing.mjs';
import {weaponBoxFromExtents,weaponGapPx} from './combat-reach.mjs';

export const SCARAB_EARLY_CONTACT_VERSION=69;
export const SCARAB_DIRECT_CONTACT_VERSION=77;
const HULL=[2,2,2,2];

export function stationaryScarabFuse(shot,target,box,frame,clip,version,structures,targetStructure,motion){
  if(shot.contactFrom===undefined || frame<shot.contactFrom || frame>=shot.moveFrom ||
     frame>=shot.expires || shot.detonate!==undefined || shot.lost || !target || !box)
    return undefined;
  if(weaponGapPx(weaponBoxFromExtents(HULL,shot.x,shot.z,version),box)>10)return undefined;
  // Source order_ScarabAttack: a live target arms at hull gap <= 10.
  // Only this pre-stride check changes; obstacle routing stays intact.
  if(version>=SCARAB_DIRECT_CONTACT_VERSION)return frame+5;
  // This scratch probe uses the existing structure/terrain contact gate. Its
  // output position, goal, heading and path are never assigned to the game shot.
  const probe={...shot,scarabRoute:undefined,moveFrom:frame};
  stepRoutedScarab(probe,target,box,frame,clip,version,structures,targetStructure,motion);
  return probe.x===shot.x && probe.z===shot.z ? probe.detonate : undefined;
}
