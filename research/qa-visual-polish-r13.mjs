import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shopFaction,initialSquadCapacity,uploadActiveInstances,firebatVisual} from '../dev02-four-seats/visual-polish.mjs';
import {padsFor,MELEE_TRIO_VERSION} from '../dev02-four-seats/sim.mjs';
import {artShopSlots} from '../dev02-four-seats/art-shop-order.mjs';
import {registerHooks} from 'node:module';
const three=new URL('../vendor/three.module.js',import.meta.url).href;
registerHooks({resolve(specifier,context,next){return next(specifier==='three'?three:specifier,context);}});
const {commercialGeometry,artModels:currentArtModels}=await import('../dev02-four-seats/commercial-art.js');
const artModels=currentArtModels.filter(k=>padsFor(MELEE_TRIO_VERSION).some(p=>p.kind===k));

const totals={terran:0,protoss:0,zerg:0};
for(const kind of artModels)totals[shopFaction[kind]]++;
assert.deepEqual(totals,{terran:5,protoss:5,zerg:5});
const keys='1234567890-=jkl';
for(const cols of [3,5]){
 const slots=artShopSlots(padsFor(MELEE_TRIO_VERSION),keys,cols);
 assert.equal(slots.length,15);
 assert.equal(slots.map(x=>x.key).join(''),keys);
 assert.deepEqual(slots.slice(cols,cols+3).map(x=>x.kind),['zealot','firebat','ultralisk']);
 assert.equal(slots.filter(x=>shopFaction[x.kind]).length,15);
}
let capacities=[0,0], buckets=0;
const tests=[['studio',16],['busy',200],['max',2048]];
for(const kind of artModels){
 const mesh=Object.values(commercialGeometry(kind,'std'));
 buckets+=mesh.length;
 capacities[0]+=mesh.length*128*4*16*4;
 capacities[1]+=mesh.length*initialSquadCapacity(kind)*4*16*4;
 mesh.forEach(g=>g.dispose());
}
assert(initialSquadCapacity('scourge')>=35);
assert(artModels.filter(k=>k!=='scourge').every(k=>initialSquadCapacity(k)>=12));
assert(capacities[1]<capacities[0]*.2);
for(const itemSize of [3,16]){
 let attr={itemSize,updates:0,ranges:[],clearUpdateRanges(){this.ranges=[];},addUpdateRange(start,count){this.ranges.push({start,count});},set needsUpdate(x){if(x)this.updates++;}};
 uploadActiveInstances(attr,0,true);
 assert.equal(attr.updates,0);
 for(const [label,n] of tests){
  uploadActiveInstances(attr,n,true);
  assert.deepEqual(attr.ranges,[{start:0,count:n*itemSize}],label);
 }
 assert.equal(attr.updates,3);
}
assert.notEqual(firebatVisual(.23),firebatVisual(.1));
assert.notEqual(firebatVisual(.1),firebatVisual(0));
const html=readFileSync(new URL('../dev02-four-seats/battle_craft-v6-17.html',import.meta.url),'utf8');
assert(html.includes('data-visual-polish="r13"'));
const stock=2048*(16+16+3)*4, opening=56*(16+16+3)*4;
console.log({bucketsPerSeat:buckets,squadMatrixBytesBefore:capacities[0],squadMatrixBytesAfter:capacities[1],barBytesCapacity:stock,barBytesAt56:opening});
