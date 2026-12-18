import {step, digest} from '../sim.mjs';
import {stepWithTargetPool} from '../sim-parallel-lab-v65.mjs';
import {createTargetPool} from './target-pool.mjs';

const $=id=>document.getElementById(id), ui={cfg:$('cfg'),run:$('run'),stop:$('stop'),save:$('download'),progress:$('progress'),status:$('status'),rows:$('rows')};
const names={base:'正式版單執行緒',packed:'打包單執行緒',parallel:'2 個 Worker'},keys=Object.keys(names),total=24,warm=4;
let running=false,cancelled=false,report=null,fixture;
const pause=()=>new Promise(resolve=>setTimeout(resolve,0));
function equal(a,b){
  if(Object.is(a,b))return true;
  if(a===null||b===null||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const ka=Object.keys(a),kb=Object.keys(b);
  if(ka.length!==kb.length)return false;
  for(const k of ka)if(!Object.prototype.hasOwnProperty.call(b,k)||!equal(a[k],b[k]))return false;
  return true;
}
async function initial(scenario){
  if(!fixture){const r=await fetch(new URL('fixture.json',import.meta.url));if(!r.ok)throw Error('無法讀取固定場景：'+r.status);fixture=await r.json();}
  const n=scenario==='approach'?400:Number(scenario),depth=scenario==='approach'?10.5:3.5;
  const s=structuredClone(fixture.base);s.units=[];s.serial=n;
  ['N','W','S','E'].forEach((id,side)=>{
    for(let i=0;i<n/4;i++){
      const a=(i%10-4.5)*.62,b=depth+Math.floor(i/10)*.65,[x,z]=[[a,-b],[-b,-a],[-a,b],[b,a]][side];
      const u=structuredClone(fixture.templates[id][i%4]);Object.assign(u,{id:s.units.length+1,x,z});s.units.push(u);
    }
  });return s;
}
function quant(values,q){const x=[...values].sort((a,b)=>a-b);return x[Math.ceil(x.length*q)-1]??null;}
function draw(r){ui.rows.replaceChildren();for(const k of keys){const tr=document.createElement('tr'),fallback=k==='parallel'&&r.workerStatus!=='ready',a=r.rows[k].slice(warm);
    for(const v of [fallback?'回退 · 原版':names[k],...([.5,.95].map(p=>{const x=quant(a,p);return x===null?'—':x.toFixed(2);}))]){
      const td=document.createElement('td');td.textContent=v;tr.append(td);
    }ui.rows.append(tr);}}
function status(text,bad=false){ui.status.textContent=text;ui.status.className=bad?'bad':'summary';}
async function run(){
  if(running)return;running=true;cancelled=false;report=null;window.__bcTargetReport=null;
  ui.cfg.disabled=ui.run.disabled=ui.save.disabled=true;ui.stop.disabled=false;ui.progress.value=0;ui.rows.replaceChildren();
  const workers=Number($('workers').value); names.parallel=workers+' 個 Worker';
  const scene=$('scene').value,deny=$('fallback').checked,r={schema:'bc-worker-lab-1',ruleset:67,scenario:scene,workersRequested:workers,
    environment:{userAgent:navigator.userAgent,crossOriginIsolated:self.crossOriginIsolated,viewportCSS:[innerWidth,innerHeight],devicePixelRatio,concurrencyHint:navigator.hardwareConcurrency,startedAt:new Date().toISOString()},
    ordering:'Rotate stock/packed/parallel each tick; same 24 steps; timings exclude first 4 steps and do not include equality check.',
    rows:{base:[],packed:[],parallel:[]},checked:0,events:0,transient:0,workerStatus:'starting',fellBackReason:null,outcome:'running'};
  let wk,p0;
  try{
    status('正在載入固定場景與 Worker…');
    const s=await initial(scene),states={base:s,packed:structuredClone(s),parallel:structuredClone(s)};r.initialUnitCount=s.units.length;
    p0=await createTargetPool({workers:0});
    try{wk=await createTargetPool({workers,timeoutMs:2500,...(deny?{spawn(){throw Error('測試指定：無法啟動 Worker');}}:{})});r.workerStatus=wk.stats.unavailable?'startup-fallback':'ready';r.fellBackReason=wk.stats.unavailable??null;}
    catch(e){r.workerStatus='startup-fallback';r.fellBackReason=e.message;}
    const calls={base:(v,c)=>step(v,c),packed:(v,c)=>stepWithTargetPool(v,c,p0),
      parallel:(v,c)=>wk?stepWithTargetPool(v,c,wk):step(v,c)};
    for(let i=0;i<total;i++){
      if(cancelled||document.hidden){r.outcome='cancelled';break;}
      const events={},order=[...keys.slice(i%3),...keys.slice(0,i%3)];
      const commands=i===1?[{seat:'N',type:'dir',x:1,z:0},{seat:'E',type:'dir',x:0,z:1}]:i===5?[{seat:'N',type:'stop'},{seat:'E',type:'stop'}]:[];
      for(const k of order){const args=structuredClone(commands),t=performance.now();events[k]=await calls[k](states[k],args);r.rows[k].push(performance.now()-t);}
      for(const k of keys.slice(1)){
        if(!equal(states.base,states[k]))throw Error('第 '+(i+1)+' 步：'+names[k]+' 狀態不一致');
        if(!equal(events.base,events[k]))throw Error('第 '+(i+1)+' 步：'+names[k]+' 事件不一致');
      }
      r.checked++;r.events+=events.base.length;r.transient+=events.base.filter(e=>e.transient).length;
      if(wk?.stats.fellBack&&r.workerStatus!=='startup-fallback'){r.workerStatus='runtime-fallback';r.fellBackReason='執行中回退原版，該步未略過。';}
      ui.progress.value=i+1;status('已核對 '+r.checked+'/'+total+' 步。');await pause();
    }
    r.finalDigest=digest(states.base);if(r.outcome==='running')r.outcome='passed';
    if(r.outcome==='cancelled')status('已停止；已比對 '+r.checked+' 步，這不是完整測試。');
    else status([r.checked+' 步完全一致，含 '+r.events+' 筆事件',r.workerStatus==='ready'?workers+' 個 Worker 已實際執行。':'已回退正式版索敵，沒有把回退當成平行執行。'].join('；'));
  }catch(e){r.outcome='failed';r.error=e.message;status('未通過：'+e.message,true);}
  finally{
    r.stats={packed:p0?{...p0.stats}:null,parallel:wk?{...wk.stats}:null};await Promise.allSettled([p0?.close(),wk?.close()]);
    draw(r);ui.cfg.disabled=ui.run.disabled=ui.save.disabled=false;ui.stop.disabled=true;running=false;report=r;window.__bcTargetReport=r;
  }
}
ui.run.addEventListener('click',run);ui.stop.addEventListener('click',()=>{cancelled=true;status('將在這一步結束後停止。');});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)cancelled=true;});
ui.save.addEventListener('click',()=>{if(!report)return;const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='battlecraft-parallel-target-'+report.scenario+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);});
document.body.dataset.ready='yes';
