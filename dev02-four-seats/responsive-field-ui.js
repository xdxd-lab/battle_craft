// v18: all power/tower inputs are ordinary DOM controls. The scene contributes
// only a projected, non-interactive core balance label; no special deck is needed.
import { SPECIAL_POWER_LABELS, formatMinerals } from './special-power-ui.js';
import { coreBalancePlacement } from './direct-special-beacons.js';

export const FIELD_TOWER_LABELS = Object.freeze({photon:'光子砲',spore:'孢子塔',sunken:'地刺塔'});
export const CURRENT_FIELD_TOWER_LABELS = Object.freeze({photon:'光砲',spore:'孢子菌落',sunken:'地下菌落'});
const CURRENT_TOWER_CAPTIONS = Object.freeze({photon:'Photon Cannon',spore:'Spore Colony',sunken:'Sunken Colony'});
const TOWER_SCOPE = {photon:'對地、對空',spore:'只對空',sunken:'只對地'};
const POWER_SCOPE = {clear:'清除道路及交會區內的敵對兵',control:'接管中央與主道路內側 70% 的敵對兵'};
const active = c=>!!(c?.seat && c?.alive && c.mode==='play');
const costText = n=>`${formatMinerals(n)} 礦`;
const idOf = element=>element?.closest?.('button[data-v18-power],button[data-tower-kind],button[data-pad]') ?? null;

