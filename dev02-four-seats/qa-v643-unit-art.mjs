// CPU-only art validation shared by field, shop, gallery and high dossier.
import assert from 'node:assert/strict';
import { register } from 'node:module';
const three=new URL('../vendor/three.module.js',import.meta.url).href;
register('data:text/javascript,'+encodeURIComponent(`export function resolve(s,c,n){return n(s==='three'?${JSON.stringify(three)}:s,c);}`));
const T=await import(three);
const {commercialGeometry,commercialMaterials,artModels}=await import('./commercial-art.js');
const {TRIO_KINDS}=await import('./v643-unit-art.js');
const {fieldUnitShape,CLASSIC_SPRITE_BOUNDS,CALIBRATED_TRIO_SCALE}=await import('./field-unit-size.mjs');
const {polishedDossierModel}=await import('./dossier-model-finish.js');
const {ultraDossierModelAsync,DOSSIER_ULTRA_MAX_TRIANGLES}=await import('./dossier-model-ultra.js');
const {usesGroundGait,withGroundGait}=await import('./ground-motion-art.js');
const {usesFlightBank}=await import('./flight-bank-art.js');
const seats=[['#639fe5','#b3d9ff'],['#ec8d53','#ffd877'],['#d59be5','#ffbdca'],['#79ba65','#bae594']];
const tris=geometry=>Object.values(geometry).reduce((n,g)=>n+(g.index?.count??g.attributes.position.count)/3,0);
const names=['hull','dark','lamp','seatPrimary','seatSecondary'];
assert.equal(artModels.length,18);
for(const kind of TRIO_KINDS){
  const [std,high]=['std','high'].map(q=>commercialGeometry(kind,q));
  assert.deepEqual(Object.keys(std),names);
  assert.deepEqual(Object.keys(high),names);
  for(const g of [...Object.values(std),...Object.values(high)]){
    for(const attr of ['position','normal'])assert.ok(g.attributes[attr].array.every(Number.isFinite));
    assert.ok(g.attributes.position.count>3);
  }
  const bounds=new T.Box3();
  for(const g of Object.values(high)){g.computeBoundingBox();bounds.union(g.boundingBox);}
  assert.ok(bounds.min.y>=0&&bounds.max.y<1.65);
  assert.ok(bounds.max.x-bounds.min.x>1&&bounds.max.x-bounds.min.x<2.60);
  assert.ok(fieldUnitShape(kind,true).every(n=>n>0&&n<=1));
  assert.deepEqual(fieldUnitShape(kind,true,true),CALIBRATED_TRIO_SCALE[kind]);
  assert.equal(CLASSIC_SPRITE_BOUNDS[kind].flat().length,6);
  assert.equal(fieldUnitShape(kind,false,true)[0],1);
  assert.ok(tris(std)<1400&&tris(high)<2600&&tris(high)>tris(std));
  for(const seat of seats){
    const mats=commercialMaterials(kind,...seat,'high');
    for(const name of names)assert.ok(mats[name].isMaterial);
    assert.equal('#'+mats.seatPrimary.color.getHexString(),seat[0]);
    assert.equal('#'+mats.seatSecondary.color.getHexString(),seat[1]);
    assert.equal(usesGroundGait(kind),kind!=='corsair');
    assert.equal(usesFlightBank(kind),kind==='corsair');
    if(kind!=='corsair')assert.notEqual(withGroundGait(mats.hull,kind),mats.hull);
  }
  const base={geometries:high,materials:commercialMaterials(kind,...seats[0],'high')};
  const polish=polishedDossierModel(kind,base), r4=tris(polish.geometries);
  assert.ok(r4>tris(high));polish.dispose();
  const ultra=await ultraDossierModelAsync(kind,base,{sliceMs:10000});
  assert.equal(tris(ultra.geometries),r4*8);
  assert.ok(r4*8<=DOSSIER_ULTRA_MAX_TRIANGLES);
  console.log(kind, `field ${tris(std)}/${tris(high)} triangles; dossier ${r4}/${r4*8} triangles`);
  ultra.dispose();for(const g of [...Object.values(std),...Object.values(high)])g.dispose();
}
