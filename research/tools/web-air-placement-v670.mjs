// Real HTTP entry and browser WebGL, with a cache-warmed predecessor.
// Deterministic tick stepping validates purchases and record handling, not FPS.
import assert from 'node:assert/strict';
import { launch } from '../../tools/browser.mjs';
const base=(process.argv[2]??'http://127.0.0.1:8770').replace(/\/$/,'');
const browser=await launch({args:JSON.parse(process.env.BC_CHROME_ARGS??'[]')});
const prelude=`(()=>{let t=1000;Object.defineProperty(performance,'now',{value:()=>t});
 window.advanceTest=(n,ms,frame=ms)=>{while(n--){t+=ms;__step(1,frame)}};
 const Worker0=window.Worker;window.workerUrls=[];window.Worker=class extends Worker0 {constructor(url,opts){super(url,opts);workerUrls.push(String(url));}};
})()`;
try{
 const load=async(p,text,status)=>{
  await p.eval(`(()=>{const d=new DataTransfer();d.items.add(new File([${JSON.stringify(text)}],'match.json'));const input=document.querySelector('#record-file');input.files=d.files;input.dispatchEvent(new Event('change'));})()`);
  await p.until(`document.querySelector('#record-result').textContent.includes(${JSON.stringify(status)})`,30000);
 };
 const historical={};
 for(const [ver,fmt,seat,w,h,kind,label] of [
  [68,69,'S',390,844,'battlecruiser','末日巨獸'],
  [69,70,'N',960,600,'battlecruiser','末日巨獸'],
  [70,71,'N',960,600,'battlecruiser','末日巨獸'],
  [70,71,'W',390,844,'corsair','海盜攻擊機'],
  [70,71,'S',390,844,'guardian','守護者飛螳'],
  [70,71,'E',960,600,'wraith','死靈式戰機'],
 ]){
  const p=await browser.open(base+'/dev02-four-seats/battle_craft-v6-'+ver+'.html?release='+ver+'#seed=17&orbit=city&quality=std',{stepped:true,prelude,w,h});
  try{
   await p.until("!!window.__dev02 && !!document.querySelector('[data-seat]')",30000);
   await p.eval('advanceTest(2,34)');await p.clickOn('[data-seat="'+seat+'"]');
   const pad=await p.eval(`Array.from(document.querySelectorAll('#shop [data-pad]')).find(e=>e.textContent.includes(${JSON.stringify(label)}))?.dataset.pad`);
   assert(pad!==undefined,'button not found: '+label);await p.clickOn('#shop [data-pad="'+pad+'"]');
   for(let i=0;i<14;i++){if(await p.eval(`__dev02.snapshot().units.some(u=>u.kind===${JSON.stringify(kind)}&&u.seat===${JSON.stringify(seat)})`))break;await p.eval('advanceTest(5,400)');}
   const info=await p.eval(`(()=>{const s=__dev02.snapshot();return {tick:s.tick,format:s.version,digest:__dev02.digest(),owned:s.units.filter(u=>u.kind===${JSON.stringify(kind)}&&u.seat===${JSON.stringify(seat)}).length}})()`);
   assert.equal(info.format,fmt);assert(info.owned>0,JSON.stringify(info));
   const saved=await p.eval(`(()=>{const orig=HTMLAnchorElement.prototype.click;let download;HTMLAnchorElement.prototype.click=function(){if(this.download){download=fetch(this.href).then(r=>r.text());return}orig.call(this)};try{document.querySelector('#save').click()}finally{HTMLAnchorElement.prototype.click=orig}return download;})()`);
   assert.equal(JSON.parse(saved).version,fmt);assert.equal(JSON.parse(saved).digest,info.digest);
   await load(p,saved,'驗證通過');const worker=await p.eval('workerUrls.at(-1)');assert.equal(worker,ver===68?'./verify-record-worker.mjs':'./verify-record-v6'+ver+'.worker.mjs');
   if(ver<70)historical[fmt]=saved;else{
    await load(p,historical[69],'驗證通過');await load(p,historical[70],'驗證通過');
    assert.equal(await p.eval('__dev02.digest()'),info.digest);await load(p,'{','無法解析 JSON');
   }
   const files=await p.eval("performance.getEntriesByType('resource').map(e=>e.name).filter(url=>['/sim.mjs','/combat.mjs','/air-spawn.mjs','/roster.mjs','/speed-combat-stats.mjs','/record-ui.mjs'].some(x=>url.includes(x)))");
   if(ver===70)for(const m of ['sim.mjs','combat.mjs','air-spawn.mjs','roster.mjs','speed-combat-stats.mjs','record-ui.mjs'])
    assert(files.some(f=>f.includes('/'+m+'?v=670')),m+JSON.stringify(files));
   assert.deepEqual(p.errors,[]);console.log(JSON.stringify({ver,seat,w,h,kind,...info,worker,files,verified:true}));
  }finally{await p.close()}
 }
}finally{await browser.close()}
