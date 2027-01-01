import fs from'node:fs';import path from'node:path';import {pathToFileURL}from'node:url';import http from'node:http';import z from'node:zlib';import v8 from'node:v8';import assert from'node:assert/strict';import {spawnSync}from'node:child_process';import {createHash}from'node:crypto';
const files={'325':'holdout-seed20270101','929':'v678_legal900','1201':'v678_mixedLegal1200','1500':'F79_seed193_natural_26146_live1500','1169':'v678_natural97late25000'};
const allowed=new Set(JSON.parse(fs.readFileSync(process.env.BC_SOURCE_MANIFEST||(fs.existsSync('inputs.json')?'inputs.json':'phase4/exports/v679-stageA-complete/inputs.json'))).simGraph.map(x=>x.path));
const rows={},hex=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
for(const [label,f] of Object.entries(files)){const original=v8.deserialize(z.gunzipSync(fs.readFileSync('fixtures/'+f+'.v8.gz'))),raw=JSON.stringify(original);assert.deepStrictEqual(JSON.parse(raw),original);const oracle=JSON.parse(fs.readFileSync('phaseQ/receipts/oracle-'+label+'.json'));assert.equal(hex(original),oracle.initial.state);rows[label]={raw,commands:oracle.commands,oracle};}
const server=http.createServer((req,res)=>{let body,t='application/javascript';try{
 const u=req.url.split('?')[0];if(u==='/'){body='<!DOCTYPE html><title>isolated one tick parity</title>';t='text/html';}
 else if(u.startsWith('/fixture/')&&rows[u.slice(9)]){let a=rows[u.slice(9)];body=JSON.stringify({raw:a.raw,commands:a.commands});t='application/json';}
 else if(u.startsWith('/A/')&&allowed.has(u.slice(3)))body=fs.readFileSync(path.join('current',u.slice(3)));
 else throw Error('no route');
 res.setHeader('Content-Type',t);res.setHeader('Cache-Control','no-store');res.end(body);
}catch{res.statusCode=404;res.end();}});
const binary='runtime/node_modules/node/bin/node';process.env.CHROME=path.resolve('browsers/chrome-headless-shell-linux64/chrome-headless-shell');const {launch}=await import(pathToFileURL(path.resolve('current/tools/browser.mjs')));
const dv=new DataView(new ArrayBuffer(8)),sign=0x8000000000000000n, U=x=>{dv.setFloat64(0,x);let b=dv.getBigUint64(0);return b&sign?sign-(b&(sign-1n)):sign+b},ulp=(x,y)=>{const a=U(x),b=U(y);return (a>b?a-b:b-a).toString();};
function diff(n,c){
 const result={differentLeaves:0,shapeMismatches:0,keyOrderMismatches:0,numericLeaves:0,maxAbsolute:0,groups:{},first:[]};
 function walk(a,b,p='$',parts=[],ownerA=null,ownerB=null){
 if(Object.is(a,b))return;
 if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){
 const ak=Object.keys(a),bk=Object.keys(b);
 if(ak.length!==bk.length)result.shapeMismatches++;
 if(ak.length===bk.length&&ak.some((k,i)=>k!==bk[i]))result.keyOrderMismatches++;
 if(a.id!==undefined||a.kind!==undefined){ownerA={id:a.id,kind:a.kind};ownerB={id:b.id,kind:b.kind};}
 for(const k of new Set([...ak,...bk]))walk(a[k],b[k],Array.isArray(a)?p+'['+k+']':p+'.'+k,[...parts,k],ownerA,ownerB);
 return;}
 result.differentLeaves++;let numeric=typeof a==='number'&&typeof b==='number'&&Number.isFinite(a)&&Number.isFinite(b),r={path:p,node:a,chrome:b,unitNode:ownerA,unitChrome:ownerB},g=parts.map(k=>/^\d+$/.test(k)?'*':k).join('.');
 result.groups[g]=(result.groups[g]||0)+1;
 if(numeric){r.absolute=Math.abs(a-b);r.ulp=ulp(a,b);result.numericLeaves++;result.maxAbsolute=Math.max(result.maxAbsolute,r.absolute);}
 if(result.first.length<15)result.first.push(r);
 }walk(n,c);return result;
}
await new Promise(r=>server.listen(0,'127.0.0.1',r));let br;
try{
 br=await launch({args:['--no-sandbox','--disable-background-networking','--disable-sync','--disable-component-update']});const page=await br.open('http://127.0.0.1:'+server.address().port+'/');
 const browser=await page.send('Browser.getVersion'),reports=[];
 for(const [label,d] of Object.entries(rows)){
 const p=spawnSync(binary,['--experimental-detect-module','phaseQ/one-tick-node.mjs'],{input:JSON.stringify({raw:d.raw,commands:d.commands}),encoding:'utf8',maxBuffer:64*1024*1024});assert.equal(p.status,0);const n=JSON.parse(p.stdout);assert.equal(n.initial,d.oracle.initial.state);assert.equal(n.stateSHA,d.oracle.rows[0][0]);assert.equal(n.eventsSHA,d.oracle.rows[0][1]);
 const c=await page.eval('(async()=>{let D=await(await fetch("/fixture/'+label+'")).json(),s=JSON.parse(D.raw),A=await import("/A/dev02-four-seats/sim.mjs");const hash=async x=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(x)))),a=>a.toString(16).padStart(2,"0")).join("");const initial=await hash(s),events=A.step(s,D.commands);return JSON.stringify({initial,state:s,events,stateSHA:await hash(s),eventsSHA:await hash(events)});})()').then(JSON.parse);
 assert.equal(c.initial,n.initial);assert.equal(hex(c.state),c.stateSHA);assert.equal(hex(c.events),c.eventsSHA);
 const r={label,tick:n.state.tick,node:n.node,initialSHA:n.initial,stateSHA:{node:n.stateSHA,chrome:c.stateSHA},eventsSHA:{node:n.eventsSHA,chrome:c.eventsSHA},events:{node:n.events.length,chrome:c.events.length},stateDiff:diff(n.state,c.state),eventDiff:diff(n.events,c.events)};reports.push(r);console.log(label,r.tick,r.stateDiff.differentLeaves,r.eventDiff.differentLeaves,JSON.stringify(r.stateDiff.first.slice(0,3)));
 }
 fs.writeFileSync('phaseQ/receipts/one-tick-cross-engine.json',JSON.stringify({scope:'first tick only; exact pinned current simulation in Node20 & Chrome; common lossless JSON initial state verified against original V8 object. Compares ordered JSON, numeric leaves & finite ULP; only summaries, no full states.',browser,errors:page.errors,reports},null,2));
}finally{if(br)await br.close();await new Promise(r=>server.close(r));}
