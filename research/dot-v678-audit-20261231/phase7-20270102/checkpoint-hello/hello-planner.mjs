// HELLO negotiation, proof of exact base bytes and cost-risk planner. Loopback research only.
import net from'node:net';import {once}from'node:events';import {randomBytes}from'node:crypto';import {setTimeout as sleep}from'node:timers/promises';import {gzipSync,gunzipSync}from'node:zlib';import *as C from'./checkpoint.mjs';import *as D from'./delta-tail.mjs';import *as L from'./loopback-transport.mjs';
const J=JSON.stringify,sha=C.sha,eq=(a,b)=>J(a)===J(b),I=(x,lo=0)=>Number.isSafeInteger(x)&&x>=lo,hex=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x),CODECS=['full','delta','tail'];
const O=x=>x&&typeof x==='object'&&!Array.isArray(x),fields=(x,k)=>O(x)&&Object.keys(x).length===k.length&&k.every(q=>Object.hasOwn(x,q));
const ck=(x,c)=>{if(!x)throw Object.assign(Error(c),{code:c})};
const bodyHash=b=>sha(b);
const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
// An unkeyed, nonce-bound full-byte possession check for already-trusted authorities.
// It is NOT identity authentication, an anti-cheat mechanism, or a substitute for signed metadata.
function proofOf(cp,ch){return sha(Buffer.concat([Buffer.from(J(['bc-authority-base-proof-v1',ch.match,ch.generation,ch.nonce,ch.base,ch.tick])),Buffer.from(cp.raw)]))}
export function calibrate({api,identity,match,base,target,trace=null,repeats=3}){
 const make=(kind,b,producer)=>{
  let t=performance.now(),x=producer(),buildMs=performance.now()-t,times=[],events=null;
  for(let i=0;i<repeats;i++){t=performance.now();let q;
    if(kind==='full'){const raw=gunzipSync(x.bytes,{maxOutputLength:C.MAX}).toString('utf8');q=C.restore(raw,api,identity,{seal:target.seal,match,tick:target.tick})}
    else if(kind==='delta'){const reread=D.restoreDelta(b,x.bytes,{packetSeal:x.seal,targetSeal:target.seal});q=C.restore(reread.raw,api,identity,{seal:reread.seal,match,tick:target.tick})}
    else {let r=D.replayTail(b,x.bytes,api,identity,{tailSeal:x.seal,targetSeal:target.seal,match,onStep:(s,e)=>{if(trace){const o=trace.get(s.tick);ck(o&&C.strictHash(s)===o[0]&&C.strictHash(e)===o[1],'oracle')}}});q=r.session;events={steps:r.steps,events:r.nEvents}}
    C.audit(q,api);times.push(performance.now()-t);
    ck(C.checkpoint(q,api,identity).raw===target.raw,'calibration-exact');
  }
  return {kind,base:b,target,bytes:x.bytes,sha:bodyHash(x.bytes),buildMs,validationSamples_ms:times,validationMs:median(times),events,cached:true};
 };
 let full=make('full',null,()=>{let bytes=gzipSync(target.raw,{level:6});return {bytes,seal:sha(bytes)}});
 let alternate=[],proofSamples=[];
 if(base){
  const ch={type:'challenge',match,generation:1,nonce:'a'.repeat(64),base:base.seal,tick:base.tick};
  for(let i=0;i<repeats;i++){let t=performance.now();C.restore(base.raw,api,identity,{seal:base.seal,match,tick:base.tick});const client=proofOf(base,ch),server=proofOf(base,ch);ck(client===server,'proof-calibration');proofSamples.push(performance.now()-t)}
  alternate.push(make('delta',base,()=>D.makeDelta(base,target)));if(target.tick-base.tick<=3600)alternate.push(make('tail',base,()=>D.makeCommandTail(base,target,api,identity,match)));
  for(const c of alternate)c.proofCpuMs=median(proofSamples);
 }
 full.proofCpuMs=0;
 return {full,alternate,base,target,proofSamples_ms:proofSamples};
}
function challengePayload(h,b,nonce){return {type:'challenge',match:h.match,generation:h.generation,nonce,base:b.seal,tick:b.tick}}
function proofPayload(ch,hash){return {type:'proof',match:ch.match,generation:ch.generation,nonce:ch.nonce,base:ch.base,proof:hash}}
function planHeader(h,kind,candidate,target,reason){return {type:'plan',generation:h.generation,match:h.match,kind,base:candidate?.base?.seal??null,target:target.seal,tick:target.tick,reason}}
function costs(c,h,rate){
 const dat=L.dataFrame({generation:h.generation,sequence:1,match:h.match,kind:c.kind,base:c.base,target:c.target},c.bytes).bytes.length;
 const ack=L.frame({type:'ack',generation:h.generation,sequence:1,status:'applied',code:null,commits:1,tip:c.target.seal}).bytes.length;
 const plan=L.frame(planHeader(h,c.kind,c,c.target,'minimum-cost')).bytes.length;
 let proof=0;if(c.base){const ch=challengePayload(h,c.base,'0'.repeat(64));proof=L.frame(ch).bytes.length+L.frame(proofPayload(ch,'0'.repeat(64))).bytes.length}
 const wire=dat+ack+plan+proof,transferMs=wire*8/(rate*1000),buildMs=c.cached?0:c.buildMs,score=transferMs+c.validationMs+buildMs+(c.proofCpuMs??0);
 return {kind:c.kind,bodyBytes:c.bytes.length,dataWireBytes:dat,controlWireEstimate:ack+plan+proof,totalWireEstimate:wire,transferMs,validationMs:c.validationMs,proofCpuMs:c.proofCpuMs??0,buildMs,score_ms:score};
}
export class Authority{
 constructor({identity,match,prepared,maxBaseAge=900}){this.identity=identity;this.match=match;this.prepared=prepared;this.maxBaseAge=maxBaseAge;this.latest=0;this.pending=null}
 begin(h,rate){
  this.pending=null;const reject=reason=>({kind:'reject',reason,costs:[],challenge:null,entry:null});
  if(!fields(h,['type','version','generation','match','targetTick','identity','codecs','have','bodyBytes'])||h.type!=='hello-v2'||h.version!==1||h.bodyBytes!==0||!I(h.generation,1)||h.match!==this.match||h.targetTick!==this.prepared.target.tick||!Array.isArray(h.codecs)||h.codecs.some(x=>!CODECS.includes(x))||new Set(h.codecs).size!==h.codecs.length||!(h.have===null||(fields(h.have,['seal','tick'])&&hex(h.have.seal)&&I(h.have.tick))))return reject('hello-shape');
  if(h.generation<=this.latest)return reject('stale-hello');this.latest=h.generation;
  if(!eq(h.identity?.source,this.identity.source))return reject('source-mismatch');
  if(!eq(h.identity?.engine,this.identity.engine))return reject('engine-mismatch');
  if(!eq(h.identity,this.identity))return reject('identity-shape');
  const target=this.prepared.target,full=h.codecs.includes('full')?this.prepared.full:null;
  let base=null,reason='no-base';
  if(h.have){
    if(h.have.seal===target.seal&&h.have.tick===target.tick){base=target;reason='current-offer'}
    else if(this.prepared.base&&h.have.seal===this.prepared.base.seal&&h.have.tick===this.prepared.base.tick){
      if(target.tick-h.have.tick<=this.maxBaseAge){base=this.prepared.base;reason='known-base'}else reason='expired-base';
    }else reason='unknown-base';
  }
  if(base===target){const challenge=challengePayload(h,base,randomBytes(32).toString('hex'));this.pending={h,base,challenge,selected:{kind:'current',entry:null,costs:[]},full};return {kind:'challenge',reason,costs:[],challenge,entry:null}}
  const candidates=full?[full]:[];
  if(base)candidates.push(...this.prepared.alternate.filter(c=>h.codecs.includes(c.kind)&&c.base.seal===base.seal));
  if(!candidates.length)return reject('no-compatible-codec');
  // Tie scores within 2ms prefer full, then delta, then tail. This is a bounded cost heuristic,
  // not a performance guarantee or measured Internet latency.
  const cv=candidates.map(c=>({entry:c,...costs(c,h,rate)}));cv.sort((a,b)=>a.score_ms-b.score_ms||CODECS.indexOf(a.kind)-CODECS.indexOf(b.kind));
  const best=cv[0].score_ms,chosen=cv.filter(x=>x.score_ms-best<=2).sort((a,b)=>CODECS.indexOf(a.kind)-CODECS.indexOf(b.kind))[0];
  const cs=cv.map(({entry,...x})=>x),selected={kind:chosen.kind,entry:chosen.entry,costs:cs};
  if(!chosen.entry.base)return {...selected,reason:base?'minimum-cost':reason,challenge:null};
  const challenge=challengePayload(h,base,randomBytes(32).toString('hex'));this.pending={h,base,challenge,selected,full};return {kind:'challenge',reason:'candidate-requires-base-proof',costs:cs,challenge,entry:null};
 }
 finish(proof){
  const p=this.pending;ck(p,'no-challenge');this.pending=null;let {challenge:h,base,selected,full}=p;
  const ok=fields(proof,['type','match','generation','nonce','base','proof','bodyBytes'])&&proof.type==='proof'&&proof.bodyBytes===0&&proof.match===h.match&&proof.generation===h.generation&&proof.nonce===h.nonce&&proof.base===h.base&&hex(proof.proof)&&proof.proof===proofOf(base,h);
  if(ok)return {...selected,reason:selected.kind==='current'?'already-current':'minimum-cost-proven-base',proofValid:true,challenge:null};
  if(full)return {kind:'full',reason:'proof-failed-fallback',entry:full,costs:selected.costs,proofValid:false,challenge:null};
  return {kind:'reject',reason:'proof-failed-no-full',entry:null,costs:selected.costs,proofValid:false,challenge:null};
 }
}
const makeReader=s=>{const it=s[Symbol.asyncIterator]();let b=Buffer.alloc(0),end=false;
 async function take(n,clean=false){while(b.length<n&&!end){let r=await it.next();if(r.done){end=true;break}b=Buffer.concat([b,Buffer.from(r.value)])}if(b.length<n){if(clean&&!b.length)return null;ck(false,'incomplete-frame')}let q=b.subarray(0,n);b=b.subarray(n);return q}
 return async()=>{let prefix=await take(4,true);if(prefix===null)return null;let n=prefix.readUInt32BE();ck(n>=2&&n<=16384,'header-size');const raw=await take(n),h=JSON.parse(raw.toString('utf8'));ck(J(h)===raw.toString('utf8')&&I(h.bodyBytes)&&h.bodyBytes<=4*1024*1024,'header');let body=await take(h.bodyBytes),bytes=Buffer.concat([prefix,raw,body]);return {header:h,body,wireBytes:bytes.length,fingerprint:sha(bytes)}}};
