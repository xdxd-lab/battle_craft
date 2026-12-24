import assert from 'node:assert/strict';
import {launch} from '../../tools/browser.mjs';
const base=(process.argv[2]??'http://127.0.0.1:8769').replace(/\/$/,'');
const browser=await launch({args:JSON.parse(process.env.BC_CHROME_ARGS??'[]')});
const prelude=`(()=>{let t=1000;Object.defineProperty(performance,'now',{value:()=>t});
 window.advanceTest=(n,ms,frame=ms)=>{while(n--){t+=ms;__step(1,frame)}};
 const Worker0=window.Worker;window.workerUrls=[];window.Worker=class extends Worker0{constructor(url,opts){super(url,opts);workerUrls.push(String(url));}};
})();`;
try{
 const load=async(p,text,status)=>{await p.eval(`(()=>{const d=new DataTransfer;d.items.add(new File([${JSON.stringify(text)}],'match.json'));const input=document.querySelector('#record-file');input.files=d.files;input.dispatchEvent(new Event('change'));})()`);await p.until(`document.querySelector('#record-result').textContent.includes(${JSON.stringify(status)})`,30000);};
 let legacy=null;
 for(const [ver,seat,w,h] of [[70,'S',390,844],[71,'S',390,844],[71,'N',1152,768],[71,'W',844,390],[71,'E',390,844]]){
  const p=await browser.open(base+'/dev02-four-seats/battle_craft-v6-'+ver+'.html?release='+ver+'#seed=177&orbit=city&quality=std',{stepped:true,prelude,w,h});
  try{
   await p.until("!!window.__dev02 && !!document.querySelector('[data-seat]')",30000);
   await p.eval('advanceTest(2,34)');await p.clickOn('[data-seat="'+seat+'"]');
   const pad=await p.eval("Array.from(document.querySelectorAll('#shop [data-pad]')).find(e=>e.textContent.includes('破壞能')).dataset.pad");
   await p.clickOn('#shop [data-pad="'+pad+'"]');
   for(let k=0;k<16;k++)await p.eval('advanceTest(5,400)');
   const info=await p.eval(`(()=>{const s=__dev02.snapshot(),r=__dev02.record();return {tick:s.tick,format:s.version,seed:r.seed,digest:__dev02.digest(),n:s.units.filter(u=>u.seat==='${seat}'&&u.kind==='archon').length}})()`);
   assert.equal(info.format,ver===70?71:72);assert(info.n>=12,JSON.stringify(info));
   const saved=await p.eval(`(()=>{const orig=HTMLAnchorElement.prototype.click;let download;HTMLAnchorElement.prototype.click=function(){if(this.download){download=fetch(this.href).then(r=>r.text());return}orig.call(this)};try{document.querySelector('#save').click()}finally{HTMLAnchorElement.prototype.click=orig}return download;})()`);
   assert.equal(JSON.parse(saved).version,info.format);
   if(ver===70){legacy=saved;await load(p,saved,'驗證通過');assert.equal(await p.eval('workerUrls.at(-1)'),'./verify-record-v670.worker.mjs');}
   else{
    const before=await p.eval('__dev02.digest()');
    await load(p,saved,'驗證通過');assert.equal(await p.eval('__dev02.digest()'),before);
    const url=await p.eval('workerUrls.at(-1)');assert.equal(url,'./verify-record-v671.worker.mjs');
    await load(p,legacy,'驗證通過');assert.deepEqual(p.errors,[]);
    await load(p,'{','無法解析 JSON');
    const files=await p.eval("performance.getEntriesByType('resource').map(e=>e.name).filter(url=>url.includes('/sim.mjs')||url.includes('/combat.mjs'))");
    assert(files.some(v=>v.includes('/sim.mjs?v=671')),JSON.stringify(files));
    assert(files.some(v=>v.includes('/combat.mjs?v=671')),JSON.stringify(files));
    console.log(JSON.stringify({ver,seat,...info,url,files}));
   }
  }finally{await p.close()}
 }
}finally{await browser.close()}
