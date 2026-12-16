// Blender-authored fixed Pylon. All four seats reuse three small meshes.
// Palette shades are vertex colours; no textures, transparency or per-frame updates.
import * as THREE from 'three';
import meshData, { palette } from './pylon-mesh.generated.js';

// Classic Pylon has a 33×33 px ground collision box but its painted
// image is 53×64 px. The old field mount accidentally took the Blender
// model's whole width from the ground scale (.116) and its height from
// a separate .86 scale. Keep the existing narrow foundation on the
// ground; allow the overhanging crystal and retainers to read in 3D.
export const PYLON_FIELD_HEIGHT_SCALE = .32;
export const PYLON_FIELD_TOP = 8.88 * PYLON_FIELD_HEIGHT_SCALE;
export const PYLON_FIELD_STATUS = Object.freeze({anchorY:PYLON_FIELD_TOP + 1.12,
  sparkRadius:.58, sparkY:1.32, sparkStep:.21});
const SOURCE_PX = 9.5 / 320; // same 2009 SPEED road calibration as movement
const UPPER_GAIN_X = (53 * SOURCE_PX) / (2 * 3.31 * .116);
// The original was a sprite; there is no recorded Z/height. These trial
// art values give the crystal depth, not a new collider or camera scale.
const UPPER_GAIN_Z = (49 * SOURCE_PX) / (2 * 1.767 * .116);
const assets = new Map();
function upperGain(height, full) {
  const u=Math.max(0,Math.min(1,(height-.76)/(2.62-.76)));
  return 1+(full-1)*u*u*(3-2*u);
}
function makeGeometry([points, faces], colors, proportional) {
  const p = new Float32Array(faces.length / 4 * 9);
  const c = colors ? new Float32Array(p.length) : null;
  for (let i = 0, j = 0; i < faces.length; i += 4) {
    const paint = colors?.[faces[i + 3]];
    for (let k = 0; k < 3; k++, j += 3) {
      const v = faces[i + k] * 3;
      const y = points[v + 1] * .001;
      p[j] = points[v] * .001 * (proportional ? upperGain(y,UPPER_GAIN_X) : 1);
      p[j + 1] = y;
      p[j + 2] = points[v + 2] * .001 * (proportional ? upperGain(y,UPPER_GAIN_Z) : 1);
      paint?.toArray(c, j);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  if (c) g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

export function mountFixedPylonArt(group, seatGlow, proportional=false) {
  // Mount only after the seat transform is set. Alive toggles visibility only.
  group.updateMatrix();
  group.matrixAutoUpdate = false;
  if(!assets.has(proportional))assets.set(proportional,{
    geometry: meshData.map((data, i) => makeGeometry(data, palette[i]?.map(c => new THREE.Color(c)), proportional)),
    hull: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .43, metalness: .25 }),
    signal: new THREE.MeshBasicMaterial({ vertexColors: true }),
  });
  const { geometry, hull, signal } = assets.get(proportional);
  [hull, signal, seatGlow].forEach((material, i) => {
    const mesh = new THREE.Mesh(geometry[i], material);
    mesh.name = ['pylon-armour', 'pylon-cyan-traces', 'pylon-team-traces'][i];
    // Only the opaque solid body belongs in the existing shadow pass.
    mesh.castShadow = mesh.receiveShadow = (i === 0);
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  });
}
