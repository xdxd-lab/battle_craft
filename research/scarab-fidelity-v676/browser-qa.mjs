import assert from 'node:assert/strict';
const {launch}=await import('../../tools/browser.mjs');
const root=(process.env.BC_ORIGIN??'http://127.0.0.1:8887')+'/dev02-four-seats';
const b=await launch({args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--ignore-gpu-blocklist','--use-gl=angle','--in-process-gpu','--no-proxy-server']});
let history;
try{
 // Use one Chromium profile for F76 then F77, with actual rendered input and
 // one actual worker. No fixture-state injection or loosened digest check.
 const pages=process.env.BC_DESKTOP_ONLY==='1'?[[76,77,'E',1280,800]]:[[75,76,'N',390,844],[76,77,'W',390,844]];
 for(const [release,version,seat,w,h] of pages){
  const p=await b.open(root+'/battle_craft-v6-'+release+'.html#seed=17&quality=std',{stepped:true,w,h});
  try{
   await p.until("!!window.__dev02 && !!document.querySelector('[data-seat]')",150000);
   console.log('initialized',release,seat);
   assert.equal(await p.eval("document.documentElement.dataset.match"),String(version));
   assert.equal(await p.eval("document.documentElement.dataset.recordWorker"),'./verify-record-v6'+release+'.worker.mjs');
   await p.clickOn('[data-seat="'+seat+'"]');
   assert.equal(await p.eval('__dev02.mode()'),'play');
   assert.equal(await p.eval('__dev02.snapshot().version'),version);console.log('selected',release,seat);
   assert.match(await p.eval("document.getElementById('rules').textContent"),/已付部隊保留待發/);
   if(release===76)assert.match(await p.eval('document.title'),/v6-76/);
   const idx=await p.eval("Array.from(document.querySelectorAll('#shop [data-pad]')).find(e=>e.textContent.includes('掠奪者'))?.dataset.pad");
   assert(idx!==undefined);
   await p.clickOn('#shop [data-pad="'+idx+'"]');
   await p.eval('__step('+(w>=1000?4:28)+')');console.log('stepped',release,seat);
   // Download action: save the exact file Blob produced by the actual page.
   await p.eval(`(()=>{const save=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download){window.__downloadBlob=fetch(this.href).then(r=>r.blob());return}return save.call(this);};document.querySelector('#save').click();HTMLAnchorElement.prototype.click=save;return true;})()`);
   const record=await p.eval("(async()=>JSON.parse(await (await __downloadBlob).text()))()");
   assert.equal(record.version,version);assert(record.commands.length);assert(record.ticks>0);
   const check=async r=>{
     await p.eval(`(()=>{const dto=new DataTransfer();dto.items.add(new File([JSON.stringify(${JSON.stringify(r)})],'candidate.json',{type:'application/json'}));const input=document.querySelector('#record-file');input.files=dto.files;input.dispatchEvent(new Event('change'));return true;})()`);
     return await p.until("document.querySelector('#record-result').textContent.includes('驗證通過')&&document.querySelector('#record-result').textContent",30000);
   };
   const own=await check(record);console.log('verified-ui',release,seat);
   const verdicts=[];
   for(const r of [record,...(history?[history]:[])]){
    const verdict=await p.eval(`new Promise((resolve,reject)=>{const w=new Worker(document.documentElement.dataset.recordWorker,{type:'module'});w.onerror=reject;w.onmessage=e=>{resolve(e.data);w.terminate()};w.postMessage(new Blob([JSON.stringify(${JSON.stringify(r)})]));})`);
    assert(verdict.ok,JSON.stringify(verdict));assert.equal(verdict.actual,r.digest);verdicts.push(verdict);
   }
   assert.deepEqual(p.errors,[]);
   const display=await p.eval("({calls:__dev02.info().calls,version:__dev02.snapshot().version,ua:navigator.userAgent})");
   assert(display.calls>0);
   console.log(JSON.stringify({release,version,seat,w,h,ticks:record.ticks,commands:record.commands.length,own,verdicts,display,errors:p.errors}));
   history??=record;
  }catch(error){console.error('Browser QA failure',JSON.stringify({release,version,seat,errors:p.errors,diagnostics:await p.eval("({ready:document.readyState,hasDev:!!window.__dev02,seatCount:document.querySelectorAll('[data-seat]').length,body:document.body.innerText.slice(0,400),title:document.title})") }));throw error;}
  // Keep the earlier tab in the same profile. Stepped rendering is idle;
  // close both tabs when Chromium exits, rather than wait for GPU teardown.
 }
}finally{await b.close();}
