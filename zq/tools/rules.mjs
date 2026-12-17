// 规则自测：断言攻击图案、属性派生、转职门槛、技能范围，改数值/图案后跑一下
import assert from 'node:assert/strict';
import { offsetHit, tileCanHit, attackTilesFor } from '../src/engine/grid.js';
import { Game } from '../src/engine/state.js';
import { MAPS } from '../src/data/maps.js';
import { CLASSES, patternOf, promotesOf } from '../src/data/classes.js';
import { recalc } from '../src/engine/unit.js';
import { hitChance, critChance, comboChance, stratChance, effectiveness } from '../src/engine/combat.js';
import { WEATHERS } from '../src/config.js';
import { SHU_UNITS, WEI_UNITS } from '../src/data/roster.js';
import { SKILLS, skillsOf, inRangeOf } from '../src/data/skills.js';
import { attackPower } from '../src/engine/unit.js';
import { hasStatus, addStatus, tickStatuses } from '../src/engine/status.js';
import { enterCost, canEnterTerrain, envMod, isNightTurn, NIGHT_VISION } from '../src/engine/terrain.js';

const newGame = () => new Game(MAPS[0], { rng: () => 0.5 });

// ---- 攻击图案 ----
const P = (p, dx, dy) => offsetHit(p, dx, dy, [1, 1]);
const count = (p) => {
  let n = 0;
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (P(p, x, y)) n++;
  return n;
};

// 十
assert.equal(P('cross', 0, 1), true);
assert.equal(P('cross', 1, 1), false);
assert.equal(count('cross'), 4);

// ⁛ 上下左右第 2 格
assert.equal(P('line2', 0, 2), true);
assert.equal(P('line2', 0, 1), false);
assert.equal(P('line2', 2, 2), false);
assert.equal(count('line2'), 4);

// X 四斜角
assert.equal(P('xcross', 1, 1), true);
assert.equal(P('xcross', 0, 1), false);
assert.equal(count('xcross'), 4);

// ∷ 斜向第 2 格
assert.equal(P('diag2', 2, 2), true);
assert.equal(P('diag2', 1, 1), false);
assert.equal(count('diag2'), 4);

// 米 周围 8 格
assert.equal(P('ring1', 1, 1), true);
assert.equal(P('ring1', 1, 0), true);
assert.equal(P('ring1', 0, 0), false);
assert.equal(P('ring1', 2, 0), false);
assert.equal(count('ring1'), 8);

// 囗 第二格一圈 16 格
assert.equal(P('ring2', 2, 0), true);
assert.equal(P('ring2', 2, 1), true);
assert.equal(P('ring2', 1, 1), false);
assert.equal(count('ring2'), 16);

// ⁛X 十字第 2 格 + 四斜角
assert.equal(count('line2x'), 8);
assert.equal(P('line2x', 0, 2), true);
assert.equal(P('line2x', 1, 1), true);
assert.equal(P('line2x', 0, 1), false);

// 囗⁛ 第二格一圈 + 十字第 2 格（十字第 2 格已在圈上，共 16）
assert.equal(count('ring2line2'), 16);

// ---- 兵种树 ----
// 每个兵种的图案都能算出来
for (const k of Object.keys(CLASSES)) {
  const p = patternOf(k);
  assert.ok(p in { cross: 1, line2: 1, xcross: 1, diag2: 1, ring1: 1, ring2: 1, line2x: 1, ring2line2: 1 }, `${k} 的图案 ${p} 不合法`);
}
// 军师按武器：轻射 → ⁛X，其余 → 米
assert.equal(patternOf('strategist', 'bow'), 'line2x');
assert.equal(patternOf('strategist', 'blade'), 'ring1');
// 转职关系双向对得上
for (const k of Object.keys(CLASSES)) {
  for (const to of promotesOf(k)) {
    assert.ok((to.from || []).includes(k), `${k} → ${to.key} 的 from 里少了 ${k}`);
  }
}

