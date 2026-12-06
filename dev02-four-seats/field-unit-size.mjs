// Classic Brood War: opaque bounds of the base sprite in three matching idle
// directions (north, north-east, east; original pixels). No shadows.
export const CLASSIC_SPRITE_BOUNDS = Object.freeze({
  marine: [[20, 26], [18, 28], [21, 25]], // unit ID 20
  zealot: [[22, 28], [22, 30], [28, 32]], // unit ID 77
  firebat: [[22, 28], [25, 30], [22, 30]], // unit ID 10
  scourge: [[23, 21], [24, 22], [20, 20]], // unit ID 47
  hydralisk: [[27, 46], [33, 42], [37, 36]], // unit ID 53
  mutalisk: [[60, 40], [50, 51], [38, 53]], // unit ID 55
  wraith: [[47, 28], [45, 33], [41, 34]], // unit ID 21
  scout: [[38, 39], [40, 34], [51, 29]], // unit ID 88
  archon: [[66, 67], [62, 67], [64, 69]], // unit ID 76
  guardian: [[61, 32], [66, 51], [50, 55]], // unit ID 44
  valkyrie: [[44, 34], [48, 37], [52, 39]], // unit ID 58
  ultralisk: [[58, 64], [77, 65], [72, 58]], // unit ID 48
  battlecruiser: [[78, 69], [93, 75], [87, 63]], // unit ID 28
  dragoon: [[37, 50], [37, 50], [37, 50]], // unit ID 78
  warbringer: [[42, 60], [59, 51], [79, 38]], // unit ID 81
});
const span = dimensions => Math.exp(dimensions.reduce((sum,n)=>sum+Math.log(n),0)/dimensions.length);
export function silhouetteCalibration(kind,mesh,dragoonMesh) {
  const sprite = CLASSIC_SPRITE_BOUNDS[kind].flat();
  const baseline = CLASSIC_SPRITE_BOUNDS.dragoon.flat();
  const ratio = (span(sprite)/span(mesh))/(span(baseline)/span(dragoonMesh));
  // Retain one fifth of the previous proportions on a log scale for distant
  // mobile readability, rather than collapsing any units into size classes.
  return ratio ** .8;
}
// Generated against standard meshes by research/measure-classic-unit-outlines.mjs.
// Apply the same sizing at both detail levels; these are render transforms only.
export const CLASSIC_FIELD_SCALE = Object.freeze({
  marine: Object.freeze([0.6292, 0.6292, 0.6292]),
  zealot: Object.freeze([0.5855, 0.5855, 0.5855]),
  firebat: Object.freeze([0.6185, 0.6185, 0.6185]),
  scourge: Object.freeze([0.7738, 0.7738, 0.7738]),
  hydralisk: Object.freeze([0.7546, 0.7546, 0.7546]),
  mutalisk: Object.freeze([0.7944, 0.7944, 0.7944]),
  wraith: Object.freeze([0.816, 0.816, 0.816]),
  scout: Object.freeze([0.8867, 0.8867, 0.8867]),
  archon: Object.freeze([1.3531, 1.3531, 1.3531]),
  guardian: Object.freeze([0.9304, 0.9304, 0.9304]),
  valkyrie: Object.freeze([0.6653, 0.6653, 0.6653]),
  ultralisk: Object.freeze([0.8854, 0.8854, 0.8854]),
  battlecruiser: Object.freeze([1.1418, 1.1418, 1.1418]),
  dragoon: Object.freeze([1, 1, 1]),
  warbringer: Object.freeze([0.8908, 0.8908, 0.9315]),
});
// These three use art-direction estimates until corresponding classic
// opaque sprite bounds can be measured. They do not set gameplay occupancy.
const TRIO_DISPLAY_SCALE=Object.freeze({corsair:Object.freeze([.95,.95,.95]),goliath:Object.freeze([.95,.95,.95]),zergling:Object.freeze([.82,.82,.82])});
const unscaled=Object.freeze([1,1,1]);
export const fieldUnitShape = (kind,enabled) => enabled ? CLASSIC_FIELD_SCALE[kind] ?? TRIO_DISPLAY_SCALE[kind] ?? unscaled : unscaled;
