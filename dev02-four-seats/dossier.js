import { dossierTechRows } from './dossier-tech.mjs';
import { createSharedDossier } from './dossier-shared.js';
import * as THREE from 'three';
import { detailCommander, detailMaterials } from './detail-models.js';
import { compactDragoonModels } from './compact-dragoon.js';
import { refreshedModels, refreshedMaterials } from './unit-art-refresh.js';
import { commercialGeometry, commercialMaterials } from './commercial-art.js';
import { unitModels } from './unit-models.js';
import { MAT, seatMats } from '../dev05-layout/world.js';
import { HZ, PADS, RULES, SHOP_TRIO_VERSION } from './sim.mjs';
import { SPEED_COMBAT_STATS,SPEED_COMBAT_STATS_FROM,speedRangeParts } from './speed-combat-stats.mjs';
import { SPEED_SCARAB_REFILL_FROM } from './speed-scarab-refill.mjs';
import { KINDS, kindFor, plateFor, ATTACKS, ARMORS, FRAME_MS, canTarget, weaponOf } from './roster.mjs';

import { UNIFIED_ATTACK_RANGE_FROM, reachPx, weaponScaleFor } from './combat-reach.mjs';

const describe = {
  marine: ['地面步兵', '低價前線單位，即時射擊地面與空中目標。', [1.9, 1.9, 4.3], .92, 25],
  dragoon: ['地面重型', '發射慢速光球，延後命中單一目標；護盾持續緩慢回復。', [4.2, 3.2, 4.6], .85, 22],
  mutalisk: ['飛行', '飛行單位。首擊後最多再彈跳兩次，傷害依序為 1/3、1/9。', [3.6, 3.6, 4.2], .5, 24],
  hydralisk: ['地面中型', '射出骨刺攻擊地面與空中，指向性爆炸對大型目標最有效。', [2.4, 2.0, 3.6], .8, 25],
  archon: ['地面懸浮', '近距靈能衝擊，主目標整發並濺射周圍敵軍與隊友單位（不傷己席）；幾乎全靠護盾承傷。', [3.2, 2.6, 4.0], 1.05, 26],
  wraith: ['飛行', '對地即時雷射（普通），對空發射飛彈（指向性爆炸）；隱形未實作。', [3.0, 2.6, 3.6], .4, 25],
  battlecruiser: ['飛行重型', '主力艦，雷射砲台即時射擊地面與空中；基礎護甲 3，低傷害武器效果大減。大和砲未實作。', [4.4, 3.4, 5.2], .4, 26],
  scout: ['飛行', '對地即時光子砲（普通）；對空一次發射兩枚反物質飛彈（指向性爆炸），擅長攔截大型飛行單位。', [3.4, 2.8, 4.0], .4, 25],
  scourge: ['飛行小型', '只攻擊空中目標。貼近後自爆造成 110 點傷害，自己同時陣亡；不攻擊地面與核心。', [1.8, 1.6, 2.4], .5, 25],
  guardian: ['飛行攻城', '厚甲懸浮生物，以遠程孢子攻擊地面目標，不能攻擊空軍。', [3.5, 3.4, 4.5], .72, 25],
  valkyrie: ['飛行防空', '四次齊射共八枚火箭，追蹤空中目標附近不同落點。逐枚濺射，不能攻擊地面。', [3.7, 2.7, 4.6], .52, 25],
  zealot: ['神民・地面近戰', '以雙刃攻擊地面目標，兩擊各自扣護甲。採 Fenix 的內建移速加成，本圖無護盾。', [3.35,2.8,4.2], .88, 25],
  firebat: ['人類・近距群攻', '沿正前方連放三段火焰，濺射地面。震盪傷害：小／中／大型本體 100／50／25%。這版未啟用戰鬥藥。', [3.3,2.7,4.25], .86, 25],
  corsair: ['神民・飛行防空', '快速空中攔截機。空對空武器有範圍傷害，適合打密集空軍；無法攻擊地面。', [2.8,3.3,4.1], .44, 25],
  goliath: ['人類・地面機甲', '對地以自動砲射擊，對空分別發射兩枚追蹤彈。數值取自 2009 SPEED 的英雄巨人。', [2.65,2.48,3.55], .80, 24],
  zergling: ['異形・地面近戰', '小型地面突擊兵，只能近身攻擊地面。數值取自 2009 SPEED 的英雄異形蟲。', [2.3,2.1,3.4], .38, 24],
  ultralisk: ['異形・大型地面近戰', '用鐮狀巨牙劈擊地面目標。攻擊為單體，無法攻擊空中。2009 原圖開場已研發幾丁質甲殼，基礎護甲 0＋科技 2。', [5.0,4.1,5.7], .91, 25],
  warbringer: ['英雄・地面攻城', '掠奪者的英雄型，以聖甲蟲攻擊地面目標。出場有 10 枚聖甲蟲；每次發射一枚，在地面追到目標旁爆炸。金色細條是庫存，能一邊打、一邊較慢地補產。', [3.7, 3.2, 4.9], .72, 25],
};
const targetStats = (kind, format) => [false, true].map(air =>
  `對${air ? '空' : '地'} ${canTarget(KINDS[kind], air) ? format(air) : '不可'}`).join('／');
