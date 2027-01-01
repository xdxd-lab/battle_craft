// BattleCraft standalone checkpoint lab, never imported by the shipped game.
import {createHash} from 'node:crypto';
import {setImmediate as yieldTurn} from 'node:timers/promises';
import {gzipSync,deflateRawSync,inflateRawSync} from 'node:zlib';
export const FORMAT='battlecraft-checkpoint-lab', VERSION=1, PIN='9e79e3a779573577c837c25bc279733fe95959f6', MAX=32*1024*1024;
const F=(code,msg)=>{let e=new Error(msg??code);e.code=code;throw e};
const A=(ok,code,msg)=>{if(!ok)F(code,msg)};
const J=JSON.stringify, O=x=>!!x&&Object.getPrototypeOf(x)===Object.prototype, R=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const I=(x,lo=0,hi=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=lo&&x<=hi;
const U=x=>I(x,0,0xffffffff);
const ID=x=>I(x,1);
const KEY=x=>typeof x==='string'&&/^[\w.-]{1,96}$/.test(x)&&!['__proto__','prototype','constructor'].includes(x);
const same=(a,b)=>J(a)===J(b);
const has=(x,k)=>Object.hasOwn(x,k);
const fields=(o,ks)=>O(o)&&Object.keys(o).length===ks.length&&ks.every(k=>has(o,k));
const need=(o,ks,code)=>A(O(o)&&ks.every(k=>has(o,k)),code);
export const sha=x=>createHash('sha256').update(x).digest('hex');
// Strict plain serializable tree; never silently drop Undefined, nonfinite numbers, cycles,
// accessors, exotic prototypes, hidden fields, sparse arrays or symbols. -0 and shared references are separately preserved.
export function precise(x){
  const minus=[],refs=[],seen=new WeakMap,ancestors=new WeakSet();let nodes=0;
  function walk(v,path){
    A(++nodes<=2500000&&path.length<=64,'tree-budget');
    if(v===null||typeof v==='string'||typeof v==='boolean')return;
    if(typeof v==='number'){A(Number.isFinite(v),'non-finite');if(Object.is(v,-0))minus.push(path);return}
    A(typeof v==='object'&&(O(v)||Array.isArray(v)),'not-json-tree');A(!ancestors.has(v),'cycle');if(seen.has(v)){refs.push([path,seen.get(v)]);return}seen.set(v,path);ancestors.add(v);
    const keys=Reflect.ownKeys(v),a=Array.isArray(v);if(a)A(Object.getPrototypeOf(v)===Array.prototype&&keys.length===v.length+1,'sparse-or-extra-array');
    for(const [i,k]of keys.entries()){
      if(a&&k==='length')continue;A(typeof k==='string'&&!['__proto__','constructor','prototype'].includes(k),'unsafe-key');if(a)A(k===String(i),'sparse-or-extra-array');
      const d=Object.getOwnPropertyDescriptor(v,k);A(d?.enumerable&&has(d,'value'),'hidden-or-accessor');walk(d.value,path.concat(k));
    }ancestors.delete(v);
  }walk(x,[]);return {text:J(x),minus,refs};
}
function applyMinus(o,paths){A(Array.isArray(paths),'minus-path');for(const p of paths){A(Array.isArray(p)&&p.length>0&&p.length<=64,'minus-path');let q=o;
  for(let j=0;j<p.length;j++){const k=p[j];A(typeof k==='string'&&q!==null&&typeof q==='object'&&has(q,k),'minus-path');A(!['__proto__','constructor','prototype'].includes(k),'minus-path');
    if(j===p.length-1){A(Object.is(q[k],0),'minus-path');q[k]=-0}else q=q[k];
  }}
}
function applyRefs(o,refs){
 A(Array.isArray(refs),'reference-path');
 function locate(path){A(Array.isArray(path)&&path.length>0&&path.length<=64,'reference-path');
   let q=o;for(let i=0;i<path.length;i++){const k=path[i];A(typeof k==='string'&&q!==null&&typeof q==='object'&&has(q,k)&&!['__proto__','constructor','prototype'].includes(k),'reference-path');if(i+1===path.length)return [q,k];q=q[k]}
 }
 for(const pair of refs){A(Array.isArray(pair)&&pair.length===2,'reference-path');const [q,k]=locate(pair[0]),[r,j]=locate(pair[1]);A(q[k]&&typeof q[k]==='object'&&r[j]&&typeof r[j]==='object'&&q[k]!==r[j]&&J(q[k])===J(r[j]),'reference-target');q[k]=r[j]}
}
export const strictHash=x=>{const q=precise(x);return sha(J([q.text,q.minus,q.refs]))};
const copy=x=>{const q=precise(x),v=JSON.parse(q.text);applyMinus(v,q.minus);applyRefs(v,q.refs);return v};
const eqStrict=(a,b)=>strictHash(a)===strictHash(b);
export function runtimeIdentity(manifest,originPin){
  A(originPin===PIN&&Array.isArray(manifest)&&manifest.length===38,'source-pin');
  // SHA of exact active module bytes (runner independently compares each to pin),
  // plus Node/V8/architecture and a fixed Math fingerprint, not a proof of all cross-host cases.
  const probe=[];const b=Buffer.alloc(8);
  for(let i=0;i<256;i++){let x=(i-128)/31,y=(i%13-6)/17;for(const v of [Math.atan2(y,x),Math.sin(x),Math.cos(x),Math.hypot(x,y),Math.sqrt(Math.abs(x))]){b.writeDoubleLE(v);probe.push(b.toString('hex'))}}
  return {source:{pin:PIN,modules:manifest.length,manifestSha:sha(J(manifest))},engine:{kind:'node',node:process.versions.node,v8:process.versions.v8,platform:process.platform,arch:process.arch,math:sha(J(probe)),execSha:null}};
}
const funds=['paidUnits','deployed','pendingDeployment','forfeitedDeployment','buys'];
const counters=s=>Object.fromEntries(Object.entries(s.seats).map(([id,a])=>[id,Object.fromEntries(funds.map(k=>[k,a[k]]))]));
const pending=s=>s.paidDeployments.flatMap(w=>w.units.map(u=>[u.id,w.seat,w.kind]));
function baseState(s,api){
  need(s,['version','seed','tick','mode','winner','serial','units','seats','bots','paidDeployments','shots','shotSerial','towerShots'],'state-fields');
  A(s.version===79&&U(s.seed)&&I(s.tick)&&I(s.serial)&&I(s.shotSerial)&&['play','end'].includes(s.mode),'state-values');
  A(s.mode==='play'?s.winner===null:['A','B','draw'].includes(s.winner),'winner');
  A(O(s.seats)&&same(Object.keys(s.seats),api.SEAT_IDS)&&O(s.bots)&&Object.keys(s.bots).every(k=>api.SEAT_IDS.includes(k)),'seats');
  A([s.units,s.shots,s.towerShots,s.paidDeployments].every(Array.isArray),'state-arrays');
  for(const [k,b]of Object.entries(s.bots)){need(b,['rng','pad','until','left','seen'],'bot-fields');A(U(b.rng),'bot-rng')}
  const allowedKinds=new Set(api.padsFor(79).map(p=>p.kind)),unitIds=new Set;let previous=0;
  function unit(u,placed,w){need(u,['id','seat','team','kind','hp','cd','lat','target','foe','dx','dz'],'unit-fields');A(ID(u.id)&&u.id<=s.serial&&!unitIds.has(u.id)&&api.SEAT_IDS.includes(u.seat)&&u.team===s.seats[u.seat].team&&allowedKinds.has(u.kind)&&Number.isFinite(u.hp)&&Number.isFinite(u.cd),'unit-shape');unitIds.add(u.id);
    if(placed)A(has(u,'x')&&has(u,'z')&&Number.isFinite(u.x)&&Number.isFinite(u.z),'unit-position');
    if(w)A(w.seat===u.seat&&w.kind===u.kind&&u.id>=w.firstId&&u.id<w.firstId+w.requested,'wave-unit');
    if(has(u,'attackRng'))A(U(u.attackRng),'attack-rng');
    if(has(u,'fight'))need(u.fight,['target','lastTarget','at','due','fired'],'fight-fields');
  }
  for(const u of s.units){unit(u,true);A(u.id>previous,'ordered-units');previous=u.id}
  for(const w of s.paidDeployments){need(w,['seat','kind','firstId','requested','units'],'wave-fields');A(ID(w.firstId)&&ID(w.requested)&&Array.isArray(w.units)&&w.units.length>=1&&w.units.length<=w.requested&&s.seats[w.seat]?.alive,'wave-shape');for(const u of w.units)unit(u,false,w)}
  for(const k of api.SEAT_IDS){const t=s.seats[k];need(t,['id','team','alive','gold','hp','commander','goal','dir','pad','nextBuy','waiting','buys','spent','deployed','lost','kills','usedTowerKinds','paidUnits','pendingDeployment','forfeitedDeployment','sh','fixedTowers','shopChoice','shopPath'],'seat-fields');
    A(t.id===k&&typeof t.alive==='boolean'&&funds.every(f=>I(t[f]))&&t.paidUnits===t.deployed+t.pendingDeployment+t.forfeitedDeployment,'paid-conservation');}
}
function commandEquals(a,b){if(!O(a)||!O(b))return false;let ka=Object.keys(a).sort(),kb=Object.keys(b).sort();return same(ka,kb)&&ka.every(k=>Object.is(a[k],b[k]))}
function commandOk(c,s,api){A(O(c)&&ID(c.tick)&&api.SEAT_IDS.includes(c.seat)&&!has(s.bots,c.seat),'command-seat-tick');
 let spec={goal:['x','z'],dir:['x','z'],stop:[],shop:['index'],tower:['kind'],special:['power'],repair:[]};
 A(typeof c.type==='string'&&has(spec,c.type)&&fields(c,['tick','seat','type',...spec[c.type]]),'command-shape');
 if(c.type==='goal'||c.type==='dir')A(Number.isFinite(c.x)&&Number.isFinite(c.z),'command-coordinate');
 if(c.type==='shop')A(I(c.index)&&api.padsFor(79)[c.index]?.kind,'command-pad');
 if(c.type==='tower')A(typeof c.kind==='string'&&!!api.towerSpec(79,c.kind),'command-tower');
 if(c.type==='special')A(typeof c.power==='string'&&has(api.SPECIAL_POWER_COSTS,c.power),'command-special');
}
function auditLedger(s,l,api){
  A(fields(l,['anchorTick','anchorSerial','coverage','counts','pending','events'])&&I(l.anchorTick,0,s.tick)&&I(l.anchorSerial,0,s.serial)&&['from-genesis','post-anchor-only'].includes(l.coverage)&&Array.isArray(l.pending)&&Array.isArray(l.events),'ledger-shape');
  const c=copy(l.counts),status=new Map;A(O(c)&&same(Object.keys(c),api.SEAT_IDS),'ledger-seats');let last=l.anchorTick;
  for(const t of Object.values(c))A(funds.every(f=>I(t[f]))&&t.paidUnits===t.deployed+t.pendingDeployment+t.forfeitedDeployment,'ledger-baseline');
  if(l.coverage==='from-genesis')A(l.anchorTick===0&&l.anchorSerial===0&&l.pending.length===0&&Object.values(c).every(t=>funds.every(f=>t[f]===0)),'ledger-coverage');
  for(const a of l.pending){A(Array.isArray(a)&&a.length===3&&ID(a[0])&&a[0]<=l.anchorSerial&&has(c,a[1])&&!status.has(a[0]),'ledger-anchor-id');status.set(a[0],[a[1],a[2],'pending'])}
  for(const [seat,t]of Object.entries(c))A(t.pendingDeployment===[...status.values()].filter(v=>v[0]===seat).length,'ledger-anchor-pending');
  const countsOut={paid:0,arrived:0,forfeited:0,buyEvents:0,spend:0};
  for(const e of l.events){A(O(e)&&I(e.tick,last,s.tick)&&e.tick>l.anchorTick&&has(c,e.seat)&&Array.isArray(e.units)&&ID(e.count)&&e.count===e.units.length&&new Set(e.units).size===e.units.length,'ledger-event');last=e.tick;let t=c[e.seat];
    if(e.type==='buy'){
      A(I(e.cost)&&Array.isArray(e.arrivedUnits)&&I(e.arrived)&&I(e.pending)&&e.arrivedUnits.length===e.arrived&&e.arrived+e.pending===e.count&&new Set(e.arrivedUnits).size===e.arrived&&e.arrivedUnits.every(id=>e.units.includes(id)),'ledger-buy');
      for(const id of e.units){A(I(id,l.anchorSerial+1,s.serial)&&!status.has(id),'ledger-duplicate-payment');status.set(id,[e.seat,e.kind,e.arrivedUnits.includes(id)?'arrived':'pending'])}
      t.paidUnits+=e.count;t.deployed+=e.arrived;t.pendingDeployment+=e.pending;t.buys++;countsOut.paid+=e.count;countsOut.arrived+=e.arrived;countsOut.buyEvents++;countsOut.spend+=e.cost;
    }else{
      A(e.type==='deploy'||e.type==='deployment-forfeit','ledger-event-type');
      let k=e.type==='deploy'?'arrived':'forfeited';if(k==='forfeited')A(e.reason==='defeat','ledger-forfeit');
      for(const id of e.units){const prior=status.get(id);A(prior&&prior[0]===e.seat&&prior[1]===e.kind&&prior[2]==='pending','ledger-land-once');prior[2]=k}
      t.pendingDeployment-=e.count;t[k==='arrived'?'deployed':'forfeitedDeployment']+=e.count;countsOut[k]+=e.count;
    }}
  A(same(c,counters(s)),'ledger-state-counters');
  const actual=new Map(pending(s).map(x=>[x[0],x.slice(1)])),expected=[...status].filter(([,v])=>v[2]==='pending');A(actual.size===expected.length&&expected.every(([id,v])=>same(actual.get(id),v.slice(0,2))),'ledger-pending-ids');
  return {...countsOut,pending:actual.size,knownIds:status.size};
}
function validateSession(p,api,identity){
  A(fields(p,['identity','match','origin','phase','state','head','commands','ledger','research'])&&same(p.identity,identity),'identity-or-fields');
  A(KEY(p.match)&&fields(p.origin,['kind','artifactSha'])&&['new-seed','archived-state'].includes(p.origin.kind)&&(p.origin.kind==='new-seed'?p.origin.artifactSha===null:R(p.origin.artifactSha))&&p.phase==='after-complete-step','provenance-phase');
  baseState(p.state,api);A(R(p.head)&&Array.isArray(p.commands),'head-or-commands');
  const s=p.state,seen=new Set;
  for(let i=0;i<p.commands.length;i++){const a=p.commands[i];A(fields(a,['sequence','id','acceptedAt','command','status'])&&a.sequence===i+1&&KEY(a.id)&&!seen.has(a.id)&&I(a.acceptedAt,p.ledger.anchorTick,s.tick)&&a.acceptedAt<a.command.tick,'queue-shape');seen.add(a.id);commandOk(a.command,s,api);A(a.command.tick>s.tick?a.status==='queued':['applied','seat-fallen'].includes(a.status),'queue-cursor')}
  A(p.ledger.coverage===(p.origin.kind==='new-seed'?'from-genesis':'post-anchor-only'),'ledger-provenance');
  auditLedger(s,p.ledger,api);validateResearch(p.research,s);
}
function validateResearch(r,s){
  A(fields(r,['status','history','nativeEvidence'])&&['formal-web-only','history-lab'].includes(r.status)&&Array.isArray(r.nativeEvidence),'research-fields');
  // Native-only observations are attached as evidence, never restored into F79.
  for(const ref of r.nativeEvidence)A(fields(ref,['kind','sha','scope'])&&KEY(ref.kind)&&R(ref.sha)&&ref.scope==='observations-only-not-restorable','native-evidence');
  if(r.status==='formal-web-only')A(r.history===null,'formal-has-no-history-sidecar');
  else {const h=r.history;A(fields(h,['schema','phase','seed','tick','baseStateSha','studySha','indexSha','data'])&&h.schema==='sparse-endpoint-delta-v2-lab'&&h.phase==='pre-plan-x/post-step-world'&&h.seed===s.seed&&h.tick===s.tick&&h.baseStateSha===strictHash(s)&&R(h.studySha)&&R(h.indexSha)&&Array.isArray(h.data),'history-binding')}
}
export function makeSession(api,identity,{match,state,origin,research={status:'formal-web-only',history:null,nativeEvidence:[]}}){
 const s=copy(state);const p={identity:copy(identity),match,origin:copy(origin),phase:'after-complete-step',state:s,head:sha(J([identity,match,origin,strictHash(s)])),commands:[],
  ledger:{anchorTick:s.tick,anchorSerial:s.serial,coverage:origin.kind==='new-seed'?'from-genesis':'post-anchor-only',counts:counters(s),pending:pending(s),events:[]},research:copy(research)};
 validateSession(p,api,identity);return p;
}
export function enqueue(session,api,id,command){
 A(KEY(id),'request-id');const found=session.commands.find(x=>x.id===id);
 if(found){A(commandEquals(found.command,command),'id-conflict');return {duplicate:true,sequence:found.sequence,status:found.status}}
 commandOk(command,session.state,api);
 A(!session.failed&&session.state.mode==='play'&&command.tick>session.state.tick&&session.state.seats[command.seat].alive,'late-or-inactive');
 const a={sequence:session.commands.length+1,id,acceptedAt:session.state.tick,command:copy(command),status:'queued'};
 session.commands.push(a);return {duplicate:false,sequence:a.sequence,status:a.status};
}
export function advanceOne(session,api,opts={}){
 A(!session.failed,'failed-step');const s=session.state;if(s.mode!=='play')return [];
 if(session.research.status==='history-lab')A(typeof opts.historyStep==='function'&&typeof opts.historyCapture==='function','requires-history-adapter');
 const due=session.commands.filter(q=>q.status==='queued'&&q.command.tick===s.tick+1),active=due.filter(q=>s.seats[q.command.seat].alive);
 let events;const prev=s.tick;try{events=(opts.historyStep??api.step)(s,active.map(q=>q.command));A(s.tick===prev+1,'step');for(const a of due)a.status=active.includes(a)?'applied':'seat-fallen';
  for(const e of events)if(['buy','deploy','deployment-forfeit'].includes(e.type))session.ledger.events.push(copy(e));
  session.head=sha(J([session.head,s.tick,active.map(x=>x.sequence),strictHash(events)]));
  if(opts.historyCapture)session.research.history=opts.historyCapture(s);
 }catch(e){session.failed=true;throw e}
 return events;
}
export async function until(session,api,target,{signal,onProgress=()=>{},yieldEvery=30,historyStep,historyCapture}={}){
 A(I(target,session.state.tick)&&I(yieldEvery,1,600),'resume-range');let done=0;
 while(session.state.mode==='play'&&session.state.tick<target){
   if(signal?.aborted)return {status:'cancelled',tick:session.state.tick,steps:done};
   advanceOne(session,api,{historyStep,historyCapture});done++;
   if(done%yieldEvery===0||session.state.tick===target){onProgress({tick:session.state.tick,target,steps:done});await yieldTurn()}
 }
 return {status:session.state.tick===target?'complete':'ended',tick:session.state.tick,steps:done};
}
export function checkpoint(session,api,identity){
 validateSession(session,api,identity);const {text,minus,refs}=precise(session);const payload={tick:session.state.tick,seed:session.state.seed,simulation:79,stateDigest:api.digest(session.state),strictStateSha:strictHash(session.state),data:JSON.parse(text),minus,refs};
 const envelope={format:FORMAT,version:VERSION,checksum:sha(J(payload)),payload};
 const raw=J(envelope);A(Buffer.byteLength(raw)<=MAX,'size');return {raw,seal:sha(raw),tick:session.state.tick};
}
export function restore(raw,api,identity,{seal,match,tick,historyStudySha}={}){
 A(typeof raw==='string'&&Buffer.byteLength(raw)<=MAX,'size');A(R(seal)&&seal===sha(raw),'trusted-seal');
 let e;try{e=JSON.parse(raw)}catch{F('json')}
 A(J(e)===raw,'canonical-json');A(fields(e,['format','version','checksum','payload'])&&e.format===FORMAT&&e.version===VERSION,'schema-version');
 const p=e.payload;A(fields(p,['tick','seed','simulation','stateDigest','strictStateSha','data','minus','refs'])&&R(e.checksum)&&sha(J(p))===e.checksum,'payload-checksum');
 // Reject unsupported structure before runtime mutation. Decode only exact paths.
 applyMinus(p.data,p.minus);applyRefs(p.data,p.refs);const graph=precise(p.data);A(same(graph.minus,p.minus)&&same(graph.refs,p.refs),'graph-order');
 A(p.data.match===match&&p.tick===tick,'match-or-tick');
 A(same(p.data.identity?.source,identity.source),'wrong-source');A(same(p.data.identity?.engine,identity.engine),'wrong-engine');
 validateSession(p.data,api,identity);
 if(p.data.research.status==='history-lab')A(R(historyStudySha)&&p.data.research.history.studySha===historyStudySha,'requires-history-adapter');
 let s=p.data.state;A(p.simulation===79&&p.tick===s.tick&&p.seed===s.seed&&p.stateDigest===api.digest(s)&&p.strictStateSha===strictHash(s),'state-metadata');
 return p.data;
}
export const audit=(session,api)=>auditLedger(session.state,session.ledger,api);
export function snapshotSizes(cp){return {raw:Buffer.byteLength(cp.raw),gzip:gzipSync(cp.raw,{level:6}).length}}
export function compressAgainst(base,next){
 A(base.seal===sha(base.raw)&&next.seal===sha(next.raw),'delta-base');
 const B=Buffer.from(base.raw),target=Buffer.from(next.raw),dict=B.subarray(Math.max(0,B.length-32768));
 const data=deflateRawSync(target,{dictionary:dict,level:6});
 const packet={format:'bc-checkpoint-dict-lab',version:1,base:base.seal,target:next.seal,length:target.length,data:data.toString('base64')};
 return J(packet);
}
export function decompressAgainst(base,raw){
 A(typeof raw==='string'&&Buffer.byteLength(raw)<=MAX*2,'delta-size');const p=JSON.parse(raw);
 A(fields(p,['format','version','base','target','length','data'])&&p.format==='bc-checkpoint-dict-lab'&&p.version===1&&p.base===base.seal&&base.seal===sha(base.raw)&&R(p.target)&&I(p.length,1,MAX)&&typeof p.data==='string','delta-base');
 const B=Buffer.from(base.raw),dict=B.subarray(Math.max(0,B.length-32768));let b;
 try{b=inflateRawSync(Buffer.from(p.data,'base64'),{dictionary:dict,maxOutputLength:p.length})}catch{F('delta-decompress')}
 A(b.length===p.length&&sha(b)===p.target,'delta-target');return {raw:b.toString('utf8'),seal:p.target};
}