// ---- 局面 ----
// 固定随机数，命中判定稳定
const game = new Game(MAPS[0], { rng: () => 0.5 });
const liubei = game.units.find((u) => u.id === 'liubei');
const guanyu = game.units.find((u) => u.id === 'guanyu');
const zhangfei = game.units.find((u) => u.id === 'zhangfei');
const huangzhong = game.units.find((u) => u.id === 'huangzhong');
const caocao = game.units.find((u) => u.id === 'caocao');
const yujin = game.units.find((u) => u.id === 'yujin');
const xuchu = game.units.find((u) => u.id === 'xuchu');

// 属性派生：体质 → 活力，智力 → 精力，乐观 → 信心上限
// 先用 L1 校验公式，再还原等级
const lvBackup = { liubei: liubei.lv, guanyu: guanyu.lv };
liubei.lv = 1; guanyu.lv = 1;
recalc(liubei, true); recalc(guanyu, true);
assert.equal(liubei.maxHp, Math.round(14 + 14 * 1.4));
assert.equal(liubei.maxMp, Math.round(6 + 16 * 1.6));
assert.equal(liubei.maxMorale, Math.round(40 + 18 * 3));
assert.ok(guanyu.atkP > liubei.atkP, '关羽物攻应高于刘备');
liubei.lv = lvBackup.liubei; guanyu.lv = lvBackup.guanyu;
recalc(liubei, true); recalc(guanyu, true);
assert.ok(xuchu.maxHp > huangzhong.maxHp, '许褚（体质高、等级高）血量应更高');

// 概率类：敏捷 → 闪避/回击/连击，幸运 → 暴击/策防，相克按武器
const zhaoyun = game.units.find((u) => u.id === 'zhaoyun');
assert.ok(hitChance(liubei, zhaoyun) < hitChance(liubei, xuchu), '敏捷高的目标更难被打中');
assert.ok(critChance(liubei) > critChance(zhangfei), '幸运高的人暴击率更高');
assert.ok(comboChance(zhaoyun, xuchu) > 0, '敏捷差够大才有连击');
assert.equal(comboChance(liubei, guanyu), 0, '敏捷差不够就没有连击');
assert.ok(stratChance(liubei, caocao, 0) > stratChance(liubei, caocao, WEATHERS[2].strat), '酷热天策略更难中');
// 长刃（曹操重骑）克短刃（刘备步兵）
assert.equal(effectiveness(caocao, liubei), 1.5);
assert.equal(effectiveness(liubei, caocao), 0.72);

// 兵种图案落到单位上：张飞（哨兵 X）、黄忠（弓兵 ⁛）
assert.equal(zhangfei.pattern, 'xcross');
assert.equal(huangzhong.pattern, 'line2');
const zfTiles = attackTilesFor(game.map, zhangfei, 4, 8);
const hzTiles = attackTilesFor(game.map, huangzhong, 2, 6);
assert.equal(zfTiles.length, 4, '张飞的四个斜角都在图内');
assert.equal(hzTiles.length, 4, '黄忠的十字第 2 格都在图内');

// ---- 落石（艮土·初级）：只打一格 + 按表扣精力 ----
liubei.x = 5; liubei.y = 5;
caocao.x = 6; caocao.y = 5;
yujin.x = 7; yujin.y = 5;
xuchu.x = 8; xuchu.y = 5;

const mpBefore = liubei.mp;
const before = { cc: caocao.hp, yj: yujin.hp, xc: xuchu.hp };
const res = game.useSkill(liubei, 'rockfall', { x: 6, y: 5 });
assert.ok(res, '落石应能施放');
assert.equal(res.hits.length, 1, '技能只打目标那一格');
assert.ok(caocao.hp < before.cc, '曹操应受伤');
assert.equal(yujin.hp, before.yj, '相邻格的于禁不应受伤');
assert.equal(xuchu.hp, before.xc, '更远的许褚不应受伤');
assert.equal(liubei.done, true, '施放技能后本回合行动结束');
assert.equal(liubei.mp, mpBefore - SKILLS.rockfall.mp, '落石按表扣精力');

