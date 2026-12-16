// The portrait lives in a bounded GPU texture on the game's own WebGL context.
// DOM stands in for its controls; only the visible cutout is composited over the map.
import * as THREE from 'three';

const TAU = 2 * Math.PI;
const TURN_MS = 16000;
const MAX_PX = 384;
const UPDATE_MS = 1000 / 24;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

// Coordinates are canvas CSS pixels (Three handles the drawing-buffer DPR).
// The viewport retains the full portrait; the scissor only clips overflow.
export function portraitViewport(slot, panel, canvas) {
  const x = Math.round(slot.left - canvas.left);
  const y = Math.round(canvas.bottom - slot.bottom);
  const w = Math.round(slot.right - canvas.left) - x;
  const h = Math.round(canvas.bottom - slot.top) - y;
  const a = Math.max(x, Math.ceil(Math.max(0, panel.left - canvas.left)));
  const b = Math.max(y, Math.ceil(Math.max(0, canvas.bottom - panel.bottom)));
  const c = Math.min(x + w, Math.floor(Math.min(canvas.width, panel.right - canvas.left)));
  const d = Math.min(y + h, Math.floor(Math.min(canvas.height, canvas.bottom - panel.top)));
  if (w <= 0 || h <= 0 || c <= a || d <= b || (c-a)*(d-b) < w*h*.45) return null;
  return { x, y, w, h, a, b, c, d,
    left: a + canvas.left, top: canvas.bottom - d,
    right: c + canvas.left, bottom: canvas.bottom - b };
}