const CSS = `
#v18-field-dock {
 --field-ui:1;position:fixed;left:50%;bottom:max(calc(8px * var(--field-ui)),env(safe-area-inset-bottom));
 transform:translateX(-50%);display:grid;gap:calc(4px * var(--field-ui));
 width:min(calc(540px * var(--field-ui)),calc(100% - 20px * var(--field-ui)));
}
#v18-field-dock > #shop {
 position:static;left:auto;right:auto;bottom:auto;transform:none;max-width:none;width:100%;min-width:0;
 gap:calc(4px * var(--field-ui));
}
#v18-field-dock > #shop button {
 min-width:0;white-space:normal;line-height:1.15;overflow-wrap:anywhere;font-size:calc(13px * var(--field-ui));
}
#v18-field-actions{
 display:grid;gap:calc(3px * var(--field-ui));padding:calc(4px * var(--field-ui));border:1px solid #41566a;border-radius:6px;
 background:#15202ded;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;
}
#v18-field-actions [role=group] {display:grid;gap:calc(3px * var(--field-ui));grid-template-columns:repeat(2,minmax(0,1fr))}
#v18-field-actions [data-tower-row], #v18-field-actions [data-power-row][data-repair] {grid-template-columns:repeat(3,minmax(0,1fr))}
#v18-field-actions button {
 min-width:0;min-height:calc(39px * var(--field-ui));white-space:normal;touch-action:none;
 display:flex;align-items:center;justify-content:space-between;gap:calc(3px * var(--field-ui));
 border-radius:calc(4px * var(--field-ui));padding:calc(3px * var(--field-ui)) calc(6px * var(--field-ui));
 font-size:calc(12px * var(--field-ui));line-height:1.14;
 background:#23374a;border-color:#7798aa;color:#eef5fa;
}
#v18-field-actions button[data-v18-power=clear]{border-color:#b29369}
#v18-field-actions button[data-tower-kind]{background:#243840;border-color:#637c7d}
#v18-field-dock:not([data-momentary]) #v18-field-actions button[data-installed=true]{box-shadow:inset 0 -2px #98d7ba}
#v18-field-actions button[data-affordable=false]{background:#182430;color:#c9d7e1;border-style:dashed}
#v18-field-dock:not([data-momentary]) #v18-field-actions button:active:not(:disabled),
#v18-field-actions button[data-pressing]:not(:disabled){
 background:#557084;border-color:#d5ecff;box-shadow:inset 0 2px 5px #08121a;transform:translateY(1px);
}
#v18-field-actions button[data-tapped]:not(:disabled):not([data-pressing]){
 animation:v18-action-release 240ms ease-out;
}
@keyframes v18-action-release{
 from{outline:2px solid #f3dc9a;outline-offset:-2px}
 to{outline:2px solid transparent;outline-offset:0}
}
@media(prefers-reduced-motion:reduce){
 #v18-field-actions button[data-tapped]:not(:disabled):not([data-pressing]){
  animation:none;outline:2px solid #f3dc9a;outline-offset:-2px
 }
}
/* Keep the 18 controls on one five-column matrix across viewports. The
 last two positions have no DOM control and cannot receive pointer intent. */
#v18-field-dock[data-trio-shop] > #shop {
 grid-template-columns:repeat(5,minmax(0,1fr));
 grid-template-rows:repeat(4,minmax(0,auto));
 gap:calc(4px * var(--field-ui));
}
#v18-field-dock[data-trio-shop] > #shop button {
 min-height:calc(42px * var(--field-ui));padding:calc(2px * var(--field-ui)) calc(3px * var(--field-ui));
 display:grid;align-content:center;justify-items:center;gap:0;text-align:center;white-space:normal;
 font-size:calc(11px * var(--field-ui));line-height:1.12;
}
#v18-field-dock[data-trio-shop] > #shop small {display:flex;justify-content:center;flex-wrap:wrap;gap:0 .35em;font-size:calc(9px * var(--field-ui));white-space:nowrap;}
#v18-field-dock[data-trio-shop] > #shop i {display:inline;font-style:normal;}
@media (orientation:landscape) and (max-height:470px) {
 #v18-field-dock[data-trio-shop] > #shop button { min-height:30px; }
}
#v18-field-dock > #shop button[aria-pressed=true]{
 color:#fff2c9;background:#354556;border-color:#ffe9a8;
}
#v18-field-dock > #shop button[aria-pressed=true] small{color:#e3eef6}
@media(forced-colors:active){
 #v18-field-dock > #shop button[aria-pressed=true]{
  forced-color-adjust:none;color:HighlightText;background:Highlight;border-color:HighlightText;
  box-shadow:inset 0 0 0 1px HighlightText;
 }
 #v18-field-dock > #shop button[aria-pressed=true] small{color:HighlightText}
}
/* v6-53: affordability is fill; selection is one separate outline. */
#v18-field-dock[data-shop-affordance] > #shop button {
 background:rgba(16,22,27,.23);border:1px solid #647889;color:#f3f6f8;box-shadow:none;
}
#v18-field-dock[data-shop-affordance] > #shop button[data-affordable=true] {
 background:#553f46;border-color:#9d7b81;
}
#v18-field-dock[data-shop-affordance] > #shop button[aria-pressed=true] {
 border-color:#91e8f9;box-shadow:inset 0 0 0 1px #91e8f9, 0 0 0 1px #0b1820;
}
#v18-field-dock[data-shop-affordance] > #shop button > b,
#v18-field-dock[data-shop-affordance] > #shop button > small,
#v18-field-dock[data-shop-affordance] > #shop button > small i {color:#f3f6f8}
#v18-field-dock[data-shop-affordance] > #shop button[data-affordable=false] > :is(b,small) {
 background:rgba(16,22,27,.60);border-radius:2px;box-shadow:0 0 2px rgba(16,22,27,.60);
}
#v18-field-shop-meta{position:relative;display:flex;align-items:center;justify-content:center}
#v18-field-shop-status{
 display:flex;gap:.25em;align-items:center;position:absolute;right:0;max-width:calc(50% - 46px * var(--field-ui));overflow:hidden;text-overflow:ellipsis;
 padding:0 calc(5px * var(--field-ui));border:1px solid #91e8f9;border-radius:4px;
 color:#dffbff;background:#102630;font:650 calc(11px * var(--field-ui))/1.7 system-ui;white-space:nowrap;
 pointer-events:none;
}
#v18-field-pending{
 position:absolute;left:0;max-width:calc(50% - 46px * var(--field-ui));overflow:hidden;
 text-overflow:ellipsis;color:#ffe3a6;background:#262531;border:1px solid #a99876;border-radius:4px;
 padding:0 calc(5px * var(--field-ui));font:650 calc(11px * var(--field-ui))/1.7 system-ui;white-space:nowrap;
 pointer-events:none;
}
#v18-field-shop-status .shop-status-name{min-width:0;overflow:hidden;text-overflow:ellipsis}
#v18-field-shop-status .shop-status-state{flex:none}
@media(forced-colors:active){
 #v18-field-dock[data-shop-affordance] > #shop button,
 #v18-field-dock[data-shop-affordance] > #shop button[data-affordable=true] {
  forced-color-adjust:auto;background:ButtonFace;color:ButtonText;border-color:ButtonText;box-shadow:none;
 }
 #v18-field-dock[data-shop-affordance] > #shop button[data-affordable=true]{border-style:solid}
 #v18-field-dock[data-shop-affordance] > #shop button[data-affordable=false]{border-style:dashed}
 #v18-field-dock[data-shop-affordance] > #shop button[aria-pressed=true]{outline:2px solid Highlight;outline-offset:-3px}
 #v18-field-dock[data-shop-affordance] > #shop button:focus-visible{outline:2px solid Highlight;outline-offset:1px}
}
#v18-field-actions button small{flex:none;white-space:nowrap;color:#d6dfe5;font-size:.87em;font-variant-numeric:tabular-nums}
#v18-field-dock[data-dock-minerals] > #shop button{touch-action:manipulation}
#v18-field-dock #v18-core-minerals{
 position:static;transform:none;justify-self:start;width:auto;min-width:calc(82px * var(--field-ui));
 max-width:100%;padding:0 calc(8px * var(--field-ui));
}
#v18-field-dock[data-momentary] #v18-core-minerals{justify-self:center}
#v18-core-minerals{
 --field-ui:1;position:fixed;z-index:1;pointer-events:none;transform:translate(-50%,-50%);
 display:grid;place-items:center;width:calc(82px * var(--field-ui));height:calc(23px * var(--field-ui));
 border:1px solid #e3b75d;border-radius:calc(5px * var(--field-ui));background:#161d26f5;color:#ffe5a1;
 text-align:center;font:750 calc(12px * var(--field-ui))/1 system-ui;white-space:nowrap;font-variant-numeric:tabular-nums;
}
@media(orientation:landscape){
 #v18-field-dock{left:auto;right:max(12px,env(safe-area-inset-right));transform:none}
 #v18-field-dock > #shop button{justify-content:space-between}
}
@media(orientation:landscape) and (max-height:560px){
 #v18-field-dock{bottom:max(4px,env(safe-area-inset-bottom));width:min(520px,calc(100% - 182px))}
 #v18-field-actions button{min-height:35px;}
 #v18-field-dock > #shop button{font-size:11px}
}
@media(orientation:landscape) and (max-height:350px){
 #v18-field-actions{padding:2px}
 #v18-field-actions button{min-height:31px;padding:2px 4px}
 #v18-field-dock > #shop button{min-height:29px}
}
@media(orientation:portrait) and (max-width:700px){
 :root.field-controls-v18:not(.bc-portrait-overview) #panel {
  bottom:var(--v18-dock-inset,210px);max-height:min(38vh,calc(100% - var(--v18-dock-inset,210px) - 12px));
 }
}
@media(orientation:portrait) and (max-height:680px){
 #v18-field-actions button{min-height:calc(34px * var(--field-ui))}
 #v18-field-dock > #shop button{min-height:calc(34px * var(--field-ui));padding:2px 3px}
}

/* v6-54: compact purchase controls, only on the new release. */
#v18-field-dock[data-compact-spending] > #shop button {
 min-height:calc(36px * var(--field-ui));padding-block:1px;
}
#v18-field-dock[data-compact-spending] #v18-field-actions {
 padding:calc(2px * var(--field-ui));background:transparent;border-color:transparent;
}
#v18-field-dock[data-compact-spending] #v18-field-actions button {
 min-height:calc(33px * var(--field-ui));padding-block:1px;
 border:1px solid #647889;color:#f3f6f8;background:rgba(16,22,27,.23);
}
#v18-field-dock[data-compact-spending] #v18-field-actions button small{color:inherit}
#v18-field-dock[data-compact-spending] #v18-field-actions button[data-affordable=false] > :is(strong,small) {
 background:rgba(16,22,27,.60);border-radius:2px;box-shadow:0 0 2px rgba(16,22,27,.60);
}
#v18-field-dock[data-compact-spending] #v18-field-actions button[data-affordable=true] {
 background:#553f46;border-color:#9d7b81;
}
#v18-field-dock[data-compact-spending] #v18-field-actions button[data-pressing]:not(:disabled){
 border-color:#f3dc9a;box-shadow:inset 0 1px 3px #08121a;
}
#v18-field-dock[data-compact-spending] #v18-field-actions button:focus-visible{outline:2px solid #f3dc9a;outline-offset:1px}
@media (orientation:portrait) and (max-height:680px) {
 #v18-field-dock[data-compact-spending] > #shop button,
 #v18-field-dock[data-compact-spending] #v18-field-actions button {min-height:30px;}
}
@media (orientation:landscape) and (max-height:470px) {
 #v18-field-dock[data-compact-spending] > #shop button {min-height:28px;}
 #v18-field-dock[data-compact-spending] #v18-field-actions button {min-height:29px;}
}
@media(forced-colors:active){
 #v18-field-dock[data-compact-spending] #v18-field-actions button,
 #v18-field-dock[data-compact-spending] #v18-field-actions button[data-affordable=true]{
  background:ButtonFace;color:ButtonText;border-color:ButtonText;
 }
 #v18-field-dock[data-compact-spending] #v18-field-actions button[data-affordable=false]{border-style:dashed}
 #v18-field-dock[data-compact-spending] #v18-field-actions button:focus-visible{outline-color:Highlight}
}


/* v6-56: the upper rows occupy columns 2–4 of the same five-column lattice. */
:root[data-centered-spending=true] #v18-field-dock {
 grid-template-columns:repeat(5,minmax(0,1fr));
}
:root[data-centered-spending=true] #v18-field-dock > :is(#shop,#v18-field-shop-meta) {
 grid-column:1 / -1;
}
:root[data-centered-spending=true] #v18-field-dock > #v18-field-actions {
 grid-column:2 / 5;padding:0;border:0;
}
:root[data-centered-spending=true] #v18-field-dock #v18-field-actions [role=group] {
 column-gap:calc(4px * var(--field-ui));
}
:root[data-centered-spending=true] #v18-field-dock > #shop button,
:root[data-centered-spending=true] #v18-field-dock #v18-field-actions button {
 box-sizing:border-box;width:100%;height:32px;min-height:32px;max-height:32px;
 padding:0 2px;display:grid;grid-template-columns:minmax(0,1fr);align-content:center;
 justify-items:center;gap:0;text-align:center;line-height:10px;font-size:11px;
}
:root[data-centered-spending=true] #v18-field-dock > #shop button > b,
:root[data-centered-spending=true] #v18-field-dock #v18-field-actions button > strong {
 max-width:100%;overflow-wrap:anywhere;
}
:root[data-centered-spending=true] #v18-field-dock > #shop small,
:root[data-centered-spending=true] #v18-field-dock #v18-field-actions button small {
 font-size:9px;line-height:10px;white-space:nowrap;flex-wrap:nowrap;gap:0 2px;
}
@media(max-width:360px),(orientation:landscape) and (max-width:560px) {
 :root[data-centered-spending=true] #v18-field-dock > #shop small {font-size:8px;gap:0 1px;}
}

/* v6-57: adjacent button boxes, each with its own border and hit target. */
:root[data-tight-spending=true] #v18-field-dock {
 column-gap:0;
}
:root[data-tight-spending=true] #v18-field-dock > #shop,
:root[data-tight-spending=true] #v18-field-dock > #v18-field-actions,
:root[data-tight-spending=true] #v18-field-dock #v18-field-actions [role=group] {
 gap:0;
}
:root[data-tight-spending=true] #v18-field-dock > #shop button,
:root[data-tight-spending=true] #v18-field-dock #v18-field-actions button {
 height:36px;min-height:36px;max-height:36px;
}
:root[data-tight-spending=true] #v18-field-dock > #shop button:focus-visible,
:root[data-tight-spending=true] #v18-field-dock #v18-field-actions button:focus-visible {
 outline-offset:-3px;
}

`;

