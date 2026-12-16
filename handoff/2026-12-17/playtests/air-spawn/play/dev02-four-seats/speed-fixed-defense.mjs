// 2009 Gamez SPEED opening emplacements. Offsets are immutable UNIT pixel
// deltas from that seat's Pylon, not places to build the extra purchased tower.
import { corePos } from '../dev05-layout/layout.mjs';

export const SPEED_FIXED_DEFENSE_FROM = 33;
const northSouth = [[-128,-32],[128,-32],[-64,0],[64,0],[-128,32],[128,32]];
const westEast = [[-32,-128],[32,-128],[0,-64],[0,64],[-32,128],[32,128]];
export const SPEED_PHOTON_EXTENTS = Object.freeze([20,16,20,16]);
export const fixedCannonPositions = (id,dim,scale) => {
  const [x,z]=corePos(id,dim);
  return (id==='N'||id==='S'?northSouth:westEast).map(([dx,dz],i) => ({
    id:-i-1, x:x+dx*scale, z:z+dz*scale,
  }));
};
