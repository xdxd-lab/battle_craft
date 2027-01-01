import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
const hashText=async s=>crypto.createHash('sha256').update(s).digest('hex');
export async function testFixed(prepareFixedScenario,exactSeal,{html=null}={}){
 assert.notEqual(exactSeal({a:-0}),exactSeal({a:0}));assert.notEqual(exactSeal({a:undefined}),exactSeal({}));assert.notEqual(exactSeal([,]),exactSeal([null]));assert.notEqual(exactSeal([NaN]),exactSeal([null]));assert.notEqual(exactSeal([Infinity]),exactSeal([null]));
 let o={x:0};assert.notEqual(exactSeal([o,o]),exactSeal([{x:0},{x:0}]));let no=Object.create(null);no.a=3;assert.notEqual(exactSeal(no),exactSeal({a:3}));assert.throws(()=>exactSeal(new Map()));assert.throws(()=>{let x={};x.cycle=x;exactSeal(x)});
 const sim={digest:s=>crypto.createHash('md5').update(JSON.stringify(s)).digest('hex').slice(0,8),step:(s,c)=>{s.tick++;s.applied.push(...c.map(x=>x.type));if(s.finishAt&&s.tick>=s.finishAt)s.mode='end';return c.map(x=>({tick:s.tick,type:x.type,seat:x.seat}))}};
 const st={version:79,seed:17,tick:500,mode:'play',seats:{N:{},W:{},S:{},E:{}},bots:{N:{}},units:[{}],applied:[]};
 const f={id:'mock',state:st,initialDigest:sim.digest(st),commands:[{tick:501,seat:'W',type:'shop',index:3},{tick:501,seat:'W',type:'stop'},{tick:505,seat:'S',type:'goal',x:10,z:2}]};
 const sc=await prepareFixedScenario(sim,f,{steps:30,hashText});
 assert.equal(sc.proof.n,30);assert.equal(sc.proof.events,3);assert.equal(sc.proof.stateSHA.length,31);assert.equal(sc.proof.eventSHA.length,30);assert.deepStrictEqual(st.applied,[]);
 let x=sc.cloneInitial();x.seats.N.foo=1;assert.equal(sc.cloneInitial().seats.N.foo,undefined);
 let c=sc.commandsAt(501);assert.deepStrictEqual(c.map(z=>z.type),['shop','stop']);c[0].index=9;assert.equal(sc.commandsAt(501)[0].index,3);
 x=sc.cloneInitial();let events=0;for(let k=0;k<30;k++)events+=sim.step(x,sc.commandsAt(x.tick+1)).length;let v=sc.verify(x,events);assert(v.ok);assert.equal(sc.verify(x,events+1).ok,false);x.applied=[];assert(!sc.verify(x,events).ok);
 await assert.rejects(()=>prepareFixedScenario(sim,{...f,initialDigest:'deadbeef'},{steps:30}),/digest/);
 await assert.rejects(()=>prepareFixedScenario(sim,{...f,commands:[{tick:501,seat:'N',type:'stop'}]},{steps:30}),/bad fixed command/);
 const ended={...st,finishAt:502};await assert.rejects(()=>prepareFixedScenario(sim,{...f,state:ended,initialDigest:sim.digest(ended)},{steps:30}),/terminal/);
 await assert.rejects(()=>prepareFixedScenario(sim,f,{steps:30,shouldStop:()=>true}),/cancelled/);
 const actual=[];if(html){const text=fs.readFileSync(html,'utf8'),P=JSON.parse(text.match(/<script id="payload" type="application\/json">([\s\S]+?)<\/script>/)[1]);
   const hashes=['1355a29af4014e353ffef4ad255cf83cb3be2f419e62c974b26747d8fdefba9b','12d0d65de396bdd313452f101e386bc6d91bbb83606236ff456dd04c94bea716'];
   const engines=['stock','candidate'].map((k,i)=>{const e=P.engines[k],raw=Buffer.from(e.sourceBase64,'base64');assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),hashes[i]);return vm.runInThisContext('(function(){const self={};'+raw.toString('utf8')+';return {step:'+e.symbols.step+',digest:'+e.symbols.digest+'}})()')});
   for(const id of ['325','929']){const f=P.fixtures.find(x=>x.id===id),a=await prepareFixedScenario(engines[0],f,{steps:120,hashText}),b=await prepareFixedScenario(engines[1],f,{steps:120,hashText});assert.deepStrictEqual(a.proof,b.proof);actual.push({fixtureId:id,steps:120,events:a.proof.events,start:f.initialDigest,final:a.proof.final,perStateSHA:a.proof.stateSHA.length,perEventSHA:a.proof.eventSHA.length,finalSeal:a.proof.stateSHA.at(-1)});}
 }
 return {mock:{steps:30,events:3,sealCases:9,negativeCases:4},actual};
}
if(process.argv[2]){const {pathToFileURL}=await import('node:url'),{prepareFixedScenario,exactSeal}=await import(pathToFileURL(path.resolve(process.argv[2])).href);console.log(JSON.stringify(await testFixed(prepareFixedScenario,exactSeal,{html:process.argv[3]??null}),null,1))}
