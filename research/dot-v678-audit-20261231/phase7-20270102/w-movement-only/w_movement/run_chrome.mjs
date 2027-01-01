import fs from'node:fs';import path from'node:path';import http from'node:http';import{createHash}from'node:crypto';import assert from'node:assert/strict';import{pathToFileURL}from'node:url';
const dir='w_movement/',R=dir+'receipts/',pin=JSON.parse(fs.readFileSync(R+'pins.json')),files=JSON.parse(fs.readFileSync(R+'fixtures.json')),sha=x=>createHash('sha256').update(x).digest('hex'),roots={A:'current',W:'w_holdout/W-source',M:dir+'M-source'},allowed={};
for(const k of Object.keys(roots)){allowed[k]=new Set();for(const r of pin.modules){const h=r[k==='A'?'stock':k];if(h){assert.equal(sha(fs.readFileSync(path.join(roots[k],r.path))),h);allowed[k].add(r.path);}}}
for(const c of files)assert.equal(sha(fs.readFileSync(dir+'inputs/'+c.label+'.json')),c.stateSHA);
const labels=['325','912'];
const srv=http.createServer((req,res)=>{let b,t='application/javascript';try{
 const u=req.url.split('?')[0];if(u==='/'){b='<!doctype html><title>W movement-only experiment</title>';t='text/html';}
 else if(u==='/probe.mjs')b=fs.readFileSync(dir+'browser_probe.mjs');
 else if(u.startsWith('/fixture/')&&labels.includes(u.slice(9))){b=JSON.stringify(files.find(x=>x.label===u.slice(9)));t='application/json';}
 else if(u.startsWith('/state/')&&labels.includes(u.slice(7))){b=fs.readFileSync(dir+'inputs/'+u.slice(7)+'.json');t='application/json';}
 else if(u.startsWith('/oracle/')&&labels.includes(u.slice(8))){b=JSON.stringify(JSON.parse(fs.readFileSync(R+'chrome-'+u.slice(8)+'.json')).rows);t='application/json';}
 else{const[,k,...r]=u.split('/'),sub=r.join('/');if(!Object.hasOwn(roots,k)||!allowed[k].has(sub))throw Error('route');b=fs.readFileSync(path.join(roots[k],sub));}
 res.writeHead(200,{'Content-Type':t,'Cache-Control':'no-store','Content-Security-Policy':"default-src 'none';script-src 'self';connect-src 'self';object-src 'none';base-uri 'none'"});res.end(b);
 }catch{res.writeHead(404);res.end();}});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+srv.address().port+'/';process.env.CHROME=path.resolve('browsers/chrome-headless-shell-linux64/chrome-headless-shell');const {launch}=await import(pathToFileURL(path.resolve('current/tools/browser.mjs')));
const opts={args:['--no-sandbox','--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']};
const write=(f,x)=>fs.writeFileSync(R+f,JSON.stringify(x)+'\n');
async function one(code){let b=await launch(opts);try{const p=await b.open(url),browser=await p.send('Browser.getVersion'),value=await p.eval(code);assert.deepEqual(p.errors,[]);await p.close();return {browser,value,errors:[]};}finally{await b.close()}}
const procs=()=>{const j=fs.readFileSync('/proc/stat','utf8').split('\n').filter(x=>/^cpu[0-3] /.test(x)).map(x=>x.split(/\s+/).slice(1,9).map(Number));return j[0].map((_,i)=>j.reduce((s,r)=>s+r[i],0));};
try{
 const a=['A','W','M','D'],orders=a.map((_,r)=>[0,1,3,2].map(k=>a[(r+k)%4])),plan=[];
 for(let r=0;r<4;r++)for(let i=0;i<2;i++){const l=labels[(r+i)%2],k=labels.indexOf(l);plan.push({label:l,rep:r,order:orders[(r+k)%4]});}
 for(const l of labels){const q=plan.filter(x=>x.label===l).map(x=>x.order);for(let p=0;p<4;p++)assert.equal(new Set(q.map(x=>x[p])).size,4);let a=new Set();for(const y of q)for(let z=0;z<3;z++)a.add(y[z]+'>'+y[z+1]);assert.equal(a.size,12);}
 write('chrome-plan.json',plan);let version;
 for(const l of labels){const q=await one('(async()=>(await import("/probe.mjs")).parity('+JSON.stringify(l)+'))()');if(version)assert.deepEqual(q.browser,version);else version=q.browser;assert.equal(new Set(q.value.digests).size,1);write('chrome-'+l+'.json',q.value);console.log('parity',l,q.value.steps,q.value.events,q.value.digests[0]);}
 write('chrome-environment.json',{browser:version,errors:[],scope:'fresh Chrome159 process per arm; exact loopback simulation only, not UI/FPS'});
 assert(!fs.existsSync(R+'chrome-order.jsonl'));
 for(const p of plan)for(let i=0;i<4;i++){const arm=p.order[i],j=procs(),start=new Date().toISOString(),q=await one('(async()=>(await import("/probe.mjs")).bench('+JSON.stringify(p.label)+','+JSON.stringify(arm)+'))()'),delta=procs().map((x,k)=>x-j[k]);assert.deepEqual(q.browser,version);const row={...q.value,rep:p.rep,pos:i,host0to3JiffiesWholeTrial:delta,stealPct:100*delta[7]/Math.max(1,delta.reduce((a,b)=>a+b,0)),startUTC:start,endUTC:new Date().toISOString(),errors:[]};const name='bench-'+p.label+'-'+p.rep+'-'+arm+'.json';write(name,row);fs.appendFileSync(R+'chrome-order.jsonl',JSON.stringify({label:p.label,rep:p.rep,pos:i,arm,name})+'\n');console.log(p.label,p.rep,arm,row.wallMsPer,row.p95,row.stealPct);}
}catch(e){write('FAIL.json',{error:String(e?.stack??e),utc:new Date().toISOString()});throw e}
finally{await new Promise(r=>srv.close(r));}
