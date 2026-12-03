import assert from 'node:assert/strict';
import {createMatchClock} from './match-clock.mjs';
import * as S from './sim.mjs';
const seat = S.SEAT_IDS[0], hz = S.HZ;
const regular = [33,33,34];
const stutter = [300,...Array(25).fill(24),...Array(4).fill(25)];
function run(pattern, rate, legacy = false, bots = []) {
  const clock = createMatchClock({hz}), sim = S.createSim({version:46, seed:321, bots});
  let ms = 0, acc = 0, peak = 0, maxSteps = 0;
  clock.reset(ms);
  const step = () => S.step(sim, []);
  for (let i = 0; i < 1800; i++) {
    const interval = pattern[i % pattern.length];
    ms += interval;
    if (legacy) {
      acc += Math.min(100,interval) / 1000 * rate;
      while (acc >= 1/hz) { acc -= 1/hz; step(); }
    } else {
      clock.sample(ms,rate);
      peak = Math.max(peak,clock.debtTicks);
      maxSteps = Math.max(maxSteps,clock.drain({step,playing:()=>true,now:()=>0}));
    }
  }
  assert.equal(ms,60000);
  return {ticks:sim.tick,minerals:sim.seats[seat].gold,digest:S.digest(sim),peak,maxSteps};
}
for(const rate of [0.5,1,2,4]){
  const clean = run(regular,rate), delayed = run(stutter,rate), old = run(stutter,rate,true);
  assert.equal(clean.ticks,60*hz*rate); assert.equal(delayed.ticks,clean.ticks);
  assert.equal(delayed.minerals,clean.minerals); assert.equal(delayed.digest,clean.digest);
  assert.ok(delayed.maxSteps <= 12); assert.ok(old.ticks < delayed.ticks);
  console.log(JSON.stringify({rate,clean,delayed,old}));
}
const withBotsRegular=run(regular,1,false,S.SEAT_IDS.slice(1));
const withBotsDelayed=run(stutter,1,false,S.SEAT_IDS.slice(1));
assert.equal(withBotsRegular.digest,withBotsDelayed.digest);
console.log('CPU seats: same deterministic final digest',withBotsDelayed.digest);
const clock=createMatchClock({hz});
let now=0, steps=0, paused=false;
const drain=()=>clock.drain({step:()=>steps++,playing:()=>!paused,now:()=>0});
clock.reset(0); clock.sample(300,1);
paused=true; clock.rebase();
assert.equal(drain(),0); assert.equal(steps,0);
clock.rebase(5300); paused=false;
clock.sample(5400,1); assert.equal(drain(),12);
clock.sample(5410,1); assert.equal(drain(),0); assert.equal(steps,12);
clock.sample(5420,1); clock.rebase(); // visibility boundary
clock.rebase(10420); clock.sample(10440,1);
assert.equal(drain(),1); assert.equal(steps,13);
clock.reset(0); clock.sample(100,1); clock.sample(200,4);
assert.equal(clock.debtTicks,15);
assert.equal(clock.drain({step:()=>{now+=11},playing:()=>true,now:()=>now}),1);
assert.equal(clock.debtTicks,14);
console.log('Pause, visibility, speed transition and work budget passed.');
