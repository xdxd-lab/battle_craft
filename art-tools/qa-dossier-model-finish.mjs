import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
registerHooks({resolve(specifier, context, next) {
  return specifier === 'three' ? {url:three,shortCircuit:true} : next(specifier,context);
}});
const {commercialGeometry,commercialMaterials,artModels}=await import('../dev02-four-seats/commercial-art.js');
const {polishedDossierModel}=await import('../dev02-four-seats/dossier-model-finish.js');
let total=0;
for(const kind of artModels) {
 const base={geometries:commercialGeometry(kind,'high'),materials:commercialMaterials(kind,'#2d73cb','#a9ccff','high')};
 const p=polishedDossierModel(kind,base);
 for(const [k,g] of Object.entries(base.geometries))assert.equal(p.geometries[k],g);
 for(const [k,m] of Object.entries(base.materials))assert.equal(p.materials[k],m);
 const n=Object.entries(p.geometries).filter(([k])=>k.startsWith('studio'));
 let added=0;for(const [k,g] of n){
  assert.ok(g.attributes.position.count>0);
  assert.ok(g.attributes.position.array.every(Number.isFinite)&&g.attributes.normal.array.every(Number.isFinite));
  assert.equal(g.attributes.position.count,g.attributes.color.count);
  added+=(g.index?.count??g.attributes.position.count)/3;
 }
 const tris=Object.values(p.geometries).reduce((t,g)=>t+(g.index?.count??g.attributes.position.count)/3,0);
 assert.ok(added>0&&tris<16000&&n.length<=2);
 let disposed=0,baseDisposed=0;
 for(const o of [...Object.values(base.geometries),...Object.values(base.materials)])o.addEventListener('dispose',()=>baseDisposed++);
 for(const [k,g] of n){g.addEventListener('dispose',()=>disposed++);p.materials[k].addEventListener('dispose',()=>disposed++);}
 p.dispose();assert.equal(baseDisposed,0);assert.equal(disposed,2*n.length);
 console.log(kind,JSON.stringify({added,total:tris,extraBatches:n.length}));total+=added;
}
console.log(`All ${artModels.length} passed finite/budget, ownership, dispose and base identity;`,total,'triangles across entire roster');
// Call ordering must never change the geometry. Test interleaving and
// cancellation without requiring a GPU or a full game match.
const {polishedDossierModelAsync}=await import('../dev02-four-seats/dossier-model-finish.js');
for(const kind of artModels) {
 const base={geometries:{},materials:{}},sync=polishedDossierModel(kind,base);
 let yielded=0, clock=0;
 const asyncModel=await polishedDossierModelAsync(kind,base,{sliceMs:2,now:()=>++clock,yieldWork:async()=>{yielded++;}});
 assert.ok(yielded>=1);
 for(const k of Object.keys(sync.geometries)){
  const a=sync.geometries[k],b=asyncModel.geometries[k];assert.deepEqual(a.index.array,b.index.array);
  for(const key of ['position','normal','color'])assert.deepEqual(a.attributes[key].array,b.attributes[key].array);
 }
 sync.dispose();asyncModel.dispose();
}
let stale=false,fake=0;
await assert.rejects(polishedDossierModelAsync('guardian',{geometries:{},materials:{}},{sliceMs:1,now:()=>++fake,yieldWork:async()=>{stale=true;},stale:()=>stale}),/superseded/);
console.log(`${artModels.length} split-task builds byte-identical; superseded request canceled.`);
