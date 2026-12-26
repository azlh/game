import { moveRange, pathTo, key, unkey, dist, tileCanHit } from './grid.js?v=55';
import { forecast } from './combat.js?v=55';
import { terrainRule } from './terrain.js?v=55';

/**
 * 敌方 AI：为单个单位生成行动计划
 * 返回 { moveTo:{x,y}|null, target:unit|null, path:[[x,y]...] }
 * 规则（框架版，可替换）：优先能打出最高期望收益的攻击（含击杀奖励、回击代价、地形加成），
 * 没有攻击机会则向最近的敌人靠近。
 */
export function computePlan(game, unit) {
  const enemies = game.enemiesOf(unit);
  if (!enemies.length) return { moveTo: null, target: null, path: [] };

  const { dist: reach, from } = moveRange(game.map, unit, game.units);
  let best = null;

  for (const [k, cost] of reach) {
    const [x, y] = unkey(k);
    for (const target of enemies) {
      if (!tileCanHit(unit, { x, y }, target)) continue;

      const fc = forecast(game.map, unit, target);
      let score = fc.expected;
      if (fc.damage >= target.hp) score += 55;                       // 有机会击破
      score -= fc.riposteChance * fc.riposteDamage;                  // 回击期望损失
      const terr = game.map.terrainAt(x, y);
      score += (terr?.def || 0) * 0.12 + (terrainRule(terr?.key).healHp || 0) * 0.2;
      score -= cost * 0.05;

      if (!best || score > best.score) {
        best = { score, tile: { x, y }, target };
      }
    }
  }

  if (best) {
    return {
      moveTo: best.tile,
      target: best.target,
      path: pathTo(from, key(best.tile.x, best.tile.y)),
    };
  }

  // 无攻击机会：向最近敌人靠拢
  let nearest = enemies[0];
  for (const e of enemies) if (dist(unit, e) < dist(unit, nearest)) nearest = e;

  let pick = null;
  for (const [k, cost] of reach) {
    const [x, y] = unkey(k);
    const d = Math.abs(x - nearest.x) + Math.abs(y - nearest.y);
    const terr = game.map.terrainAt(x, y);
    const score = -d * 10 - cost * 0.1 + (terr?.def || 0) * 0.05;
    if (!pick || score > pick.score) pick = { score, tile: { x, y } };
  }

  return {
    moveTo: pick ? pick.tile : null,
    target: null,
    path: pick ? pathTo(from, key(pick.tile.x, pick.tile.y)) : [],
  };
}






