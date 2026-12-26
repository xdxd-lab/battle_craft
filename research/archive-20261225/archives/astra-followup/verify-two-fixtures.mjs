// Local-only: reads the supplied pinned F77 worker; does not modify game or contact a server.
// Usage: node verify-two-fixtures.mjs /path/to/dev02-four-seats/verify-record-v676.worker.mjs
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import assert from 'node:assert/strict';
if (!process.argv[2]) throw new Error('pass a local copy of verify-record-v676.worker.mjs');
const bytes = readFileSync(process.argv[2]);
const sha = createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
assert.equal(sha,'f21ada4ec1e7eb82c546d747d64c934c59edb609','worker must match v6-76/F77');
const names = ['f77-no-bots-54000-accepted.json','f77-no-bots-54001-rejected-ticks.json'];
const self = {postMessage(x){self.result=JSON.parse(JSON.stringify(x));}};
vm.runInNewContext(bytes.toString('utf8'), {self,TextEncoder}, {filename:'verify-record-v676.worker.mjs'});
for (const [i,name] of names.entries()){
 const data=readFileSync(new URL(name,import.meta.url),'utf8');
 self.result=null;
 await self.onmessage({data:{size:Buffer.byteLength(data),text:async()=>data}});
 const r=self.result;
 if(!i){assert.equal(r.ok,true);assert.equal(r.ticks,54000);assert.equal(r.expected,'5cbacec3');assert.equal(r.actual,r.expected);assert.equal(r.winner,null);}
 else{assert.equal(r.ok,false);assert.equal(r.code,'ticks');}
 console.log(JSON.stringify({fixture:name,...r}));
}