// Keep -1 as cancellation; falling back to the old occupied pad would re-light it.
export function describeShopChoice(pads, gold, choice, occupied) {
  const index=choice??occupied, p=pads[index];
  return p?.kind&&!p.locked ? `${p.label}｜${occupied!==index?'前往':gold<p.cost?'等礦':'選購中'}` : '';
}

export function createResponsiveFieldUi({shop,costs,towerCosts,context,projection,cast,purchaseTower,repairCost,repair,notice,onShop,towerLabels=FIELD_TOWER_LABELS,globalPowers=false,trioShop=false,shopPads=null,compactSpending=false,onPointerAction,scale=()=>1}) {
  const css=document.createElement('style');css.id='responsive-field-style';css.textContent=CSS;document.head.append(css);
  document.documentElement.classList.add('field-controls-v18');
  const dock=document.createElement('section');dock.id='v18-field-dock';dock.hidden=true;dock.setAttribute('aria-label','本席戰場操作');
  if(globalPowers)dock.dataset.momentary='';
  if(trioShop)dock.dataset.trioShop='';
  if(shopPads)dock.dataset.shopAffordance='';
  if(compactSpending)dock.dataset.compactSpending='';
  const actions=document.createElement('div');actions.id='v18-field-actions';
  const makeRow=(name,key)=>{
    const row=document.createElement('div');row.setAttribute('role','group');row.setAttribute('aria-label',name);row.dataset[key]='';actions.append(row);return row;
  };
  const powerRow=makeRow('特殊能力','powerRow'),towerRow=makeRow('購買砲塔','towerRow');
  shop.before(dock);dock.append(actions,shop);
  const amount=document.createElement('span');amount.id='v18-core-minerals';amount.hidden=true;amount.dataset.coreMinerals='';
  let shopStatus=null, statusName=null, statusState=null, pendingStatus=null;
  if(onShop){
    dock.dataset.dockMinerals='';
    if(shopPads){
      const meta=document.createElement('div');meta.id='v18-field-shop-meta';
      shopStatus=document.createElement('span');shopStatus.id='v18-field-shop-status';
      shopStatus.hidden=true;shopStatus.setAttribute('role','status');
      statusName=document.createElement('span');statusName.className='shop-status-name';
      statusState=document.createElement('span');statusState.className='shop-status-state';
      shopStatus.append(statusName,statusState);
      meta.append(amount,shopStatus);
      if(context().pendingDeployment!==undefined){
        pendingStatus=document.createElement('span');pendingStatus.id='v18-field-pending';pendingStatus.hidden=true;
        meta.append(pendingStatus);
      }
      dock.insertBefore(meta,shop);
    }else dock.insertBefore(amount,shop);
  }
  else document.body.append(amount);
  const optionOf=button=>button&&onShop&&shop.contains(button)&&button.dataset.pad!==undefined?Number(button.dataset.pad):null;
  function shopClick(e){
    if(e.detail===0 && !e.pointerType && !e.sourceCapabilities?.firesTouchEvents){
      const i=optionOf(idOf(e.target));
      if(i!==null && active(context()))onShop(i,false);
    }
  }
  if(onShop){
    shop.addEventListener('click',shopClick);
    shop.addEventListener('keydown',e=>{
      if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();
    });
  }
  const buttons=[], tapTimers=new Map();
  // Acknowledges the physical tap, not a successful cast. Never call the
  // command from a transition, and never leave a one-shot action selected.
  function showTap(button){
    clearTimeout(tapTimers.get(button));
    button.dataset.tapped='';
    tapTimers.set(button,setTimeout(()=>{delete button.dataset.tapped;tapTimers.delete(button);},240));
  }
  function clearTaps(){
    for(const [button,timer] of tapTimers){clearTimeout(timer);delete button.dataset.tapped;}
    tapTimers.clear();
  }
  function makeButton(row,{key,label,cost,detail,tower}){
    const button=document.createElement('button'), name=document.createElement('strong'), price=document.createElement('small');
    button.type='button';button.dataset[tower?'towerKind':'v18Power']=key;
    name.textContent=label;price.textContent=costText(cost);
    button.setAttribute('aria-label',`${label} ${costText(cost)}`);
    button.title=`${detail}。${tower?'有舊塔時，購買即取代。':''}`;
    button.append(name,price);row.append(button);
    const get=()=>{const c=context(), used=!!(tower&&c.usedTowerKinds?.includes(key));return {c,used,enabled:active(c)&&!used,affordable:c.gold>=cost&&!used};};
    const trigger=()=>{
      const {c,enabled,affordable}=get();
      if(!enabled)return;
      if(!globalPowers)showTap(button);
      if(!affordable){notice(`${label}需要 ${costText(cost)}，還差 ${costText(cost-c.gold)}。`);return;}
      if(tower)purchaseTower(key);
      else if(key==='repair')repair();
      else cast(key);
    };
    button.onclick=e=>{
      if(e.detail===0 && !e.pointerType && !e.sourceCapabilities?.firesTouchEvents)trigger();
      // A touch-generated click can focus the button after pointerup.
      else onPointerAction?.();
    };
    button.addEventListener('keydown',e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();});
    buttons.push({button,key,get,trigger,tower,label,price,normalPrice:price.textContent,normalTitle:button.title});
  }
  for(const [key,label] of Object.entries(SPECIAL_POWER_LABELS))
    makeButton(powerRow,{key,label,cost:costs[key],detail:globalPowers?(key==='clear'?'清除全地圖非免疫敵軍':'接管全地圖非免疫敵軍'):POWER_SCOPE[key],tower:false});
  if (Number.isFinite(repairCost) && typeof repair==='function') {
    powerRow.dataset.repair='';
    makeButton(powerRow,{key:'repair',label:'建築修復',cost:repairCost,
      detail:'本席尚存建築回滿生命與原有護盾，不修盟友、不復活；滿血滿盾不扣礦',tower:false});
  }
  for(const [key,label] of Object.entries(towerLabels))
    makeButton(towerRow,{key,label,cost:towerCosts[key],detail:towerLabels===CURRENT_FIELD_TOWER_LABELS?`${CURRENT_TOWER_CAPTIONS[key]}｜${TOWER_SCOPE[key]}`:TOWER_SCOPE[key],tower:true});

  let visibleScale=1,lastSeat=null,lastPose=-1,intent=null;
  const touches=new Set();
  const clearPress=()=>{if(intent)delete intent.button.dataset.pressing;intent=null;};
  const cancel=()=>{clearPress();clearTaps();touches.clear();};
  const wandered=e=>intent?.id===e.pointerId&&Math.hypot(e.clientX-intent.x,e.clientY-intent.y)>10*visibleScale;
  // Track concurrent contacts at window capture without preventing gestures
  // elsewhere. Scope the browser's tap/pinch suppression to the action panel.
  window.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'){touches.add(e.pointerId);if(touches.size>1)clearPress();}
    const c=context(), button=idOf(e.target);
    if(!active(c)||!button||button.disabled||(!actions.contains(button)&&optionOf(button)===null)||!e.isPrimary||e.button!==0||touches.size>1)return;
    clearPress();
    intent={button,seat:c.seat,match:c.match,id:e.pointerId,x:e.clientX,y:e.clientY};
    button.dataset.pressing='';
  },true);
  window.addEventListener('pointermove',e=>{if(wandered(e))clearPress();},true);
  window.addEventListener('pointerup',e=>{
    touches.delete(e.pointerId);
    if(intent?.id!==e.pointerId)return;
    const wanted=intent,c=context(), drag=wandered(e);clearPress();
    if(drag||touches.size||!active(c)||c.seat!==wanted.seat||c.match!==wanted.match||
      idOf(document.elementFromPoint(e.clientX,e.clientY))!==wanted.button)return;
    const i=optionOf(wanted.button);
    if(i!==null){onShop(i,true);return;}
    onPointerAction?.();
    buttons.find(b=>b.button===wanted.button)?.trigger();
  },true);
  window.addEventListener('pointercancel',e=>{touches.delete(e.pointerId);if(intent?.id===e.pointerId)clearPress();},true);
  window.addEventListener('blur',cancel);
  window.addEventListener('pagehide',cancel);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});

  function update(){
    const c=context();
    const show=!!(c.seat && c.mode!=='menu');
    if(!active(c)){clearPress();clearTaps();}
    dock.hidden=!show;
    if(onShop)amount.hidden=!show||!c.alive||c.mode==='end';
    else if(!show||!c.alive||c.mode==='end')amount.hidden=true;
    if(pendingStatus){
      const n=c.pendingDeployment??0,text=`待發 ${n}`;
      pendingStatus.hidden=!show||!c.alive||c.mode==='end'||!n;
      if(pendingStatus.textContent!==text){pendingStatus.textContent=text;pendingStatus.setAttribute('aria-label',`已付款待入場 ${n} 隻`);}
    }
    if(shopStatus) {
      const summary=show&&c.alive&&c.mode!=='end'?describeShopChoice(shopPads,c.gold,c.shopChoice,c.pad):'';
      if(shopStatus.dataset.summary!==summary){
        shopStatus.dataset.summary=summary;
        const [name='',phase='']=summary.split('｜');
        statusName.textContent=name;statusState.textContent=phase?`｜${phase}`:'';
      }
      shopStatus.hidden=!summary;
      if(show)for(const button of shop.querySelectorAll('button[data-pad]')){
        const can=String(c.gold>=shopPads[button.dataset.pad].cost);
        if(button.dataset.affordable!==can)button.dataset.affordable=can;
      }
    }
    if(!show){lastPose=-1;return;}
    for(const {button,key,get,tower,label,price,normalPrice,normalTitle} of buttons){
      const {enabled,affordable,used}=get();
      if(tower&&c.usedTowerKinds && button.dataset.used!==String(used)){
        button.dataset.used=String(used);
        price.textContent=used?'已購買':normalPrice;
        button.title=normalTitle+'每席每種限購一次；替換或摧毀後不會重置。';
        button.setAttribute('aria-label',used?label+'，本局已購買，無法再購':label+' '+normalPrice);
      }
      if(button.disabled===enabled)button.disabled=!enabled;
      const can=String(affordable), installed=String(tower&&c.tower===key);
      if(button.dataset.affordable!==can)button.dataset.affordable=can;
      if(tower&&button.dataset.installed!==installed)button.dataset.installed=installed;
    }
    const text=`礦 ${formatMinerals(c.gold)}`;
    if(amount.textContent!==text){amount.textContent=text;amount.setAttribute('aria-label',`本席礦量 ${formatMinerals(c.gold)}`);}
  }
  function draw(frame,revision){
    const c=context();
    if(dock.hidden || !c.alive || c.mode==='end' || (revision===lastPose&&c.seat===lastSeat))return;
    lastSeat=c.seat;lastPose=revision;
    const s=Math.max(1,scale());
    if(s!==visibleScale){visibleScale=s;for(const e of [dock,amount])e.style.setProperty('--field-ui',String(s));}
    if(onShop)return; // The balance is laid out by the dock, never over the arena or status line.
    const p=projection(c.seat);
    const b=p&&coreBalancePlacement(p.bank,frame,s,p.keepClear?[p.keepClear]:[]);
    amount.hidden=!b;
    if(b){amount.style.left=`${Math.round(b[0])}px`;amount.style.top=`${Math.round(b[1])}px`;}
  }
  return {root:dock,update,draw,close:()=>{cancel();dock.hidden=true;amount.hidden=true;lastPose=-1;}};
}
