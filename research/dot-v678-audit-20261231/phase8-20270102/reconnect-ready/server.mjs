import http from 'node:http';import fs from 'node:fs';import assert from 'node:assert/strict';import {Room,NEXT} from './authority.mjs';
const delay=n=>new Promise(r=>setTimeout(r,n)),J=JSON.stringify;let room,lastExpected=[],testedServer={};const local=(req,res,code,v)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(J(v))};
function safeFile(res,path,mime){res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store'});res.end(fs.readFileSync(new URL(path,import.meta.url)));}
async function body(req){const chunks=[];for await(const b of req){chunks.push(b);if(Buffer.concat(chunks).length>2048)throw Error('request too large')}return JSON.parse(Buffer.concat(chunks));}
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(u.pathname==='/'){return safeFile(res,'./index.html','text/html; charset=utf-8')}if(u.pathname==='/client.mjs'){return safeFile(res,'./client.mjs','text/javascript')}if(u.pathname==='/view.mjs'){return safeFile(res,'./view.mjs','text/javascript')}
if(u.pathname==='/prepare'&&req.method==='POST'){const {mode,seed}=await body(req);assert([901,902,903].includes(seed));room=new Room(mode,seed);lastExpected=[];testedServer={};return local(req,res,200,{prepared:true})}
if(!room)return local(req,res,400,{ok:false});const r=room;
if(u.pathname==='/hello'&&req.method==='POST'){return local(req,res,200,r.begin())}
if(u.pathname==='/sync'&&req.method==='POST'){const h=await body(req);assert(h.g===r.gen&&h.n===r.n);res.writeHead(200,{'Content-Type':'application/x-ndjson','Cache-Control':'no-store'});res.flushHeaders();const send=x=>res.write(J(x)+'\n'),e=(a,t,v)=>r.envelope(a,t,v);const a=r.projection();
 send(e('board',480,a.board));send(e('hud',480,a.hud));await delay(10);
 r.through(519);const b=r.projection();r.through(520);const c=r.projection();lastExpected.push(c);
 send({...e('hud',520,c.hud),g:h.g-1});send({...e('board',520,c.board),n:'another-incarnation'});send(e('fence',520,null));send(e('board',520,c.board));send(e('hud',519,b.hud));send(e('board',520,c.board));await delay(18);
 r.through(530);const d=r.projection();lastExpected.push(d);send(e('hud',520,c.hud));send(e('board',519,b.board));await delay(24);
 send(e('hud',530,d.hud));await delay(12);send(e('board',530,d.board));res.end();return;}
if(u.pathname==='/ready'&&req.method==='POST'){const {g,n,t}=await body(req);let ok=t===530&&r.confirm(g,n,t);return local(req,res,ok?200:409,{ok})}
if(u.pathname==='/intent'&&req.method==='POST'){const q=await body(req),a=r.intent(q.g,q.n,q.id,q.index);if(!a.ok)return local(req,res,409,{ok:false});return local(req,res,200,{...r.envelope('applied',a.t,null),id:a.id,index:a.index,duplicate:a.duplicate})}
if(u.pathname==='/echo'&&req.method==='POST'){const h=await body(req);assert(h.g===r.gen&&h.n===r.n&&r.nApply===1);const d=r.projection();lastExpected.push(d);const x=r.envelope('board',d.t,d.board),y=r.envelope('hud',d.t,d.hud);res.writeHead(200,{'Content-Type':'application/x-ndjson','Cache-Control':'no-store'});res.write(J(x)+'\n');await delay(18);res.end(J(y)+'\n');return;}
if(u.pathname==='/finish'&&req.method==='POST'){const h=await body(req);assert(h.g===r.gen&&h.n===r.n);r.through(620);const z=r.seal();assert(z.peerCommandsAfterDrop===(r.mode==='peer'?3:0));fs.writeFileSync('expected-'+r.mode+'-'+r.seed+'.json',J({views:lastExpected,sim:z}));return local(req,res,200,{ok:true})}
return local(req,res,404,{ok:false})}catch(e){console.error(e);if(!res.headersSent)local(req,res,500,{ok:false});else res.end();}});
server.listen(0,'127.0.0.1',()=>console.log('PORT',server.address().port));
