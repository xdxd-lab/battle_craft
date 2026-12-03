// Private look experiment: deformation of existing vertices, not simulation.
// The same two values are shared by every material batch for this seat/kind.
import * as THREE from 'three';
export const usesGroundGait = kind => kind === 'dragoon' || kind === 'hydralisk';
export const groundGaitBuffer = count => new THREE.InstancedBufferAttribute(new Float32Array(count*3),3).setUsage(THREE.DynamicDrawUsage);
export const groundGaitVisible = {value:1};
const cache=new WeakMap();
export function advanceGroundGait(kind,prior,step){
  const cycle=kind==='dragoon'?1.1:.97;
  step=step>.002?step:0;
  const from=prior?.total??0, fromWeight=prior?.weight??0;
  const goal=THREE.MathUtils.smoothstep(step,.002,.055);
  let weight=THREE.MathUtils.lerp(fromWeight,goal,goal>fromWeight?.68:.54);
  if(weight<.008)weight=0;
  return {from,total:(from+step)%(128*cycle),step,fromWeight,weight};
}
export function groundGaitPose(kind,id,motion,k,out=[0,0]){
  const cycle=kind==='dragoon'?1.1:.97,step=motion?.step??0;
  // The old synthetic fixture provides a step without an envelope.
  const weight=motion?.weight??Math.min(1,step/.055);
  out[0]=((motion?.from??0)+step*k)*Math.PI*2/cycle+id%11*.51;
  out[1]=THREE.MathUtils.lerp(motion?.fromWeight??weight,weight,k);
  return out;
}
export function withGroundGait(base,kind){
  if(!usesGroundGait(kind))return base;
  const cached=cache.get(base);
  if(cached?.[kind])return cached[kind];
  const m=base.clone();
  const motion=kind==='hydralisk'?`
    float tail = 1.0 - smoothstep(-1.17,-.10,position.z);
    float low = 1.0 - smoothstep(.35,.68,position.y);
    float bend = .205 * tail * low * sin(instanceColor.x - tail * 3.6);
    transformed.x += bend * instanceColor.y;
    transformed.y += abs(bend) * .17 * instanceColor.y;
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
  m.customProgramCacheKey=()=> 'bc-art-ground-gait-v2:'+kind;
  m.onBeforeCompile=shader=>{
    shader.uniforms.bcGroundGaitVisible=groundGaitVisible;
    const color=THREE.ShaderChunk.color_vertex.replace('vColor.rgb *= instanceColor.rgb;','// instanceColor holds visual gait phase and weight.');
    shader.vertexShader='uniform float bcGroundGaitVisible;\n'+shader.vertexShader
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
