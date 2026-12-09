import * as THREE from 'three';
import { createOrbitalPlate } from './orbital-background.mjs?v=660';
export function createOrbitBackdrop(scene, canvas, {fixed,followCamera=false,drift=false,slowGround=false}={}) {
  const loader=new THREE.TextureLoader();
  const asset=(id,tier,belt=false)=>loader.loadAsync(new URL(
    './orbit-art/'+id+(belt?'-loop':'')+'-'+tier+'.webp',document.baseURI).href);
  return createOrbitalPlate(scene,canvas,{fixed,followCamera,slowGround,colorSpace:THREE.SRGBColorSpace,
    load:(id,tier)=>asset(id,tier),
    ...(drift?{loadLoop:(id,tier)=>asset(id,tier,true),repeatWrap:THREE.RepeatWrapping}:{}),
  });
}
