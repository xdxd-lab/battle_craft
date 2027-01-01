import fs from'node:fs';import assert from'node:assert/strict';import v8 from'node:v8';import{gunzipSync}from'node:zlib';import{createHash}from'node:crypto';import * as S from'../current/dev02-four-seats/sim.mjs';import{KINDS}from'../current/dev02-four-seats/roster.mjs';
const p='w_holdout/',r=p+'receipts/',sha=x=>createHash('sha256').update(x).digest('hex'),protocol=fs.readFileSync(p+'protocol.md'),out=r+'selected.json';assert(!fs.existsSync(out),'selection already frozen');
const ds=[],cand=[];
for(const kind of ['natural','legal'])for(const seed of kind==='natural'?[20270102,20270103,20270104]:[20270105]){
 const original=r+'discover-'+kind+'-'+seed+'.json';if(!fs.existsSync(original))continue;
 const extended=r+'extended-'+kind+'-'+seed+'.json';const file=fs.existsSync(extended)?extended:original;
 if(file!==original){const oldRaw=fs.readFileSync(original),old=JSON.parse(oldRaw);ds.push({kind,seed,complete:!!old.stopReason,stop:old.stopReason,progressed:old.final?.tick,peak:old.max.live,found:Object.keys(old.found),receiptSHA:sha(oldRaw),original22k:true});}
 const raw=fs.readFileSync(file),a=JSON.parse(raw);if(file!==original)assert(a.replayedOriginalPrefix?.stateSHA===JSON.parse(fs.readFileSync(original)).final.stateSHA);
 ds.push({kind,seed,complete:!!a.stopReason,stop:a.stopReason,progressed:a.final?.tick??a.progress.at(-1)?.tick??0,peak:a.max.live,found:Object.keys(a.found),receiptSHA:sha(raw)});
 for(const [key,x]of Object.entries(a.found)){const f=p+'inputs/'+x.name+'.v8.gz';assert.equal(sha(fs.readFileSync(f)),x.gzipSHA);cand.push({...x,scope:kind==='natural'?'fresh natural four-AI':'fresh legal controlled shop commands',file:f,key,seed});}
}
const balance=cand.find(x=>x.scope.startsWith('fresh natural')&&x.key==='balanced'),skew=cand.find(x=>x.scope.startsWith('fresh natural')&&x.key==='skewed'&&x.seed!==balance?.seed),chosen=[balance,skew].filter(Boolean);
if(chosen.length<2){const a=cand.find(x=>x.name==='legal-20270105-balanced');if(a)chosen.push(a)}
for(const prior of ['v678_priorLegal900','v678_mixedLegal900']){
 if(chosen.length>=2)break;
 const file='fixtures/'+prior+'.v8.gz',gz=fs.readFileSync(file),s=v8.deserialize(gunzipSync(gz)),teams={A:0,B:0};let ground=0;
 for(const u of s.units){teams[u.team]++;ground+=!KINDS[u.kind].air}
 chosen.push({name:prior,scope:'pre-existing controlled legal, not fresh; W timing holdout',file,key:'balanced fallback',seed:s.seed,tick:s.tick,live:s.units.length,teams,ground,smaller:Math.min(teams.A,teams.B)/s.units.length,v8SHA:sha(gunzipSync(gz)),gzipSHA:sha(gz),stateSHA:sha(JSON.stringify(s)),digest:S.digest(s),bytes:gz.length});
}
assert.equal(chosen.length,2);
for(const c of chosen){assert(c.live>=800&&c.live<=1500);assert(c.ground/c.live>=.65);const d=v8.deserialize(gunzipSync(fs.readFileSync(c.file)));assert.equal(d.version,79);assert.equal(d.mode,'play');assert.equal(d.tick,c.tick);assert.equal(d.units.length,c.live);assert.equal(sha(JSON.stringify(d)),c.stateSHA);}
const x={frozenUTC:new Date().toISOString(),protocolSHA:sha(protocol),extensionSHA:sha(fs.readFileSync(p+'extension.md')),discovery:ds,eligible:cand.map(c=>({name:c.name,seed:c.seed,key:c.key,tick:c.tick,live:c.live,teams:c.teams,ground:c.ground})),chosen,notes:'First fixed seed natural balanced and different-seed skewed. If insufficient, independent legal and prior legal fallback in predefined order. No candidate timers used.'};fs.writeFileSync(out,JSON.stringify(x,null,1)+'\n');console.log(x.chosen.map(c=>[c.name,c.seed,c.tick,c.live,c.teams,c.ground,c.gzipSHA]));
