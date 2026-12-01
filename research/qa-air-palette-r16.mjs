import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
const three=new URL('../vendor/three.module.js',import.meta.url).href;
registerHooks({resolve(s,c,next){return next(s==='three'?three:s,c);}});
const {SEATS}=await import('../dev05-layout/layout.mjs');
const {commercialGeometry,commercialMaterials}=await import('../dev02-four-seats/commercial-art.js');
const {refreshedMaterials}=await import('../dev02-four-seats/unit-art-refresh.js');
const luma=({r,g,b})=>.2126*r+.7152*g+.0722*b;
const bodyDifference=(a,b)=>Math.abs(luma(a)-luma(b));
const base=refreshedMaterials('mutalisk','#7d7774');
const {Color}=await import(three);
const previous=new Color(0x9589ae);
const before={body:bodyDifference(previous,base.hull.color),wing:bodyDifference(previous,base.membrane.color)};
let count=0;
for(const tier of ['std','high'])for(const seat of SEATS){
  const [g,m]=['guardian','mutalisk'].map(k=>commercialMaterials(k,seat.primary,seat.secondary,tier));
  for(const mat of [g,m]){
    assert.equal(mat.seatPrimary.color.getHexString(),seat.primary.slice(1));
    assert.equal(mat.seatSecondary.color.getHexString(),seat.secondary.slice(1));
  }
  assert(g.hull.color.g>g.hull.color.r);
  assert(m.hull.color.r>m.hull.color.g);
  assert(bodyDifference(g.hull.color,m.hull.color)>before.body+.09);
  assert(bodyDifference(g.hull.color,m.membrane.color)>before.wing+.09);
  assert.equal(m.membrane.opacity,base.membrane.opacity);
  assert.equal(m.membrane.depthWrite,base.membrane.depthWrite);
  count++;
}
const report={};
for(const tier of ['std','high'])for(const unit of ['guardian','mutalisk']){
  const meshes=commercialGeometry(unit,tier), mats=commercialMaterials(unit,SEATS[0].primary,SEATS[0].secondary,tier);
  assert(Object.keys(meshes).every(k=>mats[k.split(':')[0]]));
  report[tier+':'+unit]={drawBuckets:Object.keys(meshes).length,triangles:Object.values(meshes).reduce((n,g)=>n+(g.index?.count??g.attributes.position.count)/3,0)};
  for(const g of Object.values(meshes))g.dispose();
}
const [g,m]=['guardian','mutalisk'].map(k=>commercialMaterials(k,SEATS[0].primary,SEATS[0].secondary));
console.log({count,before,after:{body:bodyDifference(g.hull.color,m.hull.color),wing:bodyDifference(g.hull.color,m.membrane.color)},report});
