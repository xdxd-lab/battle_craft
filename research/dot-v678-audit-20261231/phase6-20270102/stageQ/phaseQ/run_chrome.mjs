import fs from 'node:fs';import path from 'node:path';import http from 'node:http';import {pathToFileURL} from 'node:url';import z from 'node:zlib';import v8 from 'node:v8';
const part='phaseQ/receipts/',files={'325':'holdout-seed20270101','929':'v678_legal900','1201':'v678_mixedLegal1200','1500':'F79_seed193_natural_26146_live1500','1169':'v678_natural97late25000'},allowed=new Set(JSON.parse(fs.readFileSync(process.env.BC_SOURCE_MANIFEST||(fs.existsSync('inputs.json')?'inputs.json':'phase4/exports/v679-stageA-complete/inputs.json'))).simGraph.map(x=>x.path)),roots={A:'current',Q:'phase4/scratchbox'};
process.env.CHROME=path.resolve('browsers/chrome-headless-shell-linux64/chrome-headless-shell');const {launch}=await import(pathToFileURL(path.resolve('current/tools/browser.mjs')));
const server=http.createServer((req,res)=>{const u=req.url.split('?')[0];let body,t='application/javascript';try{
if(u==='/'){body='<!DOCTYPE html><title>F79 local candidate equivalence</title>';t='text/html';}
else if(u==='/qa.mjs')body=fs.readFileSync('phaseQ/browser_compare.mjs');
else if(u.startsWith('/oracle/')&&files[u.slice(8)]){body=fs.readFileSync(part+'oracle-'+u.slice(8)+'.json');t='application/json';}
else if(u.startsWith('/fixture/')&&files[u.slice(9)]){body=JSON.stringify(v8.deserialize(z.gunzipSync(fs.readFileSync('fixtures/'+files[u.slice(9)]+'.v8.gz'))));t='application/json';}
else {const [,k,...rest]=u.split('/'),sub=rest.join('/');if(!roots[k]||!allowed.has(sub))throw Error('no route');body=fs.readFileSync(path.join(roots[k],sub));}
res.setHeader('Content-Type',t);res.setHeader('Cache-Control','no-store');res.end(body);
}catch{res.statusCode=404;res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let br;
try{br=await launch({args:['--no-sandbox','--disable-background-networking','--disable-sync','--disable-component-update']});const page=await br.open('http://127.0.0.1:'+server.address().port+'/');
 for(const label of ['325','929','1201','1500','1169']){const result=await page.eval('(async()=>{return (await import("/qa.mjs")).test('+JSON.stringify(label)+')})()');fs.writeFileSync(part+'chrome-'+label+'.json',JSON.stringify(result)+'\n');console.log(label,result.completed,result.events,result.firstNode?.tick??null,result.stock,result.Q,result.node);}
 const report={errors:page.errors,source:'loopback allowlist of exact 38 sim modules × two module subgraphs; no UI or device FPS',browser:await page.send('Browser.getVersion').catch(async()=>({userAgent:await page.eval('navigator.userAgent')}))};fs.writeFileSync(part+'chrome-environment.json',JSON.stringify(report)+'\n');
}finally{if(br)await br.close();await new Promise(r=>server.close(r));}
