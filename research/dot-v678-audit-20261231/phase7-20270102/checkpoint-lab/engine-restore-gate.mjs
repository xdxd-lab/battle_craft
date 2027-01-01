import fs from'node:fs';import path from'node:path';import v8 from'node:v8';import zlib from'node:zlib';import {execFileSync}from'node:child_process';import {pathToFileURL}from'node:url';import assert from'node:assert/strict';import * as C from'./checkpoint.mjs';
const root=path.resolve(process.argv[2]),receipt=JSON.parse(fs.readFileSync(process.argv[3],'utf8')),probeNode=process.argv[4]??'node';
const paths=path.join(root,'dev02-four-seats');
const S=await import(pathToFileURL(path.join(paths,'sim.mjs')).href),D=await import(pathToFileURL(path.join(paths,'defense-tower.mjs')).href),P=await import(pathToFileURL(path.join(paths,'special-powers.mjs')).href),api={...S,towerSpec:D.towerSpec,SPECIAL_POWER_COSTS:P.SPECIAL_POWER_COSTS};
const id=C.runtimeIdentity(receipt.manifest,execFileSync('git',['-C',root,'rev-parse','HEAD']).toString().trim());id.engine.execSha=C.sha(fs.readFileSync(process.execPath));assert.deepEqual(id,receipt.identity);
const cp=C.checkpoint(C.makeSession(api,id,{match:'engine-gate-real',state:api.createSim({version:79,seed:7829,bots:['N','W','S','E']}),origin:{kind:'new-seed',artifactSha:null}}),api,id);
const child=`import fs from'node:fs';import path from'node:path';import {pathToFileURL}from'node:url';import * as C from'${new URL('./checkpoint.mjs',import.meta.url).href}';
const o=JSON.parse(fs.readFileSync(0,'utf8')),imp=p=>import(pathToFileURL(path.join(o.root,'dev02-four-seats',p)).href);
const S=await imp('sim.mjs'),D=await imp('defense-tower.mjs'),P=await imp('special-powers.mjs'),api={...S,towerSpec:D.towerSpec,SPECIAL_POWER_COSTS:P.SPECIAL_POWER_COSTS};
const i=C.runtimeIdentity(o.manifest,C.PIN);i.engine.execSha=C.sha(fs.readFileSync(process.execPath));let r;
try{let z=C.restore(o.raw,api,i,{seal:o.seal,match:'engine-gate-real',tick:0});r={ok:true,stateDigest:api.digest(z.state)}}catch(e){r={ok:false,code:e.code??e.constructor.name}}
console.log(JSON.stringify({source:i.source,engine:i.engine,actualRestore:r}));`;
const payload=JSON.stringify({root,manifest:receipt.manifest,raw:cp.raw,seal:cp.seal});
const result=[process.execPath,probeNode].map(node=>JSON.parse(execFileSync(node,['--input-type=module','-e',child],{input:payload,maxBuffer:1e6}).toString()));
assert(result[0].actualRestore.ok);assert.equal(result[1].actualRestore.ok,false);assert.equal(result[1].actualRestore.code,'wrong-engine');
console.log(JSON.stringify({snapshotSeal:cp.seal,sameEngine:result[0],otherEngine:result[1]},null,2));