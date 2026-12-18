// ROOT_URL=http://127.0.0.1:8000/ node tools/qa-parallel-target-lab.mjs
// The fallback control deliberately refuses worker creation, distinct from successful 2W.
import assert from 'node:assert/strict';
import {launch,sleep} from './browser.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import os from 'node:os';
const root=process.env.ROOT_URL??'http://127.0.0.1:8000/';
const browser=await launch({args:['--no-sandbox','--disable-dev-shm-usage']});
const outcomes=[],downloads=await fs.mkdtemp(path.join(os.tmpdir(),'bc-parallel-export-'));
try{
 for(const [w,h,mode] of [[1152,768,'workers'],[390,844,'startup-fallback'],[390,844,'cancel-restart']]){
  const page=await browser.open(new URL('dev02-four-seats/parallel-lab/',root).href,{w,h});
  try{
   await page.until("document.body.dataset.ready==='yes'");
   assert(await page.eval('document.documentElement.scrollWidth<=innerWidth'),'no horizontal overflow');
   if(mode==='startup-fallback')await page.clickOn('#fallback');
   if(mode==='cancel-restart'){
    await page.eval("document.getElementById('workers').value='4'");
    // Same task: Stop before completion is deterministic even on fast machines.
    await page.eval("document.getElementById('run').click();document.getElementById('stop').click()");
    const cancelled=await page.until("window.__bcTargetReport?.outcome==='cancelled'");
    assert(cancelled);assert(await page.eval("!document.getElementById('run').disabled"));
   }
   await page.clickOn('#run');
   await page.until("window.__bcTargetReport?.outcome==='passed'||window.__bcTargetReport?.outcome==='failed'");
   const r=await page.eval('window.__bcTargetReport');assert.equal(r.outcome,'passed',r.error);assert.equal(r.checked,24);
   assert(r.events>0&&r.transient>0);assert(r.stats.packed.dispatched>0);
   if(mode==='startup-fallback'){assert.equal(r.workerStatus,'startup-fallback');assert.equal(r.stats.parallel?.dispatched??0,0);assert(r.fellBackReason);}
   else{assert.equal(r.workerStatus,'ready');assert.equal(r.stats.parallel.dispatched,24);assert(r.stats.parallel.bytes>0);assert.equal(r.stats.parallel.fellBack,0);}
   assert.equal(page.errors.length,0,page.errors.join('\n'));
   const result={mode,w,h,viewport:await page.eval('[innerWidth,innerHeight]'),workersRequested:r.workersRequested,crossOriginIsolated:r.environment.crossOriginIsolated,checked:r.checked,events:r.events,transient:r.transient,digest:r.finalDigest,workerStatus:r.workerStatus,dispatches:r.stats.parallel?.dispatched??0};
   if(process.env.REQUIRE_NO_ISOLATION==='1')assert.equal(result.crossOriginIsolated,false);
   if(mode==='workers'){
    await page.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:downloads});
    await page.clickOn('#download');
    const fn=path.join(downloads,'battlecraft-parallel-target-48.json');
    let saved;for(let i=0;i<40;i++){try{saved=JSON.parse(await fs.readFile(fn,'utf8'));break;}catch{await sleep(50);}}
    assert.deepEqual(saved,r);result.downloadedJSON=true;
   }
   console.log(JSON.stringify(result));outcomes.push(result);
  }finally{await page.close();}
 }
 assert.equal(new Set(outcomes.map(r=>r.digest)).size,1);
}finally{await browser.close();await fs.rm(downloads,{recursive:true,force:true});}
