// Geometry ratios from the three matching SPEED-lineage central tile crops.
// There are 10 tiles across the road, 3 across each island, and a 1-tile
// air gap. The islands are render-only, not imported into ground terrain.
export function crossJunction(width) {
  const half = width / 2, size = width * .3, offset = width * .75;
  const islands = [-1, 1].flatMap(sx => [-1, 1].map(sz => ({ x: sx * offset, z: sz * offset, size })));
  return { width, half, islands, shoulderEnd: offset + size / 2 + .5 };
}
