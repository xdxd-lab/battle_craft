import * as THREE from 'three';
import {SEATS} from '../dev05-layout/layout.mjs';
import {KINDS} from './roster.mjs';
import {artModels,baselineArt,commercialGeometry,commercialMaterials} from './commercial-art.js';
import {TRIO_KINDS} from './v643-unit-art.js';
import {CLASSIC_SPRITE_BOUNDS,fieldUnitShape} from './field-unit-size.mjs';
import {refreshedMaterials} from './unit-art-refresh.js';
const $=s=>document.querySelector(s), stage=$('#tiles'), mode=$('#mode'), quality=$('#quality'), seat=$('#seat'), angle=$('#angle'), scale=$('#scale'), grayscale=$('#gray');
const displayName={battlecruiser:'末日巨獸戰巡艦',guardian:'守護者飛螳',valkyrie:'女武神飛彈艇',warbringer:'英雄掠奪者'};
const renderer=new THREE.WebGLRenderer({alpha:false,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
renderer.setSize(270,170,false);renderer.setClearColor(0x1b2935);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(26,270/170,.05,100);
scene.background=new THREE.Color(0x1b2935);
const sky=new THREE.HemisphereLight(0xe0edff,0x846857,2.45);scene.add(sky);
for(const [color,intensity,x,y,z] of [[0xffe7c6,3.1,4,7,4],[0xb3ddff,2.2,-3,4,-5]]){
 const l=new THREE.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l);
}
const boardCenter=new THREE.Vector3(0,1,0);
const group=new THREE.Group();scene.add(group);
const neutralCache = new Map();
function baselineMaterials(kind,primary,secondary){
 const material=refreshedMaterials(kind,primary);
 if(material)return material;
 if(!neutralCache.has(primary))neutralCache.set(primary,{
  hull:new THREE.MeshStandardMaterial({color:primary,roughness:.53,metalness:.35}),
  dark:new THREE.MeshStandardMaterial({color:0x242a35,roughness:.56,metalness:.38}),
  lamp:new THREE.MeshBasicMaterial({color:secondary,toneMapped:false}),
 });
 return neutralCache.get(primary);
}
function cell(kind,polished,framing,id,calibrated=false){
 const q=quality.value;
 const model=(polished?commercialGeometry:baselineArt)(kind,q);
 const mats=(polished||TRIO_KINDS.has(kind)?commercialMaterials(kind,id.primary,id.secondary,q):baselineMaterials(kind,id.primary,id.secondary));
 const mergedBox=new THREE.Box3().makeEmpty();
 for(const [part,g] of Object.entries(model)){
  g.computeBoundingBox();mergedBox.union(g.boundingBox);
  const m=mats[part.split(':')[0]];if(!m)throw new Error(kind+' missing material '+part);
  group.add(new THREE.Mesh(g,m));
 }
 const center=framing.center, size=framing.size;
 const shape=angle.value==='overhead'?[.44,1,.48]:angle.value==='front'?[.04,.25,1]:[.69,.62,1];
 const dir=new THREE.Vector3(...shape).normalize();
 if(calibrated)group.scale.fromArray(fieldUnitShape(kind,true,true));
 const shared=mode.value==='sizes';
 const d=scale.value==='far'?17.5:shared?10.5:Math.max(size.x,size.y,size.z)*2.68;
 const focus=shared?boardCenter:center;
 camera.position.copy(focus).addScaledVector(dir,d); camera.lookAt(focus);
 renderer.render(scene,camera);
 const target=document.createElement('canvas');target.width=270;target.height=170;
 target.className='unit';target.getContext('2d').drawImage(renderer.domElement,0,0);
 target.setAttribute('aria-label', (displayName[kind]??KINDS[kind].name)+(polished?' 改版':' 原外型'));
 group.clear();group.scale.setScalar(1);Object.values(model).forEach(g=>g.dispose());
 return target;
}
function render(){
 stage.dataset.mode=mode.value;
 seat.disabled=mode.value==='seats';
 stage.dataset.gray=grayscale.checked?'true':'false';
 stage.dataset.distance=scale.value;
 stage.replaceChildren(...artModels.map(kind=>{
  const card=document.createElement('article'),h=document.createElement('h2');
  h.textContent=displayName[kind]??KINDS[kind].name;
  card.append(h);
  const bounds=new THREE.Box3().makeEmpty();
  for(const factory of [baselineArt,commercialGeometry]){
   for(const g of Object.values(factory(kind,quality.value))){
    g.computeBoundingBox();bounds.union(g.boundingBox);g.dispose();
   }
  }
  const framing={center:bounds.getCenter(new THREE.Vector3()),size:bounds.getSize(new THREE.Vector3())};
  const selected=SEATS.find(x=>x.id===seat.value);
  const trio=TRIO_KINDS.has(kind);
  const entries=mode.value==='seats' ? SEATS.map(id=>[true,id,id.name+'・'+id.primaryName]) :
    mode.value==='sizes' ? [[true,selected,'原比例'],[true,selected,'試玩比例',true]] :
    trio ? [[true,selected,'全新模型']] : [[false,selected,'原外型'],[true,selected,'新版']];
  if(mode.value==='sizes'){
    const note=document.createElement('p');
    note.className='ruler';
    const [x,,z]=fieldUnitShape(kind,true,true);
    const east=CLASSIC_SPRITE_BOUNDS[kind]?.[2];
    note.textContent=(east?'經典版朝右 '+east.join(' × ')+' px；':'新加入兵種，外觀係數暫用目測；')+'外觀 ×'+x.toFixed(2)+(x===z?'':'，前後 ×'+z.toFixed(2));
    card.append(note);
  }
  for(const [polished,id,caption,calibrated] of entries){
    const f=document.createElement('figure'),cap=document.createElement('figcaption');
    cap.textContent=caption;f.append(cell(kind,polished,framing,id,calibrated),cap);card.append(f);
  }
  return card;
 }));
 document.documentElement.dataset.ready='true';
}
for(const s of [mode,quality,seat,angle,scale])s.addEventListener('change',render);
grayscale.addEventListener('change',()=>{stage.dataset.gray=grayscale.checked?'true':'false';});
render();
