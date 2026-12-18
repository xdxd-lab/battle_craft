import {DAT_EXTENTS, SOURCE_ACQUIRE_TILES, SOURCE_TARGET_PRIORITY_VERSION, reachPx} from '../combat-reach.mjs';
import {KINDS,canTarget} from '../roster.mjs';
import {LANES,scanPacked} from './target-kernel.mjs';
const kinds=Object.fromEntries(Object.entries(KINDS).map(([k,s])=>[k,{air:+s.air,mask:+canTarget(s,false)+2*(+canTarget(s,true)),max:k==='scourge'?-1:SOURCE_ACQUIRE_TILES[k]*32,reach:[reachPx(k,false,SOURCE_TARGET_PRIORITY_VERSION),reachPx(k,true,SOURCE_TARGET_PRIORITY_VERSION)],ext:DAT_EXTENTS[k]}]));
function fill(d,units,boxes){
  const n=units.length,which=new Map(),team=new Map();
  for(let i=0;i<n;i++)which.set(units[i].id,i);
  for(let i=0;i<n;i++){
    const u=units[i],s=kinds[u.kind],box=boxes.get(u.id);
    if(!team.has(u.team))team.set(u.team,team.size);
    d[i]=u.id;d[n+i]=team.get(u.team);d[2*n+i]=+(u.hp>0);d[3*n+i]=s.air;d[4*n+i]=s.mask;
    d[5*n+i]=box.l;d[6*n+i]=box.t;d[7*n+i]=box.r;d[8*n+i]=box.b;
    d[9*n+i]=box.l+s.ext[0];d[10*n+i]=box.t+s.ext[1];d[11*n+i]=s.max;d[12*n+i]=s.reach[0];d[13*n+i]=s.reach[1];
    d[14*n+i]=typeof u.fight?.target==='number'?(which.get(u.fight.target)??-1):-1;
    d[15*n+i]=which.get(u.foe)??-1;
  }
}
// Workers are persistent, queries contiguous in roster order. All assignment,
// movement, damage, Scourge, towers and replay serialization stay serial.
// Injectable endpoints share one protocol in standard browsers and Node.
export async function createTargetPool({workers=2,minUnits=0,spawn=null,timeoutMs=10000}={}){
  if(!Number.isInteger(workers)||workers<0||workers>8)throw Error('workers must be 0..8');
  const peers=[];let closed=false,busy=false,sequence=0;
  const stats={calls:0,dispatched:0,units:0,bytes:0,packMs:0,barrierMs:0,workerMaxMs:0,commitMs:0,fellBack:0};
  const now=()=>performance.now();
  const iof=()=>{const w=new Worker(new URL('./target-worker.mjs',import.meta.url),{type:'module'});return{worker:w,post:(m,t)=>w.postMessage(m,t),on:(ok,err)=>{w.addEventListener('message',ev=>ok(ev.data));w.addEventListener('error',err);w.addEventListener('messageerror',err);},terminate:()=>w.terminate()};};
  function request(p,msg,transfer=[]){return new Promise((resolve,reject)=>{
    const tid=setTimeout(()=>{p.wait=null;reject(Error('target worker timeout'));},timeoutMs);
    p.wait={id:msg.id,ok:m=>{clearTimeout(tid);resolve(m);},bad:e=>{clearTimeout(tid);reject(e instanceof Error?e:Error('target worker unavailable'));}};
    try{p.io.post(msg,transfer);}catch(e){const w=p.wait;p.wait=null;w.bad(e);}
  });}
  try{
    for(let i=0;i<workers;i++){
      const p={io:spawn?spawn():iof(),wait:null,buf:null};
      p.io.on(m=>{if(!p.wait||p.wait.id!==m.id)return;const w=p.wait;p.wait=null;if(m.error)w.bad(Error(m.error));else w.ok(m);},e=>{const w=p.wait;p.wait=null;if(w)w.bad(e);});peers.push(p);
    }
    await Promise.all(peers.map(p=>request(p,{id:0,ping:true})));
  }catch(e){
    // Constructor, worker loading/CSP, readiness handshake or unsupported
    // Worker: the ordinary serial scanner remains available, including on
    // all future steps. Don't silently benchmark such a fallback as success.
    closed=true;stats.fellBack++;stats.unavailable=String(e.message??e);
    await Promise.allSettled(peers.map(p=>p.io.terminate()));
  }
  async function close(){if(closed)return;closed=true;for(const p of peers){const w=p.wait;p.wait=null;if(w)w.bad(Error('pool closed'));}await Promise.allSettled(peers.map(p=>p.io.terminate()));}
  let serial=null;
  function compute(units,boxes){
    const n=units.length;++stats.calls;if(closed||!n||n<minUnits)return null;if(busy)throw Error('overlapping target snapshot');
    const a=now(),bytes=n*LANES*8,size=Math.min(n,workers);
    const bufferFor=p=>p.buf?.byteLength===bytes?p.buf:new ArrayBuffer(bytes);
    if(!size){
      if(!serial||serial.byteLength!==bytes)serial=new Float64Array(n*LANES);
      fill(serial,units,boxes);const b=now();stats.packMs+=b-a;stats.units+=n;++stats.dispatched;
      const out=scanPacked(serial,n,0,n);stats.workerMaxMs+=now()-b;return out;
    }
    busy=true;
    try{
      const bufs=peers.slice(0,size).map(bufferFor),first=new Float64Array(bufs[0]);fill(first,units,boxes);
      for(let i=1;i<size;i++)new Float64Array(bufs[i]).set(first);
      const t=now();stats.packMs+=t-a;stats.units+=n;++stats.dispatched;stats.bytes+=size*bytes*2+n*4;
      const token=++sequence, promises=bufs.map((buf,k)=>{const from=Math.floor(n*k/size),to=Math.floor(n*(k+1)/size);
        return request(peers[k],{id:token,n,from,to,buf},[buf]);});
      return Promise.all(promises).then(results=>{
        const ready=now();stats.barrierMs+=ready-t;const out=new Int32Array(n);let max=0;
        for(let k=0;k<size;k++){const q=results[k];peers[k].buf=q.buf;out.set(new Int32Array(q.out),Math.floor(n*k/size));max=Math.max(max,q.ms);}
        stats.workerMaxMs+=max;stats.commitMs+=now()-ready;return out;
      },async()=>{++stats.fellBack;await close();return null;}).finally(()=>{busy=false;});
    }catch(e){busy=false;throw e;}
  }
  return {compute,close,stats};
}
