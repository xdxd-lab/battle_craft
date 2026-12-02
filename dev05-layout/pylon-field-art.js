// Blender-authored fixed Pylon. All four seats reuse three small meshes.
// Palette shades are vertex colours; no textures, transparency or per-frame updates.
import * as THREE from 'three';
import meshData, { palette } from './pylon-mesh.generated.js';

let assets;
function makeGeometry([points, faces], colors) {
  const p = new Float32Array(faces.length / 4 * 9);
  const c = colors ? new Float32Array(p.length) : null;
  for (let i = 0, j = 0; i < faces.length; i += 4) {
    const paint = colors?.[faces[i + 3]];
    for (let k = 0; k < 3; k++, j += 3) {
      const v = faces[i + k] * 3;
      p[j] = points[v] * .001;
      p[j + 1] = points[v + 1] * .001;
      p[j + 2] = points[v + 2] * .001;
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

export function mountFixedPylonArt(group, seatGlow) {
  // Mount only after the seat transform is set. Alive toggles visibility only.
  group.updateMatrix();
  group.matrixAutoUpdate = false;
  const { geometry, hull, signal } = assets ??= {
    geometry: meshData.map((data, i) => makeGeometry(data, palette[i]?.map(c => new THREE.Color(c)))),
    hull: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .43, metalness: .25 }),
    signal: new THREE.MeshBasicMaterial({ vertexColors: true }),
  };
  [hull, signal, seatGlow].forEach((material, i) => {
    const mesh = new THREE.Mesh(geometry[i], material);
    mesh.name = ['pylon-armour', 'pylon-cyan-traces', 'pylon-team-traces'][i];
    // Only the opaque solid body belongs in the existing shadow pass.
    mesh.castShadow = mesh.receiveShadow = (i === 0);
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  });
}
