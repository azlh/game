// 地形 / 天气 / 日夜 规则表
// - 每一格地形的通行限制、移动额外消耗、八卦相性、回合恢复
// - 天气对移动、技能、伤害事件的影响
// - 日夜（5 日 + 2 夜）与夜间战争迷雾半径
// 只放规则，不放表现：渲染和 UI 读这里的判断函数

// 骑乘系（酷热 / 大风 不受额外移动惩罚）
export const MOUNTED = ['cavalry', 'heavycav', 'hussar', 'horsebow'];
// 车系（森林、山丘不可通行）
export const WHEELED = ['chariot', 'cannon'];

/**
 * 地形规则
 *   block    不可进入的兵种
 *   slow     移动额外 +1
 *   slowExcept  slow 豁免的兵种
 *   only     只有这些兵种可进入
 *   impassable 完全不可通行
 *   healHp / healMp 回合开始按上限百分比恢复
 *   boost / weak   对某系技能加强 / 减弱（八卦）
 */
export const TERRAIN_RULES = {
  plain:   { },
  road:    { },
  trail:   { note: '山道：人工凿出的石径，通行无碍，连着各处山门通道' },
  forest:  {
    block: ['cavalry', 'heavycav', 'hussar', 'horsebow', 'chariot', 'gunner', 'cannon'],
    slow: true, boost: 'li', weak: 'xun',
    note: '骑兵、弓骑、战车、砲手不可通行；其余兵种通行变慢',
  },
  hill:    {
    block: ['heavycav', 'hussar', 'chariot', 'cannon'],
    slow: true, slowExcept: ['infantry', 'heavyinf', 'scout', 'outrider', 'vanguard', 'spy'],
    boost: 'gen', weak: 'kan',
    note: '重骑、骠骑、战车、炮车不可通行；步兵系与哨兵系不受减速',
  },
  sand:    {
    slow: true, boost: 'xun', weak: 'kan',
    note: '所有兵种通行变慢',
  },
  water:   {
    only: ['sailor', 'governor'], boost: 'kan', weak: 'li',
    note: '只有水手、都督可以涉水',
  },
  peak:    { impassable: true, note: '高山，无人可通' },
  bridge:  { slow: true, boost: 'kan', note: '桥面通行变慢，容易拥堵' },
  castle:  { healHp: 10, healMp: 15, boost: 'li', note: '城镇：回合开始恢复活力与精力' },
  village: { healHp: 6, healMp: 10, boost: 'li', note: '村落：回合开始恢复活力与精力' },
  camp:    { healHp: 6, note: '营寨：回合开始恢复活力' },
};

export function terrainRule(key) {
  return TERRAIN_RULES[key] || {};
}

/** 该兵种能否进入这条地形 */
export function canEnterTerrain(unit, terrain) {
  if (!terrain) return false;
  if (terrain.passable === false) return false;
  const cls = typeof unit === 'string' ? unit : unit?.cls;
  const r = terrainRule(terrain.key);
  if (r.impassable) return false;
  if (r.only && !r.only.includes(cls)) return false;
  if (r.block && r.block.includes(cls)) return false;
  if (terrain.block && terrain.block.includes(cls)) return false;
  return true;
}

/** 天气对移动的额外消耗（雨天泥泞 / 酷热 / 大风） */
function weatherExtra(weatherKey, cls) {
  if (weatherKey === 'rain') return ['sailor', 'governor'].includes(cls) ? 0 : 1;
  if (weatherKey === 'heat' || weatherKey === 'wind') return MOUNTED.includes(cls) ? 0 : 1;
  return 0;
}

/**
 * 进入某格的移动消耗
 * ctx = { weather: 'clear'|'rain'|'heat'|'wind', night: bool }
 */
export function enterCost(unit, terrain, ctx = {}) {
  if (!canEnterTerrain(unit, terrain)) return Infinity;
  const cls = typeof unit === 'string' ? unit : unit?.cls;
  const r = terrainRule(terrain.key);

  let cost = terrain.cost ?? 1;
  if (r.slow) {
    const exempt = (r.slowExcept || []).includes(cls);
    if (!exempt) cost += 1;
  }
  cost += weatherExtra(ctx.weather, cls);
  if (ctx.night && cls !== 'spy') cost += 1;
  return Math.min(9, cost);
}

/** 地形 + 天气对某系技能（element）的伤害/命中修正 */
export function envMod(element, terrainKey, weatherKey) {
  let m = 1;
  const t = TERRAIN_RULES[terrainKey] || {};
  if (t.boost === element) m *= 1.25;
  if (t.weak === element) m *= 0.75;
  const w = WEATHER_ELEM[weatherKey] || {};
  if (w.boost && w.boost.includes(element)) m *= 1.2;
  if (w.weak && w.weak.includes(element)) m *= 0.8;
  return m;
}

// 天气的八卦相性
export const WEATHER_ELEM = {
  clear: {},
  rain:  { boost: ['kan', 'xun', 'zhen'], weak: ['li'] },
  heat:  { boost: ['li'], weak: ['kan'] },
  wind:  { boost: ['xun'], weak: ['gen'] },
};

// 天气造成的每回合侵蚀
export const WEATHER_HAZARD = {
  rain: { need: 'nearMountain', chance: 0.4, ratio: 0.06, text: '山洪与泥石滚落' },
  heat: { need: 'sand', chance: 0.4, ratio: 0.07, text: '酷热与流沙' },
  wind: { need: 'forest', chance: 0.4, ratio: 0.05, text: '林中飞折的断枝' },
};

/** 判断地形是否紧邻山体（山丘 / 高山） */
export function nearMountain(map, x, y) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const t = map.terrainAt(x + dx, y + dy);
      if (t && (t.key === 'hill' || t.key === 'peak')) return true;
    }
  }
  return false;
}

// ---------- 日夜 ----------
export const DAY_TURNS = 5;
export const NIGHT_TURNS = 2;
export const DAY_NIGHT_CYCLE = DAY_TURNS + NIGHT_TURNS;
export const NIGHT_VISION = 3;

/** 第 turn 回合是白天还是夜晚（开局第 1 回合必定白天） */
export function isNightTurn(turn) {
  return (turn - 1) % DAY_NIGHT_CYCLE >= DAY_TURNS;
}

/** 第 turn 回合是这一轮日夜的第几天（1..7） */
export function dayInCycle(turn) {
  return ((turn - 1) % DAY_NIGHT_CYCLE) + 1;
}