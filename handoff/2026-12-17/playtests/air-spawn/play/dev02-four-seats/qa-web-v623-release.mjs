import assert from 'node:assert/strict';
const base=process.env.BC_ORIGIN ?? 'http://127.0.0.1:8123';
const cdp=process.env.CDP_ORIGIN ?? 'http://127.0.0.1:9223';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
for (const [width,height,mobile,legacy] of [[390,844,true],[844,390,true],[1280,800,false],[1280,800,false,true]]) {
 const target=await fetch(cdp+'/json/new?about:blank',{method:'PUT'}).then(r=>r.json());
 const ws=new WebSocket(target.webSocketDebuggerUrl);
 const errors=[], netErrors=[], pending=new Map();let id=0;
 ws.onmessage=({data})=>{
   const m=JSON.parse(data); if(m.id){pending.get(m.id)?.(m);pending.delete(m.id);}
   if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
   if(m.method==='Network.responseReceived'&&m.params.response.status>=400)netErrors.push(m.params.response.url);
 };
 await new Promise(r=>ws.onopen=r);
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,r=>r.error?reject(Error(JSON.stringify(r.error))):resolve(r.result));ws.send(JSON.stringify({id:n,method,params}));});
 const value=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 async function until(expr,t=90000) {
   for (let end=Date.now()+t;Date.now()<end;) {
    const v=await value(expr).catch(()=>false); if(v)return v;await delay(150);
   }
   throw Error('No result: '+expr+' '+JSON.stringify(await value('document.querySelector("#card")?.innerText')));
 }
 try {
 await call('Runtime.enable');await call('Network.enable');await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
 if(legacy){
   await call('Page.navigate',{url:base+'/dev02-four-seats/battle_craft-v6-22.html'});
   await until('!!window.__dev02 && !!document.querySelector("[data-seat=N]") && document.documentElement.dataset.match==="44"');
   await value('document.querySelector("[data-seat=N]").click()');
   await until('window.__dev02?.snapshot()?.version===44');
   assert.equal(await value('!!document.querySelector("#cores") && !window.__dev02.shopFog'),true);
   assert.deepEqual(errors,[]);assert.deepEqual(netErrors,[]);
   console.log('v6-22 remains playable with simulation 44 and its legacy HUD');
 }
 if(legacy)continue;
 await call('Page.navigate',{url:base+'/dev02-four-seats/battle_craft-v6-23.html#quality=high'});
 await until('!!window.__dev02 && !!document.querySelector("[data-seat=N]")');
 await value('document.querySelector("[data-seat=N]").click()');
 await until('window.__dev02?.snapshot()?.version===45');
 assert.equal(await value('document.querySelectorAll("#shop button[data-pad]").length'),15);
 assert.deepEqual(await value('window.__dev02.shopFog().seats.sort()'),['E','S']);
 assert.equal(await value('!!document.querySelector("#cores")'),false);
 if(width===1280){
   await value('document.querySelector("#opt-music")?.click(); document.querySelector("#panel").open=true; document.querySelector("[data-profile=ultralisk]").click()');
   await until('document.querySelector("#dossier")?.textContent.includes("幾丁質甲殼")');
   await until('window.__dev02.dossier?.().live?.triangleCount > 16000 || window.__dev02.dossier?.().triangleCount > 16000',45000);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(netErrors,[]);
 console.log(width,height,'v6-23 started; correct version, fog, 15 choices; no module/runtime errors');

 } finally {ws.close();await fetch(cdp+'/json/close/'+target.id).catch(()=>{});}
}