// ---- 技能射程随等级（米 / 米+⁛ / 囗+米） ----
assert.ok(inRangeOf(SKILLS.rockfall, 1, 0), '初级：周围一格可打');
assert.ok(inRangeOf(SKILLS.rockfall, 1, 1), '初级：米 覆盖斜角八格');
assert.ok(!inRangeOf(SKILLS.rockfall, 2, 0), '初级：隔一格不可打');
assert.ok(inRangeOf(SKILLS.xianxue, 2, 0), '中级：隔一格可打');
assert.ok(inRangeOf(SKILLS.xianxue, 1, 1), '中级：斜角同样覆盖');
assert.ok(inRangeOf(SKILLS.hongshui, 2, 2), '高级：囗 覆盖周围两格');
assert.ok(inRangeOf(SKILLS.xuanwu, 2, 2), '超级：囗 覆盖周围两格');

// 精力不足时放不出来
liubei.mp = 0;
assert.equal(game.useSkill(liubei, 'rockfall', { x: 6, y: 5 }), null);

// ---- 技能表完整性 ----
assert.ok(Object.keys(SKILLS).length >= 45, '技能数量应成体系');
assert.ok(
  Object.values(SKILLS).every(
    (s) => s.element && ['damage', 'heal', 'mp', 'buff', 'debuff', 'cleanse', 'utility'].includes(s.kind)
  ),
  '每个技能都有八卦归属和合法类型'
);
for (const t of [1, 2, 3, 4]) {
  assert.ok(
    Object.values(SKILLS).some((s) => s.kind === 'damage' && s.tier === t),
    `第 ${t} 级伤害技存在`
  );
}

// ---- 转职门槛 ----
liubei.lv = 1;
recalc(liubei, true);
assert.deepEqual(game.canPromote(liubei), [], 'L1 不能转职');
liubei.lv = 20;
assert.ok(game.canPromote(liubei).includes('sailor'), 'L20 步兵可转水手');
assert.equal(game.promote(liubei, 'sailor'), true);
assert.equal(liubei.cls, 'sailor');
assert.equal(game.promote(liubei, 'hussar'), false, '不能跳级转不相关的兵种');

// ---- 鼓舞（乾金·强军）：给自己加攻 5 回合 ----
const game2 = newGame();
const lb2 = game2.units.find((u) => u.id === 'liubei');

assert.ok(
  SHU_UNITS.concat(WEI_UNITS).every((r) => (r.skills === 'ALL' ? true : r.skills.includes('rally'))),
  '所有武将都应会「鼓舞」'
);

const atkBefore = attackPower(lb2);
const lbMp2 = lb2.mp;
lb2.done = false;
const rallyRes = game2.useSkill(lb2, 'rally', { x: lb2.x, y: lb2.y });
assert.ok(rallyRes, '鼓舞应能施放');
assert.equal(lb2.mp, lbMp2 - SKILLS.rally.mp, '鼓舞按表扣精力');
assert.ok(hasStatus(lb2, 'atkUp'), '鼓舞给自己加「攻强」');
assert.ok(attackPower(lb2) > atkBefore, '攻强后物攻上升');
assert.equal(lb2.status.atkUp.turns, 5, '强军持续 5 回合');

// 状态会随回合递减
tickStatuses(lb2);
assert.equal(lb2.status.atkUp.turns, 4, '过一回合减一层');

// ---- 辅助技：包扎回血 / 清醒解状态 ----
const hua = game2.units.find((u) => u.id === 'huatuo');
hua.hp = Math.round(hua.maxHp * 0.4);
const hpBefore = hua.hp;
const healRes = game2.useSkill(hua, 'baozha', { x: hua.x, y: hua.y });
assert.ok(healRes && hua.hp > hpBefore, '包扎能回血');
addStatus(hua, 'confuse', 2);
game2.useSkill(hua, 'qingxing', { x: hua.x, y: hua.y });
assert.ok(!hasStatus(hua, 'confuse'), '清醒能解混乱');

