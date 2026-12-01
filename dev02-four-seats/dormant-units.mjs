// Reserve objects, not shop declarations. No imports, side effects, registration,
// selectors or fallback from ordinary units. See research/reserve/README.md.
const freeze = o => {
  if(o && typeof o==='object' && !Object.isFrozen(o)) {
    for(const value of Object.values(o)) freeze(value);
    Object.freeze(o);
  }return o;
};
const px=9.5/320, radians=n=>n*Math.PI/128;
const weapon=(weaponId,attack,damage,baseCooldown,cooldown,basePx,heroPx,hits,delivery,offsetFrames)=>({
  weaponId,attack,damage,baseDamage:damage,damageBonusPerUpgrade:0,damageLevel:0,
  baseCooldown,cooldown,baseRangePx:basePx,heroRangePx:heroPx,techRangePx:0,
  rangePx:basePx+heroPx,range:(basePx+heroPx)*px,hits,delivery,
  // Signed offset between START and issuing the normal attack (not impact latency):
  firstOffsetFrames:offsetFrames,repeatOffsetFrames:offsetFrames,
  projectile:delivery.mode==='home'||delivery.mode==='latched'?delivery.speed/256*px:0,
});
const zGround=weapon(36,'N',50,8,5,15,0,1,{mode:'atTarget',angle:radians(16),sourceBehavior:'melee-hit/effect-at-source'},1);
const gGround=weapon(9,'N',50,22,22,160,0,1,{mode:'atTarget',angle:radians(16),sourceBehavior:'appear-at-target-unit'},0);
const gAir=weapon(10,'E',150,22,22,160,96,2,{mode:'home',angle:radians(32),muzzle:5,speed:8533,accel:267,turn:radians(13),offset:radians(64),lifetime:30,sourceBehavior:'follow-target'},0);
const vGround=weapon(5,'C',180,22,22,160,0,1,{mode:'latched',angle:radians(64),muzzle:20,speed:8533,accel:667,turn:radians(40),offset:0,lifetime:255,sourceBehavior:'fly-to-initial-position'},0);
const def=(name,source,unitId,armor,hp,trigger,cost,count,extents,motion,sightTiles,acquireTiles,ground,air,extra={})=>({
  name,source,unitId,armor,hp,shield:0,plate:0,baseArmor:0,armorLevel:0,shieldArmorLevel:0,
  air:false,bounces:0,targets:air?['ground','air']:['ground'],
  ...ground,...(air?{vsAir:air}:{}),weapons:{ground,air},extents,motion,sightTiles,acquireTiles,
  cost,count,sourcePurchase:{trigger,minerals:cost,count},purchasable:false,
  ...extra
});
export const DORMANT_IDS=Object.freeze(['zergling','goliath','vulture']);
export const DORMANT_UNITS=freeze({
  zergling:def('異形蟲','Devouring One (Zergling)',54,'light',300,27,100,12,[8,4,7,11],
    {stride:[8,9,5,6,7,2,2],turn:radians(27)},5,3,zGround,null,
    {regenHpPerFrame256:4,heroAttackSpeed:true,playerSpeedUpgradeApplied:false}),
  goliath:def('巨人','Alan Schezar (Goliath)',17,'heavy',650,23,300,12,[16,16,15,15],
    {stride:[3,3,3,5,5,4,8,6,4,6],turn:radians(17)},8,8,gGround,gAir,
    {turretId:18,baseAcquireTiles:5,heroAcquireTiles:3,heroAirRangeBonusPx:96}),
  vulture:def('兀鷹','Jim Raynor (Vulture)',19,'medium',800,25,200,12,[16,16,15,15],
    {max:10,accel:200/256,halt:64,turn:radians(80)},8,5,vGround,null,
    {movementBase:{top256:1707,accel256:100,halt256:14569,turn256:40},
      movementTech:'Ion Thrusters',minesAutoDeploy:false}),
});
