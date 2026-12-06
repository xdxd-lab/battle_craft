import assert from 'node:assert/strict';
import {launch} from '../tools/browser.mjs';
const angleDist=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
const b=await launch({args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const old=await b.open('http://127.0.0.1:8799/dev02-four-seats/battle_craft-v6-40.html#seed=421&orbit=earth',{w:1100,h:640,stepped:true});
 try{
  await old.until("__dev02.orbit().id==='earth' && !!document.querySelector('#pick')");
  assert.equal(await old.eval('document.documentElement.dataset.match'), '59');
  assert.equal(await old.eval('typeof __dev02.orbit().angle'), 'undefined');
 }finally{await old.close();}
 for(const [w,h,q,id] of [[1100,640,'high','E'],[390,844,'std','N'],[844,390,'std','W']]){
  const p=await b.open('http://127.0.0.1:8799/dev02-four-seats/battle_craft-v6-41.html#seed=421&orbit=earth&quality='+q,{w,h,stepped:true,prelude:`let fake=1000;Object.defineProperty(performance,'now',{value:()=>fake});const step=__step;window.__step=(n=1,dt=33)=>{for(let i=0;i<n;i++){fake+=dt;step(1,dt)}};`});
  try{
   await p.until("__dev02.orbit().id==='earth' && !!document.querySelector('#pick')");
   assert.equal(await p.eval("document.querySelector('#view').textContent"),'預備視角');
   assert(await p.eval("document.querySelector('#view').disabled"));
   assert(await p.eval("document.querySelector('#card h3').textContent.startsWith('預備視角')"));
   await p.clickOn('#pick [data-seat='+id+']');
   await p.eval('__step(2,40)');
   const before=await p.eval('__dev02.orbit()');
   assert.equal(await p.eval("document.querySelector('#view').textContent"),'隊伍視角');
   await p.clickOn('#view');
   await p.eval('__step(3,60)');
   const mid=await p.eval('__dev02.orbit()');
   await p.eval('__step(8,100)');
   const after=await p.eval('__dev02.orbit()');
   assert(Math.abs(angleDist(after.angle,before.angle)-Math.PI/4)<1e-8);
   assert(angleDist(mid.angle,before.angle)>0 && angleDist(mid.angle,before.angle)<Math.PI/4);
   assert.notDeepEqual(before.uv,mid.uv);
   assert.notDeepEqual(after.uv,mid.uv);
   assert.equal(before.id,after.id);
   assert.equal(before.width,after.width);
   assert.equal(await p.eval("document.querySelector('#view').textContent"),'個人視角');
   assert.equal(await p.eval('document.documentElement.dataset.match'), '59');
   await p.clickOn('#view');await p.eval('__step(8,100)');
   assert.deepEqual((await p.eval('__dev02.orbit()')).uv,before.uv);
   await p.clickOn('#again');await p.eval('__step(2,60)');
   assert.equal(await p.eval("document.querySelector('#view').textContent"),'預備視角');
   assert.equal((await p.eval('__dev02.orbit()')).angle,0);
   assert.deepEqual(p.errors.filter(x=>!/favicon/.test(x)),[]);
   console.log({w,h,q,id,from:before.angle,mid:mid.angle,to:after.angle,texture:after.width});
  }finally{await p.close();}
 }
}finally{await b.close();}
