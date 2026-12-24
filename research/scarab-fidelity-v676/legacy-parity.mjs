import fs from'node:fs';import path from'node:path';import{createHash}from'node:crypto';import{pathToFileURL}from'node:url';import assert from'node:assert/strict';
const[baseline,candidate,out]=process.argv.slice(2),mod=(d)=>import(pathToFileURL(path.join(d,'sim.mjs'))), A=await mod(baseline),B=await mod(candidate),rows=[];
for(let [version,seed,style] of [[76,2049,'four-bot'],[76,42,'north-warbringer'],[76,8181,'mixed-halo'],[76,4314,'two-manual'],[75,2049,'four-bot'],[75,42,'north-warbringer'],[75,17,'four-bot'],[75,4314,'two-manual'],[74,42,'north-warbringer'],[73,2049,'four-bot'],[72,17,'four-bot'],[69,42,'north-warbringer']]){
  const bots=style==='four-bot'?['N','E','S','W']:style==='north-warbringer'?['E','S','W']:['E','W'];
  const a=A.createSim({version,seed,bots}), b=B.createSim({version,seed,bots}), h=createHash('sha256');
  const pad=A.padsFor(version).findIndex(v=>v.kind==='warbringer');const cmds=[];if(style!=='four-bot')cmds.push({tick:1,seat:'N',type:'shop',index:pad});if(style==='two-manual')cmds.push({tick:1,seat:'S',type:'shop',index:pad});if(style==='mixed-halo'){const find=k=>A.padsFor(version).findIndex(v=>v.kind===k);cmds.length=0;cmds.push({tick:1,seat:'N',type:'shop',index:find('valkyrie')},{tick:1,seat:'S',type:'shop',index:find('corsair')},{tick:900,seat:'N',type:'shop',index:pad});}
  let events=0,ticks=0,peak=0;
  for(let i=0;i<1800&&a.mode==='play';i++){
    const c=cmds.filter(q=>q.tick===i+1).map(({tick,...q})=>q);
    const x=A.step(a,c),y=B.step(b,c);assert.equal(JSON.stringify(a),JSON.stringify(b),`${version}/${seed}/state/${i+1}`);assert.deepEqual(x,y,`${version}/${seed}/event/${i+1}`);events+=x.length;ticks++;peak=Math.max(peak,a.units.length);h.update(JSON.stringify(x)+'\n');
  }
  rows.push({version,seed,style,ticks,events,peak,digest:h.digest('hex')}); console.log(rows.at(-1));
}
fs.writeFileSync(out,JSON.stringify(rows,null,2));
