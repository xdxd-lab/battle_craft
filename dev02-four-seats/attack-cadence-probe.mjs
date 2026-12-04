import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import * as S from './sim.mjs';
import {framesAt, unitStats, kindFor, weaponOf} from './roster.mjs';
import {DAT_EXTENTS, weaponScaleFor, weaponGapPx, weaponBoxPx, reachPx} from './combat-reach.mjs';

const sourceIds = {marine:20, mutalisk:55, archon:76, wraith:21, battlecruiser:28, scout:88,
  guardian:44, valkyrie:58, zealot:77, firebat:10, ultralisk:48, dragoon:78, hydralisk:53,
  scourge:47, warbringer:81};
const refDir = new URL('../research/attack-cadence-reference/samples/', import.meta.url);
const direct = new Set(['zealot','ultralisk']);
const fmt = x=>x ?? null;

export function reference(kind, target) {
  const rows = readFileSync(new URL(`${sourceIds[kind]}-${sourceIds[target]}.csv`,refDir),'utf8')
    .trim().split(/\r?\n/).map(row=>row.split(','));
  const [,id,targetId,reach,edge,center,seed,bearing]=rows[0].map(Number);
  assert.equal(id,sourceIds[kind]);
  assert.equal(targetId,sourceIds[target]);
  const bursts=[];
  for(const [event,f,,value] of rows.slice(1)) {
    if(event==='START')bursts.push({start:+f,cd:+value,release:[],hit:[]});
    else if(bursts.length)bursts.at(-1)[event==='RELEASE'?'release':'hit'].push(+f);
  }
  const events=rows.slice(1).map(([type,frame,target,value])=>({type,frame:+frame,target:+target,value:+value}));
  return {kind,target,id,targetId,reach,edge,center,seed,bearing,bursts,events};
}
export function probe(kind,target,version,seed=5,{limit=300,edge, extraTargets=false, targetPath=null}={}) {
  const s=S.createSim({version,seed,bots:[]});
  const air=kindFor(target,version).air, scale=weaponScaleFor(version), z=Math.floor(-7.5/scale)*scale;
  const reach=reachPx(kind,air,version);
  const gap=edge??reach;
  const x=(DAT_EXTENTS[kind][2]+DAT_EXTENTS[target][0]+1+gap)*scale;
  const add=(k,seat,id,x,z,cd=0)=>({id,seat,team:s.seats[seat].team,x,z,cd,target:null,
     lat:0,foe:0,dx:1,dz:0,...unitStats(k,version)});
  const a=add(kind,'N',1,0,z), b=add(target,'S',2,x,z,10000);
  b.hp=200000;
  if(kind==='warbringer')a.scarabs=10;
  s.units.push(a,b);
  if(extraTargets){
    for(let j=1;j<=2;j++)s.units.push(add(target,'S',j+2,x,z+j*.6,10000));
  }
  s.serial=s.units.length;
  const initial=weaponGapPx(weaponBoxPx(kind,a.x,z,version),weaponBoxPx(target,b.x,z,version));
  assert.equal(initial,gap);
  const bursts=[], shotToBurst=new Map(), projectileHits=[], otherHits=[], traces=[], scarabs=[];
  const visibleHalo=new Set();
  const offensive=new Set(['launch','shot']);
  let lastAt=-1;
  for(let i=0;i<limit;i++){
    const forced=targetPath?.get(framesAt(s.tick+1)); b.x=forced?forced[0]*scale:x; b.z=forced?z+forced[1]*scale:z; const hp=b.hp+b.sh;
    const shotSerial=s.shotSerial;
    const events=S.step(s), frame=framesAt(s.tick);
    if(a.fight?.at>lastAt){
      lastAt=a.fight.at;
      bursts.push({start:lastAt,startCd:a.cd,
        attacks:[], release:[], scheduled:[], impact:[], targetLoss:[]});
    }
    const current=bursts.at(-1);
    if(current && a.fight.fired===frame && traces.at(-1)?.frame!==frame) {
      current.attacks.push(frame);
      current.cdAtAttack=a.cd;
    }
    const shots=s.shots.filter(q=>q.id>shotSerial && q.from===a.id);
    for(const q of shots){
      shotToBurst.set(q.id,current);
      if(q.specialFlight==='halo'){current.scheduled.push(q.releaseFrame); current.firstRocketSide ??= q.side;}
      else if(q.effect==='flame')current.scheduled.push(q.due);
      else if(q.effect==='blade-followup')current.scheduled.push(q.due);
    }
    for(const q of s.shots){
      if(q.from!==a.id||q.specialFlight!=='halo'||!q.visible||visibleHalo.has(q.id))continue;
      visibleHalo.add(q.id);
      shotToBurst.get(q.id)?.release.push(frame);
    }
    for(const e of events){
      if(offensive.has(e.type)&&e.from===a.id && current){
        if(e.shot)shotToBurst.set(e.shot,current);
        if(kind!=='valkyrie'&&!direct.has(kind))current.release.push(frame);
      }
      if(e.type==='impact'&&shotToBurst.has(e.shot)){
        const obj={frame, shot:e.shot, target:e.target,hop:e.hop};
        shotToBurst.get(e.shot)?.impact.push(obj);
        projectileHits.push(obj);
        if(e.target!==b.id)otherHits.push(obj);
      }
    }
    if(hp>b.hp+b.sh && current)current.targetLoss.push(frame);
    if(kind==='warbringer' && scarabs.at(-1)?.ammo!==a.scarabs)
      scarabs.push({frame,ammo:a.scarabs});
    traces.push({frame,cd:a.cd, target:fmt(a.fight?.target), sourceStart:fmt(a.fight?.at),
      pending:fmt(a.fight?.due), lastAttack:fmt(a.fight?.fired), targetHp:b.hp,targetShield:b.sh,
      events:events.filter(e=>e.from===a.id || shotToBurst.has(e.shot))
        .map(e=>[e.type,e.shot??null,e.target??e.to??null,e.hop??null])});
  }
  return {kind,target,seed,version,initial,nominal:weaponOf(kind,air,version).cooldown,bursts,projectileHits,otherHits,scarabs,traces};
}
export function fingerprint(record) {
  const result=S.replay(record);
  return {final:result.final,events:result.events,
    hash:createHash('sha256').update(JSON.stringify([result.state,result.log,result.marks])).digest('hex'),
    tick:result.state.tick, buys:Object.values(result.state.seats).reduce((n,s)=>n+s.buys,0)};
}
if(process.argv[1]===fileURLToPath(import.meta.url)) {
  const [kind,target,version='52',seed='5']=process.argv.slice(2);
  if(!Object.hasOwn(sourceIds,kind)||!['marine','scout'].includes(target)||!['46','51','52'].includes(version)||!/^\d+$/.test(seed)||
     !kindFor(kind,+version).targets.includes(target==='scout'?'air':'ground')){
    console.error('Usage: node dev02-four-seats/attack-cadence-probe.mjs KIND marine|scout [46|51|52] [SEED]');process.exitCode=1;
  } else {
    const source=reference(kind,target);
    console.log(JSON.stringify({source,web:probe(kind,target,+version,+seed,{edge:source.edge})},null,2));
  }
}
