// Negotiated localhost recovery: 3 measured candidate sets, retained base challenges & controls.
import fs from'node:fs';import path from'node:path';import v8 from'node:v8';import zlib from'node:zlib';import assert from'node:assert/strict';import {pathToFileURL}from'node:url';import {execFileSync}from'node:child_process';import *as C from'./checkpoint.mjs';import *as L from'./loopback-transport.mjs';import *as H from'./hello-planner.mjs';
const root=path.resolve(process.argv[2]),fixtures=path.resolve(process.argv[3]),prior=JSON.parse(fs.readFileSync(process.argv[4],'utf8'));
for(const [p,h]of prior.manifest)assert.equal(C.sha(fs.readFileSync(path.join(root,p))),h);
const id=C.runtimeIdentity(prior.manifest,execFileSync('git',['-C',root,'rev-parse','HEAD']).toString().trim());id.engine.execSha=C.sha(fs.readFileSync(process.execPath));assert.deepEqual(id,prior.identity);
const imp=p=>import(pathToFileURL(path.join(root,'dev02-four-seats',p)).href),S=await imp('sim.mjs'),D=await imp('defense-tower.mjs'),P=await imp('special-powers.mjs'),V=await imp('verify-record.mjs'),api={...S,towerSpec:D.towerSpec,SPECIAL_POWER_COSTS:P.SPECIAL_POWER_COSTS};
const J=JSON.stringify,hash=C.strictHash,sha=C.sha,pad=k=>api.padsFor(79).findIndex(p=>p.kind===k),match='hello-legal-7829',seed=7829;
const cmd=(a,t,k,id)=>({accepted:a,id,command:{tick:t,seat:'N',type:'shop',index:pad(k)}});
const plan=[cmd(0,1,'warbringer','w0'),cmd(380,650,'scout','s1'),cmd(600,800,'wraith','w2'),cmd(660,661,'hydralisk','h3'),{accepted:700,id:'dir4',command:{tick:701,seat:'N',type:'dir',x:-0,z:0}},cmd(800,840,'hydralisk','h5'),cmd(805,850,'warbringer','w6'),cmd(1200,1250,'scout','s7'),cmd(1210,1250,'scout','s8'),cmd(1490,1510,'scourge','s9'),cmd(1501,1720,'marine','m10'),cmd(1800,1810,'zealot','z11')];
let state=api.createSim({version:79,seed,bots:['S','E','W']}),p=C.makeSession(api,id,{match,state,origin:{kind:'new-seed',artifactSha:null}}),checkpoints={},refs={},trace=new Map;
for(let t=0;t<=1800;t++){for(const x of plan.filter(y=>y.accepted===t))C.enqueue(p,api,x.id,x.command);if([1200,1201,1800].includes(t)){checkpoints[t]=C.checkpoint(p,api,id);refs[t]=structuredClone(p)}if(t===1800)break;
 let e=api.step(state,plan.filter(x=>x.command.tick===t+1).map(x=>x.command)),f=C.advanceOne(p,api);assert.equal(hash(state),hash(p.state));assert.equal(hash(e),hash(f));trace.set(p.state.tick,[hash(p.state),hash(f)]);
}
const legal=V.verifyRecord(J({version:79,seed,bots:['S','E','W'],commands:plan.map(x=>x.command).filter(c=>c.tick<=1800).sort((a,b)=>a.tick-b.tick),ticks:1800,digest:api.digest(state)}));assert(legal.ok);
const name='F79_seed193_natural_26146_live1500.v8.gz',raw=fs.readFileSync(path.join(fixtures,name)),bmatch='hello-1500',bstate=v8.deserialize(zlib.gunzipSync(raw)),big=C.makeSession(api,id,{match:bmatch,state:bstate,origin:{kind:'archived-state',artifactSha:sha(raw)}}),bbase=C.checkpoint(big,api,id),btrace=new Map;
for(let i=0;i<30;i++){let e=C.advanceOne(big,api);btrace.set(big.state.tick,[hash(big.state),hash(e)])}
const btarget=C.checkpoint(big,api,id);
const cases=[
 {name:'legal-short-1',match,base:checkpoints[1200],target:checkpoints[1201],ref:refs[1201],trace},
 {name:'legal-long-600',match,base:checkpoints[1200],target:checkpoints[1800],ref:refs[1800],trace},
 {name:'large-30',match:bmatch,base:bbase,target:btarget,ref:structuredClone(big),trace:btrace}
];
for(const c of cases)c.prepared=H.calibrate({api,identity:id,...c,repeats:3});
const report={identity:id,scope:'only trusted-authority localhost recovery, no Internet deployment, privacy filters or authentication; nonce hash proves exact base possession within lab only; 1/3Mbit/s app-layer pacing',legal,largeFixtureSha:sha(raw),calibrations:cases.map(c=>({name:c.name,from:c.base.tick,to:c.target.tick,units:c.ref.state.units.length,proofSamples_ms:c.prepared.proofSamples_ms,entries:[c.prepared.full,...c.prepared.alternate].map(x=>({kind:x.kind,payloadBytes:x.bytes.length,buildMs:x.buildMs,validationSamples_ms:x.validationSamples_ms,validationMedian_ms:x.validationMs,proofCpuMs:x.proofCpuMs,cached:x.cached,events:x.events}))})),exchanges:[],rules:{cost:'serialized predicted data+plan+ACK and if needed challenge+proof bytes *8/(Mbit*1000) + measured local median validation + base proof CPU (+build if uncached); common HELLO not ranked; within2ms prefer full, then delta, then tail',retainedMaxAge:900}};
const actor=(c,{have=true,maxBaseAge=900}={})=>({r:new L.Receiver({api,identity:id,match:c.match,targets:new Map([[c.base.tick,c.base.seal],[c.target.tick,c.target.seal]]),base:have?c.base:null,trace:c.trace}),a:new H.Authority({identity:id,match:c.match,prepared:c.prepared,maxBaseAge})});
function finish(c,r){
 assert.equal(r.current.raw,c.target.raw);assert.equal(hash(r.session),hash(c.ref));assert.deepEqual(C.audit(r.session,api),C.audit(c.ref,api));
 let a=structuredClone(c.ref),b=structuredClone(r.session),n=0;
 for(let i=0;i<15;i++){let e=C.advanceOne(a,api),f=C.advanceOne(b,api);assert.equal(hash(e),hash(f));assert.equal(hash(a.state),hash(b.state));assert.equal(a.head,b.head);n+=e.length}
 return {steps:15,orderedEvents:n,afterDigest:api.digest(a.state),afterStateSha:hash(a.state),afterSessionSha:hash(a),ledger:C.audit(a,api),tailSteps:r.tailSteps,tailEvents:r.tailEvents};
}
async function run(name,c,x,rate,g,opts,expect){
 const q=await H.negotiate(x.a,x.r,rate,g,opts);const choice=q.decision.kind;
 if(expect.kind)assert.equal(choice,expect.kind,name);
 if(expect.reason)assert.equal(q.decision.reason,expect.reason,name);
 if(Object.hasOwn(expect,'proof'))assert.equal(q.decision.proofValid,expect.proof,name);
 if(expect.cost){const min=Math.min(...q.decision.costs.map(z=>z.score_ms)),tied=q.decision.costs.filter(z=>z.score_ms<=min+2);const order=['full','delta','tail'];const wanted=tied.sort((a,b)=>order.indexOf(a.kind)-order.indexOf(b.kind))[0];assert.equal(choice,wanted.kind,name)}
 for(const row of q.client)if(row.status==='applied')assert.equal(row.after.commits,row.before.commits+1);else assert.deepEqual(row.after,row.before,name+' atomic');
 if(choice==='reject'||choice==='current'){assert.equal(q.data.length,0);assert.deepEqual(q.startTip,q.endTip,name+' no data mutation')}
 if(expect.inject)assert.deepEqual(q.client.map(z=>z.status),['rejected','applied','duplicate']);
 if(expect.inject)assert.equal(q.client[0].code,'out-of-order');
 if(['full','delta','tail'].includes(choice)){assert.equal(q.client.filter(z=>z.status==='applied').length,1);assert.equal(q.data.length,expect.inject?3:1)}
 let after=null;if(choice!=='reject')after=finish(c,x.r);
 report.exchanges.push({name,case:c.name,...q,after});return q;
}
let savedProof;
for(const rate of [1,3]){
 const short=actor(cases[0]),q=await run('short-cost-select',cases[0],short,rate,1,{inject:rate===1},{cost:true,inject:rate===1});
 assert(q.proofAttempt?.valid,'short must reuse verified base');if(rate===1)savedProof=q.proofAttempt;
 await run('current-no-data',cases[0],short,rate,2,{}, {kind:'current',reason:'already-current',proof:true});
 await run('stale-hello',cases[0],short,rate,3,{hello:{generation:1}}, {kind:'reject',reason:'stale-hello'});
 await run('long-cost-select',cases[1],actor(cases[1]),rate,1,{}, {cost:true});
 await run('large-cost-select',cases[2],actor(cases[2]),rate,1,{}, {cost:true});
 const q2=await run('missing-base-full-direct',cases[2],actor(cases[2],{have:false}),rate,1,{}, {kind:'full',reason:'no-base'});
 assert.equal(q2.proofAttempt,null);assert.equal(q2.data.length,1);
}
const c=cases[0],long=cases[1],have={seal:c.base.seal,tick:c.base.tick};
await run('expired-retained-base',long,actor(long,{maxBaseAge:100}),1,1,{}, {kind:'full',reason:'expired-base'});
await run('unknown-base-claim',c,actor(c,{have:false}),1,1,{hello:{have:{seal:'f'.repeat(64),tick:c.base.tick}}}, {kind:'full',reason:'unknown-base'});
await run('forged-known-base-fallback',c,actor(c,{have:false}),1,1,{hello:{have,codecs:['full','tail']},proofOverride:{proof:'0'.repeat(64)}}, {kind:'full',reason:'proof-failed-fallback',proof:false});
let replay=await run('replayed-old-proof-fallback',c,actor(c,{have:false}),1,1,{hello:{have,codecs:['full','tail']},proofOverride:{nonce:savedProof.nonce,proof:savedProof.proof}}, {kind:'full',reason:'proof-failed-fallback',proof:false});
assert.notEqual(replay.proofAttempt.nonce,savedProof.nonce);
await run('wrong-engine-no-full',c,actor(c),1,1,{hello:{identity:{...id,engine:prior.checks.actualEngineProbe.other.engine}}}, {kind:'reject',reason:'engine-mismatch'});
await run('wrong-source-no-full',c,actor(c),1,1,{hello:{identity:{...id,source:{...id.source,manifestSha:'e'.repeat(64)}}}}, {kind:'reject',reason:'source-mismatch'});
await run('no-full-codec-without-base',c,actor(c,{have:false}),1,1,{hello:{codecs:['tail','delta']}}, {kind:'reject',reason:'no-compatible-codec'});
await run('only-full-codec',c,actor(c),1,1,{hello:{codecs:['full']}}, {kind:'full',reason:'minimum-cost'});
await run('forged-base-no-full-reject',c,actor(c,{have:false}),1,1,{hello:{have,codecs:['tail','delta']},proofOverride:{proof:'0'.repeat(64)}}, {kind:'reject',reason:'proof-failed-no-full',proof:false});
await run('forged-current-no-proof',c,actor(c,{have:false}),1,1,{hello:{have:{seal:c.target.seal,tick:c.target.tick}},proofOverride:{proof:'0'.repeat(64)}}, {kind:'full',reason:'proof-failed-fallback',proof:false});
report.summary={connections:report.exchanges.length,dataFrames:report.exchanges.reduce((n,x)=>n+x.data.length,0),applied:report.exchanges.reduce((n,x)=>n+x.client.filter(r=>r.status==='applied').length,0),zeroData:report.exchanges.filter(x=>!x.data.length).length,fullDirectWithoutDelta:report.exchanges.filter(x=>x.name==='missing-base-full-direct').map(x=>({rate:x.rate,actualDown:x.socket.serverDown,bodyBytes:x.data[0].bodyBytes,dataFrames:x.data.length}))};
console.log(JSON.stringify(report));
