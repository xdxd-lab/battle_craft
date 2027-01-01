// Quantitative F79 reconnect bytes and local catch-up. Generated inputs only.
import fs from'node:fs';import path from'node:path';import v8 from'node:v8';import zlib from'node:zlib';import assert from'node:assert/strict';import {pathToFileURL}from'node:url';import {execFileSync}from'node:child_process';import * as C from'./checkpoint.mjs';import * as N from'./delta-tail.mjs';
const root=path.resolve(process.argv[2]),fixtures=path.resolve(process.argv[3]),prior=JSON.parse(fs.readFileSync(process.argv[4],'utf8'));
for(const [f,h]of prior.manifest){let bytes=fs.readFileSync(path.join(root,f));assert.equal(C.sha(bytes),h)}
let id=C.runtimeIdentity(prior.manifest,execFileSync('git',['-C',root,'rev-parse','HEAD']).toString().trim());id.engine.execSha=C.sha(fs.readFileSync(process.execPath));assert.deepEqual(id,prior.identity);
const imp=p=>import(pathToFileURL(path.join(root,p)).href),S=await imp('dev02-four-seats/sim.mjs'),D=await imp('dev02-four-seats/defense-tower.mjs'),P=await imp('dev02-four-seats/special-powers.mjs'),V=await imp('dev02-four-seats/verify-record.mjs'),api={...S,towerSpec:D.towerSpec,SPECIAL_POWER_COSTS:P.SPECIAL_POWER_COSTS};
const out={identity:id,scope:'local same-runtime checkpoint bytes only, no deployment/network/auth/fog; 1/3 Mbit/s line rate ideal lower bound; full world only trusted authority',samples:[],tails:[],negative:{},fresh:null};
const J=JSON.stringify,hash=C.strictHash,gz=s=>zlib.gzipSync(s,{level:6}).length,rate=B=>({at1Mbit_ms:B*8/1e3,at3Mbit_ms:B*8/3e3});
const testNames=['v678_natural250.v8.gz','v678_natural1200.v8.gz','holdout-seed20270101.v8.gz','v678_mixedLegal600.v8.gz','v678_natural97late25000.v8.gz','F79_seed193_natural_26146_live1500.v8.gz'];
function chk(key,fn,want){let have='none';try{fn()}catch(e){have=e.code??e.constructor.name}assert.equal(have,want,key);out.negative[key]=have}
let controlDelta;
for(const [i,name]of testNames.entries()){
 const bytes=fs.readFileSync(path.join(fixtures,name));let s=v8.deserialize(zlib.gunzipSync(bytes)),match='net-fixture-'+i,q=C.makeSession(api,id,{match,state:s,origin:{kind:'archived-state',artifactSha:C.sha(bytes)}}),base=C.checkpoint(q,api,id);let rows=[];
 for(let j=1;j<=60;j++){
  C.advanceOne(q,api);if(![1,30,60].includes(j))continue;
  const next=C.checkpoint(q,api,id),t0=performance.now(),packet=N.makeDelta(base,next),buildMs=performance.now()-t0,t1=performance.now(),reb=N.restoreDelta(base,packet.bytes,{packetSeal:packet.seal,targetSeal:next.seal}),applyMs=performance.now()-t1;
  assert.equal(reb.raw,next.raw);const restored=C.restore(reb.raw,api,id,{seal:reb.seal,match,tick:q.state.tick});assert.equal(hash(q),hash(restored),'restored graph');
  const fullBytes=gz(next.raw),oldDict=C.compressAgainst(base,next),dictB64Bytes=Buffer.byteLength(oldDict),dictBinaryBytes=Buffer.from(JSON.parse(oldDict).data,'base64').length;
  rows.push({from:s.tick,to:q.state.tick,units:q.state.units.length,rawCheckpoint:Buffer.byteLength(next.raw),fullGzip:fullBytes,keyedRaw:Buffer.byteLength(packet.raw),keyedGzip:packet.bytes.length,dictB64Bytes,dictBinaryBytes,exact:true,chosen:packet.bytes.length<fullBytes?'keyed-delta':'full-gzip',fullTransfer:rate(fullBytes),keyedTransfer:rate(packet.bytes.length),buildMs,applyMs});
  controlDelta={base,next,packet};
 }
 out.samples.push({name,sourceSha:C.sha(bytes),initialTick:s.tick,units:s.units.length,baseGzip:gz(base.raw),rows});
}
{
 const {base,next,packet}=controlDelta,o={packetSeal:packet.seal,targetSeal:next.seal};
 chk('deltaWrongBase',()=>N.restoreDelta({...next,seal:next.seal},packet.bytes,o),'delta-envelope');
 let altered=Buffer.from(packet.bytes);altered[altered.length>>1]^=4;
 chk('deltaBitFlip',()=>N.restoreDelta(base,altered,o),'trusted-delta');
 chk('deltaWrongTarget',()=>N.restoreDelta(base,packet.bytes,{...o,targetSeal:'f'.repeat(64)}),'delta-envelope');
 let raw=JSON.parse(packet.raw);raw.patch=['r',{}];let bad=zlib.gzipSync(J(raw));chk('deltaRehashedWrongContent',()=>N.restoreDelta(base,bad,{packetSeal:C.sha(bad),targetSeal:next.seal}),'delta-target');
}
// Fixed predeclared generated session; no artificial resources, positions or outside inputs.
const seed=7829,match='tail-7829',target=1800,anchors=[600,1200,1500],pad=k=>api.padsFor(79).findIndex(p=>p.kind===k);
const row=(a,t,kind,id)=>({acceptedAt:a,id,command:{tick:t,seat:'N',type:'shop',index:pad(kind)}});
const plan=[row(0,1,'warbringer','w0'),row(380,650,'scout','s1'),row(600,800,'wraith','w2'),row(660,661,'hydralisk','h3'),{acceptedAt:700,id:'dir4',command:{tick:701,seat:'N',type:'dir',x:-0,z:0}},row(800,840,'hydralisk','h5'),row(805,850,'warbringer','w6'),row(1200,1250,'scout','s7'),row(1210,1250,'scout','s8'),row(1490,1510,'scourge','s9'),row(1501,1720,'marine','m10'),row(1800,1810,'zealot','z11')];
const b=api.createSim({version:79,seed,bots:['S','E','W']});let s=C.makeSession(api,id,{match,state:b,origin:{kind:'new-seed',artifactSha:null}}),caps={},trace=new Map,retrans=0,totalEvents=0;
for(let t=0;t<=target;t++){
 for(const p of plan.filter(r=>r.acceptedAt===t))C.enqueue(s,api,p.id,p.command);
 if(t===700||t===1201||t===1700){assert(C.enqueue(s,api,'w0',plan[0].command).duplicate);retrans++}
 if(anchors.includes(t))caps[t]=C.checkpoint(s,api,id);
 if(t===target)break;
 const e=api.step(b,plan.filter(p=>p.command.tick===t+1).map(p=>p.command)),f=C.advanceOne(s,api);assert.equal(hash(b),hash(s.state));assert.equal(hash(e),hash(f));trace.set(s.state.tick,[hash(s.state),hash(f)]);totalEvents+=f.length;
}
const final=C.checkpoint(s,api,id),fullBytes=gz(final.raw);
let lastTail;
for(const t of anchors){
 const base=caps[t],packet=N.makeCommandTail(base,final,api,id,match),data=JSON.parse(packet.raw);let compared=0,t0=performance.now();
 let r=N.replayTail(base,packet.bytes,api,id,{tailSeal:packet.seal,targetSeal:final.seal,match,onStep:(state,e)=>{assert.deepEqual([hash(state),hash(e)],trace.get(state.tick),'tail step parity');compared++}});
 let wallMs=performance.now()-t0;assert.equal(r.checkpoint.raw,final.raw);assert.equal(compared,target-t);
 for(const p of plan)assert(C.enqueue(r.session,api,p.id,p.command).duplicate);
 assert(Object.is(r.session.commands.find(q=>q.id==='dir4').command.x,-0));
 const baseRestored=C.restore(base.raw,api,id,{seal:base.seal,match,tick:t}),baseBytes=gz(base.raw);
 out.tails.push({from:t,to:target,steps:r.steps,nEvents:r.nEvents,nTransient:r.nTransient,commandsTail:data.rows.length,baseQueued:baseRestored.commands.filter(q=>q.status==='queued').length,endQueued:r.session.commands.filter(q=>q.status==='queued').length,negativeZeroTail:data.zero.length,baseGzip:baseBytes,tailGzip:packet.bytes.length,fullGzip:fullBytes,idealTailOnly:rate(packet.bytes.length),idealBasePlusTail:rate(baseBytes+packet.bytes.length),idealFull:rate(fullBytes),localCatchupWithStrictTests_ms:wallMs,exact:true});
 lastTail={base,packet};
}
{
 const {base,packet}=lastTail,o={tailSeal:packet.seal,targetSeal:final.seal,match};
 chk('tailWrongBase',()=>N.replayTail(caps[600],packet.bytes,api,id,o),'tail-envelope');
 chk('tailWrongExpectedTarget',()=>N.replayTail(base,packet.bytes,api,id,{...o,targetSeal:'1'.repeat(64)}),'tail-envelope');
 let p=JSON.parse(packet.raw);p.rows.reverse();let bad=zlib.gzipSync(J(p));chk('tailReorder',()=>N.replayTail(base,bad,api,id,{...o,tailSeal:C.sha(bad)}),'tail-sequence');
 p=JSON.parse(packet.raw);p.rows.pop();bad=zlib.gzipSync(J(p));chk('tailOmitLastCommandEvenWithRehash',()=>N.replayTail(base,bad,api,id,{...o,tailSeal:C.sha(bad)}),'tail-target');
}
const recordCommands=plan.map(p=>p.command).filter(c=>c.tick<=target).sort((a,b)=>a.tick-b.tick);
const official=V.verifyRecord(J({version:79,seed,bots:['S','E','W'],commands:recordCommands,ticks:target,digest:api.digest(s.state)}));assert.equal(official.ok,true,J(official));out.fresh={seed,target,totalEvents,official,sameIdRetransmit:retrans,finalStateDigest:api.digest(s.state),finalSeal:final.seal,endQueue:s.commands.filter(q=>q.status==='queued').map(q=>[q.sequence,q.id,q.command.tick]),ledger:C.audit(s,api)};
console.log(JSON.stringify(out,null,2));
