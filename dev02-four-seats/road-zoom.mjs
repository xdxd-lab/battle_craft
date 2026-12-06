// View-only hit regions. The center is one road-width square; an arm
// continues from its edge to the near face of the octagonal core platform.
export function roadRegions({laneWidth, coreDistance, corePlatformRadius,baseArms}) {
  const h = laneWidth / 2;
  const end = id => (baseArms?.[id].core ?? coreDistance) - corePlatformRadius * Math.cos(Math.PI / 8);
  const arm = (id, left, right, near, far) => ({
    id, left, right, near, far, center: [(left + right) / 2, (near + far) / 2],
  });
  // Center first makes shared edges deterministic.
  return [
    arm('C', -h, h, -h, h),
    arm('N', -h, h, -end('N'), -h),
    arm('E', h, end('E'), -h, h),
    arm('S', -h, h, h, end('S')),
    arm('W', -end('W'), -h, -h, h),
  ];
}

export function roadRegionAt(regions, x, z) {
  return regions.find(r => x >= r.left && x <= r.right && z >= r.near && z <= r.far) ?? null;
}

// Keep ortho-to-view translation only: the normal HUD-safe projection places
// the optical axis in the playable area (the literal canvas center can sit
// behind the dock on phones). This centers the selected road in playable
// space, while the unchanged depth and 1.5× focal scale give true magnification.
export function focusRoadCamera(camera, region, groundY = 0) {
  const zoom = region ? 1.5 : 1;
  if (camera.zoom !== zoom) {
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }
  if (!region) return;
  const [x, z] = region.center;
  const orientation = camera.quaternion.clone().invert();
  const local = camera.position.clone().set(x, groundY, z).sub(camera.position).applyQuaternion(orientation);
  local.z = 0;
  camera.position.add(local.applyQuaternion(camera.quaternion));
}
