// Run from repository root. No generated files unless explicitly requested.
import {register} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync, appendFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
register('./hook.mjs',import.meta.url);
const S = await import(pathToFileURL('dev02-four-seats/sim.mjs'));
const baseline = process.env.BASELINE && JSON.parse(readFileSync(process.env.BASELINE));
const kinds = ['zergling','zergling','marine','zealot'];
const seeds = [71,97,193,1009,211,307,409,503,601,709,811,907];
const trace = process.env.TRACE;
if (trace) writeFileSync(trace,'',{flag:'wx'});

function intent(u,frames,old,gone,skip,p,alt,core) {
  const foe = u.foe, shadow = skip ? alt.foe?.id ?? 0 : foe;
  const plan = p.residual ? 'residual' : p.hit ? 'hit' : p.core ? 'building' : foe ? 'chase' : p.mx||p.mz ? 'route' : 'idle';
  this.rows.set(u.id,{u,id:u.id,seat:u.seat,frames,cd:u.cd,old,gone,skip,foe,shadow,
    plan,core,dx:p.mx,dz:p.mz,x:u.x,z:u.z,rng:u.attackRng,lock:u.fight?.target,damage:0});
}
function run(seed,index,arm,ref) {
  const ai=index>=8, rot=index%4;
  const state=S.createSim({version:78,seed,bots:ai?S.SEAT_IDS:[]});
  const buy=S.SEAT_IDS.map((seat,i)=>({seat,type:'shop',
    index:S.padsFor(78).findIndex(p=>p.kind===kinds[(i+rot)%4])}));
  const probe=globalThis.clockLab={arm,rows:new Map(),intent};
  const life=new Map(), history=[], deaths=new Set();
  const out={seed,layout:ai?'AI':rot,arm,units:0,dead:0,live:0,starts:0,cancel:0,shots:0,damage:0,
    scan:0,switches:0,noFrameChange:0,shadowNew:0,shadowSwap:0,lostCD:0,routeCD:0,movedCD:0,
    altCD:0,nearCore:0,altNear:0,chase:0,rangeIdle:0,blocked:0,idleCD0:0,gaps:0,gapSteps:0,censored:0,
    paired:0,both:0,onlyStock:0,onlyArm:0,extraStock:0,extraArm:0,
    missWindup:0,missCD:0,missBlock:0,missRange:0,missAim:0,missNone:0,
    gainWindup:0,gainCD:0,gainBlock:0,gainRange:0,gainAim:0,gainNone:0,
    firstFoe:'-',firstMove:'-',firstEvent:'-',firstShot:'-'};
  for(let t=1;t<=1200 && state.mode==='play';t++){
    probe.rows.clear();
    let buffer='';
    const events=S.step(state,ai?[]:t===1?buy:t===330?S.SEAT_IDS.map(seat=>({seat,type:'stop'})):[]);
    const release=new Set(events.filter(e=>e.type==='shot'&&e.kind==='zergling').map(e=>e.from));
    const eventHash=createHash('sha256').update(JSON.stringify(events)).digest('hex');
    if(baseline && !ref) assert.deepEqual([S.digest(state),eventHash],baseline[seed][t-1]);
    const step={eventHash,rows:new Map()};
    history.push(step);
    if(ref && eventHash!==ref[t-1]?.eventHash && out.firstEvent==='-') out.firstEvent=t;
    for(const r of probe.rows.values()){
      const {u,id,frames,old,foe,gone,cd,skip,shadow,plan}=r;
      if(!life.has(id))life.set(id,{birth:t,seat:r.seat,ready:[],loss:null});
      const a=life.get(id);
      if(gone)assert(deaths.has(old));
      if(gone && cd>0){out.lostCD++;a.loss=t;}
      if(foe||!cd)a.loss=null;
      const route=a.loss!==null && plan==='route';
      const mx=u.x-r.x,mz=u.z-r.z, move=route && mx*r.dx+mz*r.dz>1e-10;
      const nearer=route && !!r.core &&
        Math.hypot(r.core[0]-u.x,r.core[1]-u.z)<Math.hypot(r.core[0]-r.x,r.core[1]-r.z)-1e-10;
      out.nearCore+=nearer;out.altNear+=nearer&&!!shadow;
      const start=u.attackRng!==r.rng,shot=release.has(id),dead=u.hp<=0;
      const cancel=r.lock!=null && !shot && (start||u.fight?.target!==r.lock);
      const blocked=['blocked','wait-free'].includes(r.motion);
      const idle=cd===0 && !start && !shot;
      if(a.lastCD>0 && !cd)a.ready.push(t);
      a.lastCD=u.cd;
      // Every CD expiry counts, even if a cancelled attack starts a second CD.
      const gaps=shot ? a.ready.splice(0).map(t0=>t-t0) : [];
      for(const g of gaps){out.gaps++;out.gapSteps+=g;}
      if(dead){out.dead++;a.death=t;}
      out.live++;out.starts+=start;out.cancel+=cancel;out.shots+=shot;out.damage+=r.damage;
      out.scan+=!skip&&plan!=='residual';out.switches+=!!old&&!!foe&&old!==foe;out.noFrameChange+=!frames&&old!==foe;
      out.shadowNew+=!foe&&!!shadow;out.shadowSwap+=!!foe&&foe!==shadow;
      out.routeCD+=route;out.movedCD+=move;out.altCD+=route&&!!shadow;
      out.rangeIdle+=idle&&plan==='chase';
      out.chase+=plan==='chase';out.blocked+=blocked;out.idleCD0+=idle;
      const reason = start||u.fight?.target!=null ? 'Windup' : cd ? 'CD' :
        blocked ? 'Block' : plan==='chase' ? 'Range' : foe||plan==='building' ? 'Aim' : 'None';
      step.rows.set(id,{seat:r.seat,birth:a.birth,foe,x:u.x,z:u.z,shot,reason});
      if(trace){
        const {u:unit,...data}=r;
        buffer+=JSON.stringify({seed,arm,t,...data,mx,mz,start,shot,cancel,dead,blocked,idle,gaps,route,move,nearer})+'\n';
      }
    }
    if(buffer)appendFileSync(trace,buffer);
    assert.equal(release.size,[...step.rows.values()].filter(r=>r.shot).length);
    for(const e of events)if(e.type==='death')deaths.add(e.unit);
  }
  out.units=life.size;
  out.steps=history.length;
  out.eventDigest=createHash('sha256').update(history.map(s=>s.eventHash).join('')).digest('hex');
  out.censored=[...life.values()].reduce((n,a)=>n+a.ready.length,0);
  out.per1000=out.live?(1000*out.shots/out.live).toFixed(3):'';
  out.meanGap=out.gaps?(out.gapSteps/out.gaps).toFixed(3):'';
  if(ref){
    compare(out,history,ref);
    if(!ai){
      const cohort=steps=>new Map(steps.flatMap(s=>[...s.rows].map(([id,r])=>[id,[r.birth,r.seat]])));
      assert.deepEqual(cohort(history),cohort(ref));
    }
  }
  for(const prefix of ['miss','gain']){
    const sum=Object.entries(out).reduce((n,[k,v])=>k.startsWith(prefix)?n+v:n,0);
    assert.equal(sum,prefix==='miss'?out.onlyStock:out.onlyArm);
  }
  return {out,history};
}
function compare(o,h,base){
  for(let i=0;i<Math.max(h.length,base.length);i++){
    const b=base[i]?.rows??new Map(), c=h[i]?.rows??new Map();
    for(const id of new Set([...b.keys(),...c.keys()])){
      const x=b.get(id),y=c.get(id);
      if(!x||!y||x.birth!==y.birth||x.seat!==y.seat){
        o.extraStock+=!!x?.shot;o.extraArm+=!!y?.shot;continue;
      }
      o.paired++;
      if(x.foe!==y.foe&&o.firstFoe==='-')o.firstFoe=[i+1,id,x.foe,y.foe].join('/');
      if((x.x!==y.x||x.z!==y.z)&&o.firstMove==='-')o.firstMove=[i+1,id].join('/');
      if(x.shot!==y.shot&&o.firstShot==='-')o.firstShot=[i+1,id,+x.shot,+y.shot].join('/');
      if(x.shot&&y.shot)o.both++;
      else if(x.shot){o.onlyStock++;o['miss'+y.reason]++;}
      else if(y.shot){o.onlyArm++;o['gain'+x.reason]++;}
    }
  }
}
for(const [i,seed] of seeds.entries()){
  const isolate=process.argv.includes('--isolate');
  if(isolate && seed!==1009)continue;
  let ref,stock;
  for(const arm of isolate ? ['stock','candidate','inject','rescue'] : ['stock','candidate','repair','frame','cool']){
    const {out,history}=run(seed,i,arm,ref);
    if(!ref){
      ref=history;stock=out.shots;
      if(baseline)assert.equal(ref.length,baseline[seed].length);
      if(i===0||isolate)console.log(Object.keys(out).join(','));
    }else{
      assert.equal(out.both+out.onlyStock+out.extraStock,stock);
      assert.equal(out.both+out.onlyArm+out.extraArm,out.shots);
    }
    console.log(Object.values(out).join(','));
  }
}
