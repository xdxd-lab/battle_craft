// Disposable localhost-only TCP research harness. No Internet listener, auth, multiplayer or game modifications.
import net from 'node:net';import {once}from'node:events';import {setTimeout as sleep}from'node:timers/promises';import {gunzipSync}from'node:zlib';import * as C from './checkpoint.mjs';import * as D from './delta-tail.mjs';
const J=JSON.stringify,sha=C.sha,MAX_HEADER=16384,MAX_BODY=4*1024*1024;
const fail=code=>{throw Object.assign(Error(code),{code})},ck=(r,c)=>{if(!r)fail(c)};
const int=(n,lo=0,hi=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
const hex=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const empty=Buffer.alloc(0);
const headerFields=(h,keys)=>h&&typeof h==='object'&&!Array.isArray(h)&&Object.keys(h).length===keys.length&&keys.every(k=>Object.hasOwn(h,k));
export function frame(header,body=empty){
 const h={...header,bodyBytes:body.length};const text=Buffer.from(J(h),'utf8');ck(text.length>=2&&text.length<=MAX_HEADER&&body.length<=MAX_BODY,'frame-size');
 const n=Buffer.alloc(4);n.writeUInt32BE(text.length);return {header:h,body,bytes:Buffer.concat([n,text,body])};
}
export function dataFrame({generation,sequence,match,kind,base,target},body){
 return frame({type:'data',generation,sequence,match,kind,base:base?.seal??null,tick:target.tick,target:target.seal,bodySha:sha(body)},body);
}
function reader(socket){
 const iter=socket[Symbol.asyncIterator]();let buf=empty,ended=false,wireRead=0;
 async function take(n,clean=false){
   while(buf.length<n&&!ended){let r;try{r=await iter.next()}catch(e){if(e.code==='ECONNRESET'){ended=true;break}throw e}
     if(r.done){ended=true;break}const chunk=Buffer.from(r.value);wireRead+=chunk.length;buf=Buffer.concat([buf,chunk]);
   }
   if(buf.length<n){if(clean&&buf.length===0)return null;fail('truncated-frame')}
   let v=buf.subarray(0,n);buf=buf.subarray(n);return v;
 }
 return {bytes:()=>wireRead,next:async()=>{
   const prefix=await take(4,true);if(prefix===null)return null;const n=prefix.readUInt32BE();
   ck(n>=2&&n<=MAX_HEADER,'header-size');const raw=await take(n),header=JSON.parse(raw.toString('utf8'));ck(J(header)===raw.toString('utf8')&&int(header.bodyBytes,0,MAX_BODY),'header-shape');
   const body=await take(header.bodyBytes);return {header,body,wireBytes:4+n+body.length,fingerprint:sha(Buffer.concat([prefix,raw,body]))}
 }};
}
// Rate limit at application payload level in each direction, with TCP loopback underneath.
async function pacedWrite(socket,bytes,mbps){
 ck([1,3].includes(mbps),'profile');const start=performance.now(),rate=mbps*1000000/8,unit=4096;let written=0;
 for(let a=0;a<bytes.length;a+=unit){let chunk=bytes.subarray(a,a+unit),deadline=start+(a+chunk.length)*1000/rate;
  const wait=deadline-performance.now();if(wait>0)await sleep(Math.ceil(wait)); 
  await new Promise((res,reject)=>socket.write(chunk,e=>e?reject(e):res()));written+=chunk.length;
 }
 return {written,ms:performance.now()-start};
}
export class Receiver {
 constructor({api,identity,match,targets,base=null,trace=null}){
   this.api=api;this.identity=identity;this.match=match;this.targets=targets;this.trace=trace;this.cache=new Map;this.current=null;this.session=null;this.generation=0;this.expected=1;this.seen=new Map;this.commits=0;this.tailSteps=0;this.tailEvents=0;this.history=[];
   if(base){this.session=C.restore(base.raw,api,identity,{seal:base.seal,match,tick:base.tick});this.current=base;this.cache.set(base.seal,base)}
 }
 begin(g){ck(int(g,this.generation+1)&&g===this.generation+1,'generation');this.generation=g;this.expected=1;this.seen.clear()}
 tip(){return {tick:this.current?.tick??null,seal:this.current?.seal??null,commits:this.commits,tailSteps:this.tailSteps}}
 accept(f){
   let h=f.header,start=performance.now(),before=this.tip();
   const result=(status,code=null)=>{const r={status,code,generation:h.generation,sequence:h.sequence,kind:h.kind,bodyBytes:f.body.length,wireBytes:f.wireBytes,before,after:this.tip(),validateMs:performance.now()-start};this.history.push(r);return r};
   if(!headerFields(h,['type','generation','sequence','match','kind','base','tick','target','bodySha','bodyBytes'])||h.type!=='data'||!int(h.generation,1)||!int(h.sequence,1)||!int(h.tick)||h.match!==this.match||!hex(h.target)||!hex(h.bodySha)||!['full','delta','tail'].includes(h.kind))return result('rejected','frame-shape');
   if(h.generation!==this.generation)return result('rejected','stale-generation');
   if(h.sequence<this.expected)return this.seen.get(h.sequence)===f.fingerprint?result('duplicate','already-accepted-sequence'):result('rejected','sequence-conflict');
   if(h.sequence>this.expected)return result('rejected','out-of-order');
   if(this.targets.get(h.tick)!==h.target)return result('rejected','untrusted-target');
   if(sha(f.body)!==h.bodySha)return result('rejected','body-sha');
   if(h.kind==='full'?h.base!==null:!hex(h.base))return result('rejected','base-shape');
   if(this.current&&h.tick<this.current.tick)return result('rejected','rollback');
   const finish=()=>{this.seen.set(h.sequence,f.fingerprint);this.expected++};
   if(this.current?.seal===h.target&&this.current.tick===h.tick){finish();return result('already-current','no-reapply')}
   const base=h.base===null?null:this.cache.get(h.base);
   if(h.kind!=='full'&&!base)return result('need-full','missing-base');
   let target,session,tail=null;
   try{
     if(h.kind==='full'){
       const raw=gunzipSync(f.body,{maxOutputLength:C.MAX}).toString('utf8');target={raw,seal:h.target,tick:h.tick};
       ck(sha(raw)===h.target,'target-sha');
       session=C.restore(raw,this.api,this.identity,{seal:h.target,match:h.match,tick:h.tick});
     }else if(h.kind==='delta'){
       target={...D.restoreDelta(base,f.body,{packetSeal:h.bodySha,targetSeal:h.target}),tick:h.tick};
       session=C.restore(target.raw,this.api,this.identity,{seal:h.target,match:h.match,tick:h.tick});
     }else{
       tail=D.replayTail(base,f.body,this.api,this.identity,{tailSeal:h.bodySha,targetSeal:h.target,match:h.match,onStep:(s,e)=>{
          if(this.trace){const row=this.trace.get(s.tick);ck(row&&row[0]===C.strictHash(s)&&row[1]===C.strictHash(e),'oracle-step')}
       }});
       target=tail.checkpoint;session=tail.session;ck(target.tick===h.tick,'tail-tick');
     }
     ck(target.seal===h.target&&target.tick===h.tick&&sha(target.raw)===h.target,'target-sha');
     C.audit(session,this.api);
   }catch(e){return result('rejected',e.code??e.constructor.name)}
   // Single local commit only after full frame, target, restore and paid-audit verification.
   this.current=target;this.session=session;this.cache.set(target.seal,target);this.commits++;if(tail){this.tailSteps+=tail.steps;this.tailEvents+=tail.nEvents}finish();return result('applied');
 }
}
export async function exchange(receiver,mbps,generation,plan){
 receiver.begin(generation);const server=net.createServer({allowHalfOpen:false});let ss,cs;
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 const got=once(server,'connection');const started=performance.now();const out={profileMbit:mbps,generation,startTip:receiver.tip(),serverFrames:[],clientFrames:[],clientError:null};
 const connect=net.connect({host:'127.0.0.1',port:server.address().port});cs=connect;await once(connect,'connect');[ss]=await got;
 for(const s of [ss,cs]){s.setNoDelay(true);s.setTimeout(20000,()=>s.destroy(new Error('local timeout')))}
 const sr=reader(ss),cr=reader(cs);
 const sender=(async()=>{
   const hello=await sr.next();ck(hello?.header.type==='hello'&&hello.header.generation===generation&&hello.header.match===receiver.match,'hello');
   out.hello=hello.header;out.helloWire=hello.wireBytes;
   for(const [index,p] of plan.entries()){let send=p.frame.bytes,cut=p.cut??null;if(cut!==null){ck(int(cut,1,send.length-1),'bad-cut');send=send.subarray(0,cut)}
     const t0=performance.now(),w=await pacedWrite(ss,send,mbps);
     if(cut!==null){out.serverFrames.push({kind:p.frame.header.kind,sequence:p.frame.header.sequence,wireBytes:w.written,intendedWire:p.frame.bytes.length,sendMs:w.ms,partial:true});ss.end();return}
     const ack=await sr.next();if(p.dropAck){ck(index===plan.length-1&&!ack,'dropped-ack');out.serverFrames.push({kind:p.frame.header.kind,sequence:p.frame.header.sequence,wireBytes:w.written,intendedWire:p.frame.bytes.length,sendMs:w.ms,roundTripMs:performance.now()-t0,ackWire:0,ackStatus:'lost',ackCode:'ack-missing',partial:false});ss.end();return}ck(ack?.header.type==='ack'&&ack.header.generation===generation&&ack.header.sequence===p.frame.header.sequence,'ack');
     out.serverFrames.push({kind:p.frame.header.kind,sequence:p.frame.header.sequence,wireBytes:w.written,intendedWire:p.frame.bytes.length,sendMs:w.ms,roundTripMs:performance.now()-t0,ackWire:ack.wireBytes,ackStatus:ack.header.status,ackCode:ack.header.code,ackCommit:ack.header.commits,partial:false})
   }ss.end();
 })();
 const consumer=(async()=>{
   let hello=frame({type:'hello',generation,match:receiver.match,have:receiver.current?.seal??null});
   await pacedWrite(cs,hello.bytes,mbps);
   try{let index=0;for(;;){let p=await cr.next();if(p===null)break;let r=receiver.accept(p);out.clientFrames.push(r);if(plan[index++]?.dropAck){cs.end();break}
      const ack=frame({type:'ack',generation,sequence:p.header.sequence,status:r.status,code:r.code,commits:receiver.commits,tip:receiver.current?.seal??null});
      await pacedWrite(cs,ack.bytes,mbps);
   }}catch(e){out.clientError=e.code??e.constructor.name;if(out.clientError!=='truncated-frame')throw e}
   cs.end();
 })();
 try{await Promise.all([sender,consumer]);out.serverSocket={bytesWritten:ss.bytesWritten,bytesRead:ss.bytesRead,frameReaderBytes:sr.bytes()};out.clientSocket={bytesWritten:cs.bytesWritten,bytesRead:cs.bytesRead,frameReaderBytes:cr.bytes()};out.endTip=receiver.tip();out.totalMs=performance.now()-started;return out}
 finally{ss?.destroy();cs?.destroy();await new Promise(r=>server.close(r))}
}
