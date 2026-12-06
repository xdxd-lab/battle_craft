// CHK UNIT (Pylon / Photon Cannon) and TRIG Move Unit destinations in MRGN.
// These coordinates describe measured landmarks, not a port of the terrain
// mask, transfer algorithm, or shop onto the web map.
import { SPEED_WEB_PX } from './motion.mjs';

export const SOURCE_JUNCTION_PX=Object.freeze([1504,1248]);
const seat=(pylon,arrival,tower,location)=>Object.freeze({
  pylon:Object.freeze(pylon),arrival:Object.freeze(arrival),tower:Object.freeze(tower),location,
});
export const SOURCE_BASE_LAYOUT=Object.freeze({
  N:seat([1504,128],[1344,128,1664,320],[1504,64],8),
  W:seat([320,1248],[320,1056,608,1440],[256,1248],4),
  S:seat([1504,2400],[1344,2208,1664,2400],[1504,2464],2),
  E:seat([2688,1248],[2496,1088,2688,1408],[2752,1248],6),
});
const radial=(x,y)=>Math.hypot(x-SOURCE_JUNCTION_PX[0],y-SOURCE_JUNCTION_PX[1])*SPEED_WEB_PX;
// Player-approved web exception: leave each arrival center where it is,
// but standardize all four own-Pylon offsets to 96 px. West source is 144 px.
export const WEB_OWN_PYLON_GAP_PX=96;
export const sourceBaseArms=Object.freeze(Object.fromEntries(Object.entries(SOURCE_BASE_LAYOUT).map(([id,r])=>{
  const [left,top,right,bottom]=r.arrival;
  const spawn=radial((left+right)/2,(top+bottom)/2);
  return [id,Object.freeze({core:spawn+WEB_OWN_PYLON_GAP_PX*SPEED_WEB_PX,spawn})];
})));
