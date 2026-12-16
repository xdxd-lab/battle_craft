import { SPEED_COMBAT_STATS, SPEED_COMBAT_STATS_FROM, speedArmorParts, speedAttackParts, speedStartingLevel } from './speed-combat-stats.mjs';
import { KINDS, canTarget } from './roster.mjs';

// Only list technology that this unit actually benefits from in this match.
export function dossierTechRows(kind, version, levelOf=speedStartingLevel) {
  const source=SPEED_COMBAT_STATS[kind];
  if(version<SPEED_COMBAT_STATS_FROM || !source)return [];
  const {research,shieldArmor,shieldCapacity}=speedArmorParts(source,levelOf);
  const bonus=air=>canTarget(KINDS[kind],air)
    ? speedAttackParts((air&&source.air)||source.ground,levelOf).research : 0;
  const rows=[], ground=bonus(false), air=bonus(true);
  if(ground || air){
    const same=ground===air&&ground;
    rows.push(['攻擊科技', same?`傷害＋${same}`:[
      ground&&`對地傷害＋${ground}`,air&&`對空傷害＋${air}`,
    ].filter(Boolean).join('／')]);
  }
  if(research){
    const chitin=source.unitId===48&&levelOf(52)>0?2:0;
    rows.push(['護甲科技',[
      chitin&&'幾丁質甲殼＋2',
      research>chitin&&`一般護甲＋${research-chitin}`,
    ].filter(Boolean).join('／')]);
  }
  if(shieldCapacity>0 && shieldArmor>0)rows.push(['盾甲科技',`盾甲＋${shieldArmor}`]);
  return rows;
}
