// Visual-only overload guard. No per-unit scan or FPS average; sample the
// previous draw's four existing instance counts and the foreground frame gap.
export function createWarbringerArtBudget(){
 let limited=false,slow=0,fast=0;
 return {
  get limited(){return limited},
  reset(){limited=false;slow=fast=0},
  sample(n,ms,playing){
   if(n<=48){limited=false;slow=fast=0;return false}
   if(!playing||!Number.isFinite(ms)||ms<=0||ms>1000){slow=fast=0;return limited}
   if(!limited){fast=0;slow=n>=60&&ms>=50?slow+1:0;if(slow>=8){limited=true;slow=0}}
   else {slow=0;fast=ms<30?fast+1:0;if(fast>=120){limited=false;fast=0}}
   return limited;
  },
 };
}
