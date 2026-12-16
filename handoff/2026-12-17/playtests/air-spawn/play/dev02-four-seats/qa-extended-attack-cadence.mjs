import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as S from './sim.mjs';
import {canTarget,kindFor,weaponOf} from './roster.mjs';
import {movementScaleFor} from './motion.mjs';
import {weaponScaleFor,reachPx} from './combat-reach.mjs';
import {deliveryFor} from './weapon-delivery.mjs';
import {sourceWindupFor} from './source-attack-cadence.mjs';
import {probe,reference,fingerprint} from './attack-cadence-probe.mjs';

const V=S.EXTENDED_SOURCE_ATTACK_VERSION, L=S.SOURCE_ATTACK_VERSION;
const roster = S.padsFor(L).map(({kind})=>kind);
const isolated = new Set(['scourge','warbringer']), unchanged = new Set([...isolated,'dragoon','hydralisk']);
const melee = new Set(['zealot','ultralisk']);
const refs = ['marine','scout'];
const seeds=[1,5,17,83,1212];
const len=3; // the archived Valkyrie sample has two complete bursts
const delay=(item,list)=>list.map(i=>i-item.start);
const firstHit=(b)=>[...b.impact.filter(x=>x.target===2).map(x=>x.frame),...b.targetLoss].sort((a,b)=>a-b)[0];
const delta=(p)=>p.bursts.slice(0,2).map((b,i)=>i?b.attacks[0]-p.bursts[0].attacks[0]:b.attacks[0]-b.start);
const stable=(p)=>{const {version,...rest}=p;return rest;};
let pairs=0,runs=0;
const summary=[];
assert.equal(V,52); assert.equal(L,46);
assert.deepEqual(S.dimFor(V),S.dimFor(L)); assert.deepEqual(S.padsFor(V),S.padsFor(L));
assert.deepEqual(S.economyFor(V),S.economyFor(51)); assert.equal(movementScaleFor(V),movementScaleFor(L));
assert.equal(weaponScaleFor(V),weaponScaleFor(L));
for (const kind of roster) for (const target of refs) {
  const air=target==='scout';
  assert.deepEqual(kindFor(kind,V),kindFor(kind,L));
  if(!canTarget(kindFor(kind,L),air))continue;
  assert.deepEqual(weaponOf(kind,air,V),weaponOf(kind,air,L));
  assert.equal(reachPx(kind,air,V),reachPx(kind,air,L));
  if(!['mutalisk','wraith','battlecruiser','guardian'].includes(kind) && !(kind==='scout'&&air)) assert.deepEqual(deliveryFor(V,kind,air),deliveryFor(L,kind,air));
  const old=probe(kind,target,L), ref=reference(kind,target);
  assert.equal(ref.edge,old.initial);
  if(unchanged.has(kind)) {
    for(const seed of seeds) {
      assert.deepEqual(stable(probe(kind,target,V,seed)),stable(probe(kind,target,L,seed)),`${kind} baseline`);
    }
    continue;
  }
  pairs++;
  assert.equal(sourceWindupFor(kind,L),undefined);
  const phase=sourceWindupFor(kind,V);
  assert.ok(phase);
  const observed=old.nominal, refFirst=ref.bursts[0];
  assert.ok(ref.bursts.length>=2);
  for(const [i,b] of ref.bursts.entries()) {
    const first=melee.has(kind)?b.hit[0]:b.release[0];
    assert.equal(first-b.start,phase[+(i>0)],`source ${kind}/${target} #${i+1}`);
    assert.ok(b.cd>=observed-1 && b.cd<=observed+2,`source cd ${kind}/${target}`);
  }
  const referenceHit=refFirst.hit[0]-refFirst.start;
  for(const seed of seeds) {
    const trial=probe(kind,target,V,seed);
    assert.ok(trial.bursts.length>=len,`${kind}/${target}`);
    const [first,second]=trial.bursts;
    for(const [i,b] of trial.bursts.slice(0,len).entries()) {
      assert.equal(b.attacks[0]-b.start,phase[+(i>0)],`release ${kind}/${target} #${i+1}`);
      assert.ok(b.startCd>=observed-1 && b.startCd<=observed+2);
      assert.equal(b.cdAtAttack,b.startCd-(b.attacks[0]-b.start),`no cooldown reset ${kind}`);
      if(i>0) {
        const prev=trial.bursts[i-1];
        assert.equal(b.start-prev.start,prev.startCd,`cadence ${kind}`);
      }
      if(kind==='valkyrie') {
        assert.deepEqual(delay(b,b.release),[0,0,10,10,20,20,30,30]);
        assert.deepEqual(b.release,b.scheduled);
        assert.equal(b.impact.length,8);
      } else if(kind==='firebat') {
        assert.deepEqual(delay(b,b.scheduled),[5,6,7]); // web generates all objects at start, no per-wave launch event
        assert.deepEqual(delay(b,b.targetLoss),[5,6,7]);
      } else if(kind==='zealot') {
        assert.deepEqual(b.release,[]);
        assert.deepEqual(delay(b,b.targetLoss),i===0?[3,5]:[2,4]);
      } else if(kind==='scout'&&air) {
        assert.deepEqual(delay(b,b.release),[0,0]);
        assert.equal(new Set(b.impact.map(x=>x.shot)).size,2);
      } else if(kind==='ultralisk') {
        assert.deepEqual(b.release,[]);
        assert.deepEqual(delay(b,b.targetLoss),[4]);
      } else {
        assert.deepEqual(delay(b,b.release),[phase[+(i>0)]]);
      }
    }
    if(['marine','archon','firebat','zealot','ultralisk'].includes(kind)||(kind==='scout'&&!air))
      assert.equal(firstHit(first)-first.start,referenceHit,`source hit ${kind}/${target}`);
    assert.equal(second.attacks[0]-first.attacks[0],first.startCd+phase[1]-phase[0]);
    runs++;
  }
  const candidate=probe(kind,target,V);
  const firstOld=old.bursts[0], firstWeb=candidate.bursts[0];
  assert.ok(Number.isFinite(firstHit(firstWeb)),`observable delivery ${kind}/${target}`);
  summary.push({kind,target,refID:ref.id,edgePx:ref.edge,
    sourceStartAsRecorded:refFirst.start,
    sourceFirst:phase[0], sourceRepeat:phase[1], legacyFirst:delta(old)[0],
    legacyFirstGap:delta(old)[1], candidateFirstGap:delta(candidate)[1],
    sourceFirstHitAfterStart:referenceHit,
    legacyFirstHitAfterStart:firstHit(firstOld)-firstOld.start,
    candidateFirstHitAfterStart:firstHit(firstWeb)-firstWeb.start,
    candidateMinusSourceFirstHit:firstHit(firstWeb)-firstWeb.start-referenceHit,
    sourceHitOffsets:delay(refFirst,refFirst.hit),
    candidateObservedImpactOffsets:firstWeb.impact.length?delay(firstWeb,firstWeb.impact.map(x=>x.frame)):delay(firstWeb,firstWeb.targetLoss)});
}
assert.equal(pairs,17); assert.equal(runs,85);
assert.ok(probe('mutalisk','marine',V,5,{extraTargets:true}).otherHits.some(e=>e.hop===1||e.hop===2));
assert.ok(probe('warbringer','marine',V).scarabs.some(e=>e.ammo===9));
assert.ok(probe('warbringer','marine',V).scarabs.some((e,i,arr)=>e.ammo===10 && arr[i-1]?.ammo===9));
const previous=JSON.parse(readFileSync(new URL('../research/attack-cadence-reference/legacy-replay-golden.json',import.meta.url)));
for(const {record,result} of previous.cases) assert.deepEqual(fingerprint(record),result,`legacy replay ${record.version}/${record.seed}`);
const testReplay={version:V,seed:20261203,ticks:2100,bots:S.SEAT_IDS,commands:[]};
const a=fingerprint(testReplay),b=fingerprint(testReplay);
assert.deepEqual(a,b); assert.ok(a.buys>0);
if(process.argv.includes('--json')) console.log(JSON.stringify({pairs,runs,legacyReplays:previous.cases.length,candidateReplay:a,summary},null,2));
else{
  console.table(summary.map(({kind,target,edgePx,sourceFirst,sourceRepeat,legacyFirst,sourceFirstHitAfterStart,legacyFirstHitAfterStart,candidateFirstHitAfterStart,candidateMinusSourceFirstHit})=>
      ({kind,target,edgePx,sourceFirst,sourceRepeat,legacyFirst,sourceFirstHitAfterStart,legacyFirstHitAfterStart,candidateFirstHitAfterStart,candidateMinusSourceFirstHit})));
  console.log(`${runs} phase runs / ${pairs} attack–target pairs; special-mode controls; ${previous.cases.length} historical replay baselines; deterministic sim ${V}.`);
}
