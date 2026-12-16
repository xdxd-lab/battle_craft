import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const vendor=process.argv[2];
if(!vendor)throw Error('Provide the path to BattleCraft vendor/');
const imp=p=>import(pathToFileURL(resolve(vendor,p)).href);
const {Box3,Vector3}=await imp('three.module.js');
const {GLTFLoader}=await imp('addons/loaders/GLTFLoader.js');
const expected=JSON.parse(await fs.readFile(new URL('./verified.json',import.meta.url),'utf8'));
for(const level of ['standard-poly','high-poly']){
 const file=await fs.readFile(new URL('./'+level+'/signal-beacon.glb',import.meta.url));
 const doc=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
 const box=new Box3().setFromObject(doc.scene);
 let tri=0; doc.scene.traverse(o=>{if(o.isMesh)tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});
 assert.equal(tri,expected[level].triangles);
 assert.ok(Math.abs(box.min.y)<1e-5 && Math.abs(box.max.y-2)<1e-5);
 const extent=box.getSize(new Vector3());
 assert.ok(Math.abs(extent.x-1.56)<1e-5 && Math.abs(extent.z-1.56)<1e-5);
 console.log('THREE verified',level,tri,extent.toArray(),file.length);
}
