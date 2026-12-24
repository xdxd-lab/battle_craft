import fs from'node:fs';import path from'node:path';import{pathToFileURL}from'node:url';import assert from'node:assert/strict';
const[baseline,candidate,out]=process.argv.slice(2),m=(d,n)=>import(pathToFileURL(path.join(d,n))),A=await m(baseline,'sim.mjs'),B=await m(candidate,'sim.mjs'),{framesAt}=await m(candidate,'roster.mjs'),{weaponBoxPx,weaponBoxFromExtents,weaponScaleFor,weaponGapPx,pointWeaponGapPx}=await m(candidate,'combat-reach.mjs');
const pp=weaponScaleFor(77),pixel=x=>Math.floor(x/pp+1e-10),cases=[[2049,'four-bot'],[42,'north-warbringer'],[17,'four-bot'],[2049,'north-warbringer'],[551,'air-ground-mixed']],results=[];
function normalize(s,v){return JSON.stringify({...s,version:v});}
for(let[seed,style]of cases){
 const bots=style==='four-bot'?['N','E','S','W']:style==='north-warbringer'?['E','S','W']:['E','W'];let a=A.createSim({seed,bots,version:76}),b=B.createSim({seed,bots,version:77});
 const p=k=>A.padsFor(76).findIndex(u=>u.kind===k),commands=[];
 if(style==='north-warbringer')commands.push({tick:1,seat:'N',type:'shop',index:p('warbringer')});
 if(style==='air-ground-mixed')commands.push({tick:1,seat:'N',type:'shop',index:p('valkyrie')},{tick:1,seat:'S',type:'shop',index:p('warbringer')},{tick:2400,seat:'N',type:'shop',index:p('corsair')});
 let divergence=null,peaks=[0,0],events=[0,0],compared=0;
 for(let tick=1;tick<=5400&&a.mode==='play'&&b.mode==='play';tick++){
  const cmd=commands.filter(c=>c.tick===tick).map(({tick,...q})=>q),pre=divergence?null:{shots:a.shots.map(q=>({...q})),units:a.units.map(q=>({...q})),tick:a.tick};
  let x=A.step(a,cmd),y=B.step(b,cmd);events[0]+=x.length;events[1]+=y.length;peaks=[Math.max(peaks[0],a.units.length),Math.max(peaks[1],b.units.length)];
  if(!divergence){
   compared=tick;const same=normalize(a,76)===normalize(b,76)&&JSON.stringify(x)===JSON.stringify(y);if(!same){
    const frame=framesAt(tick);
    const impacts=pre.shots.filter(s=>s.specialFlight==='scarab'&&s.detonate!==undefined&&s.detonate<=frame);
    let recipients=[];for(let q of impacts)for(let unit of pre.units){
      if(unit.hp<=0||unit.seat===q.seat)continue;
      let box=weaponBoxPx(unit.kind,unit.x,unit.z,76),gx=pixel(q.x),gz=pixel(q.z),gap=pointWeaponGapPx(box,q.x,q.z,pp);
      if(gap<=60&&(box.l>gx+60||box.r-1<gx-60||box.t>gz+60||box.b-1<gz-60)){
       let u=a.units.find(u=>u.id===unit.id),v=b.units.find(u=>u.id===unit.id);recipients.push({shot:q.id,unit:unit.id,kind:unit.kind,box,point:[gx,gz],gap,oldHP:u?.hp??0,newHP:v?.hp??0});
      }
    }
    let early=[];for(let q of pre.shots)if(q.specialFlight==='scarab'&&q.contactFrom<=frame&&q.moveFrom>frame&&q.detonate===undefined){
      const old=a.shots.find(t=>t.id===q.id),now=b.shots.find(t=>t.id===q.id);
      if(old?.detonate!==now?.detonate)early.push({shot:q.id,target:q.target,old:old?.detonate??null,new:now?.detonate??null});
    }
    divergence={tick,frame,changedEventsF76:x.filter(e=>!y.some(z=>JSON.stringify(z)===JSON.stringify(e))).slice(0,8),changedEventsF77:y.filter(e=>!x.some(z=>JSON.stringify(z)===JSON.stringify(e))).slice(0,8),recipients,early};
    console.log('first divergence',JSON.stringify(divergence));
   }
  }
 }
 results.push({seed,style,ticks:[a.tick,b.tick],peaks,events,compared,divergence}); console.log('done',seed,style,peaks,compared);
 fs.writeFileSync(out,JSON.stringify(results,null,2));
}