const rangeText = (kind, air, version) => {
  const px = reachPx(kind, air, version);
  const spec=version>=SPEED_COMBAT_STATS_FROM&&SPEED_COMBAT_STATS[kind];
  const info=spec&&speedRangeParts(spec.unitId,air);
  const from=info?.intrinsicPx?`；基礎 ${info.basePx}＋英雄自帶 ${info.intrinsicPx} px`:info?.researchPx?`；基礎 ${info.basePx}＋科技 ${info.researchPx} px`:'';
  return `${px} px（${(px * weaponScaleFor(version)).toFixed(4)}${from}）`;
};
// Keep the compact name and the hero identity on navigation controls.
const battlecruiserTitle = '末日巨獸級戰鬥巡洋艦（Behemoth-class Battlecruiser）';
const battlecruiserAlias = '簡稱：末日巨獸戰巡艦。';
const sourceHeroes={marine:"Jim Raynor (Marine)",dragoon:"Fenix (Dragoon)",mutalisk:"Kukulza (Mutalisk)",hydralisk:"Hunter Killer",archon:"Tassadar/Zeratul (Archon)",wraith:"Tom Kazansky",battlecruiser:"Hyperion",scout:"Artanis",corsair:"Corsair",goliath:"Alan Schezar (Goliath)",zergling:"Devouring One (Zergling)"};
const sourceDelivery={dragoon:"站定後發射追蹤光球，抵達才扣血。2009 SPEED 的 Fenix 沒有護盾。",archon:"靈能衝擊擴散到地空單位；2009 SPEED 的英雄破壞能以本體耐久承傷。",battlecruiser:"2009 SPEED 的 Hyperion。對地與對空使用不同武器，先飛行再結算。"};
const unitProfile = (pad,currency,version) => {
  const speed=version>=SPEED_COMBAT_STATS_FROM;
  const kind = pad.kind, k = kindFor(kind,version), [role, baseDescription, camera, aim, fov] = describe[kind];
  const description = kind === 'warbringer' && version >= SPEED_SCARAB_REFILL_FROM
    ? '發射聖甲蟲追擊地面目標，爆炸後造成傷害。金色細條是彈量，按地圖節拍免費補滿至 10 發，不必等戰鬥結束。'
    : (speed && sourceDelivery[kind]) || baseDescription;
  return {
    ...(kind==='battlecruiser' && version>=SHOP_TRIO_VERSION ? {title:battlecruiserTitle,alias:battlecruiserAlias} : {}),
    name: pad.label ?? k.name, english: (version>=SPEED_COMBAT_STATS_FROM&&sourceHeroes[kind]) || k.source, role, description, camera, aim, fov,
    stats: [...(pad.shortcut?[['購兵快捷鍵',pad.shortcut]]:[]), ['部署', `${pad.cost} ${currency}／${pad.count} ${['battlecruiser','valkyrie','corsair'].includes(kind) ? '艘' : kind==='goliath' ? '台' : kind==='zergling' ? '隻' : '名'}`], ['耐久', k.hp], ['護盾', k.shield || '無'], ['裝甲', ARMORS[k.armor]], ['攻擊', k.vsAir ? targetStats(kind, air => ATTACKS[weaponOf(kind,air,version).attack].name) : ATTACKS[k.attack].name], ...(speed&&kind==='ultralisk'?[['護甲', `${plateFor(kind,version)}（基礎 0）`]]:[['基礎護甲', plateFor(kind,version)]]), ...dossierTechRows(kind,version), ['單次傷害', kind==='zealot'?k.damage+' × 2，逐擊結算':kind==='firebat'?k.damage+'／段，3 段獨立判定':kind==='valkyrie'?k.damage+'／枚，8 枚／輪':k.vsAir ? `對地 ${k.damage}／對空 ${k.vsAir.damage}${k.vsAir.hits ? `×${k.vsAir.hits}` : ''}` : k.suicide ? `${k.damage}（自爆）` : k.damage], ...(version >= UNIFIED_ATTACK_RANGE_FROM ? [['射程（框邊距）', targetStats(kind, air => rangeText(kind, air, version))]] : []), ['武器冷卻', k.suicide ? '一次性（自爆後陣亡）' : targetStats(kind, air => {
      const frames = weaponOf(kind,air,version).cooldown;
      return `${frames} 源幀（${(frames * FRAME_MS / 1000).toFixed(3)} 秒）`;
    })], ...(k.splash?.parts ? [['濺射', k.splash.parts.map(f=>Math.round(f*100)).join('／')+'%']] : [])],
    model: unitModels.high[kind], plain: unitModels.std[kind],
  };
};
const commanderProfile = {
  name: '指揮官', english: 'Commander', role: '購買區操作',
  description: '在自己的購買區移動，站上信標即可持續用資源部署部隊。',
  stats: [['移動速度', `${RULES.commanderSpeed * HZ} 世界單位／秒`], ['部署間隔', `${RULES.purchaseGap / HZ} 秒`]],
  model: detailCommander, camera: [3.5, 2.55, 4.5], aim: 1.08, fov: 23,
};

