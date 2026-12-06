import * as THREE from 'three';
import { createOrbitalPlate } from './orbital-background.mjs';
export function createOrbitBackdrop(scene, canvas, {fixed,followCamera=false}={}) {
  const loader=new THREE.TextureLoader();
  return createOrbitalPlate(scene,canvas,{fixed,followCamera,colorSpace:THREE.SRGBColorSpace,
    load:(id,tier)=>loader.loadAsync(new URL('./orbit-art/'+id+'-'+tier+'.webp',document.baseURI).href)});
}
