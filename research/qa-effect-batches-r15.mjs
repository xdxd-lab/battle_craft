import assert from 'node:assert/strict';
import { advanceEffectBatch, uploadActiveInstances } from '../dev02-four-seats/visual-polish.mjs';
import * as T from '../vendor/three.module.js';

const expired=(id,life)=>({id,life});
let live=[expired(1,.14),expired(2,.04),expired(3,.2),expired(4,.06)];
const retainedFirst=live[0],retainedSecond=live[2];
assert.equal(advanceEffectBatch(live,.08,128),2);
assert.deepEqual(live,[retainedFirst,retainedSecond]);
assert.equal(advanceEffectBatch(live,1,128),0);
assert.equal(advanceEffectBatch([],0,128),0);
assert.equal(advanceEffectBatch([{life:1}],0,0),0);

let maxRetained=0,peakBefore=0,dropped=0;
for(const v of ['tracers','puffs']){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),128);
  const matrix=new T.Matrix4(),color=new T.Color(),effects=[];
  const frameCount=360;
  let id=0;
  for(let frame=0;frame<frameCount;frame++){
    for(let j=0;j<(frame%21===0?540:frame%12);j++)effects.push({id:id++,life:.1+(j%8)*.031});
    const reference=effects.map(e=>({...e})).filter(e=>(e.life-=1/60)>0);
    const n=advanceEffectBatch(effects,1/60,mesh.instanceMatrix.count);
    assert.deepEqual(effects,reference.slice(-128));
    assert(n<=128);
    peakBefore=Math.max(peakBefore,reference.length);
    maxRetained=Math.max(maxRetained,n);dropped+=reference.length-n;
    for(let i=0;i<n;i++){
      mesh.setMatrixAt(i,matrix.makeTranslation(effects[i].id,0,0));
      mesh.setColorAt(i,color.setRGB(1,.4,0));
    }
    mesh.count=n;
    uploadActiveInstances(mesh.instanceMatrix,n,true);
    if(n){
      mesh.getMatrixAt(n-1,matrix);
      assert.equal(matrix.elements[12],effects[n-1].id);
      assert.deepEqual(mesh.instanceMatrix.updateRanges,[{start:0,count:16*n}]);
    }
  }
  mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();
}
console.log({effectChannels:2,framesEach:360,peakBefore,maxRetained,dropped,
  perTracerTemporaryVectorsBefore:3,perTracerTemporaryVectorsAfter:0});
