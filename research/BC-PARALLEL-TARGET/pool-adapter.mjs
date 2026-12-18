import path from 'node:path';
import {pathToFileURL} from 'node:url';
export async function start(k,S,root){
 const {createNodeTargetPool}=await import(pathToFileURL(path.join(root,'dev02-four-seats','target-pool-node.mjs')));
 const pool=await createNodeTargetPool({workers:k==='packed'?0:+k.replace('worker',''),minUnits:0});
 let before={...pool.stats};
 return {
 step:(s,c)=>S.stepWithTargetPool(s,c,pool),close:()=>pool.close(),
 resetStats(){before={...pool.stats};},
 stats(){return Object.fromEntries(Object.entries(pool.stats).filter(([k,v])=>typeof v==='number').map(([k,v])=>[k,v-(before[k]||0)]));},
 };
}
