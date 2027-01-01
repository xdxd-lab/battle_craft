// Node20.18.0 standalone test; fixture archive can use prior F79 (5a210bf) V8 state.
import fs from 'node:fs';import path from 'node:path';import v8 from 'node:v8';import zlib from 'node:zlib';import assert from 'node:assert/strict';import {execFileSync,spawnSync} from 'node:child_process';import {pathToFileURL} from 'node:url';import * as C from './checkpoint.mjs';
const root=path.resolve(process.argv[2]),fixtureDir=path.resolve(process.argv[3]),alt=process.argv[4]??'node',pin=C.PIN;
const imp=p=>import(pathToFileURL(path.join(root,p)).href);
const S=await imp('dev02-four-seats/sim.mjs'),D=await imp('dev02-four-seats/defense-tower.mjs'),P=await imp('dev02-four-seats/special-powers.mjs'),V=await imp('dev02-four-seats/verify-record.mjs');
const api={...S,towerSpec:D.towerSpec,SPECIAL_POWER_COSTS:P.SPECIAL_POWER_COSTS};
const J=JSON.stringify, sha=C.sha;
function manifestOf(entry){let seen=new Map,visit=p=>{if(seen.has(p))return;const b=fs.readFileSync(path.join(root,p)),orig=execFileSync('git',['-C',root,'show',pin+':'+p],{maxBuffer:4*1024*1024});assert(b.equals(orig),p+' source differs');seen.set(p,sha(b));for(const m of b.toString().matchAll(/\b(?:import|from)\s*['"](\.[^'"]+\.mjs)['"]/g)){visit(path.posix.normalize(path.posix.join(path.posix.dirname(p),m[1])));}};visit(entry);return [...seen].sort(([a],[b])=>a<b?-1:a>b?1:0)}
const manifest=manifestOf('dev02-four-seats/sim.mjs'),identity=C.runtimeIdentity(manifest,execFileSync('git',['-C',root,'rev-parse','HEAD']).toString().trim());identity.engine.execSha=sha(fs.readFileSync(process.execPath));
const newOrigin={kind:'new-seed',artifactSha:null};const report={identity,manifest,fixtures:[],fresh:[],checks:{},nativeEvidence:'separate observations; not present in F79',cancellation:null,deltas:[],negativeTests:{}};
const eq=(a,b,why)=>{assert.equal(C.strictHash(a),C.strictHash(b),why)};
const trace=(f,s)=>{f.update(C.strictHash(s)+'\n')};
function verify(s,match){let cp=C.checkpoint(s,api,identity),restored=C.restore(cp.raw,api,identity,{seal:cp.seal,match,tick:s.state.tick});eq(restored,s,'exact checkpoint return');return {cp,restored}}
function plainCopy(x){return structuredClone(x)}
function inspect(s){return {units:s.units.length,pending:s.paidDeployments.reduce((n,w)=>n+w.units.length,0),shots:s.shots.length,towerShots:s.towerShots.length,attackRng:s.units.filter(u=>Object.hasOwn(u,'attackRng')).length,fight:s.units.filter(u=>Object.hasOwn(u,'fight')).length,windup:s.units.filter(u=>u.fight?.target!=null).length,scourgeOrders:s.units.filter(u=>Object.hasOwn(u,'scourgeOrder')).length,bots:Object.keys(s.bots).length}}
const seeds=fs.readdirSync(fixtureDir).filter(x=>x.endsWith('.v8.gz'));
for(const [idx,name]of seeds.entries()){
 let bytes=fs.readFileSync(path.join(fixtureDir,name)),s=v8.deserialize(zlib.gunzipSync(bytes)),match='fixture-'+idx;
 const q=C.makeSession(api,identity,{match,state:s,origin:{kind:'archived-state',artifactSha:sha(bytes)}}),{cp,restored:r}=verify(q,match),b=plainCopy(s),counts={steps:0,events:0,transient:0},before=inspect(s);
 // Bare engine oracle vs restored wrapper; original fixture not modified.
 let graphAlias=null;
 for(let i=0;i<60&&b.mode==='play';i++){const e=api.step(b),f=C.advanceOne(r,api);eq(f,e,name+' events '+b.tick);eq(r.state,b,name+' state '+b.tick);counts.steps++;counts.events+=e.length;counts.transient+=e.filter(x=>x.transient).length;
 const graph=C.precise(b);
 if(graph.refs.length&&!graphAlias){let w=C.checkpoint(r,api,identity),copy=C.restore(w.raw,api,identity,{seal:w.seal,match,tick:b.tick});eq(copy.state,b,'shared reference restore');let lost=JSON.parse(J(b));assert.equal(api.digest(lost),api.digest(b));assert.notEqual(C.strictHash(lost),C.strictHash(b));
 let a=structuredClone(b),naive=lost,firstJSON=null,firstEvent=null,firstGraph=null;for(let z=0;z<60&&a.mode==='play';z++){let ea=api.step(a),eb=api.step(naive);if(!firstJSON&&J(a)!==J(naive))firstJSON=a.tick;if(!firstEvent&&J(ea)!==J(eb))firstEvent=a.tick;if(!firstGraph&&C.strictHash(a)!==C.strictHash(naive))firstGraph=a.tick;}
 graphAlias={tick:b.tick,refs:graph.refs,formalDigestSameAtAnchor:true,strictGraphDifferentAtAnchor:true,subsequentBareJSONDifference:firstJSON,subsequentEventsDifference:firstEvent,subsequentGraphDifference:firstGraph,steps:a.tick-b.tick};
 }
 if(i===0||i===29||i===59){let n=C.checkpoint(r,api,identity);const delta=C.compressAgainst(cp,n),reb=C.decompressAgainst(cp,delta);assert.equal(reb.raw,n.raw);let full=C.snapshotSizes(n);report.deltas.push({case:name,from:s.tick,to:b.tick,base:C.snapshotSizes(cp),full,dictPacketBytes:Buffer.byteLength(delta),dictBytes:Buffer.from(JSON.parse(delta).data,'base64').length});}}
 verify(r,match);report.fixtures.push({name,sourceFixtureSha:sha(bytes),tick:s.tick,initialDigest:api.digest(s),stateSha:C.strictHash(s),endDigest:api.digest(b),endSha:C.strictHash(b),before,after:inspect(b),counts,graphAlias,snapshot:C.snapshotSizes(cp),ledger:C.audit(r,api)});
}
function pad(k){let p=api.padsFor(79).findIndex(x=>x.kind===k);assert(p>=0);return p}
const commands=[
 {tick:1,seat:'N',type:'shop',index:pad('warbringer')},
 {tick:241,seat:'N',type:'shop',index:pad('scout')},
 {tick:241,seat:'N',type:'shop',index:pad('scout')},
 {tick:270,seat:'N',type:'shop',index:pad('warbringer')},
 {tick:630,seat:'N',type:'shop',index:pad('hydralisk')},
 {tick:990,seat:'N',type:'shop',index:pad('wraith')},
 {tick:1350,seat:'N',type:'shop',index:pad('scourge')},
 {tick:1710,seat:'N',type:'stop'},
 {tick:1740,seat:'N',type:'shop',index:pad('warbringer')},
 {tick:2100,seat:'N',type:'shop',index:pad('marine')},
];
function makeFresh(seed,match){let b=api.createSim({version:79,seed,bots:['S','E','W']}),p=C.makeSession(api,identity,{match,state:b,origin:newOrigin});return {b,p}}
let lastFresh=null;
for(const seed of [901,1943,20270102]){
 let {b,p}=makeFresh(seed,'legal-'+seed);for(const [i,c]of commands.entries())C.enqueue(p,api,'cmd-'+i,c);
 // Same request retransmitted even before execution. Distinct same-tick requests remain both.
 assert(C.enqueue(p,api,'cmd-2',commands[2]).duplicate);
 const captures=[],marked=new Set(),n=seed===901?2400:1800;let counts={steps:0,events:0,transient:0},queuedAtReconnect=0,retransmits=0;
 for(let i=1;i<=n&&b.mode==='play';i++){
  let e=api.step(b,commands.filter(c=>c.tick===i)),f=C.advanceOne(p,api);eq(e,f,'fresh events '+seed+' '+i);eq(b,p.state,'fresh state '+seed+' '+i);
  counts.steps++;counts.events+=e.length;counts.transient+=e.filter(x=>x.transient).length;
  const a=inspect(p.state);let categories=[...a.pending?['pending']:[],...a.shots?['shots']:[],...a.attackRng?['rng']:[],...a.windup?['windup']:[],...a.scourgeOrders?['scourge']:[],...([240,241,270,1000].includes(i)?['tick-'+i]:[])];
  const newCategories=categories.filter(k=>!marked.has(k));
  if(newCategories.length){for(let k of newCategories)marked.add(k);let {cp,restored:r}=verify(p,p.match);captures.push({tick:i,categories:newCategories,fields:a,size:C.snapshotSizes(cp),pendingCommands:r.commands.filter(q=>q.status==='queued').length,ledger:C.audit(r,api)});
   queuedAtReconnect+=r.commands.filter(q=>q.status==='queued').length;p=r;
   for(const [j,c]of commands.entries()){let d=C.enqueue(p,api,'cmd-'+j,c);assert(d.duplicate);retransmits++}
  }
 }
 let {cp}=verify(p,p.match);const used=commands.filter(c=>c.tick<=b.tick);let official=V.verifyRecord(J({version:79,seed,bots:['S','E','W'],commands:used,ticks:b.tick,digest:api.digest(b)}));assert.equal(official.ok,true,J(official));
 report.fresh.push({seed,counts,checkpoints:captures,queuedAtReconnect,retransmits,finalDigest:api.digest(b),finalSha:C.strictHash(b),official,ledger:C.audit(p,api),seatN:{buys:b.seats.N.buys,paid:b.seats.N.paidUnits,pending:b.seats.N.pendingDeployment,spent:b.seats.N.spent},head:p.head});
 if(seed===901)lastFresh={p,cp};
}
// Abort at an actual tick boundary while plan commands remain queued, resume on a restored copy.
{
 let {b,p}=makeFresh(311,'cancel-test');let q=[{tick:1,seat:'N',type:'shop',index:pad('marine')},{tick:38,seat:'N',type:'shop',index:pad('warbringer')},{tick:39,seat:'N',type:'stop'}];q.forEach((c,i)=>C.enqueue(p,api,'cancel-'+i,c));
 let ctl=new AbortController, progress=[],a=await C.until(p,api,200,{signal:ctl.signal,yieldEvery:37,onProgress:x=>{progress.push(x);ctl.abort()}});
 assert.deepEqual(a,{status:'cancelled',tick:37,steps:37});for(let i=1;i<=37;i++)api.step(b,q.filter(c=>c.tick===i));eq(p.state,b,'cancel state');
 let {cp,restored:r}=verify(p,p.match);assert(C.enqueue(r,api,'cancel-0',q[0]).duplicate);let n=await C.until(r,api,200,{yieldEvery:19,onProgress:x=>progress.push(x)});for(let i=38;i<=200;i++)api.step(b,q.filter(c=>c.tick===i));eq(r.state,b,'cancel resume');assert.equal(n.status,'complete');report.cancellation={first:a,second:n,progress,snapshot:C.snapshotSizes(cp),restoredStateDigest:api.digest(b),futureAtAbort:p.commands.filter(c=>c.status==='queued').length,ledger:C.audit(r,api)};
}
const {p,cp}=lastFresh, match=p.match,tick=p.state.tick;
const reject=(key,fn,want)=>{let err;try{fn()}catch(e){err=e.code??e.constructor.name}assert.equal(err,want,key);report.negativeTests[key]=err};
const opts={seal:cp.seal,match,tick};
function mutate(fn,{inner=true}={}){let obj=JSON.parse(cp.raw);fn(obj);if(inner)obj.checksum=sha(J(obj.payload));let raw=J(obj);return [raw,{...opts,seal:sha(raw)}]}
function innerTest(key,fn,code){let [raw,o]=mutate(fn);reject(key,()=>C.restore(raw,api,identity,o),code)}
reject('bitFlip',()=>C.restore(cp.raw.replace('"simulation":79','"simulation":78'),api,identity,opts),'trusted-seal');
reject('truncated',()=>C.restore(cp.raw.slice(0,-1),api,identity,opts),'trusted-seal');
reject('duplicateKeys',()=>{let raw=cp.raw.replace('"format":','"version":1,"format":');return C.restore(raw,api,identity,{...opts,seal:sha(raw)})},'canonical-json');
reject('wrongMatch',()=>C.restore(cp.raw,api,identity,{...opts,match:'other'}),'match-or-tick');
reject('staleTick',()=>C.restore(cp.raw,api,identity,{...opts,tick:tick+1}),'match-or-tick');
reject('missingTrustedSeal',()=>C.restore(cp.raw,api,identity,{match,tick}),'trusted-seal');
reject('wrongPayloadChecksum',()=>{let [raw,o]=mutate(x=>x.payload.seed++,{inner:false});return C.restore(raw,api,identity,o)},'payload-checksum');
innerTest('schemaVersion',e=>e.version=2,'schema-version');
innerTest('missingMandatory',e=>delete e.payload.data.state.shots,'state-fields');
innerTest('wrongSource',e=>e.payload.data.identity.source.pin='wrong','wrong-source');
innerTest('wrongEngine',e=>e.payload.data.identity.engine.v8='wrong','wrong-engine');
innerTest('headerTickConflict',e=>e.payload.data.state.tick++,'state-metadata');
innerTest('duplicateCommand',e=>e.payload.data.commands[1].id=e.payload.data.commands[0].id,'queue-shape');
innerTest('queueCursor',e=>e.payload.data.commands[0].status='queued','queue-cursor');
innerTest('paidCounter',e=>e.payload.data.state.seats.N.paidUnits++,'paid-conservation');
innerTest('ledgerEventsMissing',e=>e.payload.data.ledger.events.splice(0,1),'ledger-state-counters');
innerTest('nativeNotRestorable',e=>e.payload.data.research.nativeEvidence.push({kind:'native',sha:'1'.repeat(64),scope:'restore'}),'native-evidence');
reject('commandIdConflict',()=>C.enqueue(p,api,'cmd-0',{...commands[0],index:pad('scout')}),'id-conflict');
reject('lateNewRequest',()=>C.enqueue(p,api,'late-id',commands[0]),'late-or-inactive');
reject('botRequest',()=>C.enqueue(p,api,'bot-id',{tick:tick+1,seat:'E',type:'stop'}),'command-seat-tick');
reject('badPad',()=>C.enqueue(p,api,'bad-id',{tick:tick+1,seat:'N',type:'shop',index:999}),'command-pad');
const corrupt=JSON.parse(cp.raw);let u=corrupt.payload.data.state.units.find(x=>Object.hasOwn(x,'attackRng'));assert(u);delete u.attackRng;corrupt.checksum=sha(J(corrupt.payload));
reject('omittedOptionalRngEvenWithNewSelfHash',()=>C.restore(J(corrupt),api,identity,opts),'trusted-seal');
reject('notFinite',()=>C.precise({x:Infinity}),'non-finite');reject('undefined',()=>C.precise({x:undefined}),'not-json-tree');let x={};x.x=x;reject('cycle',()=>C.precise(x),'cycle');reject('sparseArray',()=>C.precise([,1]),'sparse-or-extra-array');reject('accessor',()=>C.precise({get x(){throw Error('not called')}}),'hidden-or-accessor');reject('prototypeKey',()=>C.precise(JSON.parse('{"__proto__":{}}')),'unsafe-key');
let base=verify(p,p.match).cp;let q=structuredClone(p);C.advanceOne(q,api);let next=C.checkpoint(q,api,identity),delta=C.compressAgainst(base,next);reject('wrongDeltaAnchor',()=>C.decompressAgainst(next,delta),'delta-base');let d=JSON.parse(delta);d.target='0'.repeat(64);reject('wrongDeltaTarget',()=>C.decompressAgainst(base,J(d)),'delta-target');
{
 const {p:temp}=makeFresh(17,'negative-zero-control');temp.state.seats.N.commander.dx=-0;let {restored:r}=verify(temp,temp.match);assert(Object.is(r.state.seats.N.commander.dx,-0));assert(!Object.is(r.state.seats.N.commander.dx,0));report.checks.minusZero='preserved; synthetic representation control only';
}
// Independent process checks actual other runtime fingerprint against saved snapshot, never replays on mismatch.
const probeProgram=String.raw`import fs from 'node:fs';import * as C from 'CORE_IMPORT';let b=JSON.parse(fs.readFileSync(0,'utf8')),i=C.runtimeIdentity(b.manifest,C.PIN);i.engine.execSha=C.sha(fs.readFileSync(process.execPath));let c=JSON.parse(b.raw);try{if(JSON.stringify(c.payload.data.identity.engine)!==JSON.stringify(i.engine))throw Object.assign(Error('wrong engine'),{code:'wrong-engine'});console.log(JSON.stringify({node:process.versions.node,engine:i.engine,accept:true}));}catch(e){console.log(JSON.stringify({node:process.versions.node,engine:i.engine,accept:false,code:e.code}));}`;
const coreURL=new URL('./checkpoint.mjs',import.meta.url).href;
const probe=probeProgram.replace('CORE_IMPORT',coreURL);
let sameChild=JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',probe],{input:J({manifest,raw:cp.raw}),maxBuffer:1e6}).toString());assert(sameChild.accept);
let other=JSON.parse(execFileSync(alt,['--input-type=module','-e',probe],{input:J({manifest,raw:cp.raw}),maxBuffer:1e6}).toString());assert(other.node===sameChild.node?other.accept:!other.accept);
report.checks.actualEngineProbe={same:sameChild,other};
console.log(JSON.stringify(report,null,2));