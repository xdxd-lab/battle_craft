import assert from 'node:assert/strict';import fs from'node:fs';import v8 from'node:v8';import {gzipSync}from'node:zlib';import {createHash}from'node:crypto';import * as S from'../current/dev02-four-seats/sim.mjs';import {KINDS}from'../current/dev02-four-seats/roster.mjs';
const p='w_holdout/',receipt=p+'receipts/',hash=x=>createHash('sha256').update(x).digest('hex');
const [kind,rs]=process.argv.slice(2),seed=+rs,bot=kind==='natural',s=S.createSim({version:79,seed,bots:bot?S.SEAT_IDS:[]});
assert(kind==='natural'&&[20270102,20270103].includes(seed));
const prior=JSON.parse(fs.readFileSync(receipt+'discover-natural-'+seed+'.json'));assert(prior.final.mode==='play'&&prior.final.tick===22000&&Object.keys(prior.found).length===0);
const targetFile=receipt+'extended-natural-'+seed+'.json';assert(!fs.existsSync(targetFile));

assert(['natural','legal'].includes(kind)&&Number.isInteger(seed));
const commandsAt=t=> bot?[] : (t===1?[['N',17],['S',17],['W',3],['E',3]]:t===1801?[['W',0],['E',0]]:t===3001?[['N',12],['S',12]]:t===4201?[['W',16],['E',16]]:t===5401?[['N',13],['S',13]]:[]).map(([seat,index])=>({seat,type:'shop',index}));
const result={scope:kind,seed,start:s.tick,cap:35000,stopReason:null,found:{},max:{live:0},commands:[],progress:[]};
let peak=0,total=0,chain='0'.repeat(64),last=-1,eventsBlock=createHash('sha256'),eventsThisBlock=0;const found=new Set();
function stats(){
 let A=0,B=0,ground=0,types={},seats={};for(const u of s.units){A+=u.team==='A';B+=u.team==='B';ground+=!KINDS[u.kind].air;types[u.kind]=(types[u.kind]||0)+1;seats[u.seat]=(seats[u.seat]||0)+1;}
 const n=s.units.length;return{tick:s.tick,live:n,teams:{A,B},smaller:n?Math.min(A,B)/n:0,ground,groundRatio:n?ground/n:0,types,seats};
}
function add(s1,c){
 const name=kind+'-'+seed+'-'+c;const raw=v8.serialize(s),gz=gzipSync(raw,{level:9});fs.writeFileSync(p+'inputs/'+name+'.v8.gz',gz);
 const sw=JSON.stringify(s),row={name,...s1,stateSHA:hash(sw),v8SHA:hash(raw),gzipSHA:hash(gz),digest:S.digest(s),bytes:gz.length,eventsPrefix:total,priorChain:chain,partialEventSHA:eventsBlock.copy().digest('hex'),commands:result.commands.slice()};result.found[c]=row;found.add(c);console.log('FIND',JSON.stringify(row));
}
while(s.mode==='play'&&s.tick<35000){
 const t=s.tick+1,cmd=commandsAt(t);if(cmd.length)result.commands.push(...cmd.map(c=>({tick:t,...c})));
 const ev=S.step(s,cmd);total+=ev.length;eventsThisBlock+=ev.length;eventsBlock.update(JSON.stringify(ev)+'\n');
 const live=s.units.length;
 if(live>peak){peak=live;result.max=stats()}
 if(s.tick>22000&&live>=800&&live<=1500){
  const st=stats(),key=st.smaller>=.25?'balanced':'skewed';
  if(st.groundRatio>=.65&&!found.has(key))add(st,key);
  if((!bot&&found.has('balanced'))||(bot&&found.size===2)){result.stopReason='first-condition candidates obtained';break;}
 }
 if(s.tick%1000===0||s.mode!=='play'){const st=stats(),eh=eventsBlock.digest('hex'),ss=hash(JSON.stringify(s));chain=hash(chain+eh+ss);eventsBlock=createHash('sha256');if(s.tick===22000){assert.equal(ss,prior.final.stateSHA);assert.equal(total,prior.final.total);assert.equal(chain,prior.final.chain);result.replayedOriginalPrefix={tick:s.tick,stateSHA:ss,events:total,chain};console.log('PREFIX VERIFIED',JSON.stringify(result.replayedOriginalPrefix));}const row={...st,mode:s.mode,peak,total,eventsThisBlock,chain,digest:S.digest(s)};eventsThisBlock=0;result.progress.push(row);console.log('STEP',JSON.stringify({seed,tick:s.tick,live,peak,mode:s.mode,smaller:st.smaller,ground:st.ground}));fs.writeFileSync(targetFile,JSON.stringify(result,null,1)+'\n');}
}
result.stopReason??=s.mode==='play'?'step cap':'ended naturally';result.final={...stats(),mode:s.mode,winner:s.winner,total,digest:S.digest(s),stateSHA:hash(JSON.stringify(s)),chain,remainingEventSHA:eventsBlock.copy().digest('hex')};fs.writeFileSync(targetFile,JSON.stringify(result,null,1)+'\n');console.log('FINAL',JSON.stringify({seed,stop:result.stopReason,found:Object.keys(result.found),final:result.final}));
