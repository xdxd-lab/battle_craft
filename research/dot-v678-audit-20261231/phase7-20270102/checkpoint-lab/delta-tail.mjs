// Independent exact keyed-delta and accepted-input suffix lab. No network/auth code.
import assert from 'node:assert/strict';import {gzipSync,gunzipSync} from 'node:zlib';import * as C from './checkpoint.mjs';
const J=JSON.stringify,sha=C.sha,O=x=>!!x&&Object.getPrototypeOf(x)===Object.prototype,has=(o,k)=>Object.hasOwn(o,k),I=(x,a=0,b=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
function ck(b,c){if(!b)throw Object.assign(Error(c),{code:c})}
const safeKey=k=>typeof k==='string'&&!['__proto__','constructor','prototype'].includes(k);
const eq=(a,b)=>J(a)===J(b),seal=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const MIN=(p,b)=>{let r=['r',b];return J(p).length<J(r).length?p:r};
const keyArray=(a,key)=>Array.isArray(a)&&a.every(x=>O(x)&&I(x[key],1))&&new Set(a.map(x=>x[key])).size===a.length;
export function diff(a,b,p=[]){
 if(a===b)return null;
 if(a===undefined||b===null||a===null||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return ['r',b];
 if(Array.isArray(b)){
  // Only the formal F79 ordered entity arrays with stable unique IDs, never generic array sorting.
  const joined=p.join('.'),key=joined==='payload.data.state.units'||joined==='payload.data.state.shots'?'id':joined==='payload.data.state.paidDeployments'?'firstId':null;
  if(key&&keyArray(a,key)&&keyArray(b,key)){
    const m=new Map(a.map(v=>[v[key],v])),order=b.map(v=>v[key]),changes=[];
    for(const v of b){const z=diff(m.get(v[key]),v,p.concat(String(v[key])));if(z)changes.push([v[key],z])}
    if(!changes.length&&eq(order,a.map(v=>v[key])))return null;
    return MIN(['k',key,eq(order,a.map(v=>v[key]))?null:order,changes],b);
  }
  const changes=[];for(let i=0;i<b.length;i++){let d=diff(a[i],b[i],p.concat(String(i)));if(d)changes.push([i,d])}
  if(!changes.length&&a.length===b.length)return null;
  return MIN(['a',b.length,changes],b);
 }
 const keys=Object.keys(b),sameOrder=eq(keys,Object.keys(a)),changes=[];
 for(const k of keys){let d=diff(has(a,k)?a[k]:undefined,b[k],p.concat(k));if(d)changes.push([k,d])}
 if(sameOrder&&!changes.length)return null;
 return MIN(['o',sameOrder?null:keys,changes],b);
}
export function apply(a,d,depth=0){
 ck(depth<=64,'delta-depth');if(d===null)return a;ck(Array.isArray(d),'delta-shape');
 if(d[0]==='r'){ck(d.length===2,'replace');return d[1]}
 if(d[0]==='o'){
  ck(d.length===3&&O(a)&&Array.isArray(d[2]),'object-shape');
  const keys=d[1]??Object.keys(a);ck(Array.isArray(keys)&&keys.every(safeKey)&&new Set(keys).size===keys.length,'object-keys');
  const mods=new Map;for(const x of d[2]){ck(Array.isArray(x)&&x.length===2&&safeKey(x[0])&&keys.includes(x[0])&&!mods.has(x[0]),'object-entry');mods.set(...x)}
  let r={};for(const k of keys){ck(mods.has(k)||has(a,k),'object-missing');r[k]=mods.has(k)?apply(has(a,k)?a[k]:undefined,mods.get(k),depth+1):a[k]}return r;
 }
 if(d[0]==='a'){
   ck(d.length===3&&Array.isArray(a)&&I(d[1],0,2500000)&&Array.isArray(d[2]),'array-shape');const m=new Map;
   for(const row of d[2]){ck(Array.isArray(row)&&row.length===2&&I(row[0],0,d[1]-1)&&!m.has(row[0]),'array-entry');m.set(...row)}
   return Array.from({length:d[1]},(_,i)=>{ck(m.has(i)||i<a.length,'array-missing');return m.has(i)?apply(a[i],m.get(i),depth+1):a[i]});
 }
 if(d[0]==='k'){
   ck(d.length===4&&['id','firstId'].includes(d[1])&&keyArray(a,d[1])&&Array.isArray(d[3]),'keyed-shape');const key=d[1],old=new Map(a.map(v=>[v[key],v])),ord=d[2]??a.map(v=>v[key]);
   ck(Array.isArray(ord)&&ord.every(x=>I(x,1))&&new Set(ord).size===ord.length,'keyed-order');const target=new Set(ord),m=new Map;
   for(const row of d[3]){ck(Array.isArray(row)&&row.length===2&&target.has(row[0])&&!m.has(row[0]),'keyed-entry');m.set(...row)}
   const r=ord.map(id=>{ck(old.has(id)||m.has(id),'keyed-missing');const v=m.has(id)?apply(old.get(id),m.get(id),depth+1):old.get(id);ck(O(v)&&v[key]===id,'keyed-id');return v});
   return r;
 }
 ck(false,'delta-op');
}
export function makeDelta(base,next){
 ck(base.seal===sha(base.raw)&&next.seal===sha(next.raw),'base-or-target');ck(Buffer.byteLength(base.raw)<=C.MAX&&Buffer.byteLength(next.raw)<=C.MAX,'size');
 const packet={format:'bc-keyed-delta-lab',version:1,base:base.seal,target:next.seal,length:Buffer.byteLength(next.raw),patch:diff(JSON.parse(base.raw),JSON.parse(next.raw))};
 const raw=J(packet);ck(Buffer.byteLength(raw)<=C.MAX*2,'delta-size');const bytes=gzipSync(raw,{level:6});return {bytes,raw,seal:sha(bytes)};
}
export function restoreDelta(base,bytes,{packetSeal,targetSeal}){
 ck(Buffer.isBuffer(bytes)&&bytes.length<=C.MAX&&seal(packetSeal)&&sha(bytes)===packetSeal&&base.seal===sha(base.raw)&&seal(targetSeal),'trusted-delta');
 let raw;try{raw=gunzipSync(bytes,{maxOutputLength:C.MAX*2}).toString('utf8')}catch{ck(false,'delta-decompress')}
 const p=JSON.parse(raw);ck(J(p)===raw&&O(p)&&Object.keys(p).length===6&&p.format==='bc-keyed-delta-lab'&&p.version===1&&p.base===base.seal&&p.target===targetSeal&&I(p.length,1,C.MAX)&&has(p,'patch'),'delta-envelope');
 const text=J(apply(JSON.parse(base.raw),p.patch));
 ck(Buffer.byteLength(text)===p.length&&sha(text)===targetSeal,'delta-target');
 return {raw:text,seal:targetSeal};
}
// Save accepted input suffix only; never infer from a visual proxy or network packet ordering.
export function makeCommandTail(base,target,api,identity,match){
 const a=C.restore(base.raw,api,identity,{seal:base.seal,match,tick:base.tick}),b=C.restore(target.raw,api,identity,{seal:target.seal,match,tick:target.tick});
 ck(a.match===b.match&&a.state.tick<=b.state.tick&&b.state.tick-a.state.tick<=3600&&a.commands.length<=b.commands.length,'tail-bases');
 const trim=q=>({sequence:q.sequence,id:q.id,acceptedAt:q.acceptedAt,command:q.command});
 ck(C.strictHash(a.commands.map(trim))===C.strictHash(b.commands.slice(0,a.commands.length).map(trim)),'tail-prefix');
 const rows=b.commands.slice(a.commands.length).map(trim);ck(rows.every(x=>x.acceptedAt>=a.state.tick&&x.acceptedAt<=b.state.tick),'tail-accept-window');
 const zero=[];rows.forEach((x,i)=>{for(const k of Object.keys(x.command))if(Object.is(x.command[k],-0))zero.push([i,k])});
 const body={format:'bc-command-tail-lab',version:1,base:base.seal,target:target.seal,from:base.tick,to:target.tick,rows,zero};
 const raw=J(body),bytes=gzipSync(raw,{level:6});return {raw,bytes,seal:sha(bytes)};
}
export function replayTail(base,bytes,api,identity,{tailSeal,targetSeal,match,onStep=()=>{}}){
 ck(Buffer.isBuffer(bytes)&&bytes.length<=C.MAX&&seal(tailSeal)&&sha(bytes)===tailSeal&&seal(targetSeal),'trusted-tail');
 let raw;try{raw=gunzipSync(bytes,{maxOutputLength:C.MAX}).toString('utf8')}catch{ck(false,'tail-decompress')}
 const p=JSON.parse(raw);ck(J(p)===raw&&p.format==='bc-command-tail-lab'&&p.version===1&&Object.keys(p).length===8&&p.target===targetSeal&&p.base===base.seal&&p.from===base.tick&&I(p.to,p.from,p.from+3600)&&Array.isArray(p.rows)&&Array.isArray(p.zero),'tail-envelope');
 const a=C.restore(base.raw,api,identity,{seal:base.seal,match,tick:base.tick});
 for(const z of p.zero){ck(Array.isArray(z)&&z.length===2&&I(z[0],0,p.rows.length-1)&&safeKey(z[1])&&has(p.rows[z[0]].command,z[1])&&Object.is(p.rows[z[0]].command[z[1]],0),'tail-negative-zero');p.rows[z[0]].command[z[1]]=-0}
 let at=p.from;for(const [i,r]of p.rows.entries()){ck(O(r)&&Object.keys(r).length===4&&r.sequence===a.commands.length+i+1&&I(r.acceptedAt,at,p.to),'tail-sequence');at=r.acceptedAt;}
 let i=0,steps=0,nEvents=0,nTransient=0;
 for(;;){
   while(i<p.rows.length&&p.rows[i].acceptedAt===a.state.tick){const r=p.rows[i++],res=C.enqueue(a,api,r.id,r.command);ck(!res.duplicate&&res.sequence===r.sequence,'tail-duplicate')}
   if(a.state.tick===p.to)break;ck(a.state.mode==='play','tail-ended');
   const ev=C.advanceOne(a,api);steps++;nEvents+=ev.length;nTransient+=ev.filter(e=>e.transient).length;onStep(a.state,ev);
 }
 ck(i===p.rows.length,'tail-unconsumed');
 const result=C.checkpoint(a,api,identity);ck(result.seal===targetSeal,'tail-target');
 return {session:a,checkpoint:result,steps,nEvents,nTransient};
}
