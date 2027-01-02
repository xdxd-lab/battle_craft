import assert from 'node:assert/strict';
import * as S from './pin/dev02-four-seats/sim.mjs';
import {verifyRecord} from './pin/dev02-four-seats/verify-record.mjs';
import {visibleShopEvents} from './pin/dev02-four-seats/visibility.mjs';
import {createBoundary} from './audience-gate.mjs';
const pad=k=>S.padsFor(79).findIndex(p=>p.kind===k),clone=structuredClone;
export const NEXT=pad('hydralisk');
const start=[['N',1,'warbringer'],['W',1,'marine'],['W',215,'warbringer'],['N',360,'scourge']];
const peers=[['W',482,'scourge'],['W',519,'warbringer'],['W',526,'marine']];
const inputs=(rows,t)=>rows.filter(x=>x[1]===t).map(([seat,tick,k])=>({seat,tick,type:'shop',index:pad(k)}));
export class Room{
 constructor(mode,seed=901){
  assert(['waiting','peer'].includes(mode));this.mode=mode;this.seed=seed;this.s=S.createSim({version:79,seed,bots:['S','E']});this.o=S.createSim({version:79,seed,bots:['S','E']});
  this.events=[];this.commands=[];this.peer=[];this.ledgerChecks=0;this.mostPending=0;this.applied=null;this.idLedger=new Map;this.nApply=0;this.gen=0;this.recoveryReads=0;this.ready=false;
  this.boundary=createBoundary({recoveryProvider:()=>{this.recoveryReads++;throw Error('authority provider forbidden in player recovery')},existingShopProvider:({seat})=>visibleShopEvents({seats:this.s.seats,events:this.events},seat)});
  this.through(480);this.at480=clone(this.s);this.ledger480=Object.fromEntries(S.SEAT_IDS.map(k=>[k,this.s.seats[k].paidUnits]));
 }
 advance(extra=[],oracleExtra=extra){
  const t=this.s.tick+1,base=inputs(start,t),ec=this.mode==='peer'?inputs(peers,t):[],actual=[...base,...ec,...extra];
  this.peer.push(...ec);this.commands.push(...actual);const e=S.step(this.s,actual),f=S.step(this.o,[...inputs(start,t),...(this.mode==='peer'?inputs(peers,t):[]),...oracleExtra]);
  assert.deepEqual(e,f);assert.deepEqual(this.s,this.o);this.events.push(...e);
  for(const k of S.SEAT_IDS){const a=this.s.seats[k],p=this.s.paidDeployments.filter(w=>w.seat===k).flatMap(w=>w.units.map(u=>u.id)),ids=new Set(p);assert.equal(ids.size,p.length);assert.equal(ids.size,a.pendingDeployment);assert.equal(a.paidUnits,a.deployed+a.pendingDeployment+a.forfeitedDeployment);this.mostPending=Math.max(this.mostPending,p.length);this.ledgerChecks++;}
 }
 through(t){while(this.s.tick<t)this.advance();}
 begin(){
  this.gen++;this.n='fixture-'+this.mode+'-'+this.gen;this.ready=false;this.fence=520;this.boundary.execution.replaceVerified('local-player',{audience:'player',seat:'N',match:'synthetic',generation:this.gen,identity:'1'.repeat(64),capabilities:['existing-shop-view'],target:{tick:this.fence,seal:'2'.repeat(64)},provenBase:null});
  this.handle=this.boundary.execution.bind('local-player');assert.equal(this.boundary.route.recover(this.handle,{kind:'full'}).ok,false);return {g:this.gen,n:this.n,seat:'N',index:NEXT};}
 envelope(type,t,value){return {type,t,g:this.gen,n:this.n,value};}
 projection(){
  const s=this.s,t=s.tick,me=s.seats.N;
  // Deliberately restricted to OWN battlefield subset; original battlefield visibility not replaced by an invented rule.
  const board={commander:[me.commander.x,me.commander.z],ownUnits:s.units.filter(u=>u.seat==='N').map(u=>[u.id,u.kind,u.x,u.z])};
  const v=this.boundary.route.existingShop(this.handle,{generation:this.gen,match:'synthetic'});assert(v.ok);
  const shops=v.events.slice(-8).map(e=>[e.tick,e.seat,e.type,e.kind??null]);
  const hud={gold:me.gold,paid:me.paidUnits,pending:me.pendingDeployment,deployed:me.deployed,choice:me.shopChoice,appliedId:this.applied?.id??null,shops};
  return {t,board,hud};
 }
 confirm(g,n,t){if(g!==this.gen||n!==this.n||t<this.fence||t>this.s.tick)return false;this.ready=true;return true}
 intent(g,n,id,index){
  if(g!==this.gen||n!==this.n||!this.ready||typeof id!=='string'||!id||!Number.isInteger(index)||!S.padsFor(79)[index]?.kind)return {ok:false};
  if(this.idLedger.has(id)){const p=this.idLedger.get(id);return index===p.index?{ok:true,duplicate:true,...p}:{ok:false}}
  assert.equal(id,'new-1');assert.equal(index,NEXT);const t=this.s.tick+1;
  // Oracle prescribes exactly one legal N command independently of wire retry count.
  this.advance([{tick:t,seat:'N',type:'shop',index}],[{tick:t,seat:'N',type:'shop',index:NEXT}]);this.nApply++;this.applied={id,index,t};this.idLedger.set(id,this.applied);return {ok:true,duplicate:false,...this.applied};
 }
 seal(){
  const s=this.s;const official=verifyRecord(JSON.stringify({version:79,seed:this.seed,bots:['S','E'],commands:this.commands,ticks:s.tick,digest:S.digest(s)}));assert(official.ok);assert.equal(this.recoveryReads,0);assert.equal(this.nApply,1);assert(this.mostPending>0);
  return {mode:this.mode,seed:this.seed,ticks:s.tick,allOrderedEvents:this.events.length,record:official,ledgerChecks:this.ledgerChecks,maxPendingOneSeat:this.mostPending,peerCommandsAfterDrop:this.peer.length,peerEventsAfterDrop:this.events.filter(e=>e.seat==='W'&&e.tick>480&&!e.transient).reduce((a,e)=>(a[e.type]=(a[e.type]||0)+1,a),{}),nNewCommands:this.nApply,currentPaid:Object.fromEntries(S.SEAT_IDS.map(k=>[k,(({paidUnits,deployed,pendingDeployment,forfeitedDeployment})=>({paidUnits,deployed,pendingDeployment,forfeitedDeployment}))(s.seats[k])])),authorityRecoveryReads:this.recoveryReads};
 }
}
