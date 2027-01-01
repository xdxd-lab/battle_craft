// F79 history-lab adapter. Research hooks are VM-local, no source files changed.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {execFileSync}from'node:child_process';import {SourceTextModule}from'node:vm';import {pathToFileURL}from'node:url';import *as C from'./checkpoint.mjs';
const root=path.resolve(process.argv[2]),archives=path.resolve(process.argv[3]),evidenceDir=path.resolve(process.argv[4]),attackReceipt=path.resolve(process.argv[5]);
const imp=p=>import(pathToFileURL(path.join(root,p)).href),S=await imp('dev02-four-seats/sim.mjs'),D=await imp('dev02-four-seats/defense-tower.mjs'),P=await imp('dev02-four-seats/special-powers.mjs'),B=await imp('dev02-four-seats/combat-reach.mjs'),K=await imp('dev02-four-seats/roster.mjs');
const api={...S,towerSpec:D.towerSpec,SPECIAL_POWER_COSTS:P.SPECIAL_POWER_COSTS},J=JSON.stringify,eq=(a,b)=>J(a)===J(b),sha=C.sha;
const zips=fs.readdirSync(archives),find=p=>path.join(archives,zips.find(n=>n.startsWith(p)));
const script = String.raw`import sys,zipfile,json,gzip,ast
A=zipfile.ZipFile(sys.argv[1]);B=zipfile.ZipFile(sys.argv[2])
scripts={p:A.read(p).decode() for p in ["scripts/index.mjs","scripts/sparse-tie.mjs","scripts/tie.mjs"]}
pairs=[[ast.literal_eval(n.value.args[0]),ast.literal_eval(n.value.args[1])] for n in ast.parse(A.read("scripts/prepare-tie.py").decode()).body if isinstance(n,ast.Expr) and isinstance(n.value,ast.Call) and isinstance(n.value.func,ast.Name) and n.value.func.id=="sub"]
assert len(pairs)==4
print(json.dumps({"scripts":scripts,"patches":pairs,"fixtures":json.loads(gzip.decompress(B.read("raw/tie-runtime-fixture.json.gz"))),"witness":json.loads(B.read("raw/tie-live-history-9719.json"))}))
`;
const a=JSON.parse(execFileSync('python',['-c',script,find('00_'),find('06_')],{maxBuffer:8*1024*1024}).toString()),needle='  const plan = units.map(u => {',patches={'dev02-four-seats/scourge-pursuit.mjs':a.patches,'dev02-four-seats/combat.mjs':[[needle,'  globalThis.targetStudyBegin?.(state,units,boxes);\n'+needle]]},loaded=new Map,source=new Map;
function mod(p){if(loaded.has(p))return loaded.get(p);let s;
 if(p.startsWith('scripts/'))s=a.scripts[p];
 else {s=fs.readFileSync(path.join(root,p),'utf8');assert.equal(s,execFileSync('git',['-C',root,'show',C.PIN+':'+p]).toString(),p);source.set(p,sha(s))}
 for(const [old,q]of patches[p]??[]){assert.equal(s.split(old).length,2,p);s=s.replace(old,q)}
 const m=new SourceTextModule(s,{identifier:p});loaded.set(p,m);return m;
}
function resolve(p,r){let q=path.posix.normalize(path.posix.join(path.posix.dirname(r.identifier),p));if(q.startsWith('web/'))q=q.slice(4);return mod(q)}
let E=mod('dev02-four-seats/sim.mjs'),T=mod('scripts/tie.mjs'),I=mod('scripts/sparse-tie.mjs');
for(const m of [E,T,I]){if(m.status==='unlinked')await m.link(resolve);if(m.status==='linked')await m.evaluate()}
E=E.namespace;T=T.namespace;I=I.namespace.SparseTie;
const manifest=[...source].sort(([a],[b])=>a<b?-1:a>b?1:0),identity=C.runtimeIdentity(manifest,execFileSync('git',['-C',root,'rev-parse','HEAD']).toString().trim());identity.engine.execSha=sha(fs.readFileSync(process.execPath));
const studySha=sha(J([a.scripts,patches,identity.source]));
const studyOrigin=sha(fs.readFileSync(find('06_')));
const observed=[{kind:'same-seat-source-observations',sha:sha(fs.readFileSync(path.join(evidenceDir,'history','history-notify-receipt.json'))),scope:'observations-only-not-restorable'},{kind:'animation-command-rng-paired-observations',sha:sha(fs.readFileSync(attackReceipt)),scope:'observations-only-not-restorable'}];
const now=s=>s.units.filter(u=>u.hp>0&&K.KINDS[u.kind].air).map(u=>{const b=B.weaponBoxPx(u.kind,u.x,u.z,79);return [u.id,b.l,b.r-1]});
function cold(edges){const q=new I;for(const row of edges)q.add(...row);return q}
function take(s,q){
 const index=q.dump(),base=now(s),a=new Map(base.map(e=>[e[0],e])),old=index.edges,known=new Set(old.map(e=>e[0])),drop=base.filter(e=>!known.has(e[0])).map(e=>e[0]),shift=[],extra=[];
 for(const [i,l,r]of old){const b=a.get(i);if(!b||r-l!==b[2]-b[1])extra.push([i,l,r]);else if(l!==b[1])shift.push([i,l-b[1]])}
 const reset=cold(old),ties=index.ties.filter(([x,...v])=>!eq(reset.byX.get(x),v));
 return {schema:'sparse-endpoint-delta-v2-lab',phase:'pre-plan-x/post-step-world',seed:s.seed,tick:s.tick,baseStateSha:C.strictHash(s),studySha,indexSha:sha(J(index)),data:[drop,shift,extra,ties]};
}
function loadIndex(s,h){
 assert.equal(h.studySha,studySha);assert.equal(h.baseStateSha,C.strictHash(s));assert.equal(h.tick,s.tick);assert.equal(h.seed,s.seed);assert.equal(h.data.length,4);
 const [drop,shift,extra,ties]=h.data,b=new Map(now(s).map(e=>[e[0],e]));
 for(const i of drop)assert(b.delete(i),'drop');
 for(const [i,d]of shift){let e=b.get(i);assert(e&&Number.isSafeInteger(d)&&d!==0,'shift');b.set(i,[i,e[1]+d,e[2]+d])}
 for(const [i,l,r]of extra){assert(Number.isSafeInteger(i)&&i>0&&i<=s.serial&&Number.isSafeInteger(l)&&Number.isSafeInteger(r)&&r>=l,'extra');b.set(i,[i,l,r])}
 const q=cold([...b.values()].sort((a,b)=>a[0]-b[0])),seen=new Set;
 for(const [x,...ids]of ties){assert(!seen.has(x),'unique group');seen.add(x);assert.deepEqual([...q.byX.get(x)].sort((a,b)=>a-b),[...ids].sort((a,b)=>a-b));q.byX.set(x,ids)}
 assert.equal(sha(J(q.dump())),h.indexSha,'full index SHA');assert.deepEqual(take(s,q),h,'canonical history delta');return q;
}
const attach=(s,q)=>{const t=T.tieCtx(s,'sparse');t.ix=q;return t};
T.installTie();const rows=[];
for(const f of a.fixtures){
 const anchor=I.load(f.index),p=C.makeSession(api,identity,{match:'history-'+f.seed,state:f.state,origin:{kind:'archived-state',artifactSha:studyOrigin},research:{status:'history-lab',history:take(f.state,anchor),nativeEvidence:structuredClone(observed)}});
 let w=C.checkpoint(p,api,identity),opts={seal:w.seal,match:p.match,tick:p.state.tick,historyStudySha:studySha};
 assert.throws(()=>C.restore(w.raw,api,identity,{seal:w.seal,match:p.match,tick:p.state.tick}),e=>e.code==='requires-history-adapter');
 assert.throws(()=>C.restore(w.raw,api,identity,{...opts,historyStudySha:'0'.repeat(64)}),e=>e.code==='requires-history-adapter');
 let restore=C.restore(w.raw,api,identity,opts),rc=attach(restore.state,loadIndex(restore.state,restore.research.history)),ref=structuredClone(f.state),b=attach(ref,I.load(f.index)),coldState=structuredClone(f.state),cc=attach(coldState,new I);
 const size={fullIndex:Buffer.byteLength(J(f.index)),delta:Buffer.byteLength(J(restore.research.history)),checkpoint:C.snapshotSizes(w)},stats={seed:f.seed,tick:f.t,steps:0,events:0,size,reconnects:0,missingHistoryRefusal:2,coldFirstState:null,coldFirstEvent:null};
 // Tampered delta + recomputed wrapper is still detected by exact expected index; outer trusted seal protects authentic artifacts.
 const altered=structuredClone(restore.research.history);altered.indexSha='0'.repeat(64);assert.throws(()=>loadIndex(restore.state,altered));
 for(let i=0;i<90&&ref.mode==='play';i++){
  const e=E.step(ref),g=C.advanceOne(restore,api,{historyStep:E.step,historyCapture:s=>take(s,rc.ix)}),bad=E.step(coldState);
  assert.equal(C.strictHash(ref),C.strictHash(restore.state),'full state '+f.seed+' '+ref.tick);assert.equal(C.strictHash(e),C.strictHash(g),'events');
  assert.deepEqual(b.ix.dump(),rc.ix.dump(),'full endpoint index');stats.steps++;stats.events+=e.length;
  if(!stats.coldFirstState&&J(coldState)!==J(ref))stats.coldFirstState=ref.tick;
  if(!stats.coldFirstEvent&&J(bad)!==J(e))stats.coldFirstEvent=ref.tick;
  if([19,59].includes(i)){w=C.checkpoint(restore,api,identity);let next=C.restore(w.raw,api,identity,{seal:w.seal,match:restore.match,tick:restore.state.tick,historyStudySha:studySha});rc=attach(next.state,loadIndex(next.state,next.research.history));restore=next;stats.reconnects++}
 }
 stats.endDigest=api.digest(ref);stats.endStateSha=C.strictHash(ref);stats.ledger=C.audit(restore,api);stats.coldEndJSONEqual=J(coldState)===J(ref);stats.savedHistoryIndexSha=restore.research.history.indexSha;stats.lastCheckpoint=C.snapshotSizes(C.checkpoint(restore,api,identity));rows.push(stats);
}
console.log(JSON.stringify({identity,studySha,sourceFixtureArchiveSha:studyOrigin,evidence:observed,scope:'F79 history research adapter only; combined native memory/animation/RNG observations are not an executable native checkpoint.',rows},null,2));