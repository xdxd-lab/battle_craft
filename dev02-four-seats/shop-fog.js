import * as T from 'three';
import * as L from '../dev05-layout/layout.mjs';
import {isHostileShop,shopFogTeam} from './shop-fog.mjs';

export function createShopFog(scene,dim){
  const root=new T.Group(), bySeat={};
  root.name='hostile-shop-fog';
  // Exact footprint. The feathered edge fades inward so no combat lane is darkened.
  const geo=new T.PlaneGeometry(dim.shopWidth,dim.shopDepth);
  const material=new T.ShaderMaterial({
    transparent:true,forceSinglePass:true,depthWrite:false,depthTest:true,toneMapped:false,side:T.DoubleSide,
    uniforms:{phase:{value:0}},
    vertexShader:`varying vec2 mapUv;
      void main(){mapUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying vec2 mapUv;uniform float phase;
      float cloudHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float cloud(vec2 p){
        vec2 i=floor(p),u=fract(p);u=u*u*(3.0-2.0*u);
        return mix(mix(cloudHash(i),cloudHash(i+vec2(1.,0.)),u.x),
          mix(cloudHash(i+vec2(0.,1.)),cloudHash(i+1.),u.x),u.y);
      }
      void main(){
        vec2 n=min(mapUv,1.0-mapUv)*vec2(1.0,2.25);
        float rim=smoothstep(0.002,0.078,min(n.x,n.y));
        vec2 p=mapUv*vec2(6.5,5.2);
        float bank=cloud(p+vec2(phase*0.17,-phase*0.09));
        float wisps=cloud(p*2.23+vec2(-phase*0.19,phase*0.13));
        float dense=smoothstep(0.20,0.82,0.76*bank+0.24*wisps);
        float alpha=rim*mix(0.29,0.88,dense);
        gl_FragColor=vec4(0.025,0.032,0.045,alpha);
      }`
  });
  for(const s of L.SEATS){
    const m=new T.Mesh(geo,material), [x,z]=L.shopPos(s.id,dim);
    m.rotation.order='YXZ';m.rotation.set(-Math.PI/2,L.seatYaw(s.id),0);
    // Lay haze just above the deck lights (top y=.65), not at model height.
    m.position.set(x,.67,z);m.name='shop-fog-'+s.id;m.renderOrder=5;m.visible=false;
    root.add(m);bySeat[s.id]=m;
  }
  scene.add(root);
  let team=null;
  const mutedMaterials=new WeakMap();
  return {
    shade(original,hostile){
      if(!hostile)return original;
      if(!mutedMaterials.has(original)){
        const m=original.clone();
        m.color?.lerp(new T.Color(0x292d37),.68);
        m.emissive?.multiplyScalar(.26);
        mutedMaterials.set(original,m);
      }
      return mutedMaterials.get(original);
    },
    update(own,view,t,enabled){
      team=enabled?shopFogTeam(L.SEATS,own,view):null;
      material.uniforms.phase.value=t;
      for(const s of L.SEATS)bySeat[s.id].visible=isHostileShop(s,team);
    },
    hidden(id){return bySeat[id]?.visible??false;},
    info(){return {team,seats:L.SEATS.filter(s=>bySeat[s.id].visible).map(s=>s.id)};}
  };
}
