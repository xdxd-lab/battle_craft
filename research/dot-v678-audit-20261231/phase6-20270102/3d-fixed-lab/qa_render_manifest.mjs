import assert from 'node:assert/strict';import crypto from 'node:crypto';import path from 'node:path';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
export function testManifest(M,rootA,rootB){
 const common=['dev02-four-seats/main.js','dev02-four-seats/high-scene.js','dev02-four-seats/match-clock.mjs','dev02-four-seats/orbital-background.mjs'];
 const sample=M.compareFiles(rootA,rootB,common),simPins=M.verifySimPins(rootA,rootB);assert.equal(sample.files.length,4);assert(simPins.ok);
 for(let invalid of ['assets/music/test.ogg','../outside','/tmp/a','assets/sounds/x.wav','assets/x.mid','dev02-four-seats/combat.mjs'])assert.throws(()=>M.safeRelative(invalid));
 const labs=['dev02-four-seats/main.perf-lab.mjs','dev02-four-seats/perf-telemetry-lab.mjs','dev02-four-seats/perf-fixed-scenario-lab.mjs'];
 // Only this gate fixture is synthetic; sample 4 modules and 3 sim pins above are actual checked bytes.
 const rows=[...sample.files,...labs.map(p=>({path:p,bytes:10,sha256:sha('synthetic:'+p)}))].sort((a,b)=>a.path.localeCompare(b.path)),manifest={files:rows,sha256:sha(JSON.stringify(rows))};
 const proof={fixtureId:'mock',n:2,initialUnits:100,events:3,marks:['00000000','11111111','22222222'],strongSeal:true,stateSHA:['a','b','c'],eventSHA:['d','e']};
 const render={calls:3,triangles:4000,drawnUnits:100},visual={quality:'std',camera:{pos:[1,2,3]},surface:'std',warbringerStatic:false};
 const make=root=>({ready:true,declaredAssetManifestSHA:manifest.sha256,proof:structuredClone(proof),visual:structuredClone(visual),initialRender:structuredClone(render),resources:[...rows.map(f=>({url:root+f.path+'?v=1',initiator:'script'})),...simPins.rows.map(f=>({url:root+f.path+'?v=1',initiator:'script'})),{url:'blob:http://lab.test/q1',initiator:'worker'}]});
 const A=make('http://lab.test/A/'),B=make('http://lab.test/B/'),gate=()=>M.compareReady(A,B,manifest,'http://lab.test/A/','http://lab.test/B/',simPins);
 assert(gate().ok);assert.equal(gate().steps,2);
 for(let [key,value,err] of [['ready',false,/declare ready/],['declaredAssetManifestSHA','bad',/manifest mismatch/],['proof',{...proof,eventSHA:['d','x']},/seal mismatch/],['visual',{...visual,quality:'high'},/settings/],['initialRender',{...render,drawnUnits:99},/workload/]]){
   const old=B[key];B[key]=value;assert.throws(gate,err);B[key]=old;
 }
 B.resources.push({url:'http://lab.test/B/assets/not-covered.webp'});assert.throws(gate,/coverage/);B.resources.pop();
 B.resources.push({url:'https://outside.test/data'});assert.throws(gate,/coverage/);B.resources.pop();
 assert.throws(()=>M.compareReady(A,B,manifest,'http://lab.test/A/','http://lab.test/A/',simPins),/overlap/);
 const save=B.resources;B.resources=B.resources.filter(x=>!x.url.includes('combat.mjs'));assert.throws(gate,/sim modules/);B.resources=save;
 return {actualBytes:{manifestSample:sample,simPins},syntheticReadyGate:{pass:true,negativeCases:9,proofSteps:gate().steps,resources:gate().requiredByteVerifiedResources}};
}
if(process.argv[2]){const {pathToFileURL}=await import('node:url'),M=await import(pathToFileURL(path.resolve(process.argv[2])).href);console.log(JSON.stringify(testManifest(M,process.argv[3],process.argv[4]),null,1))}
