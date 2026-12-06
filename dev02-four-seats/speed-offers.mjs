// 2009 Gamez SPEED purchase triggers. Source trigger and generated unit IDs are
// evidence only: the web roster keeps its existing combat stats.
import { SHOP_TRIO_STATS } from './new-shop-trio-stats.mjs';

export const SPEED_OFFERS=Object.freeze({
  marine:        Object.freeze({cost:150,count:12,trigger:9,unitId:20}),
  dragoon:       Object.freeze({cost:200,count:12,trigger:31,unitId:78}),
  mutalisk:      Object.freeze({cost:300,count:12,trigger:30,unitId:55}),
  hydralisk:     Object.freeze({cost:175,count:12,trigger:28,unitId:53}),
  archon:        Object.freeze({cost:250,count:12,trigger:32,unitId:76}),
  wraith:        Object.freeze({cost:300,count:12,trigger:26,unitId:21}),
  battlecruiser: Object.freeze({cost:500,count:10,trigger:55,unitId:28}),
  scout:         Object.freeze({cost:300,count:12,trigger:34,unitId:88}),
  scourge:       Object.freeze({cost:750,count:35,trigger:86,unitId:47}),
  guardian:      Object.freeze({cost:1000,count:10,trigger:89,unitId:44}),
  valkyrie:      Object.freeze({cost:650,count:10,trigger:78,unitId:58}),
  zealot:     Object.freeze({cost:100,count:12,trigger:33,unitId:77}),
  firebat:    Object.freeze({cost:150,count:12,trigger:22,unitId:10}),
  ultralisk:  Object.freeze({cost:200,count:12,trigger:29,unitId:48}),
  warbringer:    Object.freeze({cost:300,count:12,trigger:35,unitId:81}),
});

// Kept separate so legacy consumers that enumerate SPEED_OFFERS retain 15 offers.
export const SPEED_TRIO_OFFERS=Object.freeze(Object.fromEntries(Object.entries(SHOP_TRIO_STATS).map(
  ([kind,{cost,count,trigger,unitId}])=>[kind,Object.freeze({cost,count,trigger,unitId})])));
