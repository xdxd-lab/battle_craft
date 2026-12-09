import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createOrbitalPlate, fitOrbitalPitch, orbitBeltMatrix, orbitTurnMatrix, ORBITS} from './orbital-background.mjs';

const eq=(a,b)=>assert(Math.abs(a-b)<1e-10,`${a} != ${b}`);
const sample=([a,b,c,d,e,f],x,y)=>[a*x+b*y+c,d*x+e*y+f];
for (const [w,h] of [[320,610],[390,844],[980,2040],[844,390],[1440,900]]) {
  for(let az=0;az<2*Math.PI;az+=Math.PI/24) for(const id of ORBITS) {
    for(const base of [orbitTurnMatrix(w,h,az),orbitBeltMatrix(w,h,az,.25,.999)]) {
      for(const blend of [0,.4,1]) {
        const a=fitOrbitalPitch([...base],id,blend);
        if (!blend||id==='nebula') {assert.deepEqual(a,base);continue;}
        const scale=1-.05*blend;
        for(const i of [0,1,3,4])eq(a[i],base[i]*scale);
        for(const x of [0,1]) for(const y of [0,1]) {
          const [u,v]=sample(a,x,y);
          const expect=sample(base,scale*x+.025*blend,scale*y+.002*blend);
          eq(u,expect[0]); eq(v,expect[1]);
          assert(v>=-1e-12&&v<=1+1e-12);
        }
      }
    }
  }
}
const matrix={set(...a){this.elements=[a[0],a[3],a[6],a[1],a[4],a[7],a[2],a[5],a[8]];},toArray(){return [...this.elements];}};
const t=(width,height)=>({image:{width,height},matrix,dispose(){}});
for (const fails of [true,false]) {
  const scene={};
  const plate=createOrbitalPlate(scene,{clientWidth:390,clientHeight:844},{
    fixed:'earth',followCamera:true,load:async()=>t(512,512),loadLoop:async(_,tier)=>{
      if(fails)throw Error('panorama unavailable');
      return tier==='max'?t(4096,1024):t(2048,512);
    },
  });
  await plate.apply('std');
  plate.orient(Math.PI/4);
  const legacy=plate.info().uv;
  plate.orient(Math.PI/4,1);
  const active=plate.info().uv;
  assert.notDeepEqual(legacy,active);
  eq(active[0]/legacy[0],.95);
  await plate.apply('max');
  assert.deepEqual(plate.info().uv,active);
  if(!fails){
    plate.advance(241);
    eq(plate.info().uv[6]-active[6],.004166666666666652);
    assert.deepEqual(plate.info().uv.slice(0,6),active.slice(0,6));
  }
  plate.orient(Math.PI/4);
  eq(plate.info().uv[0],legacy[0]);
}
const page=v=>readFileSync(new URL(`battle_craft-v6-${v}.html`,import.meta.url),'utf8');
assert(!page(59).includes('data-orbit-pitch-framing'));
assert(page(60).includes('data-orbit-pitch-framing="true"'));
console.log('55° orbital framing: symmetric scale, no edge gaps, nebula unchanged, fallback and quality continuity passed');
