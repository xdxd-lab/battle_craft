import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from '../tools/browser.mjs';

const root=fileURLToPath(new URL('..',import.meta.url)).replace(/\/$/,'');
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.jpg':'image/jpeg','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.wasm':'application/wasm'};
const server=createServer(async(req,res)=>{
  try{
    const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
    if(!path.startsWith(root+sep))return void res.writeHead(403).end();
    const bytes=await readFile(path);
    res.writeHead(200,{'Content-Type':mime[extname(path)]??'application/octet-stream'}).end(bytes);
  }catch{res.writeHead(404).end();}
});
const box=(p,q)=>p.eval(`(()=>{const e=document.querySelector(${JSON.stringify(q)});if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===e}})()`);
async function input(p,q,mobile){
  const r=await box(p,q);
  assert(r?.hit,`not a reachable button: ${q} ${JSON.stringify(r)}`);
  const x=r.x+r.w/2,y=r.y+r.h/2;
  if(mobile){
    await p.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:0}]});
    await p.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
    await p.send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,x,y});
    await p.send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x,y});
  }
}


const commandList="__dev02.record().commands.filter(c=>c.type==='special'||c.type==='tower')";
const bank='#v18-core-minerals', tower='[data-tower-kind=photon]', clear='[data-v18-power=clear]';
const selectors=[tower,clear,'[data-v18-power=control]','[data-tower-kind=spore]','[data-tower-kind=sunken]'];
const gold='__dev02.snapshot().seats.N.gold';
const appearance=(p,sel)=>p.eval(`(()=>{
 const b=document.querySelector(${JSON.stringify(sel)}), s=getComputedStyle(b);
 return {y:s.transform,shadow:s.boxShadow,latch:b.hasAttribute('aria-pressed')||b.hasAttribute('data-pressing')||b.hasAttribute('data-tapped'),focus:b===document.activeElement};
})()`);
async function step(p,n,dt=100){
 await p.eval(`(()=>{
 const gl=document.getElementById('stage').getContext('webgl2');
 const calls=['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'];
 if(gl)for(const name of calls)gl[name]=()=>{};
 try{__step(${n},${dt});}finally{if(gl)for(const name of calls)delete gl[name];}
 })()`);
}
const released={y:'none',shadow:'none',latch:false,focus:false};
let browser;
try{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const entry=process.env.BC_PAGES_URL??`http://127.0.0.1:${server.address().port}/dev02-four-seats/battle_craft-v6-12.html`;
 browser=await launch();
 for(const [w,h,mobile] of [[390,844,true],[844,390,true],[1280,800,false]]){
  const p=await browser.open(entry+'#seed=3&quality=std',{stepped:true,w,h});
  try{
   if(mobile){
    await p.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:true});
    await p.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
   }
   await p.until("!!window.__dev02 && !!document.querySelector('[data-seat=N]')");
   await input(p,'[data-seat=N]',mobile);
   await step(p,2);
   assert.equal(await p.eval('__dev02.snapshot().version'),31);
   assert.match(await p.eval("document.querySelector('#rules').textContent"),/全地圖的非免疫敵方/);
   assert.match(await p.eval("document.querySelector('#rules').textContent"),/神民輸送塔/);
   for(const [kind,name] of [['battlecruiser','末日巨獸戰巡艦'],['guardian','守護者飛螳'],['valkyrie','女武神飛彈艇']]){
    assert(await p.eval(`Array.from(document.querySelectorAll('#shop button'),e=>e.textContent).some(t=>t.includes('${name}'))`));
    assert(await p.eval(`document.querySelector('[data-profile="${kind}"]').textContent.startsWith('${name}')`));
   }
   assert.deepEqual(await p.eval("Array.from(document.querySelectorAll('[data-tower-kind]'),e=>[e.textContent,e.title.split('｜')[0]])"),
     [['光砲500 礦','Photon Cannon'],['孢子菌落500 礦','Spore Colony'],['地下菌落500 礦','Sunken Colony']]);
   const a=await box(p,bank), b=await box(p,'#shop');
   assert(a.w>0&&a.h>0&&a.y+a.h<=b.y+1&&Math.abs(a.x+a.w/2-(b.x+b.w/2))<=1,JSON.stringify({a,b}));
   for(const selector of selectors){
    assert.deepEqual(await appearance(p,selector),released);
    await input(p,selector,mobile);
    assert.deepEqual(await appearance(p,selector),released);
    assert.match(await p.eval("document.querySelector('#msg').textContent"),/還差/);
   }
   assert.deepEqual(await p.eval(commandList),[]);
   await step(p,110);
   assert(await p.eval(gold)>=500);
   await input(p,tower,mobile);await step(p,1);
   assert.deepEqual(await p.eval(`${commandList}.map(({type,kind})=>[type,kind])`),[['tower','photon']]);
   assert.equal(await p.eval("__dev02.snapshot().seats.N.tower.kind"),'photon');
   assert.match(await p.eval("document.querySelector('#log').textContent"),/建成光砲/);
   assert.deepEqual(await appearance(p,tower),released);
   assert.equal(await p.eval("__dev02.snapshot().seats.N.spent"),500);
   await input(p,tower,mobile);await step(p,1);
   assert.equal(await p.eval(`${commandList}.length`),1,JSON.stringify(await p.eval(`[${commandList},${gold},__dev02.snapshot().tick]`)));
   assert.deepEqual(await appearance(p,tower),released);
   assert.deepEqual(p.errors.filter(e=>!e.includes('AudioContext')),[]);
   console.log(`${w}×${h}: centered balance; five unaffordable inputs release; purchased photon remains unlatched.`);
  }finally{await p.close();}
 }
}finally{if(browser)await browser.close();server.close();}
