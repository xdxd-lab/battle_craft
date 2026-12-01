import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {launch} from '../tools/browser.mjs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1'],{cwd:root});
let browser;
try {
 const port=await new Promise((ok,no)=>{server.once('error',no);server.stdout.on('data',d=>{const m=String(d).match(/port (\d+)/);if(m)ok(+m[1]);});});
 const base='http://127.0.0.1:'+port;
 browser=await launch({args:process.env.BC_CHROME_NO_SANDBOX==='1'?['--no-sandbox','--disable-dev-shm-usage']:[]});
 for(const [w,h,quality] of [[390,844,'std'],[844,390,'high'],[1280,800,'std']]){
  const p=await browser.open(base+'/dev02-four-seats/battle_craft-v6-18-lab.html#quality='+quality,{stepped:true,w,h});
  try{
   await p.until("!!window.__dev02 && !!document.querySelector('#reserve-demo')",8000).catch(async e=>{ console.error(p.errors,await p.eval("document.documentElement.dataset.match+' '+document.body.innerText.slice(-400)"));throw e; });
   await p.eval("document.querySelector('#reserve-demo').click();__step(3);");
   assert.equal(await p.eval('__dev02.snapshot().version'),38);
   assert.equal(await p.eval('__dev02.record().fixture'),'reserve-actors');
   assert.deepEqual(await p.eval('Object.keys(__dev02.snapshot().bots)'),[]);
   for(const k of ['zergling','goliath','vulture'])assert.equal(await p.eval(`__dev02.info().drawn.${k}`),2);
   await p.eval('__step(12,125)');
   assert.equal(await p.eval("__dev02.log().filter(e=>e.type==='buy').length"),0);
   assert.deepEqual(p.errors.filter(e=>!e.includes('AudioContext')),[]);
   console.log(w,h,quality,'renders three reserve kinds and runs without purchases or console errors');
  }finally{await p.close();}
 }
}finally{if(browser)await browser.close();server.kill();}
