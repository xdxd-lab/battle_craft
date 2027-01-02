import {CoherentView} from './client.mjs';const q=s=>document.querySelector(s),C=new CoherentView;const params=new URLSearchParams(location.search);const mode=params.get('mode')??'waiting',seed=Number(params.get('seed')??901),join=q('#join'),buy=q('#buy'),status=q('#status'),board=q('#board'),hud=q('#hud');
const out=window.receipt={mode,seed,marks:{},draws:[],packetSizes:[],negative:[],naiveMixed:0,naivePremature:0,haveReady:false};let h,t0,naiveB=null,naiveH=null;
const mark=k=>{if(out.marks[k]===undefined)out.marks[k]=+(performance.now()-t0).toFixed(3)};
async function post(path,v={}){return fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(v),cache:'no-store'})}
async function ok(path,v={}){const r=await post(path,v);if(!r.ok)throw Error(path+': '+r.status);return r.json()}
const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve));
function el(x,z,id,kind){const c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx',x);c.setAttribute('cy',z);c.setAttribute('r',id===null?'2.5':'1.2');if(id===null)c.classList.add('cmd');else{c.dataset.unit=id;c.dataset.kind=kind}return c}
function render(v){
 const b=v.board,u=v.hud;board.replaceChildren(el(...b.commander,null,null),...b.ownUnits.map(([id,k,x,z])=>el(x,z,id,k)));board.dataset.tick=v.t;
 hud.dataset.tick=v.t;hud.dataset.gold=u.gold;hud.dataset.paid=u.paid;hud.dataset.pending=u.pending;hud.dataset.deployed=u.deployed;hud.dataset.choice=JSON.stringify(u.choice);hud.dataset.applied=JSON.stringify(u.appliedId);hud.dataset.shops=JSON.stringify(u.shops);
 hud.textContent='步 '+v.t+'｜金幣 '+u.gold+'｜已付 '+u.paid+'｜已出兵 '+u.deployed+'｜待部署 '+u.pending+'｜信標 '+(u.choice??'未選')+'｜指令 '+(u.appliedId??'無');
 const cells=[...board.querySelectorAll('circle[data-unit]')],p=board.querySelector('.cmd');out.draws.push({t:Number(board.dataset.tick),hudTick:Number(hud.dataset.tick),board:{commander:[+p.getAttribute('cx'),+p.getAttribute('cy')],ownUnits:cells.map(c=>[+c.dataset.unit,c.dataset.kind,+c.getAttribute('cx'),+c.getAttribute('cy')])},hud:{gold:+hud.dataset.gold,paid:+hud.dataset.paid,pending:+hud.dataset.pending,deployed:+hud.dataset.deployed,choice:JSON.parse(hud.dataset.choice),appliedId:JSON.parse(hud.dataset.applied),shops:JSON.parse(hud.dataset.shops)},visibleHUD:hud.textContent,viewport:{w:board.clientWidth,h:board.clientHeight}});
}
async function consume(x){
 // An intentionally naive independent-display control, measuring partial/stale render opportunities, never shown.
 if(x.g===h.g&&x.n===h.n&&(x.type==='board'||x.type==='hud')){
  if(x.type==='board')naiveB=x.t;else naiveH=x.t;if(naiveB!==null&&naiveH!==null&&naiveB!==naiveH)out.naiveMixed++;
  if(naiveB===naiveH&&naiveB!==null&&naiveB<520)out.naivePremature++;
 }
 const changed=C.receive(x);if(!changed)return;
 render(C.current);await raf();await raf(); // Browser render opportunity, not proof of physical display scanout.
 if(!out.haveReady){mark('firstCoherentBoardHud');out.haveReady=true;status.textContent='畫面已恢復，正在追上最新步數';}
 if(C.lastTick===530&&!out.inputEnabled){await ok('/ready',{...h,t:530});buy.disabled=false;out.inputEnabled=true;status.textContent='已可操作';mark('inputEnabled')}
 if(C.inputReflected){mark('newInputVisible');status.textContent='新指令已反映';}
}
async function stream(path,v){const r=await post(path,v);if(!r.ok)throw Error(path+': '+r.status);const reader=r.body.getReader(),d=new TextDecoder;let buf='';for(;;){const a=await reader.read();if(a.done)break;out.packetSizes.push(a.value.byteLength);buf+=d.decode(a.value,{stream:true});for(;;){const e=buf.indexOf('\n');if(e<0)break;const line=buf.slice(0,e);buf=buf.slice(e+1);if(line)await consume(JSON.parse(line))}}if(buf.trim())throw Error('partial final line')}
function fail(e){window.failure=String(e.stack??e);status.textContent='驗收停止';console.error(e)}
join.onclick=async()=>{try{join.disabled=true;buy.disabled=true;t0=performance.now();mark('reconnectRequested');status.textContent='重新連線中';h=await ok('/hello');C.begin(h.g,h.n);mark('helloAck');out.disabledOnAck=buy.disabled;
 const early=await post('/intent',{...h,id:'new-1',index:h.index});if(early.status!==409)throw Error('pre-ready accepted');out.negative.push('pre-ready intent rejected');
 await stream('/sync',h);out.rejectedPackets=C.discarded;window.synced=true;}catch(e){fail(e)}}
buy.onclick=async()=>{try{buy.disabled=true;C.intend('new-1',h.index);mark('newInputClick');const v={...h,id:'new-1',index:h.index};const a=await ok('/intent',v);C.receive(a);mark('newInputAck');out.notVisibleAtAck=!C.inputReflected;
 const duplicate=await ok('/intent',v);if(!duplicate.duplicate||duplicate.t!==a.t)throw Error('not idempotent');out.negative.push('same command retry de-duplicated');
 for(const [name,x]of [['changed payload',{...v,index:h.index+1}],['wrong generation',{...v,g:h.g-1}],['wrong nonce',{...v,n:'old'}]]){if((await post('/intent',x)).status!==409)throw Error(name);out.negative.push(name+' rejected')}
 await stream('/echo',h);await ok('/finish',h);if(!C.inputReflected)throw Error('input not reflected');q('#times').textContent='連線 ACK '+out.marks.helloAck+' ms；棋盤與 HUD '+out.marks.firstCoherentBoardHud+' ms；新操作反映 '+out.marks.newInputVisible+' ms';window.done=true;}catch(e){fail(e)}}
await ok('/prepare',{mode,seed});join.disabled=false;status.textContent='等待重連';