const plainCommander = () => ({ hull: new THREE.CylinderGeometry(.5, .75, 1.7, 8).translate(0, .95, 0), dark: new THREE.CylinderGeometry(.4, .4, .6, 12).translate(0, 2.1, 0), lamp: new THREE.BoxGeometry(.6, .16, .3).translate(0, 2.15, .28) });
function portrait(renderer, kind, profile, quality, art, compact, artPass, retain = false) {
  const { model, plain = plainCommander, camera: position, aim: oldAim, fov } = profile, high = quality === 'high';
  const geometries = (artPass&&commercialGeometry(kind,quality)) || ((compact && kind==='dragoon' && compactDragoonModels[quality]) || (art && refreshedModels[quality][kind]) || (high ? model : plain))(), paint = seatMats.N;
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x19252e);
  const lens = new THREE.PerspectiveCamera(fov, 2, .1, 20);
  const aim = art && kind==='hydralisk' ? .98 : art && kind==='archon' ? 1.14 : oldAim;
  lens.position.set(...position); lens.lookAt(0, aim, 0);
  if(artPass && kind!=='commander'){
    // Keep the agreed portrait angle but fit the real mesh, including horns,
    // gravity pods and the new color patches, instead of cropping to the old model.
    const bounds=new THREE.Box3(), v=new THREE.Vector3();
    for(const g of Object.values(geometries)){g.computeBoundingBox();bounds.union(g.boundingBox);}
    const center=bounds.getCenter(new THREE.Vector3());
    const angle=new THREE.Vector3(position[0],position[1]-aim,position[2]).normalize();
    let dist=lens.position.distanceTo(center);
    for(let i=0;i<10;i++){
      lens.position.copy(center).addScaledVector(angle,dist);lens.lookAt(center);lens.updateMatrixWorld();
      let edge=0;
      for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
        v.set(x,y,z).project(lens);edge=Math.max(edge,Math.abs(v.x),Math.abs(v.y));
      }
      if(edge<=.87)break;
      dist*=Math.min(1.25,edge/.84);
    }
  }

  const shade = kind === 'commander' ? MAT.steel : MAT.black, [hull, dark] = high ? detailMaterials(paint.paint, shade) : [paint.paint, shade];
  const mats = (artPass&&commercialMaterials(kind,'#2d73cb','#a9ccff',quality)) || (art && refreshedMaterials(kind)) || { hull, dark, lamp: paint.glow };
  if (high) { // 圖卡展示台與地面環，讓輪廓與反光讀得出來
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.5, .12, 48), new THREE.MeshStandardMaterial({ color: 0x2b3943, metalness: .8, roughness: .35 })); base.position.y = -.02;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.2, .018, 8, 64), new THREE.MeshBasicMaterial({ color: 0xa9ccff })); halo.rotation.x = Math.PI / 2; halo.position.y = .06; studio.add(base, halo);
    const back = new THREE.DirectionalLight(0xbfdcff, 2.4); back.position.set(1, 4, 5); studio.add(back);
  }
  for (const [part, geometry] of Object.entries(geometries)) studio.add(new THREE.Mesh(geometry, mats[part.split(':')[0]]));
  studio.add(new THREE.HemisphereLight(0xdceafa, 0x5b6269, 1.85));
  for (const [color, intensity, x, y, z] of [[0xffe2bd, 3.1, -4, 7, -3], [0x9aceee, 2.3, 3, 2, 4]]) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(x, y, z); studio.add(light);
  }

  const width = high ? 960 : 480, height = width / 2;
  const target = new THREE.WebGLRenderTarget(width, height, { colorSpace: THREE.SRGBColorSpace, samples: high ? 4 : 0 });
  const previous = renderer.getRenderTarget();
  const renderInfo=renderer.info.render, {calls,triangles,lines,points}=renderInfo;
  let pending, kept=false;
  try {
    renderer.setRenderTarget(target);
    renderer.render(studio, lens);
    if(retain) {
      kept=true;
      return target;
    }
    const pixels=new Uint8Array(width*height*4);
    renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    pending=portraitCanvas(width,height,pixels).toDataURL('image/png');
  } finally {
    renderer.setRenderTarget(previous);
    for (const geometry of Object.values(geometries)) geometry.dispose();
    if(!kept)target.dispose();
    if(retain)Object.assign(renderInfo,{calls,triangles,lines,points});
  }
  return pending;
}