// ---- 测试场景：全员 Lv40 + 诸葛亮全技能 + 转职道具 ----
assert.equal(SHU_UNITS.length, 9, '我方应有 9 名武将');
assert.ok(SHU_UNITS.every((r) => r.lv === 40), '我方全员 Lv40');
assert.ok(WEI_UNITS.every((r) => r.lv === 40), '敌方全员 Lv40');
assert.ok(
  SHU_UNITS.every((r) => r.items.some((i) => i.key === 'zhuanzhi') && r.items.some((i) => i.key === 'jingtong')),
  '我方每人都有专职要义 + 精通总纲'
);
const zgl = game2.units.find((u) => u.id === 'zhugeliang');
assert.equal(zgl.cls, 'retainer', '诸葛亮是门客');
assert.equal(skillsOf(zgl).length, Object.keys(SKILLS).length, '诸葛亮会全部技能');
for (const id of ['huatuo', 'xushu', 'yuji']) {
  assert.ok(game2.units.some((u) => u.id === id), `测试武将 ${id} 在场`);
}


// ---- 地形：通行限制 / 移动消耗 / 八卦相性 ----
const findCh = (ch) => {
  const rows = MAPS[0].rows;
  for (let y = 0; y < rows.length; y++) {
    const x = rows[y].indexOf(ch);
    if (x >= 0) return [x, y];
  }
  return [0, 0];
};
const T = (ch) => {
  const [x, y] = findCh(ch);
  return game.map.terrainAt(x, y);
};

const forestT = T('f');
const hillT = T('^');
const sandT = T('s');
const waterT = T('~');
const peakT = T('M');
const bridgeT = T('=');
const castleT = T('C');

assert.ok(forestT && hillT && sandT && waterT && peakT && bridgeT && castleT, '地图上八种地形都在');

// 树林：骑兵系与车系不可通行，步兵通行 +1
assert.equal(canEnterTerrain('cavalry', forestT), false, '骑兵不能进树林');
assert.equal(canEnterTerrain('heavycav', forestT), false, '重骑不能进树林');
assert.equal(canEnterTerrain('hussar', forestT), false, '骠骑不能进树林');
assert.equal(canEnterTerrain('horsebow', forestT), false, '弓骑不能进树林');
assert.equal(canEnterTerrain('chariot', forestT), false, '战车不能进树林');
assert.equal(canEnterTerrain('gunner', forestT), false, '砲手不能进树林');
assert.equal(canEnterTerrain('infantry', forestT), true, '步兵能进树林');
assert.equal(enterCost('infantry', forestT, { weather: 'clear', night: false }), 3, '步兵进树林比平地慢');

// 山丘：重骑/骠骑/战车/炮车不可通行；步兵系、哨兵系不受减速
assert.equal(canEnterTerrain('heavycav', hillT), false, '重骑不能上山丘');
assert.equal(canEnterTerrain('cannon', hillT), false, '炮车不能上山丘');
assert.equal(enterCost('infantry', hillT, {}), 2, '步兵上山丘不额外减速');
assert.equal(enterCost('spy', hillT, {}), 2, '间谍上山丘不额外减速');
assert.equal(enterCost('archer', hillT, {}), 3, '弓兵上山丘减速');

// 水域：只有水手 / 都督
assert.equal(canEnterTerrain('infantry', waterT), false, '步兵不能涉水');
assert.equal(canEnterTerrain('sailor', waterT), true, '水手可以涉水');
assert.equal(canEnterTerrain('governor', waterT), true, '都督可以涉水');

// 高山：谁都不能走
for (const c of ['infantry', 'sailor', 'spy', 'cavalry']) {
  assert.equal(canEnterTerrain(c, peakT), false, `高山不可通行（${c}）`);
}

// 沙漠：所有兵种 +1
assert.equal(enterCost('infantry', sandT, {}), 2, '步兵进沙漠变慢');
assert.equal(enterCost('cavalry', sandT, {}), 2, '骑兵进沙漠也变慢（地形本身）');

// 桥面：拥堵（+1）
assert.equal(enterCost('infantry', bridgeT, {}), 2, '桥面拥堵');

