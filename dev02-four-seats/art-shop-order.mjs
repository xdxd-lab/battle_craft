// Presentation only. The recorded shop command still refers to the original
// physical beacon, even when its button moves to another toolbar slot.
const MELEE = ['zealot','firebat','ultralisk'];
export function artShopSlots(pads,hotkeys,columns) {
  const orig=pads.map((pad,index)=>({kind:pad.kind,index}));
  const order=orig.filter(p=>!MELEE.includes(p.kind));
  const hydra=order.findIndex(p=>p.kind==='hydralisk');
  const muta=order.findIndex(p=>p.kind==='mutalisk');
  [order[hydra],order[muta]]=[order[muta],order[hydra]];
  order.splice(columns,0,...MELEE.map(kind=>orig.find(p=>p.kind===kind)));
  return order.map((p,slot)=>({...p,key:hotkeys[slot]}));
}
