import assert from 'node:assert/strict';
import {launch} from '../tools/browser.mjs';

// Serve the repository root with a static server, then pass the page URL via BC_URL.
const url=process.env.BC_URL ?? 'http://127.0.0.1:8657/dev02-four-seats/battle_craft-v6-57.html';
const browser=await launch();
try {
 for (const [w,h] of [[390,844],[390,650],[320,610],[844,390],[1280,800]]) {
  const p=await browser.open(url+'#seed=7&quality=std',{w,h,prelude:`localStorage.setItem('battle_craft.dev02.display','{"music":0,"sfx":0}')`});
  try {
   await p.until('!!window.__dev02 && !!document.querySelector("[data-seat=N]")');
   assert.equal(await p.eval('document.querySelector("#match-readout").hidden && document.querySelector("#pause").disabled && document.querySelector("#speed").disabled'),true);
   assert.match(await p.eval('document.querySelector("#card").textContent'),/18 種可購部隊/);
   await p.clickOn('[data-seat=N]');
   await p.until('__dev02.mode() === "play"');
   const checks=await p.eval(`(() => {
    const rows=[...document.querySelectorAll('#v18-field-actions [role=group]')].map(e=>[...e.children]);
    const shop=[...document.querySelectorAll('#shop button')], all=[...rows.flat(),...shop];
    const rect=e=>e.getBoundingClientRect(), hit=(b,x,y)=>document.elementFromPoint(x,y)?.closest('button')===b;
    const close=(a,b)=>Math.abs(a-b)<.1;
    return {count:all.length, heights:all.map(b=>rect(b).height),
      hitCenters:all.every(b=>{const r=rect(b);return hit(b,(r.left+r.right)/2,(r.top+r.bottom)/2)}),
      fit: all.every(b=>b.scrollWidth<=b.clientWidth+1 && b.scrollHeight<=b.clientHeight+1),
      adjacent:[...rows,shop.slice(0,5)].every(row=>row.slice(1).every((b,i)=>close(rect(b).left,rect(row[i]).right))),
      align:rows.every(row=>row.every((b,i)=>close(rect(b).left,rect(shop[i+1]).left) && close(rect(b).right,rect(shop[i+1]).right))),
      splitEdges:shop.slice(1,5).every((b,i)=>{const r=rect(b),y=(r.top+r.bottom)/2;return hit(shop[i],r.left-1.5,y)&&hit(b,r.left+1.5,y)})
    };
   })()`);
   assert.deepEqual(checks,{count:24,heights:Array(24).fill(36),hitCenters:true,fit:true,adjacent:true,align:true,splitEdges:true},`${w}x${h}`);
   if(w===390&&h===844){
    await p.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    const point=await p.eval(`(() => {
      const r=document.querySelector('#shop button:first-child').getBoundingClientRect();
      return {x:Math.round(r.right-2),y:Math.round((r.top+r.bottom)/2)};
    })()`);
    await p.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await p.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.equal(await p.eval('document.querySelector("#reinforcement-status").hidden'),true);
    await p.until('__dev02.snapshot().seats.N.buys > 0 && !document.querySelector("#reinforcement-status").hidden',25000);
    assert.match(await p.eval('document.querySelector("#reinforcement-status").textContent'),/援軍已部署/);
    assert.equal(await p.eval('!!document.querySelector("#shop button:first-child[data-reinforcement-pulse]")'),true);
    await p.clickOn('#again');
    assert.equal(await p.eval('__dev02.mode()==="menu" && document.querySelector("#match-readout").hidden && document.querySelector("#reinforcement-status").hidden && !!__dev02.record()'),true);
    await p.clickOn('[data-seat=none]');
    assert.equal(await p.eval('!document.querySelector("#match-readout").hidden && document.querySelector("#gold").textContent==="—"'),true);
   }
   assert.deepEqual(p.errors,[]);
   console.log(`PASS ${w}x${h}: 24 × 36 px, 0 gap, aligned columns, independent hit targets`);
  } finally {await p.close();}
 }
} finally {await browser.close();}
