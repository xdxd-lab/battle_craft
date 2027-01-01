const base='/A/dev02-four-seats/',cand='/W/dev02-four-seats/';
const H=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
function err(m){throw new Error(m);}
function exact(a,b){
 if(Object.is(a,b))return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Object.getPrototypeOf(a)!==Object.getPrototypeOf(b))return false;
 const x=Reflect.ownKeys(a),y=Reflect.ownKeys(b);if(x.length!==y.length)return false;
 for(let i=0;i<x.length;i++)if(x[i]!==y[i]||!exact(a[x[i]],b[y[i]]))return false;
 return true;
}
function assertEq(a,b,m){if(!exact(a,b)||JSON.stringify(a)!==JSON.stringify(b))err(m);}
const load=async u=>await (await fetch(u,{cache:'no-store'})).json();
const commandMap=r=>{const m=new Map();for(const c of r.commands){let row=m.get(c.tick);if(!row)m.set(c.tick,row=[]);row.push(c);}return m;};
const forTick=(m,t)=>m.get(t)||[];
const roster=s=>{const a={A:0,B:0};for(const u of s.units)a[u.team]++;return{tick:s.tick,live:s.units.length,teams:a};};
const ledger=s=>{
 const q={},ids=new Set();for(const u of s.units){if(ids.has(u.id))err('duplicate active ID');ids.add(u.id);}
 for(const w of s.paidDeployments){if(!s.seats[w.seat].alive)err('fallen pending');for(const u of w.units){if(ids.has(u.id)||u.seat!==w.seat)err('pending ID mismatch');ids.add(u.id);q[u.seat]=(q[u.seat]||0)+1;}}
 for(const [k,x]of Object.entries(s.seats)){if(x.paidUnits!==x.deployed+x.pendingDeployment+x.forfeitedDeployment||x.pendingDeployment!==(q[k]||0))err('paid ledger mismatch '+k);}
 return Object.fromEntries(Object.entries(s.seats).map(([k,x])=>[k,{paid:x.paidUnits,deployed:x.deployed,pending:x.pendingDeployment,forfeit:x.forfeitedDeployment,buys:x.buys,gold:x.gold}]));
};
export async function parity(){
 const A=await import(base+'sim.mjs'),B=await import(cand+'sim.mjs'),sel=await load('/selection');
 const raw=await(await fetch('/snapshot',{cache:'no-store'})).text(),a=JSON.parse(raw),b=structuredClone(a);
 assertEq(a,b,'initial');if(await H(raw)!==sel.window.stateSHA||JSON.stringify(a)!==raw||A.digest(a)!==sel.window.stateFNV||B.digest(b)!==sel.window.stateFNV||a.units.length!==325||a.tick!==6000)err('fixture mismatch');
 ledger(a);ledger(b);let rows=[],events=0,transient=0,peak=325;
 for(let i=0;i<120;i++){
  const ea=A.step(a,[]),eb=B.step(b,[]);assertEq(a,b,'full state step '+a.tick);assertEq(ea,eb,'full event step '+a.tick);ledger(a);ledger(b);events+=ea.length;transient+=ea.filter(e=>e.transient).length;peak=Math.max(peak,a.units.length);
  rows.push({tick:a.tick,sha:await H(JSON.stringify(a)),eventSHA:await H(JSON.stringify(ea)),events:ea.length,live:a.units.length});
 }
 return {scope:'Chrome same engine stock vs exact W',steps:120,orderedEvents:events,transient,peak,start:325,final:a.units.length,digest:A.digest(a),Wdigest:B.digest(b),paidSeatArmChecks:121*8,windowSteps:rows};
}
export async function bench(arm){
 const S=await import((arm==='W'?cand:base)+'sim.mjs'),sel=await load('/selection'),ref=await load('/window-oracle');
 const raw=await(await fetch('/snapshot',{cache:'no-store'})).text(),state=JSON.parse(raw),cm=commandMap({commands:sel.window.commands});if(await H(raw)!==sel.window.stateSHA||S.digest(state)!==sel.window.stateFNV)err('benchmark snapshot altered');
 let w=JSON.parse(raw);for(let i=0;i<100&&w.mode==='play';i++)S.step(w,structuredClone(forTick(cm,w.tick+1)));w=null;
 const ms=[],live=[],events=[];let count=0,t0=performance.now();
 for(let i=0;i<120;i++){let t=performance.now();const ev=S.step(state,forTick(cm,state.tick+1));ms.push(performance.now()-t);count+=ev.length;events.push(ev.length);live.push(state.units.length);}
 const wall=performance.now()-t0,sort=ms.slice().sort((a,b)=>a-b),quant=p=>sort[Math.ceil(p*sort.length)-1];
 const last=ref.at(-1);if(state.tick!==last.tick||await H(JSON.stringify(state))!==last.sha||count!==ref.reduce((a,b)=>a+b.events,0)||events.some((x,i)=>x!==ref[i].events)||live.some((x,i)=>x!==ref[i].live))err('benchmark did not reproduce exact window oracle');
 return {arm,wallMs:wall,wallMsPer:wall/120,p50:quant(.50),p95:quant(.95),over33:ms.filter(x=>x>1000/30).length,warmSteps:100,steps:120,events:count,digest:S.digest(state),finalSHA:last.sha,startTick:sel.best.tick,endTick:state.tick,perStepMs:ms,live};
}