export function createSharedDossier(renderer, panel, poster, modelFor, {dense=false}={}) {
  const slot = document.createElement('div');
  slot.className = 'shared-dossier';
  poster.before(slot); slot.append(poster);
  const orbit = document.createElement('div');
  orbit.className = 'shared-dossier-orbit'; orbit.tabIndex = 0; orbit.hidden = true;
  orbit.setAttribute('role', 'group');
  orbit.setAttribute('aria-label', '3D 單位展示，可拖曳或按左右鍵旋轉');
  const spin = document.createElement('button'); spin.type = 'button'; spin.hidden = true;
  slot.append(orbit, spin);

  const canvas = renderer.domElement, cover = document.getElementById('cover');
  const card = slot.closest('#dossier');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let kind = null, eligible = false, armed = false, paused = media.matches, drag = null, lost = false;
  let model, warm, target, scene, lens, screen, screenLens, screenQuad, still, stillPaint, lastMeshRender = null;
  let producing = 0, idle = 0, settle = 0, retired = false;
  let requestedWarm = false, angle = -.21, drawnAt = 0, dirty = true, imageReady = false;
  let wasPlaying = false, goodFrames = 0, modelWait = null, requestedFailed = null;
  let rendered = 0, composited = 0, stillFrames = 0, preloadCount = 0, triangleCount = 0;
  let previousArea = '', areaDirty = true, currentArea = null;
  const geometryChanged = () => { areaDirty=true; };
  const resize = new ResizeObserver(geometryChanged);
  for (const node of [slot, panel, card, canvas]) resize.observe(node);
  panel.addEventListener('scroll',geometryChanged,{passive:true});
  window.visualViewport?.addEventListener('resize',geometryChanged,{passive:true});
  const vp = new THREE.Vector4(), sc = new THREE.Vector4();

  function status(state) { if (slot.dataset.displayState !== state) slot.dataset.displayState = state; }
  function hide() {
    if (orbit === document.activeElement || spin === document.activeElement) {
      const next = panel.open && !card.hidden
        ? panel.querySelector('button[aria-pressed="true"][data-profile]')
        : panel.querySelector('summary');
      next?.focus({preventScroll:true});
    }
    if (!orbit.hidden) orbit.hidden = spin.hidden = true;
    if (slot.classList.contains('live')) slot.classList.remove('live');
    if (panel.classList.contains('shared-dossier-window')) panel.classList.remove('shared-dossier-window');
    previousArea = ''; areaDirty = true;
    status(requestedFailed === kind && kind ? 'fallback' : 'poster');
  }
  function release(entry) {
    if(!entry)return;
    entry.group.removeFromParent();
    entry.dispose?.();
  }
  function resetModel() {
    producing++;lastMeshRender=null;
    cancelAnimationFrame(settle); settle=0; modelWait=null;
    release(model); model=null;
    triangleCount=0; imageReady=false; drawnAt=0; dirty=true; drag=null;
    hide();
  }
  function cancelIdle() {
    if (idle) window.cancelIdleCallback ? cancelIdleCallback(idle) : clearTimeout(idle);
    idle=0;
  }
  function ensureStudio() {
    if (scene)return;
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x15242e);
    lens = new THREE.OrthographicCamera(-2, 2, 1, -1, .05, 40);
    lens.position.set(3.15, 2.25, 4.95); lens.lookAt(0, 0, 0);
    scene.add(new THREE.HemisphereLight(0xddf0ff, 0x6b7582, 2.45));
    for (const [color,intensity,x,y,z] of [[0xffdfc5,2.85,-3,4,4],[0x78caff,2.25,3,2,-3]]) {
      const lamp = new THREE.DirectionalLight(color,intensity);
      lamp.position.set(x,y,z); scene.add(lamp);
    }
    screen = new THREE.Scene();
    screenLens = new THREE.OrthographicCamera(-1,1,1,-1,0,2); screenLens.position.z = 1;
    screenQuad = new THREE.Mesh(new THREE.PlaneGeometry(2,2), new THREE.MeshBasicMaterial({
      depthTest:false, depthWrite:false, toneMapped:false
    }));
    screen.add(screenQuad);
  }
  function prepare(key, descriptor) {
    if (!descriptor) throw new Error('Missing portrait model');
    const group = new THREE.Group(), shape = new THREE.Group(), bounds = new THREE.Box3();
    group.add(shape);
    let tris=0;
    for (const [part, geom] of Object.entries(descriptor.geometries)) {
      const material = descriptor.materials[part.split(':')[0]];
      // The underlying world geometry and finishes are shared, never disposed here.
      if (!material || !geom?.attributes?.position) continue;
      if (!geom.boundingBox) geom.computeBoundingBox();
      bounds.union(geom.boundingBox);
      tris += (geom.index?.count ?? geom.attributes.position.count) / 3;
      shape.add(new THREE.Mesh(geom, material));
    }
    const maxTriangles = descriptor.maxTriangles ?? 16000;
    if (!Number.isInteger(maxTriangles) || maxTriangles > 60000 || !Number.isInteger(tris) || tris < 1 || tris > maxTriangles || bounds.isEmpty()) throw new Error('Invalid portrait model budget');
    const center=bounds.getCenter(new THREE.Vector3()), half=bounds.getSize(new THREE.Vector3()).multiplyScalar(.5);
    shape.position.copy(center).negate();
    const radius = Math.hypot(half.x, half.z);
    return {key, group, radius, halfY:half.y, tris, dispose:descriptor.dispose};
  }
  function active() {
    return armed && eligible && kind && !retired && !lost && panel.open && !card.hidden &&
      !document.hidden && (!cover || cover.hidden);
  }
  function updateButton() {
    spin.textContent = paused ? '開始旋轉' : '暫停旋轉';
    spin.setAttribute('aria-pressed', String(!paused));
  }
  function ready(entry) {
    if(!active() || entry.key!==kind) { release(entry); return; }
    ensureStudio();
    model = entry;
    scene.add(model.group);
    triangleCount = model.tris;
    dirty = true;
  }
  function begin() {
    if (!active() || model || modelWait || settle || kind===requestedFailed) return;
    cancelIdle();
    const key=kind, stamp=producing;
    status('loading');
    // Give the ordinary portrait one actual paint before building this scene.
    settle=requestAnimationFrame(()=>{
      settle=requestAnimationFrame(()=>{
        settle=0;
        if(stamp!==producing || !active())return;
        if(warm?.key===key) {
          const reused=warm; warm=null; ready(reused); return;
        }
        modelWait=Promise.resolve().then(()=>modelFor(key,{stale:()=>stamp!==producing || !active()})).then(descriptor=>{
          if(stamp!==producing || !active()) { descriptor?.dispose?.(); return; }
          try { ready(prepare(key,descriptor)); }
          catch(error) { descriptor?.dispose?.(); throw error; }
        }).catch(()=>{
          if(stamp===producing) { requestedFailed=key; hide(); }
        }).finally(()=>{ if(stamp===producing)modelWait=null; });
      });
    });
  }
  function idleWarm() {
    if (dense || !eligible || requestedWarm || retired || lost || document.hidden || goodFrames<3) return;
    if (idle || model || modelWait || settle || active()) return;
    const stamp=producing;
    const run = deadline=>{
      idle=0;
      if(stamp!==producing || !eligible || requestedWarm || retired || lost || document.hidden || active())return;
      if(deadline && deadline.timeRemaining()<4)return;
      requestedWarm=true;
      // No context/texture allocation, shader compilation, synchronous GPU read
      // or new bandwidth at startup. The gameplay high mesh already exists.
      Promise.resolve().then(()=>modelFor('marine')).then(descriptor=>{
        if(stamp!==producing || !eligible || retired || lost || document.hidden || active()) {
          descriptor?.dispose?.(); return;
        }
        try { warm=prepare('marine',descriptor); preloadCount++; }
        catch { descriptor?.dispose?.(); }
      }).catch(()=>{ /* The ordinary portrait is the fallback. */ });
    };
    idle=window.requestIdleCallback ? requestIdleCallback(run) : setTimeout(()=>run(null),100);
  }
  function turn(n) { angle = (angle + n) % TAU; dirty = true; }
  function setWindow(area, spinning) {
    // Background layers stay anchored to the panel, not its scrolling content.
    if(previousArea!==area.css) {
      ['top','bottom','left','right','height'].forEach((name,i)=>panel.style.setProperty('--shared-'+name, area.insets[i]+'px'));
      previousArea=area.css;
    }
    if(!panel.classList.contains('shared-dossier-window')) panel.classList.add('shared-dossier-window');
    if(!slot.classList.contains('live')) slot.classList.add('live');
    if(orbit.hidden===spinning)orbit.hidden=spin.hidden=!spinning;
    status(spinning?(paused?'paused':'live'):(active()?'loading':'poster'));
  }
  function bounds() {
    if(!areaDirty)return currentArea;
    areaDirty=false;
    const r=slot.getBoundingClientRect(), p=panel.getBoundingClientRect();
    const inner={left:p.left+panel.clientLeft,top:p.top+panel.clientTop,
      right:p.left+panel.clientLeft+panel.clientWidth,bottom:p.top+panel.clientTop+panel.clientHeight};
    const area=portraitViewport({left:r.left+1,top:r.top+1,right:r.right-1,bottom:r.bottom-1},inner,canvas.getBoundingClientRect());
    if(area) {
      area.insets=[area.top-inner.top,inner.bottom-area.bottom,area.left-inner.left,inner.right-area.right,
        area.bottom-area.top].map(n=>clamp(n,0,4096));
      area.css=area.insets.join(',');
    }
    return currentArea=area;
  }
  function drawTarget(area, now, frameMs) {
    const ray=Math.min(MAX_PX/area.w,192/area.h,1.5,renderer.getPixelRatio());
    const w=Math.max(1,Math.round(area.w*ray)), h=Math.max(1,Math.round(area.h*ray));
    const dimsChanged=!target||target.width!==w||target.height!==h;
    const assetChanged=!imageReady;
    const rotate=!(paused||drag);
    if (!assetChanged && !dimsChanged && !dirty && (!rotate || now-drawnAt<UPDATE_MS || frameMs>70)) return;
    if (!target) {
      target=new THREE.WebGLRenderTarget(w,h);

    } else if(dimsChanged) target.setSize(w,h);
    const aspect=w/h, sin=lens.position.y/lens.position.length();
    const fitted=Math.max(model.radius/aspect,
      model.radius*sin+model.halfY*Math.sqrt(1-sin*sin)) * 1.09;
    lens.left=-fitted*aspect; lens.right=fitted*aspect; lens.top=fitted; lens.bottom=-fitted;
    lens.updateProjectionMatrix();
    if (rotate && drawnAt) angle = (angle + Math.min(100,now-drawnAt)*TAU/TURN_MS)%TAU;
    model.group.rotation.y = angle;
    renderer.setRenderTarget(target);
    renderer.render(scene,lens);
    imageReady=true; dirty=false; drawnAt=now; rendered++;
  }
  function frame(now, frameMs) {
    const isMenu = cover && !cover.hidden;
    const currentKind=card.dataset.unit;
    if(!currentKind || stillPaint?.kind!==currentKind)stillPaint=null;
    // The caller already drew the scene, so nothing renders before its first paint.
    const open = !cover || cover.hidden;
    if(!open)armed=false;
    if (eligible && open!==wasPlaying) { wasPlaying=open;goodFrames=0; }
    if (open && eligible && !active()) {
      goodFrames=frameMs>0 && frameMs<40 ? goodFrames+1 : 0;
      idleWarm();
    }
    if (!active() && (model || modelWait || settle)) resetModel();
    if (active() && !model) begin();
    const visible = panel.open && !card.hidden && !isMenu && !lost && !retired;
    if(!visible) {
      stillPaint=null;
      if(previousArea)hide();
      return;
    }
    if(!model && !still && !poster.dataset.stillUnit) return;
    const area=bounds();
    if(!area) { if(previousArea)hide(); stillPaint=null; drawnAt=0; return; }
    const cached=poster.dataset.stillUnit===currentKind && poster.complete && !!poster.naturalWidth;
    const staticFrame = still?.kind===currentKind ? still.target : null;
    const showModel = !!(active() && model && stillPaint?.kind===currentKind && stillPaint.time<now);
    if(!showModel && (cached || !staticFrame)) {
      if(previousArea)hide();
      if(cached && !stillPaint)stillPaint={kind:currentKind,time:now};
      return;
    }
    const original={target:renderer.getRenderTarget(),scissorTest:renderer.getScissorTest(),
      autoClear:renderer.autoClear,shadowEnabled:renderer.shadowMap.enabled};
    renderer.getViewport(vp);renderer.getScissor(sc);
    const rInfo=renderer.info.render, {calls,triangles,lines,points}=rInfo;
    try {
      renderer.shadowMap.enabled=false;
      if(showModel) drawTarget(area,now,frameMs);
      ensureStudio();
      const texture=(showModel ? target : staticFrame).texture;
      if(screenQuad.material.map!==texture) {
        screenQuad.material.map=texture;
        screenQuad.material.needsUpdate=true;
      }
      renderer.setRenderTarget(null);
      renderer.autoClear=false;
      renderer.setViewport(area.x,area.y,area.w,area.h);
      renderer.setScissor(area.a,area.b,area.c-area.a,area.d-area.b);
      renderer.setScissorTest(true);
      renderer.render(screen,screenLens);
      if(showModel) { composited++; lastMeshRender={kind:currentKind,time:now}; }
      else {
        stillFrames++;
        if(!stillPaint)stillPaint={kind:currentKind,time:now};
      }
      setWindow(area,showModel);
    } catch {
      requestedFailed=kind;
      // No paint occurs until JavaScript returns. Hide the cutout before the
      // frame finishes so a failed render can't expose an empty game rectangle.
      still=null;resetModel();hide();
    } finally {
      renderer.autoClear=original.autoClear;
      renderer.shadowMap.enabled=original.shadowEnabled;
      renderer.setViewport(vp);renderer.setScissor(sc);renderer.setScissorTest(original.scissorTest);
      renderer.setRenderTarget(original.target);
      // Leave Three's monotonic render-frame bookkeeping alone.
      Object.assign(rInfo,{calls,triangles,lines,points});
    }
  }
  function reveal() {
    if(!panel.open || card.hidden)return;
    const p=panel.getBoundingClientRect(), r=slot.getBoundingClientRect();
    if (r.bottom>p.bottom-4 || r.top<p.top+12) {
      panel.scrollTop += r.top-p.top-Math.min(42,p.height*.2);
      geometryChanged();
    }
  }
  function configure(key, high, explicit=false) {
    if(!high && eligible) {
      cancelIdle(); release(warm); warm=null;
      requestedWarm=false; goodFrames=0;
      target?.dispose();target=null;
    }
    eligible=high;
    if (kind!==key || (!eligible && (model || modelWait || settle || armed))) {
      resetModel(); kind=key; armed=false; paused=media.matches; angle=-.21; requestedFailed=null;
      updateButton();
    }
    if(explicit) {
      reveal();
      if(key && eligible) {armed=true;begin();}
    }
  }
  function unmount() {
    cancelIdle(); resetModel(); release(warm); warm=null;
    target?.dispose();target=null;
    requestedWarm=false; goodFrames=0;
  }
  orbit.addEventListener('pointerdown',e=>{
    if (!model || !e.isPrimary || e.button!==0) return;
    drag={id:e.pointerId,x:e.clientX};orbit.setPointerCapture(e.pointerId); drawnAt=0;
  });
  orbit.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    turn((e.clientX-drag.x)*TAU/Math.max(1,orbit.clientWidth));
    drag.x=e.clientX;
  });
  for (const evt of ['pointerup','pointercancel','lostpointercapture']) orbit.addEventListener(evt,e=>{
    if(drag?.id===e.pointerId) { drag=null;drawnAt=0; }
  });
  orbit.addEventListener('keydown',e=>{
    if (e.key!=='ArrowLeft' && e.key!=='ArrowRight')return;
    e.preventDefault();e.stopPropagation();
    turn(e.key==='ArrowLeft'?-Math.PI/12:Math.PI/12);
  });
  spin.addEventListener('click',()=>{paused=!paused; updateButton();drawnAt=0;dirty=true;});
  media.addEventListener('change',()=>{paused=media.matches; updateButton();drawnAt=0;dirty=true;});
  panel.addEventListener('toggle',()=>{if(!panel.open) {armed=false;resetModel();}});
  canvas.addEventListener('webglcontextlost',()=>{lost=true;unmount();});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;requestedFailed=null;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden) {cancelIdle();resetModel();}});
  addEventListener('pagehide',()=>{retired=true;unmount();});
  addEventListener('pageshow',()=>{retired=false;});
  return {configure,frame,stillFailed(key){
    if(kind===key && stillPaint?.kind!==key) {requestedFailed=key;resetModel();}
  },staticTarget(key,value){
    if(value) still={kind:key,target:value};
    else if(still?.kind===key)still=null;
  },info:()=>({ rendered,composited,stillFrames,preloadCount,triangleCount,
    stillPaint,lastMeshRender,size:target?[target.width,target.height]:null,
    angle,paint:previousArea,state:slot.dataset.displayState??'poster'})};
}
