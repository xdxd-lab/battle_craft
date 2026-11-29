import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from '../tools/browser.mjs';
const root=fileURLToPath(new URL('..',import.meta.url)).replace(/\/$/,'');
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.jpg':'image/jpeg','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.wasm':'application/wasm'};
const server=createServer(async(req,res)=>{try{
 const p=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
 if(!p.startsWith(root+sep))return res.writeHead(403).end();
 res.writeHead(200,{'Content-Type':types[extname(p)]??'application/octet-stream'}).end(await readFile(p));
}catch{res.writeHead(404).end();}});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const url=process.env.BC_PAGES_URL??`http://127.0.0.1:${server.address().port}/dev02-four-seats/battle_craft-v6-5.html`;
const cases=[
 {seed:3,name:'ground-pressure',picks:[0,3,4],w:960,h:640},
 {seed:23,name:'air / anti-air',picks:[6,8,10],w:960,h:640},
 {seed:31,name:'mixed siege',picks:[11,7,9],w:390,h:844},
];
let browser;
try{
 browser=await launch();
 for(const scenario of cases){
  const out={};
  for(const q of ['high','std']){
   const {w,h,seed,picks}=scenario;
   const p=await browser.open(url+`#seed=${seed}&quality=${q}`,{w,h,stepped:true});
   await p.until('!!window.__dev02 && !!document.querySelector("[data-seat=N]")');
   await p.clickOn('[data-seat="N"]');
   await p.eval('__step(5,33.34)');
   assert.equal(await p.eval('__dev02.snapshot().version'),22);
   assert.equal(await p.eval('__dev02.quality().active'),q);
   const marks=[];
   for(const i of picks){
    await p.clickOn(`#shop [data-pad="${i}"]`);
    // Engine is stepped identically at three simulation ticks per paint.
    await p.eval('__step(95,100)');
    marks.push(await p.eval(`(()=>{const s=__dev02.snapshot(),draw=__dev02.info();return {tick:s.tick,digest:__dev02.digest(),purchases:Object.values(s.seats).map(v=>[v.buys,v.deployed,v.hp]),drawn:draw.drawn,units:s.units.length,triangles:draw.triangles}})()`));
   }
   assert.deepEqual(p.errors.filter(e=>!e.includes('AudioContext')),[]);
   out[q]=marks;await p.close();
  }
  const gameplay=x=>x.map(({drawn,triangles,...m})=>m);
  assert.deepEqual(gameplay(out.high),gameplay(out.std));
  console.log(JSON.stringify({scenario,marks:gameplay(out.high),triangles:[out.high.at(-1).triangles,out.std.at(-1).triangles],drawn:[out.high.at(-1).drawn,out.std.at(-1).drawn]}));
 }
}finally{if(browser)await browser.close();server.close();}
