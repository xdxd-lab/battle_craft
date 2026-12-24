import assert from'node:assert/strict';import fs from'node:fs';import path from'node:path';import{pathToFileURL}from'node:url';
const[base,candidate,out]=process.argv.slice(2),m=(d,name)=>import(pathToFileURL(path.join(d,name))),a=await m(base,'sim.mjs'),b=await m(candidate,'sim.mjs'),aVerify=(await m(base,'verify-record.mjs')).verifyRecord,bVerify=(await m(candidate,'verify-record.mjs')).verifyRecord;let rows=[];
for(const v of [69,72,73,74,75,76,77]){
 const botSets=[['N','E','S','W'],['E','W']];let sim=v===77?b:a;
 for(let bots of botSets){let pads=sim.padsFor(v),p=pads.findIndex(x=>x.kind==='warbringer'),r={version:v,seed:(1000+v),bots,ticks:600,commands:bots.length===4?[]:[{tick:1,seat:'N',type:'shop',index:p},{tick:150,seat:'S',type:'shop',index:p}]};
  const digest=sim.replay(r).final,record={...r,digest}, result=bVerify(JSON.stringify(record));assert(result.ok,JSON.stringify(result));
  if(v<77){assert(aVerify(JSON.stringify(record)).ok);assert.equal(b.replay(r).final,digest);}
  rows.push({version:v,bots,expected:digest,actual:result.actual,ticks:result.ticks,ok:result.ok});
 }
}
fs.writeFileSync(out,JSON.stringify(rows,null,2));console.log(rows.length,'replay fixtures accepted and exact');
