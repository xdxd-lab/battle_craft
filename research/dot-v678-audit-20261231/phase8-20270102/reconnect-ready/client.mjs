// Isolated reconnect lifecycle, not authentication or a game network protocol.
export class CoherentView {
  constructor(){this.generation=-1;this.phase='offline';this.byTick=new Map;this.current=null;this.discarded=0;this.inputAck=null;}
  begin(generation,nonce){if(!Number.isSafeInteger(generation)||generation<=this.generation||typeof nonce!=='string'||!nonce)throw Error('generation');Object.assign(this,{generation,nonce,phase:'restoring',floor:Infinity,current:null,lastTick:-1,byTick:new Map,inputAck:null,inputReflected:false,intent:null});}
  receive(x){
    if(x.g!==this.generation||x.n!==this.nonce||!Number.isSafeInteger(x.t)||x.t<0){this.discarded++;return false}
    if(x.type==='fence'){
      // Exactly one bootstrap cut per incarnation; later packets are a stream within this generation.
      if(this.floor!==Infinity){this.discarded++;return false}this.floor=x.t;
      for(const t of this.byTick.keys())if(t<this.floor)this.byTick.delete(t);
      return this.tryApply();
    }
    if(x.type==='applied'){
      if(x.id!==this.intent?.id||x.index!==this.intent?.index){this.discarded++;return false}
      this.inputAck={id:x.id,t:x.t,index:x.index};this.checkEcho();return false
    }
    if(x.type!=='board'&&x.type!=='hud'){this.discarded++;return false}
    if(x.t<=this.lastTick||(this.floor!==Infinity&&x.t<this.floor)){this.discarded++;return false}
    let p=this.byTick.get(x.t);if(!p){if(this.byTick.size>=32){this.discarded++;return false}p={};this.byTick.set(x.t,p)}
    if(Object.hasOwn(p,x.type)){this.discarded++;return false}p[x.type]=x.value;return this.tryApply()
  }
  tryApply(){if(this.floor===Infinity)return false;const ticks=[...this.byTick.keys()].filter(t=>t>=this.floor&&t>this.lastTick&&this.byTick.get(t).board&&this.byTick.get(t).hud);if(!ticks.length)return false;
    const t=Math.max(...ticks), pair=this.byTick.get(t);this.current=Object.freeze({t,board:pair.board,hud:pair.hud});this.lastTick=t;this.phase='ready';for(const k of this.byTick.keys())if(k<=t)this.byTick.delete(k);this.checkEcho();return true
  }
  intend(id,index){if(this.phase!=='ready')throw Error('not-ready');this.intent={id,index};this.inputAck=null;this.inputReflected=false;}
  checkEcho(){const a=this.inputAck,v=this.current;this.inputReflected=!!(a&&v&&v.t>=a.t&&v.hud.choice===a.index&&v.hud.appliedId===a.id);}
}
