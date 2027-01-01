import fs from'node:fs';import path from'node:path';import http from'node:http';import{createHash}from'node:crypto';import assert from'node:assert/strict';import{pathToFileURL}from'node:url';
const p='w_low_guard/',rec=p+'receipts/',sha=b=>createHash('sha256').update(b).digest('hex'),pin=JSON.parse(fs.readFileSync('w_holdout/receipts/pins.json')),sel=JSON.parse(fs.readFileSync(rec+'selection.json'));assert.equal(sha(fs.readFileSync(rec+'window-snapshot.json')),sel.window.stateSHA);
const allowed=new Set(pin.simModules.map(x=>x.path)),roots={A:'current',W:'w_holdout/W-source'};for(const m of pin.simModules){assert.equal(sha(fs.readFileSync(path.join(roots.A,m.path))),m.stock);assert.equal(sha(fs.readFileSync(path.join(roots.W,m.path))),m.W);}
const endpoints={'/selection':'selection.json','/snapshot':'window-snapshot.json','/window-oracle':'window-oracle.json'};
const srv=http.createServer((req,res)=>{let payload,type='application/javascript';try{const u=req.url.split('?')[0];
if(u==='/'){type='text/html';payload='<!doctype html><title>Fixed low-load synthetic W guard</title>';}else if(u==='/probe.mjs')payload=fs.readFileSync(p+'browser_probe.mjs');
else if(Object.hasOwn(endpoints,u)){type='application/json';payload=fs.readFileSync(rec+endpoints[u]);}
else{const[,k,...r]=u.split('/'),a=r.join('/');if(!Object.hasOwn(roots,k)||!allowed.has(a))throw Error('route not allowed');payload=fs.readFileSync(path.join(roots[k],a));}
res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','Content-Security-Policy':"default-src 'none';script-src 'self';connect-src 'self';object-src 'none';base-uri 'none'"});res.end(payload);
}catch{res.writeHead(404);res.end();}});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+srv.address().port+'/';
process.env.CHROME=path.resolve('browsers/chrome-headless-shell-linux64/chrome-headless-shell');const {launch}=await import(pathToFileURL(path.resolve('current/tools/browser.mjs')));
const opts={args:['--no-sandbox','--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']};
const put=(n,v)=>fs.writeFileSync(rec+n,JSON.stringify(v)+'\n');
async function one(code){const b=await launch(opts);try{const pg=await b.open(url),browser=await pg.send('Browser.getVersion'),v=await pg.eval(code);assert.deepEqual(pg.errors,[]);await pg.close();return {v,browser,errors:[]};}finally{await b.close()}}
try{
 assert(!fs.existsSync(rec+'parity.json'));const q=await one('(async()=>(await import("/probe.mjs")).parity())()');assert.equal(q.v.digest,q.v.Wdigest);put('parity.json',q.v);put('window-oracle.json',q.v.windowSteps);put('environment.json',{browser:q.browser,pin:pin.pin,patchSHA:pin.patchSHA,errors:[]});console.log('parity',JSON.stringify({steps:q.v.steps,events:q.v.orderedEvents,final:q.v.final,peak:q.v.peak,digest:q.v.digest}));
 const plan=[['A','W','D'],['W','D','A'],['D','A','W']];put('bench-plan.json',plan);assert(!fs.existsSync(rec+'bench-order.jsonl'));
 const sh=()=>{let j=fs.readFileSync('/proc/stat','utf8').split('\n').filter(x=>/^cpu[0-3] /.test(x)).map(x=>x.split(/\s+/).slice(1,9).map(Number));return j[0].map((_,i)=>j.reduce((a,k)=>a+k[i],0));};
 for(let rep=0;rep<3;rep++)for(let pos=0;pos<3;pos++){
  const arm=plan[rep][pos],a=sh(),started=new Date().toISOString(),{v,browser,errors}=await one('(async()=>(await import("/probe.mjs")).bench('+JSON.stringify(arm)+'))()'),delta=sh().map((x,i)=>x-a[i]);assert.equal(browser.product,q.browser.product);assert.equal(browser.jsVersion,q.browser.jsVersion);
  const row={...v,rep,position:pos,browser,errors,host0to3JiffiesWholeTrial:delta,host0to3StealPctWholeTrial:100*delta[7]/Math.max(1,delta.reduce((a,b)=>a+b,0)),start:started,end:new Date().toISOString()},name='bench-'+rep+'-'+arm+'.json';put(name,row);fs.appendFileSync(rec+'bench-order.jsonl',JSON.stringify({rep,pos,arm,name})+'\n');console.log('trial',rep,arm,v.wallMsPer,v.p95,row.host0to3StealPctWholeTrial);
 }
}catch(e){put('RUN_FAILURE.json',{error:String(e?.stack??e),utc:new Date().toISOString()});throw e}
finally{await new Promise(r=>srv.close(r));}
