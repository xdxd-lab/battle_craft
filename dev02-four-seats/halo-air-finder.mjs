// OpenBW 4b046d5: weapon #103 first uses the unit-finder's inner bounds,
// then the existing outer-box distance approximation. On this map the 100px
// air-splash search expands its horizontal positive bound by one pixel.
// Do not change the 5/50/100 rings or share this rule with unrelated weapons.
export const HALO_FINDER_EDGE_VERSION=76;
export function haloFinderAllows(box,x,z,scale) {
  const ix=Math.floor(x/scale+1e-10), iz=Math.floor(z/scale+1e-10);
  return box.l<=ix+100&&box.r-1>=ix-100&&box.t<iz+100&&box.b-1>=iz-100;
}
