import * as T from 'three';
import * as ba from '/baseline/dev02-four-seats/commercial-art.js';
import * as ca from '/candidate/dev02-four-seats/commercial-art.js';
import * as bg from '/baseline/dev02-four-seats/ground-motion-art.js';
import * as cg from '/candidate/dev02-four-seats/ground-motion-art.js';
const glc=new T.WebGLRenderer({antialias:false,alpha:false,preserveDrawingBuffer:true});
glc.setPixelRatio(1);glc.setSize(384,256);document.body.append(glc.domElement);
const gl=glc.getContext(),one=new Uint8Array(4),q=(p)=>gl.getParameter(p), ext=gl.getExtension('WEBGL_debug_renderer_info');
const sync=()=>gl.readPixels(192,128,1,1,gl.RGBA,gl.UNSIGNED_BYTE,one);
const token=(s)=>{let h=2166136261;for(const x of s)h=Math.imul(h^x,16777619)>>>0;return h.toString(16)};
window.hw={vendor:ext?q(ext.UNMASKED_VENDOR_WEBGL):'unknown',renderer:ext?q(ext.UNMASKED_RENDERER_WEBGL):'unknown',sizes:[384,256],ua:navigator.userAgent};
const colors=[['#66aaff','#d7edf8'],['#bb292a','#eee888'],['#2f9969','#edbae2'],['#aa70bf','#e5b879']];
function scene(n,qual,art,gait){
 const group=new T.Scene(),matrices=new T.Matrix4(),pose=[0,0],camera=new T.OrthographicCamera(-1,1,1,-1,.1,500);
 const geo=art.commercialGeometry('warbringer',qual), on=gait.usesGroundGait('warbringer');if(on)gait.bakeWarbringerWave?.(geo);
 group.background=new T.Color(0x101822);group.add(new T.AmbientLight(0xbfd7ef,1.8));const sun=new T.DirectionalLight(0xffe8c3,3.1);sun.position.set(12,28,8);group.add(sun);
 const cols=Math.ceil(Math.sqrt(n*1.5)),rows=Math.ceil(n/cols),l=Math.max((cols*3.1+3)/3, (rows*3.3+3)/2);
 camera.left=-l*1.5;camera.right=l*1.5;camera.top=l;camera.bottom=-l;camera.updateProjectionMatrix();camera.position.set(0,40,28);camera.lookAt(0,0,0);
 const bat=[];const p=new T.Object3D();const seats=n===12?1:4;
 for(let seat=0;seat<seats;seat++){const first=Math.floor(n*seat/seats),count=Math.floor(n*(seat+1)/seats)-first,m=art.commercialMaterials('warbringer',...colors[seat],qual),attr=on?gait.groundGaitBuffer(count):null, meshes=[];
  for(const [part,g] of Object.entries(geo)){const base=m[part];const obj=new T.InstancedMesh(g,attr?gait.withGroundGait(base,'warbringer'):base,count);obj.instanceMatrix.setUsage(T.DynamicDrawUsage);obj.frustumCulled=false;if(attr)obj.instanceColor=attr;group.add(obj);meshes.push(obj)}
  bat.push({first,count,attr,meshes,records:Array(count)});
 }
 // Accumulate the same physical travel as in-game, then upload phase/weight once per seat.
 function draw(t,moving){for(const b of bat){
  for(let j=0;j<b.count;j++){const i=j+b.first;const step=moving?.042:0;
   if(on){const rec=b.records[j]=gait.advanceGroundGait('warbringer',b.records[j],step);gait.groundGaitPose('warbringer',i+1000,rec,.5,pose);b.attr.setXYZ(j,pose[0],pose[1],0)}
   p.position.set((i%cols-(cols-1)/2)*3.1,.04,(Math.floor(i/cols)-(rows-1)/2)*3.3+(moving?Math.sin(t*.035)*.07:0));p.rotation.set(0,(i%5-2)*.12,0);p.updateMatrix();
   for(const o of b.meshes)o.setMatrixAt(j,p.matrix);
  }
  if(on){b.attr.clearUpdateRanges();b.attr.addUpdateRange(0,b.count*3);b.attr.needsUpdate=true}
  for(const o of b.meshes){o.instanceMatrix.clearUpdateRanges();o.instanceMatrix.addUpdateRange(0,b.count*16);o.instanceMatrix.needsUpdate=true}
 }glc.render(group,camera)}
 return {on,draw,reset(){for(const b of bat)b.records.fill(undefined)},delete(){for(const g of Object.values(geo))g.dispose();for(const b of bat)for(const obj of b.meshes)obj.dispose()}}
}
window.run=async(n,quality,doBoth=true,repeats=2)=>{const variants=doBoth?[scene(n,quality,ba,bg),scene(n,quality,ca,cg)]:[scene(n,quality,ba,bg)];const out={n,quality,lens:[],pixels:{},samples:[]};const pixels=()=>{let a=new Uint8Array(384*256*4);gl.readPixels(0,0,384,256,gl.RGBA,gl.UNSIGNED_BYTE,a);return a};
 for(const moving of [false,true]){
  const bases=[];for(const v of variants){v.reset();for(let k=0;k<8;k++)v.draw(k,moving);sync();bases.push(pixels());out.lens.push({moving,on:v.on,calls:glc.info.render.calls,tri:glc.info.render.triangles})} 
  const diff=bases[1]?bases[0].reduce((acc,d,i)=>acc+((i%4===0)&&(d!==bases[1][i]||bases[0][i+1]!==bases[1][i+1]||bases[0][i+2]!==bases[1][i+2])),0):null;
  out.pixels[moving?'moving':'idle']={checksum:bases.map(token),changedPixels:diff};
  for(let r=0;r<repeats;r++){const order=doBoth?(r%2?[1,0,0,1]:[0,1,1,0]):[0,0];for(const [b,i] of order.entries()){const v=variants[i];v.reset();v.draw(41,moving);sync();const a=[];for(let k=0;k<6;k++){let t=performance.now();v.draw(42+k,moving);sync();a.push(performance.now()-t)}out.samples.push({moving,round:r,block:b,v:i,ms:a})}}
 }for(const v of variants)v.delete();return out};
window.ready=true;
