import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import * as S from './sim.mjs';
import {curveDeposit} from './probe-income-curve.mjs';
import {createMatchClock} from './match-clock.mjs';

const {HZ,SEAT_IDS,SPEED_PAIRED_INCOME_VERSION:current}=S;
assert.equal(current,60);
const source=readFileSync(new URL('./main.js',import.meta.url),'utf8');
const oldAdvance=source.slice(source.indexOf('function advance(dt)'),source.indexOf('function frame(now)'));
const seen={};

function steady(playerVersion,simVersion,wallSeconds,rateOverride) {
  const html=readFileSync(new URL(`./battle_craft-v6-${playerVersion}.html`,import.meta.url),'utf8');
  assert.equal(Number(html.match(/data-match="(\d+)"/)[1]),simVersion);
  const abs=html.includes('data-absolute-speed="true"'), recovery=html.includes('data-clock-recovery="true"');
  const rate=rateOverride??(abs?1:2);
  const state=S.createSim({seed:421,bots:[],version:simVersion});
  const earned={35:[],75:[]}, points={};
  const runStep=()=>{
    const before=SEAT_IDS.map(id=>state.seats[id].gold);
    S.step(state);
    const net=SEAT_IDS.map((id,i)=>state.seats[id].gold-before[i]);
    const probe=SEAT_IDS.map(id=>simVersion>=S.PROBE_CURVE_VERSION&&state.tick%HZ===0?curveDeposit(id,state.tick/HZ):0);
    const automatic=net.map((n,i)=>n-probe[i]);
    assert(automatic.every(n=>n===automatic[0]),'all four seats agree after subtracting independent actual Probe amounts');
    const dt=automatic[0]; assert([0,35,75,110].includes(dt));
    if(dt===35||dt===110)earned[35].push(state.tick);
    if(dt>=75)earned[75].push(state.tick);
    if([1800,3600,7200].includes(state.tick))points[state.tick/HZ]=[earned[35].length,earned[75].length];
  };
  const clock=createMatchClock({hz:HZ});
  clock.reset(0);
  const legacy=!recovery?new Function('S','tick','SPEEDS','speed','let accumulator=0,mode="play"; function hud(){}'+oldAdvance+'return advance;')({HZ},runStep,[1,2,4],abs?0:1):null;
  for(let f=1;f<=wallSeconds*60;f++){
    const ms=f*1000/60;
    if(legacy)legacy(1/60);
    else {
      clock.sample(ms,rate);
      clock.drain({step:runStep,now:()=>ms,playing:()=>true});
      assert(clock.debtTicks<1);
    }
  }
  assert.equal(state.tick,wallSeconds*HZ*rate);
  return {earned,points,state};
}
const versions=[[21,37],[22,44],[23,45],[24,46],[41,59],[42,60]];
for(const [rev,sim] of versions){
  const old=rev<24;
  const result=steady(rev,sim,old?120:240);
  seen[rev]=result;
  assert.deepEqual(result.points,rev===42?{60:[79,1],120:[159,2],240:[319,5]}:{60:[47,1],120:[93,2],240:[185,5]});
  console.log(`v6-${rev}: ${old?'120':'240'} wall s → 240 match s`,result.points);
}
assert.deepEqual(seen[42].earned[35].slice(0,5),[3,42,48,87,93]);
assert.deepEqual(seen[42].earned[75],seen[41].earned[75]);
assert.deepEqual(seen[42].earned[75],[1365,2766,4167,5568,6970]);
// All non-money state (including towers, clocks and idle gameplay state) stays identical.
for(const r of [seen[41],seen[42]]){
  delete r.state.version;
  for (const seat of Object.values(r.state.seats)) delete seat.gold;
}
assert.deepEqual(seen[41].state,seen[42].state);
for(const [hz,wall] of [[.5,120],[1,60],[2,30],[4,15]]){
  const r=steady(42,current,wall,hz);
  assert.deepEqual(r.points[60],[79,1]);
  assert.deepEqual(r.earned[35],seen[42].earned[35].filter(n=>n<=1800));
}
const fixture={version:current,seed:421,bots:SEAT_IDS,commands:[],ticks:1800};
const once=S.replay(fixture), twice=S.replay(fixture);
assert.deepEqual([once.final,once.events,once.marks],[twice.final,twice.events,twice.marks]);
assert(once.log.some(e=>e.type==='buy'),'fixture needs actual purchases');
if(process.argv[2]){
  const old=await import(pathToFileURL(process.argv[2]).href);
  for(const version of [23,37,44,45,46,48,51,56,58,59])for(const seed of [421,943]){
    const rec={...fixture,version,seed};
    const before=old.replay(rec),after=S.replay(rec);
    assert.deepEqual([after.final,after.events,after.marks],[before.final,before.events,before.marks],`legacy ${version}/${seed}`);
  }
  console.log('10 legacy formats × 2 bot seeds match previous code, including replay event log.');
}
console.log('Paired +35: actual purchases, fixed ticks at all speeds, unchanged +75 and Probe lines.');
