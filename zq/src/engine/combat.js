// 战斗结算：相克、伤害、命中/闪避、暴击、连击、回击、策略
import { COUNTER, MUL, COMBAT } from '../config.js?v=35';
import { attackPower, defendPower, stratPower, moraleRatio } from './unit.js?v=35';
import { hitDelta } from './status.js?v=35';
import { tileCanHit } from './grid.js?v=35';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** 武器相克：长刃克短刃、短刃克轻射、轻射克长刃 */
export function effectiveness(attacker, defender) {
  if (COUNTER[attacker.weapon] === defender.weapon) return MUL.counter;
  if (COUNTER[defender.weapon] === attacker.weapon) return MUL.weak;
  return 1;
}

/** 地形防御加成（0~1 之间的小数） */
export function terrainBonus(map, unit) {
  const t = map.terrainAt(unit.x, unit.y);
  return t && t.def ? t.def / 100 : 0;
}

/** 物理基础伤害（不含暴击、不含随机） */
export function calcDamage(map, attacker, defender) {
  const eff = effectiveness(attacker, defender);
  const atk = attackPower(attacker);
  const def = defendPower(defender) * (1 + terrainBonus(map, defender));
  const raw = (atk - def * MUL.defScale) * eff;
  return Math.max(1, Math.round(raw));
}

/** 策略（法术）伤害：防御只按 stratDefScale 抵扣 */
export function stratDamage(map, caster, target, mul = 1) {
  const def = defendPower(target) * (1 + terrainBonus(map, target));
  const raw = stratPower(caster) - def * MUL.stratDefScale;
  return Math.max(1, Math.round(raw * mul));
}

/** 命中率：敏捷闪避 + 信心加成 − 致盲 */
export function hitChance(attacker, defender) {
  const r = moraleRatio(defender);
  return clamp(
    COMBAT.baseHit - defender.dodge - COMBAT.moraleDodge * r + hitDelta(attacker),
    COMBAT.minHit,
    COMBAT.maxHit
  );
}

/** 暴击率：幸运 + 信心 */
export function critChance(attacker) {
  return clamp(attacker.crit + COMBAT.moraleCrit * moraleRatio(attacker), 0, 0.6);
}

/** 回击率：敏捷 + 信心 */
export function riposteChance(defender) {
  return clamp(defender.riposte + COMBAT.moraleRiposte * moraleRatio(defender), 0, 0.5);
}

/** 连击率：双方敏捷差 */
export function comboChance(attacker, defender) {
  const gap = attacker.stat.min - defender.stat.min;
  if (gap < COMBAT.comboNeeded) return 0;
  return clamp(gap * COMBAT.comboPerPoint, 0, COMBAT.comboMax);
}

/**
 * 策略命中率：智力差 + 目标幸运（策攻闪避）+ 天气修正
 * weatherBonus 由 state 传入（雨天 -0.05、雾天 -0.10…）
 */
export function stratChance(caster, target, weatherBonus = 0) {
  const diff = caster.stat.zhi - target.stat.zhi;
  return clamp(
    COMBAT.stratBase + diff * COMBAT.stratPerZhi - target.stratDodge + weatherBonus,
    COMBAT.stratMin,
    COMBAT.stratMax
  );
}

/**
 * 战斗预测：给 UI 用的数据，不修改状态
 */
export function forecast(map, attacker, defender) {
  const base = calcDamage(map, attacker, defender);
  const eff = effectiveness(attacker, defender);
  const hit = hitChance(attacker, defender);
  const crit = critChance(attacker);
  const combo = comboChance(attacker, defender);
  const canRiposte = tileCanHit(defender, defender, attacker);
  const rip = canRiposte ? riposteChance(defender) : 0;
  const ripDmg = canRiposte
    ? Math.max(1, Math.round(calcDamage(map, defender, attacker) * MUL.riposte))
    : 0;

  // 期望伤害：命中 × (基础 + 暴击增量 + 连击增量)
  const expected = hit * (base * (1 + crit * (MUL.crit - 1)) + combo * base * MUL.combo);

  return {
    damage: base,
    critDamage: Math.round(base * MUL.crit),
    eff,
    hit,
    crit,
    combo,
    canRiposte,
    riposteChance: rip,
    riposteDamage: ripDmg,
    expected: Math.round(expected * 10) / 10,
    lethal: base >= defender.hp,
    riposteLethal: canRiposte && ripDmg >= attacker.hp,
  };
}