async function pace(s,bytes,r){let t=performance.now();for(let i=0;i<bytes.length;i+=4096){let q=bytes.subarray(i,i+4096),wait=(i+q.length)*8/(r*1000)-(performance.now()-t);if(wait>0)await sleep(Math.ceil(wait));await new Promise((res,rej)=>s.write(q,e=>e?rej(e):res()))}return performance.now()-t}
function cpHave(rec){return rec.current?{seal:rec.current.seal,tick:rec.current.tick}:null}
export async function negotiate(authority,rec,rate,g,{hello={},proofOverride=null,inject=false}={}){
 rec.begin(g);const server=net.createServer();let ss,cs;
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 const got=once(server,'connection');cs=net.connect({host:'127.0.0.1',port:server.address().port});await once(cs,'connect');[ss]=await got;
 for(const s of [ss,cs]){s.setNoDelay(true);s.setTimeout(20000,()=>s.destroy(Error('timeout')))}
 const readS=makeReader(ss),readC=makeReader(cs),t0=performance.now(),out={rate,g,startTip:rec.tip(),controls:[],data:[],client:[],decision:null,proofAttempt:null};
 const send=async(s,f,dir)=>{const ms=await pace(s,f.bytes,rate);if(f.header.type!=='data')out.controls.push({dir,type:f.header.type,bytes:f.bytes.length,sendMs:ms});return ms};
 const worker=(async()=>{
  const h=(await readS()).header;let q=authority.begin(h,rate);out.hello={generation:h.generation,have:h.have,codecs:h.codecs,sourceMatch:eq(h.identity?.source,authority.identity.source),engineMatch:eq(h.identity?.engine,authority.identity.engine)};
  if(q.kind==='challenge'){const ch=q.challenge;await send(ss,L.frame(ch),'down');let p=(await readS()).header;q=authority.finish(p);out.proofAttempt={nonce:ch.nonce,replyNonce:p.nonce,proof:p.proof,valid:q.proofValid}};
  out.decision={kind:q.kind,reason:q.reason,costs:q.costs,proofValid:q.proofValid??null};
  if(q.kind==='reject'){await send(ss,L.frame({type:'reject',generation:h.generation,reason:q.reason}),'down');ss.end();return}
  await send(ss,L.frame(planHeader(h,q.kind,q.entry,authority.prepared.target,q.reason)),'down');
  if(q.kind==='current'){ss.end();return}
  const entry=q.entry,df=seq=>L.dataFrame({generation:h.generation,sequence:seq,match:h.match,kind:q.kind,base:entry.base,target:entry.target},entry.bytes);
  const good=df(1),frames=inject?[df(2),good,good]:[good];
  for(const e of frames){let a=performance.now(),sendMs=await send(ss,e,'down'),ack=await readS();ck(ack?.header.type==='ack'&&ack.header.sequence===e.header.sequence,'ack');out.data.push({kind:q.kind,sequence:e.header.sequence,bodyBytes:e.body.length,wireBytes:e.bytes.length,sendMs,roundTripMs:performance.now()-a,ackStatus:ack.header.status,ackCode:ack.header.code,ackWire:ack.wireBytes})}
  ss.end();
 })();
 const client=(async()=>{
  let h={type:'hello-v2',version:1,generation:g,match:rec.match,targetTick:authority.prepared.target.tick,identity:rec.identity,codecs:[...CODECS],have:cpHave(rec),...hello};await send(cs,L.frame(h),'up');let plan=null;
  for(;;){let f=await readC();if(f===null)break;const m=f.header;
    if(m.type==='challenge'){
     let base=rec.cache.get(m.base),value=null;if(base&&base.tick===m.tick&&sha(base.raw)===m.base){try{C.restore(base.raw,rec.api,rec.identity,{seal:base.seal,match:rec.match,tick:base.tick});value=proofOf(base,m)}catch{}}
     const p={...proofPayload(m,value),...proofOverride};await send(cs,L.frame(p),'up');
    }else if(m.type==='reject'){out.clientReject=m.reason}
    else if(m.type==='plan'){ck(m.generation===g&&m.match===rec.match&&rec.targets.get(m.tick)===m.target&&(m.kind==='current'||h.codecs.includes(m.kind)),'plan-untrusted');plan=m;if(m.kind==='current')ck(rec.current?.seal===m.target,'current-without-base')}
    else if(m.type==='data'){ck(plan&&m.kind===plan.kind&&m.base===plan.base&&m.target===plan.target&&m.tick===plan.tick,'unplanned-data');const r=rec.accept(f);out.client.push(r);
     await send(cs,L.frame({type:'ack',generation:g,sequence:m.sequence,status:r.status,code:r.code,commits:rec.commits,tip:rec.current?.seal??null}),'up')
    }else ck(false,'unknown-message');
  }cs.end();
 })();
 try{await Promise.all([worker,client]);out.socket={serverDown:ss.bytesWritten,clientDown:cs.bytesRead,serverUp:ss.bytesRead,clientUp:cs.bytesWritten};ck(out.socket.serverDown===out.socket.clientDown&&out.socket.serverUp===out.socket.clientUp,'wire-count');ck(out.socket.serverDown===out.controls.filter(x=>x.dir==='down').reduce((n,x)=>n+x.bytes,0)+out.data.reduce((n,x)=>n+x.wireBytes,0),'down-count');ck(out.socket.serverUp===out.controls.filter(x=>x.dir==='up').reduce((n,x)=>n+x.bytes,0),'up-count');out.endTip=rec.tip();out.totalMs=performance.now()-t0;return out}
 finally{ss?.destroy();cs?.destroy();await new Promise(r=>server.close(r))}
}
