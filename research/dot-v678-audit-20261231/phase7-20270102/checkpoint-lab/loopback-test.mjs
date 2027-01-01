// Node20, local TCP reconnect experiment. Inputs are generated or previous public research fixtures.
import fs from'node:fs';import path from'node:path';import v8 from'node:v8';import zlib from'node:zlib';import assert from'node:assert/strict';import {pathToFileURL}from'node:url';import {execFileSync}from'node:child_process';import * as C from'./checkpoint.mjs';import * as D from'./delta-tail.mjs';import * as T from'./loopback-transport.mjs';
const root=path.resolve(process.argv[2]),fixtures=path.resolve(process.argv[3]),prior=JSON.parse(fs.readFileSync(process.argv[4],'utf8'));
for(const [p,h]of prior.manifest)assert.equal(C.sha(fs.readFileSync(path.join(root,p))),h);
const id=C.runtimeIdentity(prior.manifest,execFileSync('git',['-C',root,'rev-parse','HEAD']).toString().trim());id.engine.execSha=C.sha(fs.readFileSync(process.execPath));assert.deepEqual(id,prior.identity);
const imp=p=>import(pathToFileURL(path.join(root,'dev02-four-seats',p)).href),S=await imp('sim.mjs'),D0=await imp('defense-tower.mjs'),P=await imp('special-powers.mjs'),V=await imp('verify-record.mjs'),api={...S,towerSpec:D0.towerSpec,SPECIAL_POWER_COSTS:P.SPECIAL_POWER_COSTS};
const J=JSON.stringify,H=C.strictHash,sha=C.sha,gz=x=>zlib.gzipSync(x,{level:6});
const pad=k=>api.padsFor(79).findIndex(p=>p.kind===k),seed=7829,match='loopback-tail-7829',to=1800;
const cmd=(a,t,k,id)=>({accepted:a,id,command:{tick:t,seat:'N',type:'shop',index:pad(k)}});
const plan=[cmd(0,1,'warbringer','w0'),cmd(380,650,'scout','s1'),cmd(600,800,'wraith','w2'),cmd(660,661,'hydralisk','h3'),{accepted:700,id:'dir4',command:{tick:701,seat:'N',type:'dir',x:-0,z:0}},cmd(800,840,'hydralisk','h5'),cmd(805,850,'warbringer','w6'),cmd(1200,1250,'scout','s7'),cmd(1210,1250,'scout','s8'),cmd(1490,1510,'scourge','s9'),cmd(1501,1720,'marine','m10'),cmd(1800,1810,'zealot','z11')];
let state=api.createSim({version:79,seed,bots:['S','E','W']}),author=C.makeSession(api,id,{match,state,origin:{kind:'new-seed',artifactSha:null}}),base,trace=new Map,allEvents=0;
for(let t=0;t<=to;t++){for(const x of plan.filter(y=>y.accepted===t))C.enqueue(author,api,x.id,x.command);if(t===1200)base=C.checkpoint(author,api,id);if(t===to)break;const a=api.step(state,plan.filter(x=>x.command.tick===t+1).map(x=>x.command)),b=C.advanceOne(author,api);assert.equal(H(state),H(author.state));assert.equal(H(a),H(b));trace.set(author.state.tick,[H(author.state),H(b)]);allEvents+=a.length}
const target=C.checkpoint(author,api,id),tail=D.makeCommandTail(base,target,api,id,match),legal=V.verifyRecord(J({version:79,seed,bots:['S','E','W'],commands:plan.map(x=>x.command).filter(c=>c.tick<=to).sort((a,b)=>a.tick-b.tick),ticks:to,digest:api.digest(state)}));assert(legal.ok);
const fixtureName='F79_seed193_natural_26146_live1500.v8.gz',fixtureBytes=fs.readFileSync(path.join(fixtures,fixtureName)),largeState=v8.deserialize(zlib.gunzipSync(fixtureBytes)),bigMatch='loopback-delta-1500',big=C.makeSession(api,id,{match:bigMatch,state:largeState,origin:{kind:'archived-state',artifactSha:sha(fixtureBytes)}});
const bigBase=C.checkpoint(big,api,id);for(let i=0;i<30;i++)C.advanceOne(big,api);const bigTarget=C.checkpoint(big,api,id),delta=D.makeDelta(bigBase,bigTarget);
const totals={identity:id,scope:'localhost TCP ephemeral loopback only; application-level pacing both directions; generated AI/human control and research fixture; not real network multiplayer, auth or fog',source:{legal,generatedTick:to,generatedEvents:allEvents,largeFixture:fixtureName,largeFixtureSha:sha(fixtureBytes),largeFrom:bigBase.tick,largeTo:bigTarget.tick,largeUnits:big.state.units.length,baseTailGzip:gz(base.raw).length,fullTailTargetGzip:gz(target.raw).length,commandTail:tail.bytes.length,largeBaseFullGzip:gz(bigBase.raw).length,largeTargetFullGzip:gz(bigTarget.raw).length,keyedDelta:delta.bytes.length},profiles:[]};
const DF=(g,seq,kind,b,c,body,m)=>T.dataFrame({generation:g,sequence:seq,kind,match:m,base:b,target:c},body);
const wrap=(f,cut,dropAck=false)=>({frame:f,...cut===undefined?{}:{cut},...dropAck?{dropAck}:{} });
const ackStatuses=x=>x.serverFrames.map(r=>r.partial?'partial':r.ackCode??r.ackStatus);
function verifyTransport(q){
 assert.equal(q.serverSocket.bytesWritten,q.clientSocket.bytesRead);assert.equal(q.clientSocket.bytesWritten,q.serverSocket.bytesRead);
 assert.equal(q.serverSocket.bytesWritten,q.serverFrames.reduce((n,x)=>n+x.wireBytes,0));
 assert.equal(q.serverSocket.bytesRead,q.helloWire+q.serverFrames.reduce((n,x)=>n+(x.ackWire??0),0));
 assert.equal(q.serverSocket.frameReaderBytes,q.serverSocket.bytesRead);assert.equal(q.clientSocket.frameReaderBytes,q.clientSocket.bytesRead);
 // Actual wire includes project framing and control (not TCP/IP overhead). Application pacing check allows timer jitter.
 for(const f of q.serverFrames)assert(f.sendMs+3>=f.wireBytes*8/(q.profileMbit*1000),'line-pacing lower bound');
 for(const f of q.clientFrames){if(f.status==='applied')assert.equal(f.after.commits,f.before.commits+1);else assert.deepEqual(f.before,f.after,'rejection/duplicate must be atomic')}
}
function finish(receiver,cp,match,ref){
 assert.equal(receiver.current.raw,cp.raw);assert.equal(receiver.current.seal,cp.seal);assert.equal(H(receiver.session),H(ref));assert.deepEqual(C.audit(receiver.session,api),C.audit(ref,api));
 const a=C.restore(cp.raw,api,id,{seal:cp.seal,match,tick:cp.tick}),b=receiver.session;
 let count=0,transient=0,steps=0;
 for(let j=0;j<30;j++){const e=C.advanceOne(a,api),f=C.advanceOne(b,api);assert.equal(H(e),H(f));assert.equal(H(a.state),H(b.state));assert.equal(a.head,b.head);count+=e.length;transient+=e.filter(x=>x.transient).length;steps++}
 return {steps,orderedEvents:count,transient,finalDigest:api.digest(a.state),finalStateSha:H(a.state),ledger:C.audit(a,api),completeSessionSha:H(a),endQueue:b.commands.filter(x=>x.status==='queued').length};
}
for(const rate of [1,3]){
 const rec=new T.Receiver({api,identity:id,match,targets:new Map([[base.tick,base.seal],[target.tick,target.seal]]),base,trace}),frames=[];
 const good1=DF(1,1,'tail',base,target,tail.bytes,match);
 // Actual partial TCP body followed by close. No whole DATA or ACK can be processed.
 let f=await T.exchange(rec,rate,1,[wrap(good1,good1.bytes.length-tail.bytes.length+Math.floor(tail.bytes.length/2))]);
 verifyTransport(f);assert.equal(f.clientError,'truncated-frame');assert.deepEqual(f.startTip,f.endTip);frames.push({name:'mid-body-cut',...f});
 const good=DF(2,1,'tail',base,target,tail.bytes,match),ahead=DF(2,2,'tail',base,target,tail.bytes,match),badBytes=Buffer.from(tail.bytes);badBytes[badBytes.length>>1]^=4;
 const corrupt=T.frame({...good.header},badBytes); // Same declared checksum, corrupt body.
 const conflict=DF(2,1,'tail',base,target,badBytes,match); // Reused sequence with different bytes.
 const unknow=DF(2,1,'tail',base,{...target,seal:'0'.repeat(64)},tail.bytes,match);
 f=await T.exchange(rec,rate,2,[wrap(good1),wrap(ahead),wrap(unknow),wrap(corrupt),wrap(good),wrap(good),wrap(conflict)]);
 verifyTransport(f);assert.deepEqual(ackStatuses(f),['stale-generation','out-of-order','untrusted-target','body-sha','applied','already-accepted-sequence','sequence-conflict']);
 assert.equal(rec.commits,1);assert.equal(rec.tailSteps,600);frames.push({name:'reconnect-and-invalid-frames',...f});
 const again=DF(3,1,'tail',base,target,tail.bytes,match);
 f=await T.exchange(rec,rate,3,[wrap(again)]);verifyTransport(f);assert.deepEqual(ackStatuses(f),['no-reapply']);assert.equal(rec.commits,1);assert.equal(rec.tailSteps,600);frames.push({name:'new-generation-reoffer-idempotent-control',...f});
 // A receiver that already has the verified base can use a delta; same receiver rejects byte corruption before commit.
 const largeRec=new T.Receiver({api,identity:id,match:bigMatch,targets:new Map([[bigBase.tick,bigBase.seal],[bigTarget.tick,bigTarget.seal]]),base:bigBase}),goodD=DF(1,1,'delta',bigBase,bigTarget,delta.bytes,bigMatch),flip=Buffer.from(delta.bytes);flip[flip.length>>1]^=1;
 f=await T.exchange(largeRec,rate,1,[wrap(T.frame({...goodD.header},flip)),wrap(goodD,undefined,true)]);
 verifyTransport(f);assert.deepEqual(ackStatuses(f),['body-sha','ack-missing']);assert.equal(f.clientFrames[1].status,'applied');assert.equal(largeRec.commits,1);frames.push({name:'large-delta-corruption-then-actual-ack-drop',...f});
 const reoffer=DF(2,1,'delta',bigBase,bigTarget,delta.bytes,bigMatch),rollback=DF(2,2,'full',null,bigBase,gz(bigBase.raw),bigMatch);f=await T.exchange(largeRec,rate,2,[wrap(reoffer),wrap(rollback)]);verifyTransport(f);assert.deepEqual(ackStatuses(f),['no-reapply','rollback']);assert.equal(largeRec.commits,1);frames.push({name:'ack-loss-reconnect-and-rollback',...f});
 // No matching base at receiver: no speculative delta decoding. Sender falls back to full at same sequence.
 const emptyReceiver=new T.Receiver({api,identity:id,match:bigMatch,targets:new Map([[bigBase.tick,bigBase.seal],[bigTarget.tick,bigTarget.seal]])}),full=DF(1,1,'full',null,bigTarget,gz(bigTarget.raw),bigMatch);
 f=await T.exchange(emptyReceiver,rate,1,[wrap(goodD),wrap(full)]);
 verifyTransport(f);assert.deepEqual(ackStatuses(f),['missing-base','applied']);assert.equal(emptyReceiver.commits,1);frames.push({name:'missing-base-full-fallback',...f});
 const tailCheck=finish(rec,target,match,author),deltaCheck=finish(largeRec,bigTarget,bigMatch,big),fallbackCheck=finish(emptyReceiver,bigTarget,bigMatch,big);assert.equal(deltaCheck.completeSessionSha,fallbackCheck.completeSessionSha);
 totals.profiles.push({rate,connections:frames,tailApplication:{steps:rec.tailSteps,events:rec.tailEvents,afterDuplicateCommits:rec.commits,continuation:tailCheck},deltaContinuation:deltaCheck,fullFallbackContinuation:fallbackCheck,
  actualDown:frames.reduce((n,x)=>n+x.serverSocket.bytesWritten,0),actualUp:frames.reduce((n,x)=>n+x.clientSocket.bytesWritten,0)});
}
assert.equal(totals.profiles[0].tailApplication.continuation.completeSessionSha,totals.profiles[1].tailApplication.continuation.completeSessionSha);
assert.equal(totals.profiles[0].deltaContinuation.completeSessionSha,totals.profiles[1].deltaContinuation.completeSessionSha);
console.log(JSON.stringify(totals,null,2));
