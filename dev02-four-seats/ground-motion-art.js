// Private look experiment: deformation of existing vertices, not simulation.
// The same two values are shared by every material batch for this seat/kind.
import * as THREE from 'three';
const cycles={dragoon:1.1,hydralisk:.97,goliath:.88,zergling:.72,warbringer:1.35};
export const usesGroundGait = kind => Object.hasOwn(cycles,kind);
export const groundGaitBuffer = count => new THREE.InstancedBufferAttribute(new Float32Array(count*3),3).setUsage(THREE.DynamicDrawUsage);
export const groundGaitVisible = {value:1};
const cache=new WeakMap();
// Two signed normalized bytes per model vertex, shared by every seat and unit.
// Packing the fixed mask and longitudinal phase once avoids sin/smoothstep per vertex.
export function bakeWarbringerWave(parts){
  for(const geo of Object.values(parts)){
    if(geo.hasAttribute('bcCrawlerWave'))continue;
    const p=geo.getAttribute('position'), a=new Int8Array(2*p.count);
    for(let i=0;i<p.count;i++){
      const z=p.getZ(i), weight=THREE.MathUtils.smoothstep(p.getY(i),.24,.70)*(1-THREE.MathUtils.smoothstep(z,.92,1.31));
      a[2*i]=Math.round(127*weight*Math.cos(z*3.70));
      a[2*i+1]=Math.round(127*weight*Math.sin(z*3.70));
    }
    geo.setAttribute('bcCrawlerWave',new THREE.Int8BufferAttribute(a,2,true));
  }
  return parts;
}
export function advanceGroundGait(kind,prior,step){
  const cycle=cycles[kind]??.97;
  step=step>.002?step:0;
  const from=prior?.total??0, fromWeight=prior?.weight??0;
  const goal=THREE.MathUtils.smoothstep(step,.002,.055);
  let weight=THREE.MathUtils.lerp(fromWeight,goal,goal>fromWeight?.68:.54);
  if(weight<.008)weight=0;
  return {from,total:(from+step)%(128*cycle),step,fromWeight,weight};
}
export function groundGaitPose(kind,id,motion,k,out=[0,0]){
  const cycle=cycles[kind]??.97,step=motion?.step??0;
  // The old synthetic fixture provides a step without an envelope.
  const weight=motion?.weight??Math.min(1,step/.055);
  out[0]=((motion?.from??0)+step*k)*Math.PI*2/cycle+id%11*.51;
  out[1]=THREE.MathUtils.lerp(motion?.fromWeight??weight,weight,k);
  if(kind==='warbringer'){
    const a=out[0],w=out[1];
    out[0]=w?Math.sin(a)*w:0;
    out[1]=w?Math.cos(a)*w:0;
  }
  return out;
}
export function withGroundGait(base,kind){
  if(!usesGroundGait(kind))return base;
  const cached=cache.get(base);
  if(cached?.[kind])return cached[kind];
  const m=base.clone();
  const motion=kind==='warbringer'?`
    // Front-to-back wave across the five existing armor plates. The five
    // material batches sample the same local position, including their inlays.
    // The low undercarriage, front pincers and Scarab muzzle stay anchored.
    float pulse = dot(instanceColor.xy, bcCrawlerWave);
    transformed.y += .097 * pulse;
    transformed.z += .076 * pulse;
  `:kind==='hydralisk'?`
    float tail = 1.0 - smoothstep(-1.17,-.10,position.z);
    float low = 1.0 - smoothstep(.35,.68,position.y);
    float bend = .205 * tail * low * sin(instanceColor.x - tail * 3.6);
    transformed.x += bend * instanceColor.y;
    transformed.y += abs(bend) * .17 * instanceColor.y;
  `:kind==='goliath'?`
    // Paired armored legs walk; upper weapon pods stay locked to the chassis.
    float low = 1.0 - smoothstep(.22,.77,position.y);
    float legs = smoothstep(.12,.29,abs(position.x));
    float phase = fract(instanceColor.x * .15915494 + (position.x > 0.0 ? .5 : 0.0));
    float swing = clamp((phase-.46)/.54,0.0,1.0);
    float foot = phase < .46 ? .2024 - .88 * phase : mix(-.2024,.2024,smoothstep(0.0,1.0,swing));
    float lift = sin(3.14159265 * swing);
    float stride = low * legs * instanceColor.y;
    transformed.z += foot * stride;
    transformed.y += .134 * lift * lift * stride;
  `:kind==='zergling'?`
    float low = 1.0 - smoothstep(.07,.45,position.y);
    float legs = smoothstep(.19,.45,abs(position.x));
    float pair = sign(position.x) * sign(position.z);
    float phase = fract(instanceColor.x * .15915494 + (pair > 0.0 ? .5 : 0.0));
    float swing = clamp((phase-.45)/.55,0.0,1.0);
    float foot = phase < .45 ? .162 - .72 * phase : mix(-.162,.162,smoothstep(0.0,1.0,swing));
    float stride = low * legs * instanceColor.y;
    transformed.z += foot * stride;
    transformed.y += .087 * sin(3.14159265 * swing) * stride;
    float tail = (1.0 - smoothstep(-1.11,-.47,position.z)) * (1.0 - smoothstep(.2,.45,abs(position.x)));
    transformed.x += .165 * tail * sin(instanceColor.x - 2.3 * tail) * instanceColor.y;
  `:`
    // Diagonal pairs alternate. Keep the hip frame fixed and the core steady.
    float low = 1.0 - smoothstep(.38,1.10,position.y);
    float legs = smoothstep(.20,.43,abs(position.x));
    float pair = sign(position.x) * sign(position.z);
    float phase = fract(instanceColor.x * .15915494 + (pair > 0.0 ? .5 : 0.0));
    float swing = clamp((phase-.44)/.56,0.0,1.0);
    float foot = phase < .44 ? .242 - 1.10 * phase : mix(-.242,.242,smoothstep(0.0,1.0,swing));
    float lift = sin(3.14159265 * swing);
    float stride = low * legs * instanceColor.y;
    transformed.z += foot * stride;
    transformed.y += .17 * lift * lift * stride;
  `;
  m.customProgramCacheKey=()=> 'bc-art-ground-gait-v2:'+kind+(kind==='warbringer'?':baked':'');
  m.onBeforeCompile=shader=>{
    shader.uniforms.bcGroundGaitVisible=groundGaitVisible;
    const color=THREE.ShaderChunk.color_vertex.replace('vColor.rgb *= instanceColor.rgb;','// instanceColor holds visual gait phase and weight.');
    shader.vertexShader=(kind==='warbringer'?'attribute vec2 bcCrawlerWave;\n':'')+'uniform float bcGroundGaitVisible;\n'+shader.vertexShader
      .replace('#include <color_vertex>',color)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING_COLOR
if (bcGroundGaitVisible > 0.0) {
  ${motion}
}
#endif`);
  };
  cache.set(base,{...cached,[kind]:m});
  return m;
}
