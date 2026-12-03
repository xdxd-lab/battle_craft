// 主城血量數字與依本體血量顯示的損壞外觀。只加呈現物件、只讀模擬狀態；不扣血、不影響判定。
// 階段門檻 75／50／25% 為暫定：原版沒有查到各建築通用的視覺百分比（見 ../research/BC-SURFACE-HUD.md）。
import * as THREE from 'three';
import * as L from '../dev05-layout/layout.mjs';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
import * as W from '../dev05-layout/world.js';
import { ARENA_V8 } from './arena.mjs';
import { placeCoreHud } from './core-hud-placement.mjs';

export const BAR_HALF = 3.08; // 主城血條半寬（含底框），main.js 以寬 6 繪製
export const STAGE_AT = [.75, .5, .25];
export const STAGE_NAMES = ['完好', '輕損', '重損', '危急'];
export const coreStage = (hp, max) => STAGE_AT.filter(at => hp <= max * at).length;

let seed = 41;
const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
const flat = (color, more = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...more });

export function createCoreStatus(max,pylon=false,pylonPresentation=null,dim=ARENA_V8) {
  const anchorY=pylonPresentation?.anchorY??10.2;
  const sparkRadius=pylonPresentation?.sparkRadius??1.75,
    sparkY=pylonPresentation?.sparkY??4,sparkStep=pylonPresentation?.sparkStep??.58;
  const geo = { scar: new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2), chunk: new THREE.TetrahedronGeometry(.5), flame: new THREE.ConeGeometry(.5, 1.6, 7).translate(0, .8, 0), puff: new THREE.IcosahedronGeometry(.6, 1), spark: new THREE.OctahedronGeometry(.16), breach: new THREE.BoxGeometry(1.1, 1.5, .24) };
  const scorch = flat(0x07080a, { transparent: true, opacity: .88, depthWrite: false }), metal = new THREE.MeshStandardMaterial({ color: 0x17191b, metalness: .5, roughness: .8 });
  const outer = flat(0xff6a1a, { transparent: true, opacity: .88, depthWrite: false }), inner = flat(0xffd65a), ember = flat(0xff8a2a), spark = flat(0xfff1b0);
  const cores = L.SEATS.map((s, index) => {
    const [x, z] = L.corePos(s.id,dim), root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = L.seatYaw(s.id); W.scene.add(root);
    const layers = [1, 2, 3].map(() => { const g = new THREE.Group(); g.visible = false; root.add(g); return g; }), flames = [], puffs = [], sparks = [];
    const mesh = (stage, g, m, px, py, pz) => { const o = new THREE.Mesh(g, m); o.position.set(px, py, pz); layers[stage - 1].add(o); return o; };
    // 各階段累加：外殼裂口與焦痕 → 掉落碎片與起火 → 大火與濃煙。角度以席位本地座標配置
    const around = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
    if (pylon) {
      const plasma=flat(0xa2eeff);
      for (const stage of [1,2,3]) for(let i=0;i<stage*2;i++){
        const [px,pz]=around(stage*.9+i*2.17,sparkRadius);
        sparks.push({o:mesh(stage,geo.spark,plasma,px,sparkY+i*sparkStep,pz),phase:i*3.1+stage});
      }
    } else {
    for (const stage of [1, 2, 3]) for (let i = 0; i < 5; i++) {
      const a = i * 1.2566 + stage * .8, [px, pz] = around(a, 2.5 + rnd() * 1.1), o = mesh(stage, geo.scar, scorch, px, 2.04 + stage * .006, pz); o.scale.set(.45 + rnd() * .55, 1, .3 + rnd() * .45); o.rotation.y = rnd() * 6;
      const [bx, bz] = around(a + .3, 2.3), b = mesh(stage, geo.breach, metal, bx, 2.5 + rnd() * 3, bz); b.rotation.set(rnd() * .5, Math.PI / 2 - a - .3, rnd() - .5); b.scale.setScalar(.7 + stage * .22);
      if (stage > 1) { const [cx, cz] = around(a - .4, 3.7 + rnd() * .25), c = mesh(stage, geo.chunk, metal, cx, 1.3, cz); c.rotation.set(rnd() * 3, rnd() * 3, 0); c.scale.setScalar(.6 + rnd() * .5); } // 地面高度的物件留在核心本體半徑內，不蓋住攻城部隊
    }
    const fire = (stage, a, r, y, size) => { const [px, pz] = around(a, r), g = new THREE.Group(); g.position.set(px, y, pz); const o = new THREE.Mesh(geo.flame, outer), i = new THREE.Mesh(geo.flame, inner); i.scale.set(.55, .62, .55); i.renderOrder = 2; g.add(o, i); layers[stage - 1].add(g); flames.push({ g, size, phase: rnd() * 6 }); };
    const smoke = (stage, a, r, y, size, shade, n) => { const [px, pz] = around(a, r); for (let i = 0; i < n; i++) { const o = mesh(stage, geo.puff, flat(shade, { transparent: true, opacity: .5, depthWrite: false }), px, y, pz); puffs.push({ o, x: px, y, z: pz, size, phase: i / n + rnd() * .1 }); } };
    for (let i = 0; i < 6; i++) { const [px, pz] = around(i * 1.05 + .4, 2.5); sparks.push({ o: mesh(1, geo.spark, spark, px, 2.8 + (i % 3) * 1.1, pz), phase: i * 2.1 }); }
    for (const [px, pz, q] of [[-.7, .35, .75], [.55, -.6, .6], [.5, .75, .45]]) { const o = mesh(1, geo.scar, scorch, px, 7.49, pz); o.scale.setScalar(q); o.rotation.y = q * 9; } // 塔頂焦痕
    for (const a of [.6, 2.7, 4.8]) smoke(1, a, 2.6, 7.2, 1.2, 0x5d666d, 5); // 輕損：三道灰煙
    for (const a of [.2, 2.3, 4.4]) { fire(2, a, 3.2, 2.1, 1.5); smoke(2, a, 3.2, 4, 1.2, 0x565d63, 4); } // 重損：三方向起火
    for (const a of [1.25, 3.35, 5.45]) { fire(3, a, 3.3, 2.1, 2.5); fire(3, a + .35, 3.8, 1.05, 1.4); }
    fire(3, 0, 0, 8.4, 2.8); smoke(3, 1.5, .6, 9.5, 2.3, 0x1d2125, 9); // 危急：塔頂大火與濃煙
    for (let i = 0; i < 8; i++) { const [px, pz] = around(i * .785, 4.3), o = mesh(3, geo.spark, ember, px, 1.2, pz); o.scale.setScalar(1.3); }
    for (const layer of layers) for (const material of [scorch, metal, ember]) { // 靜態件按層與材質合批
      const parts = layer.children.filter(o => o.material === material); if (!parts.length) continue;
      const merged = mergeGeometries(parts.map(o => { o.updateMatrix(); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); return g.applyMatrix4(o.matrix); }));
      layer.remove(...parts); layer.add(new THREE.Mesh(merged, material));
    }
    }
    const tag = W.label(240, 100, () => {}); tag.visible = false; tag.name = `core-hp-${s.id}`; W.scene.add(tag);
    return { id: s.id, index, root, layers, flames, puffs, sparks, tag, anchor: new THREE.Vector3(x, anchorY, z), hud:new THREE.Vector3(), hudScale:1, usingOutside:false, stage: 0, text: '', shift: 0 };
  });
  let lastCamera=null, lastHudLayout=null, lastHudCompact=null;
  const right = new THREE.Vector3(), up = new THREE.Vector3(), probe = new THREE.Vector3();
  const base=new THREE.Vector3(), edge=new THREE.Vector3(), junction=new THREE.Vector3();
  const shadowBias=1e-5;
  const sx=(ndc,w)=>(ndc+1)*w/2, sy=(ndc,h)=>(1-ndc)*h/2;
  function outsideAnchor(c,camera,off,hi,k,layout) {
    const {safe,w,h,personal}=layout;
    const ctop=anchorY-1.12, mid=ctop*.5;
    const center=base.set(c.anchor.x,mid,c.anchor.z).project(camera);
    if(center.z < -1 || center.z > 1 || Math.abs(center.x)>1.08 || Math.abs(center.y)>1.08)return null;
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    for(const y of [0,ctop]) for(const dx of [-.79,.79])for(const dz of [-.79,.79]){
      edge.set(c.anchor.x+dx,y,c.anchor.z+dz).project(camera);
      const x=sx(edge.x,w), p=sy(edge.y,h);
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,p);maxY=Math.max(maxY,p);
    }
    junction.set(0,mid,0).project(camera);
    const projectedX=(center.x-junction.x)*w/2;
    let desired=[projectedX,(junction.y-center.y)*h/2];
    if(personal){
      if(c.id===personal)desired=[0,1];
      else if(c.id===L.opposite(personal).id)desired=[0,-1];
      else desired=[Math.sign(projectedX)||1,0];
    }
    // Measure at one common depth so the shield, hull and text move together.
    edge.copy(c.anchor).project(camera);
    const refX=sx(edge.x,w),refY=sy(edge.y,h),depth=edge.z;
    const pxX=Math.abs(sx(probe.copy(c.anchor).add(right).project(camera).x,w)-refX);
    const pxY=Math.abs(sy(probe.copy(c.anchor).add(up).project(camera).y,h)-refY);
    const top=Math.max(.65*k,.65+.225),bottom=Math.max(.65*k,.355);
    // Camera's safe top is the *height* of an entire sidebar, even though
    // the sidebar covers only one corner. Personal HUD uses real DOM cutouts,
    // so the far core can show its group above itself at screen center.
    const bounds=personal&&layout.bounds ? layout.bounds :
      {left:Math.max(6,safe.l+5),top:Math.max(6,safe.t+5),right:Math.min(w-6,safe.l+safe.w-5),bottom:Math.min(h-6,safe.t+safe.h-5)};
    const obstacles=personal ? layout.obstacles : undefined;
    // Preserve legibility, but shrink the whole cluster together when a narrow
    // viewport cannot contain its full default width.
    const scale=Math.min(1,(bounds.right-bounds.left)/Math.max(1,(BAR_HALF+hi)*pxX),
      (bounds.bottom-bounds.top)/Math.max(1,(top+bottom)*pxY));
    if(!Number.isFinite(scale)||scale<=0)return null;
    const projected=placeCoreHud({left:minX,right:maxX,top:minY,bottom:maxY},desired,
      {width:(BAR_HALF+hi)*pxX*scale,height:(top+bottom)*pxY*scale},bounds,5,obstacles);
    const x=projected.x-(hi-BAR_HALF)*pxX*scale/2;
    const y=projected.y+(top-bottom)*pxY*scale/2;
    c.hud.set(2*x/w-1,1-2*y/h,Math.max(-1+shadowBias,depth-shadowBias)).unproject(camera);
    c.hudScale=scale;
    c.hudPlacement={x:projected.x,y:projected.y};
    c.screen=[2*(x-BAR_HALF*pxX*scale)/w-1,2*(x+hi*pxX*scale)/w-1];
    return c.hud;
  }
  const ndc = (at, u, camera) => probe.copy(at).addScaledVector(right, u).project(camera).x; // 沿畫面水平方向 u 單位處的 NDC x
  const fit = (at, lo, hi, camera, edge = .98) => { // 讓 [lo, hi] 落在 ±edge 內所需的平移（世界單位，局部線性近似）
    const a = ndc(at, lo, camera), b = ndc(at, hi, camera), per = (b - a) / (hi - lo);
    return b > edge ? (edge - b) / per : a < -edge ? (-edge - a) / per : 0;
  };
  function write(c, text, color) {
    const map = c.tag.material.map, g = map.image.getContext('2d'); g.clearRect(0, 0, 240, 100);
    g.fillStyle = 'rgba(7,11,15,.86)'; g.beginPath(); g.roundRect(3, 3, 234, 94, 16); g.fill(); g.lineWidth = 6; g.strokeStyle = color; g.stroke();
    g.fillStyle = '#fff'; g.font = `800 66px ${W.FONT}`; g.fillText(text, 120, 54); map.needsUpdate = true; c.text = text;
  }
  return {
    // t 為模擬 tick（含插值），暫停時動畫一起停住
    update(state, t, camera, showTags, compact, colorOf, layout=null) {
      const reflow=lastCamera!==camera || layout?.poseToken===undefined ||
        layout.poseToken!==lastHudLayout?.poseToken || layout.personal!==lastHudLayout?.personal ||
        layout.safe!==lastHudLayout?.safe || compact!==lastHudCompact;
      lastCamera=camera;lastHudLayout=layout;lastHudCompact=compact;
      camera.updateMatrixWorld(); right.set(1, 0, 0).applyQuaternion(camera.quaternion); up.set(0,1,0).applyQuaternion(camera.quaternion);
      for (const c of cores) {
        const v = state?.seats[c.id]; c.stage = v && (!pylon || v.alive) ? coreStage(v.hp, max) : 0;
        c.layers.forEach((g, i) => { g.visible = c.stage > i; });
        c.tag.visible = !!(showTags && v?.alive);
        // 血條（中心 ±BAR_HALF）與右側數字視為一組；靠畫面左右緣（如 667 寬的東席）時整組沿畫面水平方向平移，不被裁切
        const k = compact ? 1.4 : 1, off = 3.2 + 1.65 * k, hi = off + 1.55 * k;
        if(reflow || c.hudAlive!==!!v?.alive){
          c.hudAlive=!!v?.alive;
          c.shift=0; c.hudScale=1; c.hudPlacement=null;
          c.usingOutside=!!(pylon && layout && v?.alive && outsideAnchor(c,camera,off,hi,k,layout));
          if(!c.usingOutside){
            for(let i=0;i<2;i++)c.shift+=fit(c.anchor,c.shift-BAR_HALF,c.shift+hi,camera);
            c.screen=[ndc(c.anchor,c.shift-BAR_HALF,camera),ndc(c.anchor,c.shift+hi,camera)];
            c.hud.copy(c.anchor).addScaledVector(right,c.shift);
          }
        }
        if (c.tag.visible) {
          const text = String(Math.ceil(v.hp)), color = colorOf(c.id);
          if (text !== c.text || color !== c.color) { write(c, text, color); c.color = color; }
          c.tag.scale.set(3.1*k*c.hudScale,1.3*k*c.hudScale,1); c.tag.position.copy(c.hud).addScaledVector(right,off*c.hudScale);
        }
        if (!c.stage) continue;
        const s = t / 30;
        for (const f of c.flames) { const w = Math.sin(s * 11 + f.phase) * .16 + Math.sin(s * 23 + f.phase * 3) * .09; f.g.scale.set(f.size * (1 - w * .4), f.size * (1 + w), f.size * (1 - w * .4)); f.g.rotation.y = s * 2 + f.phase; }
        for (const p of c.puffs) { const q = (s * .28 + p.phase) % 1; p.o.position.set(p.x + q * q * 2.2, p.y + q * 5, p.z + Math.sin(q * 6 + p.phase * 9) * .4); p.o.scale.setScalar(p.size * (.45 + q * 1.2)); p.o.material.opacity = .78 * (1 - q) * Math.min(1, q * 6); }
        for (const p of c.sparks) p.o.scale.setScalar(Math.max(0, Math.sin(s * 9 + p.phase * 4)) * 1.8);
      }
    },
    // 離地 2 以下的損壞物件距核心中心的最大水平距離（供核對不伸進部隊站位）
    reach() {
      const p = new THREE.Vector3(); let far = 0;
      for (const c of cores) { c.root.updateMatrixWorld(true); for (const layer of c.layers) layer.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); if (p.y < 2) far = Math.max(far, Math.hypot(p.x - c.root.position.x, p.z - c.root.position.z)); } }); }
      return far;
    },
    // 血條中心：依 update 算出的平移，和數字一起避開畫面邊緣
    barAt: id => cores.find(c=>c.id===id).hud.toArray(),
    barScale:id=>cores.find(c=>c.id===id).hudScale,
    shieldAt:id=>{const c=cores.find(c=>c.id===id);return c.usingOutside?probe.copy(c.hud).addScaledVector(up,.65*c.hudScale).toArray():[c.hud.x,c.hud.y+.54,c.hud.z];},
    info: () => Object.fromEntries(cores.map(c => [c.id, { stage: c.stage, layers: c.layers.filter(g => g.visible).length, label: c.tag.visible ? c.text : null, hudPlacement:c.hudPlacement, shift: c.tag.visible ? Math.round(c.shift * 100) / 100 : 0, screen: c.tag.visible ? c.screen.map(v => Math.round(v * 1000) / 1000) : null, anchor: c.anchor.clone().project(lastCamera ?? new THREE.PerspectiveCamera()).toArray().map(v => Math.round(v * 1000) / 1000) }])),
  };
}
