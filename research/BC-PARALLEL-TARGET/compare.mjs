import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
const S=structuredClone;
const D=JSON.parse(fs.readFileSync(new URL('./fixtures.json',import.meta.url)));
const [mode,v,arg=''] = process.argv.slice(2);
const impl=arg || '/tmp/bc65-worker';
const root64=process.env.BC_BASE64??'/tmp/bc64-release';
const root61=process.env.BC_BASE61??'/tmp/bc-dot-first-2da8b0e/release61';
const baseRoot=v==='61'?root61:root64, candRoot=path.join(impl,'cand'+v);
const load=(r,n)=>import(pathToFileURL(path.join(r,'dev02-four-seats',n)));
const base=await load(baseRoot,'sim.mjs');
const candidate=await load(candRoot,'sim.mjs');
const {start}=await import('./pool-adapter.mjs');
const engine={base:{step:base.step,close:async()=>{},digest:base.digest}};
function quant(a,p){return [...a].sort((x,y)=>x-y)[Math.max(0,Math.ceil(a.length*p)-1)];}
function write(name,rows){fs.appendFileSync(name,rows.map(r=>JSON.stringify(r)).join('\n')+'\n');}
const report=r=>console.log(JSON.stringify(r));
const scenes=['fourBotsPeak','approach400','stress400','stress600','stress900'];
try{
 const variants=process.env.VARIANTS?.split(',')??['base','packed','worker2','worker4'];
 for(const k of variants.filter(x=>x!=='base'))engine[k]={...await start(k, candidate, candRoot),digest:candidate.digest};
 if(mode==='parity'){
   const tests=[...['empty',...scenes,'friendlyCross','airDense'].map(s=>[s,D[s],120]),...[[8,7,420],[16,11,420],[46,19,480],[62,42,600],[67,42,1800],[67,43,1000]].map(([version,seed,ticks])=>['v'+version+'/seed'+seed,base.createSim({version,seed,bots:base.SEAT_IDS}),ticks])];
   const ch=Object.fromEntries(base.SEAT_IDS.map((seat,i)=>[seat,[0,1,2,3].map(k=>base.padsFor(67).findIndex(p=>p.kind===['marine','dragoon','hydralisk','wraith'][(i+k)%4]))]));
   tests.push(['v67-four-human-inputs',base.createSim({version:67,seed:205,bots:[]}),1050,t=>t%180===1?base.SEAT_IDS.map(seat=>({seat,type:'shop',index:ch[seat][Math.floor(t/180)%4]})):[]]);
   const x=S(D.stress400);x.units=x.units.filter(u=>u.team!==x.seats.N.team).slice(0,35);const hit=x.units[0],first=x.seats.N.fixedTowers[0];
   x.units.forEach((u,i)=>{u.x=first.x+((i%7)-3)*0.4;u.z=first.z+3+Math.floor(i/7)*0.43;});const ally=S(D.stress400.units.find(u=>u.team===x.seats.N.team));x.units.push(ally);hit.hp=1;hit.sh=0;
   for(const u of [hit,hit,ally])x.towerShots.push({id:++x.shotSerial,seat:'N',kind:'sunken',towerId:1,target:u.id,air:false,delivery:'atTarget',x:first.x,z:first.z,tx:u.x,tz:u.z,due:0});
   tests.push(['v67-due-shots-kill-and-fizzle',x,180]);
   let ticks=0,events=0,transient=0;
   for(const [scene,start,n,commands=()=>[]] of tests){
     const states=Object.fromEntries(variants.map(k=>[k,S(start)]));
     let ev=0,tr=0;for(let tick=1;tick<=n;tick++){
       const cmds=commands(tick),e=base.step(states.base,S(cmds));ev+=e.length;tr+=e.filter(o=>o.transient).length;
       for(const k of variants.slice(1)){assert.deepStrictEqual(await engine[k].step(states[k],S(cmds)),e,scene+' '+k+' events '+tick);assert.deepStrictEqual(states[k],states.base,scene+' '+k+' state '+tick);}
     }
     ticks+=n;events+=ev;transient+=tr;report({v,scene,n,ev,tr});
   }
   report({v,passed:true,ticks,events,transient,variants,stats:Object.fromEntries(variants.slice(1).map(k=>[k,engine[k].stats?.()]))});
 }
 if(mode==='timing'){
  const rounds=+process.env.ROUNDS||4;
  const samples=+process.env.SAMPLES||100;
  for(const scene of process.env.SCENES?.split(',')??scenes){
    const digest=new Set();
    for(let i=0;i<rounds;i++){
      const order=variants.map((_,j)=>variants[(j+i)%variants.length]);
      for(const k of order){
        const warm=S(D[scene]);for(let j=0;j<40;j++)await engine[k].step(warm,[]);
        engine[k].resetStats?.();
        const x=S(D[scene]),rows=[];
        for(let tick=1;tick<=20+samples;tick++){
          const a=performance.now();await engine[k].step(x,[]);const ms=performance.now()-a;
          if(tick>20)rows.push({v,scene,k,round:i,tick,ms,live:x.units.length});
        }
        const d=engine[k].digest(x);digest.add(d);
        write('step'+v+'.jsonl',rows);
        const q=rows.map(r=>r.ms);
        report({v,scene,k,i,p50:quant(q,.50),p95:quant(q,.95),digest:d,stats:engine[k].stats?.()});
      }
    }
    assert.equal(digest.size,1,scene+' final digest');
  }
 }
 if(mode==='paced'){
   // Same cadence/debt policy for both synchronous and awaited steps.
   const selected=process.env.SCENES?.split(',')??['stress600','stress900'];
   const rounds=+process.env.ROUNDS||2;
   for(let i=0;i<rounds;i++)for(const scene of (i%2?[...selected].reverse():selected))for(const k of (i%2?[...variants].reverse():variants)){
     const warm=S(D[scene]);for(let s=0;s<80;s++)await engine[k].step(warm,[]);
     engine[k].resetStats?.();
     let debt=0, prev=0, phase='', n=0, x=S(D.empty),steps=0;
     const zero=performance.now();const rows=[];
     for(let f=0;;){
        const rem=zero+f*1000/60-performance.now();if(rem>0)await sleep(rem);
        const start=performance.now(),now=start-zero,t=now/1000;if(t>=27)break;
        const next=t<10?'idle':t<20?'heavy':'cleared';
        if(next!==phase){phase=next;x=S(phase==='heavy'?D[scene]:D.empty);n=0;}
        debt+=(now-prev)*60/1000;prev=now;
        const before=debt,deadline=performance.now()+10;let count=0;
        while(debt>=1-1e-8&&count<12&&(!count||performance.now()<deadline)){
          debt=Math.max(0,debt-1);await engine[k].step(x,[]);count++;
          if(++n===100){x=S(phase==='heavy'?D[scene]:D.empty);n=0;}
        }
        steps+=count;rows.push({v,scene,k,round:i,t,phase,count,steps,debt,before,drainMs:performance.now()-start});
        f=Math.max(f+1,Math.floor((performance.now()-zero)/(1000/60))+1);
     }
     write('paced'+v+'.jsonl',rows);
     const heavy=rows.filter(r=>r.phase==='heavy'),after=rows.filter(r=>r.phase==='cleared');
     report({v,scene,k,i,heavySteps:heavy.reduce((a,r)=>a+r.count,0),peakDebt:Math.max(...heavy.map(r=>r.debt)),recoverS:after.find(r=>r.debt<1)?.t-20,stats:engine[k].stats?.()});
   }
 }
}finally{await Promise.all(Object.values(engine).map(e=>e.close()));}
