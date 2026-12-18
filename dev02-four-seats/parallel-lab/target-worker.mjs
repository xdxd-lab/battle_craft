import {scanPacked} from './target-kernel.mjs';
export function answer(m,post){
  if(m.ping){post({id:m.id});return;}
  try{const {id,n,from,to,buf}=m,t=performance.now();const out=scanPacked(new Float64Array(buf),n,from,to).buffer;
    post({id,ms:performance.now()-t,out,buf},[buf,out]);}catch(e){post({id:m.id,error:String(e)});}
}
if(typeof self!=='undefined'&&typeof document==='undefined')self.onmessage=e=>answer(e.data,(m,t)=>self.postMessage(m,t));