async function encodeStill(renderer,target) {
  const {width,height}=target;
  const pixels=new Uint8Array(width*height*4);
  const data=await renderer.readRenderTargetPixelsAsync(target,0,0,width,height,pixels);
  if(!data)throw new Error('Portrait pixels unavailable');
  return new Promise((resolve,reject)=>{
    portraitCanvas(width,height,pixels).toBlob(
      blob=>blob?resolve(URL.createObjectURL(blob)):reject(new Error('Portrait encode failed')),'image/png');
  });
}

function portraitCanvas(width,height,pixels) {
  const image = document.createElement('canvas');
  image.width = width; image.height = height;
  const ctx = image.getContext('2d'), frame = ctx.createImageData(width, height);
  const stride = width * 4;
  for (let y = 0; y < height; y++) frame.data.set(pixels.subarray(y * stride, (y + 1) * stride), (height - y - 1) * stride);
  ctx.putImageData(frame, 0, 0);
  return image;
}

const deliveryDescriptions = {
  marine: '步槍起手後在目標處結算單體傷害，不用等子彈跑過畫面。',
  dragoon: '站定後發射追蹤光球，光球飛到目標才扣血；護盾持續回復。',
  mutalisk: '一顆刃彈可再彈兩次，依命中點附近的空間順序選敵，傷害依序為全傷、1/3、1/9。',
  archon: '靈能衝擊在目標附近顯現，3 源幀後從固定位置濺射地空單位；同席免傷、盟友可能受傷。',
  scout: '對地光子砲在目標處結算；對空同時發射兩枚反物質飛彈，各自追蹤、分別計算護甲。',
  scourge: '只打空中。碰撞盒相近時自爆，5 源幀後傷害原目標；不做範圍傷害。',
  hydralisk: '刺蛇起手後，骨刺的命中特效出現在目標身上，不需等骨刺飛過兩者之間。指向性爆炸對大型目標最有效。',
  wraith: '對地短程雷射（普通），對空 Gemini 飛彈（指向性爆炸）。兩者飛向發射瞬間鎖定的位置，不追更新座標。隱形未實作。',
  battlecruiser: '主力艦，對地與對空各有雷射砲台，先飛行再結算。基礎護甲 3；大和砲未實作。',
};
export function createDossier(renderer, card, panel, quality = () => 'std', faithfulDelivery = false, art = false, compact = false, activePads = PADS, currency = '金', version = 0, artPass = false, options = null) {
  // Profiles follow the current entry's shop rather than pulling candidate
  // figures into historical pages or duplicating live prices in art data.
  const profiles = {commander:commanderProfile};
  for(const pad of activePads) if(!pad.locked && describe[pad.kind] && KINDS[pad.kind]) profiles[pad.kind] = unitProfile(pad,currency,version);
  const name = card.querySelector('h2'), role = card.querySelector('.profile-role');
  const description = card.querySelector('p'), stats = card.querySelector('dl'), image = card.querySelector('img');
  const buttons = [...card.querySelectorAll('[data-profile]')], images = {};
  let selected = 'marine', hovered = null, visible, prepareId = 0, opening = false;
  let gpuStill=null, encoding=null, contextLost=false;
  const shared = options && createSharedDossier(renderer, panel, image, options.modelFor, options);
  shared?.configure(null,quality()==='high');
  function dropStill() {
    const old=gpuStill;
    gpuStill=null;
    if(old) {
      shared.staticTarget(old.kind,null);
      if(old!==encoding)old.target.dispose();
    }
  }
  const panelVisible=()=>!document.hidden && !card.hidden && panel.open && !contextLost;
  function cacheStill() {
    // Live high never encodes PNGs. Standard has one pending GPU read total,
    // separate from the currently selected, immediately composited texture.
    if (!gpuStill || encoding || !panelVisible() || quality()==='high' ||
      gpuStill.failed || images[gpuStill.key]) return;
    const shot=encoding=gpuStill;
    encodeStill(renderer,shot.target).then(async url=>{
      images[shot.key]=url;
      if(visible===shot.kind && panelVisible()) {
        applyStill(shot.kind,url);
        await image.decode().catch(()=>{});
      }
      if(gpuStill===shot) dropStill();
    }).catch(()=>{shot.failed=true;}) // keep the real static GPU portrait as fallback
      .finally(()=>{
        encoding=null;
        if(gpuStill!==shot)shot.target.dispose();
        prepareStill();
      });
  }
  function prepareStill() {
    if (!shared || prepareId || !panelVisible() || !visible) return;
    if(gpuStill && gpuStill.kind!==visible)dropStill();
    if(Object.hasOwn(images,'std:'+visible)) return;
    if(gpuStill?.kind===visible) {cacheStill();return;}
    prepareId=requestAnimationFrame(()=>{
      prepareId=0;
      if (!panelVisible() || !visible || Object.hasOwn(images,'std:'+visible)) return;
      const kind=visible, key='std:'+kind;
      try {
        const target=portrait(renderer,kind,profiles[kind],'std',art,compact,artPass,true);
        gpuStill={kind,key,target};
        shared.staticTarget(kind,target);
        cacheStill();
      } catch {
        images[key]=null;image.dataset.stillError='true';shared.stillFailed(kind);
      }
    });
  }
  function applyStill(kind,url) { image.src=url;image.dataset.stillUnit=kind;delete image.dataset.stillError; }
  function update(explicit = false) {
    if (card.hidden || !panel.open) return;
    const kind = hovered || selected;
    if (kind === visible) {
      shared?.configure(kind==='commander'?null:kind,quality()==='high',explicit);
      prepareStill();
      return;
    }
    const data = profiles[kind];
    if (!data) return;
    visible = kind;
    name.toggleAttribute('data-full-title',!!data.title);
    name.textContent = data.title ?? `${data.name}（${data.english}）`;
    role.textContent = data.role;
    const detail = (version>=SPEED_COMBAT_STATS_FROM&&sourceDelivery[kind]) || (faithfulDelivery && deliveryDescriptions[kind]) || data.description;
    description.textContent = (data.alias ?? '') + detail;
    stats.replaceChildren(...data.stats.flatMap(([label, value]) => {
      const term = document.createElement('dt'), detail = document.createElement('dd');
      term.textContent = label; detail.textContent = typeof value==='function' ? value() : value;
      return [term, detail];
    }));
    for (const button of buttons) button.setAttribute('aria-pressed', button.dataset.profile === kind);
    card.dataset.unit = kind;
    const tier = shared ? 'std' : quality();
    const key = `${tier}:${kind}`;
    if(shared) {
      if(gpuStill?.kind!==kind)dropStill();
      if(images[key])applyStill(kind,images[key]);
      else {
        image.removeAttribute('src');delete image.dataset.stillUnit;
        if(images[key]===null)image.dataset.stillError='true';else delete image.dataset.stillError;
      }
      prepareStill();
    } else {
      images[key] ??= portrait(renderer, kind, data, tier, art, compact, artPass);
      image.src=images[key];
    }
    shared?.configure(kind==='commander'?null:kind,quality()==='high',explicit);
  }
  for (const button of buttons) { // 中文在上、英文在下
    const data = profiles[button.dataset.profile];
    if (!data) { button.hidden = true; continue; }
    const english = document.createElement('small');
    english.textContent = data.english; english.lang = 'en'; button.replaceChildren(data.name, english);
  }
  for (const button of buttons) button.onclick = () => { selected = button.dataset.profile; hovered = null; update(true); };
  panel.querySelector('summary')?.addEventListener('click', () => {
    if(shared && !panel.open)opening=true;
  });
  panel.addEventListener('toggle', () => {
    if (!panel.open) {
      selected = 'marine'; hovered = null;
      if(shared)dropStill();
    }
    const explicit=opening && panel.open;
    opening=false; update(explicit);
  });
  if (shared) {
    document.addEventListener('visibilitychange',()=>{if(document.hidden)dropStill();else prepareStill();});
    renderer.domElement.addEventListener('webglcontextlost',()=>{contextLost=true;dropStill();});
    renderer.domElement.addEventListener('webglcontextrestored',()=>{
      contextLost=false;
      for(const [key,url] of Object.entries(images))if(url===null)delete images[key];
      delete image.dataset.stillError;prepareStill();
    });
  }
  return {
    update,
    refresh() { shared?.configure(visible==='commander'?null:visible,quality()==='high');visible = undefined; update(); },
    frame:shared?.frame,
    frameInfo:shared?.info,
    hover(kind) { hovered = kind; update(); },
    select(kind) { selected = kind; hovered = null; panel.open = true; update(true); },
    reset() { selected = 'marine'; hovered = null; update(); },
  };
}
