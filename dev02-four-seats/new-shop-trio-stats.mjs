// SPEED trigger contents and the OpenBW purchase-unit IDs, not the stock equivalents.
// Source distances are source pixels. Native full orders/targeting are not replaced.
export const SHOP_TRIO_VERSION=61;
export const SHOP_TRIO_CALIBRATION_VERSION=65; // 64 is reserved by the base-layout pull request.
export const SHOP_TRIO_KINDS=Object.freeze(['corsair','goliath','zergling']);
const px=9.5/320,rad=n=>n*Math.PI/128;
const weapon=(weaponId,attack,damage,cooldown,rangePx,hits=1)=>Object.freeze({
  weaponId,attack,damage,cooldown,rangePx,range:rangePx*px,hits,projectile:0,
});
const groundGoliath=weapon(9,'N',50,22,160);
const airGoliath=weapon(10,'E',150,22,256,2);
const groundZergling=weapon(36,'N',50,5,15);
const airCorsair=Object.freeze({...weapon(100,'E',65,8,160),airSplashPx:Object.freeze([5,50,100])});
const make=(name,source,unitId,trigger,cost,count,armor,hp,shield,plate,extents,motion,ground,air,extra={})=>Object.freeze({
  name,source,unitId,trigger,cost,count,armor,hp,shield,plate,
  extents:Object.freeze(extents),motion:Object.freeze(motion),bounces:0,
  air:!ground,targets:Object.freeze(ground?(air?['ground','air']:['ground']):['air']),
  ...(ground??air),...(ground&&air?{vsAir:air}:{}),weapons:Object.freeze({ground,air}),...extra,
});
export const SHOP_TRIO_STATS=Object.freeze({
  corsair:make('海盜攻擊機','Corsair',60,77,750,10,'medium',750,1,1,[18,16,17,15],
    {max:1707/256,accel:67/256,halt:17067/256,turn:rad(30)},null,airCorsair,{sightTiles:9,acquireTiles:9}),
  goliath:make('巨人','Alan Schezar (Goliath)',17,23,300,12,'heavy',650,0,0,[16,16,15,15],
    {stride:Object.freeze([3,3,3,5,5,4,8,6,4,6]),turn:rad(17)},groundGoliath,airGoliath,{turretId:18,heroAirRangeBonusPx:96,sightTiles:8,acquireTiles:8}),
  zergling:make('異形蟲','Devouring One (Zergling)',54,27,100,12,'light',300,0,0,[8,4,7,11],
    {stride:Object.freeze([8,9,5,6,7,2,2]),turn:rad(27)},groundZergling,null,{baseCooldown:8,regenHpPerFrame256:4,sightTiles:5,acquireTiles:3}),
});
export const SHOP_TRIO_WINDUP=Object.freeze({corsair:Object.freeze([0,0]),goliath:Object.freeze([0,0]),zergling:Object.freeze([1,1])});
