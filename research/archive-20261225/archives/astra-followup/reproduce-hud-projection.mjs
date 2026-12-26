// Reproduce the nine landscape HUD projection controls using a clean local
// checkout at the pinned BattleCraft commit (no network or external packages).
// Usage: node reproduce-hud-projection.mjs /path/to/pinned/battle_craft
// This is a geometry fixture, NOT a browser screenshot, device test, or FPS test.
// The real resize() body is extracted verbatim from the supplied local source,
// actual arena fit and layout projection are imported, and Three's setViewOffset
// mapping is represented by its equivalent CSS pixel transform. Fake DOM supplies
// explicit illustrative HUD rectangles (zero extra safe-area inset).
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const pin='a409d44f623527cd03daec7b0489be03a986a64f';
if (!process.argv[2]) throw new Error('provide the root directory of a clean Git checkout at '+pin);
const base=resolve(process.argv[2]);
const git=(...args)=>execFileSync('git',['-C',base,...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),pin);
assert.equal(git('status','--porcelain','--untracked-files=no'),'','tracked checkout must be clean');
const blobs={
 'dev02-four-seats/main.js':'9d0da7a04cb9909e7fa01de7eb63bde60b91a7ea',
 'dev02-four-seats/arena.mjs':'d71827f7980a9ead761a3c8b129748c645e2469a',
 'dev02-four-seats/sim.mjs':'89709861a9c297fc381c074bf8e55ac80687d9c6',
 'dev05-layout/layout.mjs':'d937ea52e87e3e3ed3a6740a2bc9bbeddfc2fd21',
 'dev05-layout/world.js':'63133080b9fa3467759ac0009708d65c857e9d03',
 'dev02-four-seats/battle_craft-v6-76.html':'223f7ceb8c8ed19398a006e892d1be13ccb5d85a',
 'dev02-four-seats/portrait-overview.js':'eb90b4f5780ad245a51ce7d9da264ceb35d475de',
};
for(const [name,expected] of Object.entries(blobs)){
 const b=readFileSync(join(base,name));
 assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),expected,name);
}
const source=readFileSync(join(base,'dev02-four-seats/main.js'),'utf8');
const page=readFileSync(join(base,'dev02-four-seats/battle_craft-v6-76.html'),'utf8');
const version=Number(page.match(/data-match="(\d+)"/)[1]); assert.equal(version,77);
const start=source.indexOf('function resize() {\n');
const end=source.indexOf('\n}\n',start)+2; assert(start>=0&&end>start);
const executable=source.slice(start,end);
const L=await import(pathToFileURL(join(base,'dev05-layout/layout.mjs')));
const {fitArenaCamera,fitNearCamera}=await import(pathToFileURL(join(base,'dev02-four-seats/arena.mjs')));
const {dimFor}=await import(pathToFileURL(join(base,'dev02-four-seats/sim.mjs')));
const P=await import(pathToFileURL(join(base,'dev02-four-seats/portrait-overview.js')));
const dim=dimFor(version);
// No renderer construction, UI events or simulation. We only use live source
// functions on fake rectangles and the source's mathematical camera model.
const runResize=new Function('cfg','P','L','MATCH_VERSION',`
 let portraitAtlas=0,compactPadLabels=false,safe,viewOffset;
 const canvas={clientWidth:cfg.w,clientHeight:cfg.h},
   PERSONAL_NEAR_55=true,SCENE_SPECIAL_DECK=false;
`+`
 // These controls are landscape team A; personal-near 55° is not active.
 const overview=cfg.overview,hasPersonalNearPitch=()=>false;
 const orbitBackdrop=null,document={documentElement:{toggleAttribute(){}}},
   syncPortraitOverview=(enabled,w,h)=>enabled?P.portraitOverviewScale(w,h,{coarse:false,screenW:w,screenH:h,scale:1}):0,
   setPortraitOverviewFog=()=>{},scene={fog:null},specialPowerUi=null,
   placeMsg=()=>cfg.shopH,setPortraitOverviewActionInset=()=>{},buildPads=()=>{},
   PORTRAIT_OVERVIEW_VERSION=P.PORTRAIT_OVERVIEW_VERSION,
   $=name=>name==='bar'?{getBoundingClientRect:()=>({right:12+cfg.barWidth})}:
     name==='panel'?{open:cfg.open,getBoundingClientRect:()=>({left:cfg.w-12-cfg.panelWidth})}:
     (()=>{throw Error('unexpected HUD element '+name)})(),
   renderer={},ensureDrawingBuffer=()=>{},overviewPixelRatio=()=>1,pixelRatio=()=>1,
   camera={setViewOffset(...a){viewOffset=a;}};
 ${executable}
 resize();
 return {safe,viewOffset,portraitAtlas,cameraAspect:camera.aspect};
`);
const fixture=(name,w,h,open,barWidth,panelWidth,expectedX,extras={})=>({name,w,h,open,barWidth,panelWidth,shopH:110,overview:true,expectedX,...extras});
const cases=[
 fixture('height-below',844,403,false,150,222,422,{expectedY:126.1}),
 fixture('height-above',844,404,false,150,222,507,{expectedY:126.6}),
 fixture('panel-closed',1366,768,false,190,280,788,{expectedDistance:114}),
 fixture('panel-open',1366,768,true,190,280,638,{expectedDistance:120.9}),
 fixture('width-below',1099,700,true,190,222,654.5),
 fixture('width-above',1100,700,true,190,280,505),
 fixture('seat-west',1366,768,true,190,280,627.5,{overview:false,seat:'W'}),
 fixture('seat-north',1366,768,true,190,280,643.7,{overview:false,seat:'N'}),
 fixture('seat-none',1366,768,true,190,280,638,{overview:false,seat:null}),
];
const angles=L.viewAngles(L.parseView('team:A'));
function near(actual,expected,label){assert(Math.abs(actual-expected)<=.051,label+' expected '+expected+' got '+actual);}
console.log(JSON.stringify({pin,version,node:process.version,sourceBlobs:blobs,mode:'synthetic HUD rectangles and actual source geometry; no browser or physical device',shopH:110,barLeft:12,panelRight:12}));
for(const c of cases){
 const {safe,viewOffset,portraitAtlas,cameraAspect}=runResize(c,P,L,version);
 assert.equal(portraitAtlas,0);
 // Equivalent to Three.setViewOffset(safe.w,safe.h,-safe.l,-safe.t-drop,w,h).
 // The safe.t returned by resize includes drop.
 assert.equal(cameraAspect,safe.w/safe.h);
 assert.equal(viewOffset[2],-safe.l); assert.equal(viewOffset[3],-safe.t);
 const cam=c.overview?fitArenaCamera(angles,cameraAspect,dim):fitNearCamera(angles,cameraAspect,c.seat,{includeCore:true,dim});
 const [xn,yn]=L.project(cam,cameraAspect,[0,0,0]);
 const x=safe.l+(xn+1)*safe.w/2,y=safe.t+(1-yn)*safe.h/2;
 near(x,c.expectedX,c.name+' x'); if(c.expectedY!=null)near(y,c.expectedY,c.name+' y');if(c.expectedDistance!=null)near(cam.distance,c.expectedDistance,c.name+' distance');
 const r=value=>Number(value.toFixed(3));
 console.log(JSON.stringify({fixture:c.name,mode:c.overview?'team-full-A':'team-near-A',seat:c.seat??null,css:[c.w,c.h],dossier:c.open?'open':'closed',assumedBarWidth:c.barWidth,assumedPanelWidth:c.panelWidth,safe,roadCenterCss:[r(x),r(y)],fitDistance:r(cam.distance),expectedX:c.expectedX}));
}
const compressed=P.portraitOverviewScale(980,2000,{coarse:true,screenW:412,screenH:892,scale:.42});
const desktop=P.portraitOverviewScale(980,2000,{coarse:false,screenW:980,screenH:2000,scale:1});
assert(Math.abs(compressed-2.379)<.001); assert.equal(desktop,0);
console.log(JSON.stringify({fixture:'compressed-portrait-control',compressed,desktop,mode:'separate scale classifier; no camera or layout changes'}));