// 天气与夜晚的额外消耗
assert.equal(enterCost('infantry', bridgeT, { weather: 'rain', night: false }), 3, '雨天桥面更慢');
assert.equal(enterCost('sailor', waterT, { weather: 'rain', night: false }), 2, '水手不受雨天减速');
assert.equal(enterCost('cavalry', sandT, { weather: 'heat', night: false }), 2, '骑兵不受酷热减速');
assert.equal(enterCost('infantry', forestT, { weather: 'wind', night: false }), 4, '大风步兵在树林最慢');
assert.equal(enterCost('infantry', bridgeT, { weather: 'clear', night: true }), 3, '夜间行军 +1');
assert.equal(enterCost('spy', bridgeT, { weather: 'clear', night: true }), 2, '间谍夜里不受减速');

// 八卦相性：树林利火弱风 / 山丘利土弱水 / 水域利水弱火 / 桥面利水 / 城镇利火
assert.equal(envMod('li', 'forest', 'clear'), 1.25, '树林里火攻加强');
assert.equal(envMod('xun', 'forest', 'clear'), 0.75, '树林里风袭减弱');
assert.equal(envMod('gen', 'hill', 'clear'), 1.25, '山丘上土攻加强');
assert.equal(envMod('kan', 'hill', 'clear'), 0.75, '山丘上水攻减弱');
assert.equal(envMod('xun', 'sand', 'clear'), 1.25, '沙漠里风袭加强');
assert.equal(envMod('kan', 'sand', 'clear'), 0.75, '沙漠里水攻减弱');
assert.equal(envMod('kan', 'water', 'clear'), 1.25, '水域上水攻加强');
assert.equal(envMod('li', 'water', 'clear'), 0.75, '水域上火攻减弱');
assert.equal(envMod('kan', 'bridge', 'clear'), 1.25, '桥面上水攻加强');
assert.equal(envMod('li', 'castle', 'clear'), 1.25, '城镇里火攻加强');

// 天气相性：雨天利水风雷、弱火；酷热强火弱水；大风强风弱土
assert.ok(envMod('kan', 'plain', 'rain') > 1, '雨天水攻加强');
assert.ok(envMod('zhen', 'plain', 'rain') > 1, '雨天幻术加强');
assert.ok(envMod('li', 'plain', 'rain') < 1, '雨天火攻减弱');
assert.ok(envMod('li', 'plain', 'heat') > 1, '酷热火攻加强');
assert.ok(envMod('kan', 'plain', 'heat') < 1, '酷热水攻减弱');
assert.ok(envMod('xun', 'plain', 'wind') > 1, '大风风袭加强');
assert.ok(envMod('gen', 'plain', 'wind') < 1, '大风土攻减弱');

// 日夜：开局 5 日 2 夜循环
for (const t of [1, 2, 3, 4, 5]) assert.equal(isNightTurn(t), false, `第 ${t} 回合是白天`);
for (const t of [6, 7]) assert.equal(isNightTurn(t), true, `第 ${t} 回合是夜晚`);
assert.equal(isNightTurn(8), false, '第 8 回合回到白天');
assert.ok(NIGHT_VISION === 3, '夜间视野半径 3 格');

// 夜间视野：远离己方单位的敌人看不见
const nGame = newGame();
nGame.turn = 6;
nGame.weather = nGame.weather || { key: 'rain' };
const farEnemy = nGame.units.find((u) => u.faction === 'wei');
assert.equal(nGame.isNight, true, '第 6 回合是夜');
assert.equal(nGame.isVisible(farEnemy.x, farEnemy.y, 'shu'), false, '远处敌人夜里看不见');
const near = nGame.units.find((u) => u.faction === 'shu');
assert.equal(nGame.isVisible(near.x, near.y, 'shu'), true, '自己的格永远可见');
console.log('rules ok');
console.log(`落石命中 ${res.hits.length} 支：${res.hits.map((h) => `${h.unit.name}-${h.damage}`).join('、')}`);
console.log(
  `技能 ${Object.keys(SKILLS).length} 个，诸葛亮会 ${skillsOf(zgl).length} 个；刘备转职后：${liubei.clsName} / 精力 ${liubei.mp}/${liubei.maxMp}`
);