// 无界面自测：双方都由 AI 决策，把一整场打完，检查引擎是否会崩、是否会卡死
import { Game } from '../src/engine/state.js';
import { computePlan } from '../src/engine/ai.js';
import { MAPS } from '../src/data/maps.js';
import { key } from '../src/engine/grid.js';
import { canEnterTerrain } from '../src/engine/terrain.js';

const game = new Game(MAPS[0]);
let guard = 0;

function assertMapSane() {
  const seen = new Set();
  for (const u of game.units) {
    if (u.hp <= 0) continue;
    if (!game.map.terrainAt(u.x, u.y)) throw new Error(`${u.name} 越界 (${u.x},${u.y})`);
    const t = game.map.terrainAt(u.x, u.y);
    if (t.passable === false) throw new Error(`${u.name} 站在不可通行地形 ${t.name}`);
    const k = key(u.x, u.y);
    if (seen.has(k)) throw new Error(`单位重叠于 ${k}`);
    seen.add(k);
  }
}

assertMapSane();

while (!game.over && guard++ < 300) {
  const faction = game.phase;
  const ids = game.aliveUnits(faction).map((u) => u.id);
  for (const id of ids) {
    if (game.over) break;
    const u = game.units.find((x) => x.id === id && x.hp > 0);
    if (!u) continue;
    const plan = computePlan(game, u);
    if (plan.moveTo) game.moveUnit(u, plan.moveTo.x, plan.moveTo.y);
    if (plan.target && plan.target.hp > 0) game.attack(u, plan.target);
    else u.done = true;
    assertMapSane();
  }
  game.endPhase();
}

console.log('结果:', game.over || '未结束');
console.log('回合:', game.turn);
console.log('存活: 蜀', game.aliveUnits('shu').length, '/ 魏', game.aliveUnits('wei').length);
console.log('--- 最后 14 条战报 ---');
console.log(game.logs.slice(-14).map((l) => `[${l.turn}] ${l.text}`).join('\n'));

if (!game.over) {
  console.error('!! 战斗没有结束，可能 AI 卡住');
  process.exit(1);
}