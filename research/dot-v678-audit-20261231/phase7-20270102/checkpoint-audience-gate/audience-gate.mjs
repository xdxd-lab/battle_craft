// Fail-closed capability boundary for trusted-authority recovery research.
// No identity provider, network route, real access tokens, fog algorithm or gameplay changes.
const KINDS=['full','delta','tail'],SEATS=['N','W','S','E'],CAPS=['recover-full','recover-delta','recover-tail','existing-shop-view'];
const hex=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x),int=(x,min=0)=>Number.isSafeInteger(x)&&x>=min;
const label=x=>typeof x==='string'&&/^[\w.-]{1,96}$/.test(x);
const denied=Object.freeze({ok:false,code:'not-authorized'});
function dataFields(x,keys){
 if(!x||typeof x!=='object'||Object.getPrototypeOf(x)!==Object.prototype)return false;
 const k=Reflect.ownKeys(x);
 return k.length===keys.length&&keys.every(a=>{const d=Object.getOwnPropertyDescriptor(x,a);return !!d&&d.enumerable&&Object.hasOwn(d,'value')});
}
const point=x=>dataFields(x,['tick','seal'])&&int(x.tick)&&hex(x.seal);
function trustedRecord(x){
 if(!dataFields(x,['audience','seat','match','generation','identity','capabilities','target','provenBase']))throw Error('malformed trusted context');
 if(!['authority','player','spectator','unknown'].includes(x.audience)||!label(x.match)||!int(x.generation,1)||!hex(x.identity)||!point(x.target))throw Error('invalid trusted context');
 if(x.audience==='player'?!SEATS.includes(x.seat):x.seat!==null)throw Error('audience-seat mismatch');
 if(!Array.isArray(x.capabilities)||new Set(x.capabilities).size!==x.capabilities.length||x.capabilities.some(c=>!CAPS.includes(c)))throw Error('invalid capability');
 if(x.provenBase!==null){const b=x.provenBase;
   if(x.audience!=='authority'||!dataFields(b,['tick','seal','generation','identity'])||!int(b.tick)||b.tick>x.target.tick||!hex(b.seal)||b.generation!==x.generation||b.identity!==x.identity)throw Error('unbound base proof');
 }
 const copy={audience:x.audience,seat:x.seat,match:x.match,generation:x.generation,identity:x.identity,capabilities:Object.freeze([...x.capabilities]),target:Object.freeze({...x.target}),provenBase:x.provenBase===null?null:Object.freeze({...x.provenBase})};
 return Object.freeze(copy);
}
export function createBoundary({recoveryProvider,existingShopProvider}){
 const registry=new Map,contexts=new WeakMap;
 // These methods belong ONLY to the already-authorized execution adapter.
 // Never expose them on a network handler or bind an unverified wire object.
 const execution=Object.freeze({
   replaceVerified(connection,record){
     if(!label(connection))throw Error('connection key');const r=trustedRecord(record),prev=registry.get(connection);
     if(prev&&r.generation<=prev.generation)throw Error('stale trusted registration');
     registry.set(connection,r);
   },
   bind(connection){
     const r=registry.get(connection);if(!r)throw Error('unverified connection');
     const h=Object.freeze(Object.create(null));contexts.set(h,{connection,record:r});return h;
   },
   revoke(connection){return registry.delete(connection)}
 });
 const current=handle=>{
   if(!handle||typeof handle!=='object')return null;
   const x=contexts.get(handle);return x&&registry.get(x.connection)===x.record?x.record:null;
 };
 const route=Object.freeze({
   recover(handle,request){
     // Uniform early denial for every non-authority, before interpreting attacker-controlled
     // recovery claims, loading bytes, looking up base/target, or invoking the provider.
     const c=current(handle);if(!c||c.audience!=='authority')return denied;
     if(!dataFields(request,['kind','generation','match','targetTick','targetSeal','baseSeal']))return denied;
     const k=request.kind;if(!KINDS.includes(k)||!c.capabilities.includes('recover-'+k)||request.generation!==c.generation||request.match!==c.match||request.targetTick!==c.target.tick||request.targetSeal!==c.target.seal)return denied;
     if(k==='full'){if(request.baseSeal!==null)return denied}
     else if(!c.provenBase||c.provenBase.generation!==c.generation||c.provenBase.identity!==c.identity||request.baseSeal!==c.provenBase.seal)return denied;
     // Provider receives trusted, frozen metadata only. Never role/seat/context claims from wire.
     return {ok:true,payload:recoveryProvider({kind:k,authorized:c})};
   },
   existingShop(handle,request){
     const c=current(handle);if(!c||c.audience!=='player'||!c.capabilities.includes('existing-shop-view'))return denied;
     if(!dataFields(request,['generation','match'])||request.generation!==c.generation||request.match!==c.match)return denied;
     return {ok:true,events:existingShopProvider({seat:c.seat,match:c.match,generation:c.generation})};
   }
 });
 return Object.freeze({execution,route});
}
