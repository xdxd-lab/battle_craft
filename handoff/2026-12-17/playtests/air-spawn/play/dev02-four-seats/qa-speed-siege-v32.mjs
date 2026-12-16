import { createSim,step,padsFor,coreShieldMax,coreMax,HZ,digest } from './sim.mjs';
const V=32;
const kinds=padsFor(V).map(p=>p.kind);
const style={
  pressure:['marine','hydralisk','marine','mutalisk'],
  armor:['dragoon','archon','dragoon','warbringer'],
  air:['battlecruiser','scout','battlecruiser','guardian'],
  intercept:['scourge','scout','valkyrie','scout'],
  siege:['warbringer','guardian','dragoon','hydralisk'],
  mixed:['marine','wraith','archon','scout','guardian'],
};
const test=[['pressure','armor'],['air','intercept'],['siege','mixed'],['pressure','air'],['intercept','armor'],['mixed','mixed']];
const i=Number(process.argv[2]??0), seed=Number(process.argv[3]??3), swap=Number(process.argv[4]??0), max=Math.min(15*60*HZ,Number(process.argv[5]??15*60*HZ));
const pair=swap?[...test[i]].reverse():test[i], seats=['N','W','S','E'];
const state=createSim({version:V,seed,bots:[]}), buy={}, plans={};
for(const [j,id] of seats.entries())plans[id]={style:pair[j>>1],offset:j%2,seen:-1,next:0};
let firstHit=null,firstCore=null,peak=0,blocked=0;const bySeat=Object.fromEntries(seats.map(id=>[id,{}]));
const coreEvents={};
const start=performance.now();
while(state.tick<max&&state.mode==='play'){
 const cs=[];
 for(const id of seats){
  const p=plans[id],s=state.seats[id];
  if(s.alive&&s.buys!==p.seen&&state.tick>=p.next){
   const seq=style[p.style], kind=seq[(s.buys+p.offset+seed%seq.length)%seq.length], index=kinds.indexOf(kind);
   if(s.shopChoice!==index)cs.push({seat:id,type:'shop',index});
   p.seen=s.buys;p.next=state.tick+50;
  }
 }
 for(const e of step(state,cs)){
  if(e.type==='buy'){buy[e.kind]=(buy[e.kind]??0)+e.count;const ss=bySeat[e.seat];ss[e.kind]=(ss[e.kind]??0)+e.count;}
  if(e.type==='death'&&firstHit===null)firstHit=e.tick;
  if(e.type==='core'&&firstCore===null)firstCore=e.tick;
 }
 for(const s of Object.values(state.seats)){
  const h=coreEvents[s.id]??={};
  if(s.sh<coreShieldMax(V)&&h.firstShieldHit==null)h.firstShieldHit=state.tick;
  if(s.sh===0&&h.shieldDown==null)h.shieldDown=state.tick;
  if(s.hp<coreMax(V)&&h.firstHullHit==null)h.firstHullHit=state.tick;
  if(!s.alive&&h.fell==null)h.fell=state.tick;
  if(s.alive&&s.pad>=0&&s.gold>=padsFor(V)[s.pad].cost&&s.nextBuy<=state.tick)blocked++;
 }
 peak=Math.max(peak,state.units.length);
}
console.log(JSON.stringify({i,seed,swap,pair,tick:state.tick,done:state.mode==='end',winner:state.winner,firstHit,firstCore,coreEvents,peak,blockedSeatTicks:blocked,bought:buy,bySeat,remaining:state.units.length,cores:Object.fromEntries(seats.map(id=>[id,state.seats[id].hp])),spent:Object.fromEntries(seats.map(id=>[id,state.seats[id].spent])),hash:digest(state),wallMs:Math.round(performance.now()-start)}));
