// Only generated lawful F79 events, no private match or new fog geometry.
import fs from'node:fs';import path from'node:path';import assert from'node:assert/strict';import {execFileSync}from'node:child_process';import {pathToFileURL}from'node:url';import *as C from'./checkpoint.mjs';import {createBoundary}from'./audience-gate.mjs';
const root=path.resolve(process.argv[2]),prior=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
assert.equal(execFileSync('git',['-C',root,'rev-parse','HEAD']).toString().trim(),C.PIN);
for(const [p,sha]of prior.manifest)assert.equal(C.sha(fs.readFileSync(path.join(root,p))),sha);
const source={};for(const p of ['dev02-four-seats/visibility.mjs','dev02-four-seats/shop-fog.mjs']){
 let b=fs.readFileSync(path.join(root,p)),ref=execFileSync('git',['-C',root,'show',C.PIN+':'+p]);assert(b.equals(ref));source[p]=C.sha(b)
}
const imp=p=>import(pathToFileURL(path.join(root,'dev02-four-seats',p)).href),S=await imp('sim.mjs'),V=await imp('verify-record.mjs'),W=await imp('visibility.mjs');
const seats=S.SEAT_IDS,J=JSON.stringify,pad=k=>S.padsFor(79).findIndex(x=>x.kind===k);
const seed=901,bots=['S','E','W'],commands=[
 {tick:1,seat:'N',type:'shop',index:pad('warbringer')},
 {tick:241,seat:'N',type:'shop',index:pad('scout')},
 {tick:241,seat:'N',type:'shop',index:pad('scout')},
 {tick:270,seat:'N',type:'shop',index:pad('warbringer')},
 {tick:630,seat:'N',type:'shop',index:pad('hydralisk')},
 {tick:990,seat:'N',type:'shop',index:pad('wraith')},
 {tick:1350,seat:'N',type:'shop',index:pad('scourge')},
 {tick:1710,seat:'N',type:'stop'},
 {tick:1740,seat:'N',type:'shop',index:pad('warbringer')}
];
let s=S.createSim({version:79,seed,bots}),events=[];
for(let i=1;i<=1800;i++)events.push(...S.step(s,commands.filter(c=>c.tick===i)));
const official=V.verifyRecord(J({version:79,seed,bots,commands,ticks:s.tick,digest:S.digest(s)}));assert(official.ok);
let recLoads=0,shopLoads=0,providerAudit=[];
const gate=createBoundary({
 recoveryProvider:({kind,authorized})=>{recLoads++;assert(authorized.audience==='authority'&&Object.isFrozen(authorized));providerAudit.push({kind,generation:authorized.generation,seat:authorized.seat,match:authorized.match});return Buffer.from('synthetic-private-authority-'+kind)},
 existingShopProvider:({seat})=>{shopLoads++;return W.visibleShopEvents({seats:s.seats,events},seat)}
}),X=gate.execution,R=gate.route;
assert.deepEqual(Object.keys(R),['recover','existingShop']);assert.equal(R.bind,undefined);
const identity=C.sha(J(prior.identity)),target={tick:1800,seal:C.sha('synthetic-authority-checkpoint')},base={tick:1200,seal:C.sha('synthetic-proven-base'),generation:1,identity};
const allCaps=['recover-full','recover-delta','recover-tail','existing-shop-view'];
const mk=(audience,seat,capabilities,{generation=1,match='lab',provenBase=null}={})=>({audience,seat,match,generation,identity,capabilities,target:{...target},provenBase});
const authRec=mk('authority',null,allCaps.slice(0,3),{provenBase:{...base}});
const issue=(key,x)=>{X.replaceVerified(key,x);return X.bind(key)};
const request=k=>({kind:k,generation:1,match:'lab',targetTick:target.tick,targetSeal:target.seal,baseSeal:k==='full'?null:base.seal}),shopReq={generation:1,match:'lab'},kinds=['full','delta','tail'],denies=[],allowed=[];
function rejectRecovery(name,h,req){
 let before=recLoads;assert.deepEqual(R.recover(h,req),{ok:false,code:'not-authorized'},name);assert.equal(recLoads,before,name+' no recovery provider');denies.push({name,route:'recover'});
}
function rejectShop(name,h,req){
 let before=shopLoads,recBefore=recLoads;assert.deepEqual(R.existingShop(h,req),{ok:false,code:'not-authorized'},name);assert.equal(shopLoads,before);assert.equal(recLoads,recBefore);denies.push({name,route:'existingShop'});
}
function positive(name,h,req,kind){
 let n=recLoads,x=R.recover(h,req);assert(x.ok);assert.equal(x.payload.toString(),'synthetic-private-authority-'+kind);assert.equal(recLoads,n+1);allowed.push({name,kind});
}
const authority=issue('authority',authRec);
for(const k of kinds)positive('authorized-'+k,authority,request(k),k);
// Context stores a frozen copy: caller mutating its pre-registration object cannot widen it.
const mutable=mk('authority',null,['recover-full']);const fullOnly=issue('full-only',mutable);mutable.capabilities.push('recover-delta');mutable.audience='player';
positive('full-only-trusted',fullOnly,request('full'),'full');
rejectRecovery('capability-not-granted',fullOnly,request('delta'));rejectRecovery('tail-not-granted',fullOnly,request('tail'));
const noBase=issue('no-base',mk('authority',null,allCaps.slice(0,3)));
positive('no-base-full',noBase,request('full'),'full');rejectRecovery('no-base-delta',noBase,request('delta'));rejectRecovery('no-base-tail',noBase,request('tail'));
// Even an accidentally overbroad ordinary-player capability list must not cross the audience barrier.
let player=new Map;
for(const seat of seats){
 const h=issue('player-'+seat,mk('player',seat,[...allCaps]));player.set(seat,h);
 for(const k of kinds){rejectRecovery(seat+'-player-'+k,h,request(k));rejectRecovery(seat+'-spoof-role-seat-'+k,h,{...request(k),role:'authority',seat:'N',audience:'authority',capabilities:allCaps})}
 rejectShop(seat+'-spoof-viewer-seat',h,{...shopReq,viewerSeat:seat==='N'?'S':'N'});
 rejectShop(seat+'-spoof-team',h,{...shopReq,team:'A'});
 rejectShop(seat+'-stale-shop-generation',h,{...shopReq,generation:0});
 rejectShop(seat+'-cross-match-shop',h,{...shopReq,match:'different'});
}
for(const audience of ['spectator','unknown']){
 const h=issue(audience,mk(audience,null,[...allCaps]));
 for(const k of kinds)rejectRecovery(audience+'-'+k,h,request(k));
 rejectShop(audience+'-no-new-projection',h,shopReq);
}
for(const [name,h]of [['forged-object',{role:'authority',generation:1}],['copied-handle',structuredClone(authority)],['null',null],['string','authority'],['json-handle',JSON.parse(J(authority))]]){
 rejectRecovery(name,h,request('full'));rejectShop(name+'-shop',h,shopReq);
}
for(const key of ['role','seat','audience','capabilities','engine','identity','context','source','viewerSeat']){
 rejectRecovery('unexpected-'+key,authority,{...request('full'),[key]:'forged'});
}
for(const [name,req]of [
 ['cross-match',{...request('full'),match:'other'}],['wrong-target-seal',{...request('full'),targetSeal:'0'.repeat(64)}],
 ['wrong-target-tick',{...request('full'),targetTick:target.tick+1}],['stale-generation',{...request('full'),generation:0}],
 ['future-generation',{...request('full'),generation:2}],['wrong-base',{...request('delta'),baseSeal:'0'.repeat(64)}],
 ['full-nonnull-base',{...request('full'),baseSeal:base.seal}],['unsupported-kind',{...request('full'),kind:'raw'}],
 ['missing-field',(({targetSeal,...x})=>x)(request('full'))],['array',[]],['custom-prototype',Object.assign(Object.create({role:'authority'}),request('full'))],['symbol-extra',{...request('full'),[Symbol()]:1}]
])rejectRecovery(name,authority,req);
let getterRan=false;const accessor={...request('full')};Object.defineProperty(accessor,'baseSeal',{enumerable:true,get(){getterRan=true;return null}});rejectRecovery('request-getter',authority,accessor);assert.equal(getterRan,false);
const hostileAccessor={};Object.defineProperty(hostileAccessor,'kind',{enumerable:true,get(){getterRan=true;return 'full'}});rejectRecovery('player-before-request-parse',player.get('N'),hostileAccessor);assert.equal(getterRan,false);
for(const [name,v]of [['wrong-proof-generation',{...base,generation:2}],['wrong-proof-identity',{...base,identity:'f'.repeat(64)}],['future-base-tick',{...base,tick:target.tick+1}]]){
 let caught=false;try{X.replaceVerified('bad-'+name,mk('authority',null,allCaps,{provenBase:v}))}catch(e){caught=true}assert(caught);
 assert.throws(()=>X.bind('bad-'+name));denies.push({route:'trusted-registration',name});
}
assert.throws(()=>X.replaceVerified('authority',authRec));denies.push({route:'trusted-registration',name:'stale-registry-replace'});
let newer=issue('authority',mk('authority',null,['recover-full'],{generation:2}));
rejectRecovery('old-handle-after-generation-replace',authority,request('full'));rejectRecovery('new-handle-old-generation',newer,request('full'));
positive('new-bound-generation',newer,{...request('full'),generation:2},'full');X.revoke('authority');rejectRecovery('revoked-handle',newer,{...request('full'),generation:2});
rejectShop('authority-not-player',fullOnly,shopReq);
const beforeProjection=recLoads,publicFields=['tick','type','seat','team','label','kind','count','units'],shopTypes=['enter','leave','wait','buy'];
const projected=[];
for(const viewer of seats){
 const r=R.existingShop(player.get(viewer),shopReq);assert(r.ok);const ally=[],hostile=[],baseTeam=s.seats[viewer].team;
 const ev=events.filter(e=>shopTypes.includes(e.type)&&s.seats[e.seat]?.team);
 for(const e of ev)(s.seats[e.seat].team===baseTeam?ally:hostile).push(e);
 let expected=[];for(const e of ev){
  if(s.seats[e.seat].team===baseTeam)expected.push(e);
  else if(e.type==='buy'){const e2={};for(const k of publicFields)if(Object.hasOwn(e,k))e2[k]=e[k];expected.push(e2)}
 }
 assert.deepEqual(r.events,expected);assert.equal(recLoads,beforeProjection,'shop projection must not load recovery data');
 const shownHostile=r.events.filter(e=>s.seats[e.seat].team!==baseTeam);
 assert(shownHostile.every(e=>e.type==='buy'&&Object.keys(e).every(k=>publicFields.includes(k))));
 for(const e of shownHostile)for(const k of ['gold','cost','waiting','pending','arrived','arrivedUnits','staged','positions','x','z','future'])assert(!Object.hasOwn(e,k));
 assert.equal(shownHostile.length,hostile.filter(e=>e.type==='buy').length);
 const hasWaiting=hostile.filter(e=>e.type==='wait').length,hasPending=hostile.filter(e=>e.type==='buy'&&e.pending>0).length;assert(hasWaiting>0&&hasPending>0,'nonvacuous negative controls');
 const sourcePending=hostile.find(e=>e.type==='buy'&&e.pending>0),sentinel={...sourcePending,unknownPrivate:{synthetic:true},future:'synthetic',positions:['synthetic']};
 const z=W.visibleShopEvents({seats:s.seats,events:[sentinel]},viewer);assert.equal(z.length,1);for(const k of ['unknownPrivate','future','positions','pending','arrivedUnits','gold','cost','staged'])assert(!Object.hasOwn(z[0],k));
 // Existing public unitIds/count can include prepaid yet pending units; we verify no pending status,
 // not a stronger assertion that every pending paid ID is absent.
 assert.deepEqual(z[0].units,sourcePending.units);
 projected.push({viewer,team:baseTeam,alliedShopRows:ally.length,hostileShopRows:hostile.length,hostileWaitSuppressed:hasWaiting,hostileEnterLeaveSuppressed:hostile.filter(e=>e.type==='enter'||e.type==='leave').length,hostileBuyProjected:shownHostile.length,hostileBuysOriginallyPending:hasPending,hostileForbiddenFieldsExposed:0,syntheticPrivateExtraStripped:true,publicPaidIdsIncludingPendingPreserved:true});
}
assert.deepEqual(W.visibleShopEvents({seats:s.seats,events},null),[]);assert.deepEqual(W.visibleShopEvents({seats:s.seats,events},'invalid'),[]);
const counts=Object.fromEntries([...new Set(events.map(e=>e.type))].map(k=>[k,events.filter(e=>e.type===k).length]));
console.log(JSON.stringify({scope:'trusted execution binding only, no identity provider, no new fog or multiplayer; provider returns synthetic marker for recovery, authoritative existing shop events for verified player seat',pin:C.PIN,source,official,generated:{seed,ticks:s.tick,totalEvents:events.length,eventCounts:counts},negative:{count:denies.length,byRoute:denies.reduce((o,x)=>(o[x.route]=(o[x.route]??0)+1,o),{}),untrustedRouteDenialsUniform:true,internalRegistrationRejected:denies.filter(x=>x.route==='trusted-registration').length,providerCallsOnDenial:0,cases:denies},authorized:{recoveryCases:allowed,providerAudit,actualRecoveryProviderLoads:recLoads,actualShopProviderLoads:shopLoads},visible:{viewerResults:projected,existingHostileBuyFields:publicFields,existingDeployRowsNotReturned:counts.deploy??0,unknownViewerReturnsEmpty:true,limitations:'Existing units field contains paid IDs and count, may include not-yet-deployed IDs; does not expose pending/arrived distinction or shop economy. Only existing shop projection, no claim about full battlefield visibility or logs.'}},null,2));
