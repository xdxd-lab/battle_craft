// Offline geometry/pose checks. Does not step or modify the battle simulation.
import assert from 'node:assert/strict';
import { register } from 'node:module';
import {readFileSync} from 'node:fs';
const three = new URL('../vendor/three.module.js',import.meta.url).href;
register('data:text/javascript,'+encodeURIComponent(`export function resolve(s,c,n){return n(s==='three'?${JSON.stringify(three)}:s,c);}`));
const {commercialGeometry}=await import('./commercial-art.js');
const {bakeWarbringerWave,advanceGroundGait,groundGaitPose}=await import('./ground-motion-art.js');
const sample=(t,k)=>groundGaitPose('warbringer',29,t,k);
const stationary=advanceGroundGait('warbringer',null,0);
assert.deepEqual(sample(stationary,1),[0,0]);
let moving=stationary;for(let i=0;i<32;i++)moving=advanceGroundGait('warbringer',moving,.065);
const [a,b]=sample(moving,.5);assert(Math.hypot(a,b)>.99);
let stopped=moving;for(let i=0;i<12;i++)stopped=advanceGroundGait('warbringer',stopped,0);
assert.deepEqual(sample(stopped,1),[0,0]);assert.equal(stopped.total,moving.total);
for(const [quality,triangles] of [['std',1676],['high',2576]]){
 const parts=commercialGeometry('warbringer',quality),byPart={};assert.equal(Object.keys(parts).length,5);
 assert.equal(bakeWarbringerWave(parts),parts);let tri=0,bytes=0,anchored=0;
 const smooth=(lo,hi,v)=>{let t=Math.min(1,Math.max(0,(v-lo)/(hi-lo)));return t*t*(3-2*t)};
 const phase=moving.from*2*Math.PI/1.35 + moving.step*.5*2*Math.PI/1.35+29%11*.51;
 for(const [name,geo] of Object.entries(parts)){
  const attr=geo.getAttribute('bcCrawlerWave'),p=geo.getAttribute('position');tri+=(geo.index?.count??p.count)/3;
  assert.equal(attr.count,p.count);assert.equal(attr.array.byteLength,p.count*2);bytes+=attr.array.byteLength;
  assert.equal(bakeWarbringerWave(parts)[name].getAttribute('bcCrawlerWave'),attr);
  let changed=0;for(let i=0;i<p.count;i++){
   const z=p.getZ(i),y=p.getY(i),px=a*attr.getX(i)+b*attr.getY(i);
   const reference=smooth(.24,.7,y)*(1-smooth(.92,1.31,z))*Math.sin(phase+z*3.70)*Math.hypot(a,b);
   assert(Math.abs(px-reference)<.006); // <0.0006 local unit vertical displacement from packed weights
   if(z>=1.31||y<=.24){assert.equal(px,0);anchored++}
   if(Math.abs(px)>.03)changed++;
  }byPart[name]=changed;assert(changed>0,name);
 }
 assert.equal(tri,triangles);assert(anchored>0);console.log({quality,triangles:tri,bytes,anchored,changed:byPart})
}
const html=v=>readFileSync(new URL('battle_craft-v6-'+v+'.html',import.meta.url),'utf8');
assert(!html(67).includes('data-warbringer-gait'));assert(html(68).includes('data-warbringer-gait="true"'));
for(const v of [67,68])assert(html(v).includes('data-match="69"'));

const {createWarbringerArtBudget}=await import('./warbringer-art-budget.mjs');
const g=createWarbringerArtBudget(),loop=(n,ms,k,play=true)=>{for(let i=0;i<k;i++)g.sample(n,ms,play)};
loop(59,70,30);assert.equal(g.limited,false);loop(60,51,7);assert.equal(g.limited,false);
loop(60,2000,1);loop(60,55,6);loop(60,55,8,false);assert.equal(g.limited,false);
loop(60,51,7);assert.equal(g.limited,false);loop(60,51,1);assert.equal(g.limited,true);
loop(60,20,119);assert.equal(g.limited,true);loop(60,30,1);loop(60,20,119);assert.equal(g.limited,true);
loop(60,20,1);assert.equal(g.limited,false);loop(65,70,8);loop(49,40,1);assert.equal(g.limited,true);
loop(48,40,1);assert.equal(g.limited,false);
