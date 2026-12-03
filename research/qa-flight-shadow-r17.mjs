import assert from 'node:assert/strict';
import {airShadowAlpha,airShadowOffset} from '../dev02-four-seats/visual-polish.mjs';
import * as T from '../vendor/three.module.js';
assert.equal(airShadowAlpha(0,0),255);
assert.equal(airShadowAlpha(.42,0),255);
assert.equal(airShadowAlpha(1,0),0);
assert.equal(airShadowAlpha(1,1),0);
for(let i=1;i<=100;i++)assert(airShadowAlpha(i/100,0)<=airShadowAlpha((i-1)/100,0));
const [x,z]=airShadowOffset(2);
assert(Math.abs(x/z+1.25)<1e-12);
assert(Math.hypot(x,z)<.5);
let sum=0,n=0;
for(let i=0;i<=200;i++)for(let j=0;j<=200;j++){
  const x=i/100-1,y=j/100-1;
  if(x*x+y*y<=1){sum+=airShadowAlpha(x,y);n++;}
}
const fill=sum/(255*n);
assert(fill>.45&&fill<.6);
const disc=new T.CircleGeometry(.55,20);
assert.equal(disc.index.count/3,20);
disc.dispose();
console.log({discFaces:20,extraDrawBatches:0,meanAlphaVsUniform:fill,offsetAtTwoUnits:[x,z]});
