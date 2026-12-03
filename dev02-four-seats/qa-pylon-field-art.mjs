import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from '../tools/browser.mjs';

// Exercise the real game with an identical page pair; only the art flag differs.
const root=fileURLToPath(new URL('..',import.meta.url)).replace(/\/$/,'');
const base=await readFile(resolve(root,'dev02-four-seats/battle_craft-v6-17.html'),'utf8');
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.jpg':'image/jpeg','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.wasm':'application/wasm'};
const server=createServer(async(req,res)=>{
 try {
   const path=new URL(req.url,'http://localhost').pathname;
   const p=resolve(root,'.'+path);
   if(!p.startsWith(root+sep))return res.writeHead(403).end();
   const fixture=path.match(/\/pylon-ab-(old|new)\.html$/)?.[1];
   const body=fixture?(fixture==='old'?base:base.replace('<html ','<html data-pylon-art="true" ')):await readFile(p);
   res.writeHead(200,{'Content-Type':types[extname(p)]??'application/octet-stream'}).end(body);
 } catch {res.writeHead(404).end();}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const port=server.address().port;
let browser;
const getPylons=`(async()=>{
 const {scene}=await import('../dev05-layout/world.js');
 const T=await import('three');
 return ['N','W','S','E'].map(s=>{
  const group=scene.getObjectByName('pylon-core-'+s);
  const box=new T.Box3().setFromObject(group);
  const meshes=group.children.filter(o=>o.isMesh);
  return {s,art:group.userData.pylonArt??'legacy',position:group.position.toArray(),visible:group.visible,
    size:box.getSize(new T.Vector3()).toArray(),height:box.max.y,min:box.min.toArray(),max:box.max.toArray(),
    calls:meshes.length,triangles:meshes.reduce((sum,o)=>sum+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0),
    shadowCalls:meshes.filter(o=>o.castShadow).length,uuids:meshes.map(o=>o.geometry.uuid)};
 })
})()`;
try {
 const args=process.env.BC_CHROME_NO_SANDBOX==='1'?['--no-sandbox','--disable-dev-shm-usage']:[];
 browser=await launch({args});
 const cases = [[390,844,'std'],[844,390,'high'],[1280,800,'std']];
 const pick = process.env.BC_PYLON_QA_CASE;
 for(const [w,h,q] of cases.filter(([width])=>!pick||Number(pick)===width)){
  const by={};
  for(const art of ['old','new']){
   const page=await browser.open(`http://127.0.0.1:${port}/dev02-four-seats/pylon-ab-${art}.html#seed=77&quality=${q}`,{stepped:true,w,h});
   try {
    await page.until("!!window.__dev02 && !!document.querySelector('[data-seat=N]')");
    await page.clickOn('[data-seat=N]');
    await page.eval('__step(5,33.34)');
    const pylons=await page.eval(getPylons);
    assert.ok(pylons.every(p=>p.visible&&p.art===(art==='new'?'blender':'legacy')));
    assert.equal(pylons.length,4);
    const digest=await page.eval("(()=>{__step(90,100);return __dev02.digest()})()");
    assert.ok(digest);
    const units=await page.eval('__dev02.snapshot().units.length');
    await page.eval("document.querySelector('#pause').click(); __step(8,16.67)");
    const info=await page.eval(`(()=>{const {calls,triangles}=__dev02.info();return {calls,triangles}})()`);
    const ms=await page.eval(`(() => { const gl=document.getElementById('stage').getContext('webgl2');
      const samples=[]; for(let i=0;i<6;i++) { const t=performance.now(); __step(4,16.67); gl.finish(); samples.push((performance.now()-t)/4); }
      return samples.sort((a,b)=>a-b); })()`);
    if(process.env.BC_PYLON_QA_SHOTS&&w===1280)
      await page.shot(resolve(process.env.BC_PYLON_QA_SHOTS,`pylon-field-${art}.png`));
    assert.deepEqual(page.errors.filter(e=>!e.includes('AudioContext')),[]);
    by[art]={pylons,digest,units,info,ms};
   }finally{await page.close();}
  }
  const {old,new:current}=by;
  assert.equal(current.digest,old.digest);
  assert.equal(current.units,old.units);
  assert.ok(current.info.calls<=old.info.calls);
  assert.ok(current.info.triangles<old.info.triangles);
  for(let i=0;i<4;i++){
   const a=old.pylons[i], b=current.pylons[i];
   assert.deepEqual(b.position,a.position);
   assert.ok(b.height<=a.height+.002&&b.height>=a.height-.05);
   [0,2].forEach(j=>assert.ok(b.min[j]>=a.min[j]-.001&&b.max[j]<=a.max[j]+.001));
   assert.equal(b.calls,3);
   assert.ok(b.triangles<a.triangles*.5);
   assert.equal(b.shadowCalls,1);
   assert.deepEqual(b.uuids,current.pylons[0].uuids);
  }
  console.log(JSON.stringify({size:[w,h],quality:q,replayDigestMatches:true,units:old.units,
    perPylon:[old.pylons[0],current.pylons[0]].map(({calls,triangles,shadowCalls,size})=>({calls,triangles,shadowCalls,size})),
    wholeFrame:[old.info,current.info],
    medianMs:[old.ms,current.ms].map(s=>Math.round(10*(s[2]+s[3])/2)/10),
  }));
 }
}finally{if(browser)await browser.close();server.close();}
