// 技能表：按八卦（五行八卦）分八类
//   kind: damage 伤害 | heal 回血 | mp 回精力 | buff 增益 | debuff 减益 | cleanse 驱散 | utility 特殊
//   tier: 1 初级(Lv3) 2 中级(Lv15) 3 高级(Lv30) 4 超级(Lv45)，0 = 不分级
//   target: enemy 敌人 | ally 友军 | self 自己
//   range: 伤害技按 tier 走八卦范围；辅助技按 reach（曼哈顿半径）
//   status: 附加状态 id（见 engine/status.js），chance 触发率
import { STATUS } from '../engine/status.js?v=35';
import { TERRAIN, WEATHERS } from '../config.js?v=35';

// 地形 / 天气 key → 中文名（技能说明里用）
const TOKEN_NAME = {};
for (const t of Object.values(TERRAIN)) TOKEN_NAME[t.key] = t.name;
for (const w of WEATHERS) TOKEN_NAME[w.key] = w.name;

export const ELEMENTS = {
  kan:  { key: 'kan',  name: '坎水', glyph: '🌊', color: '#3f7fd6', cat: '水攻' },
  gen:  { key: 'gen',  name: '艮土', glyph: '🪨', color: '#c9a227', cat: '土攻' },
  li:   { key: 'li',   name: '离火', glyph: '🔥', color: '#c2452f', cat: '火攻' },
  xun:  { key: 'xun',  name: '巽风', glyph: '🌪', color: '#7f93a8', cat: '风袭' },
  zhen: { key: 'zhen', name: '震雷', glyph: '⚡', color: '#8a5cd6', cat: '幻术' },
  dui:  { key: 'dui',  name: '兑木', glyph: '🌿', color: '#4f9e5a', cat: '木补' },
  qian: { key: 'qian', name: '乾金', glyph: '☀', color: '#e8dcc0', cat: '强军' },
  kun:  { key: 'kun',  name: '坤迫', glyph: '🌑', color: '#6b6b74', cat: '对敌' },
};

export const TIER_NAME = { 1: '初级', 2: '中级', 3: '高级', 4: '超级', 0: '辅助' };
const MP = { 1: 5, 2: 9, 3: 14, 4: 20 };
const POWER = { 1: 0.9, 2: 1.25, 3: 1.6, 4: 2.1 };
const EFF = { 1: 0, 2: 0.35, 3: 0.55, 4: 0.75 };

/**
 * 伤害技射程（相对施法者的格子形状）
 *  1 米            → 周围 1 格
 *  2 米 + ⁛        → 周围 1 格 + 上下左右第 2 格
 *  3/4 囗 + 米     → 周围 2 格内
 */
export function inRangeOf(skill, dx, dy) {
  const d = Math.abs(dx) + Math.abs(dy);
  const cheb = Math.max(Math.abs(dx), Math.abs(dy));
  if (d === 0) return false;
  if (skill.kind === 'damage') {
    if (skill.tier === 1) return cheb === 1; // 米：周围 8 格
    if (skill.tier === 2) return cheb === 1 || (d === 2 && (dx === 0 || dy === 0)); // 米 + ⁛
    return cheb <= 2; // 囗 + 米：周围 2 格
  }
  return d <= (skill.reach || 2);
}

export function rangeGlyph(skill) {
  if (skill.kind !== 'damage') return `射程 ${skill.reach || 2}`;
  if (skill.tier === 1) return '米 周围 1 格';
  if (skill.tier === 2) return '米⁛ 周围 1 格 + 隔一格';
  return '囗米 周围 2 格';
}

function make(o) {
  const s = {
    mp: 5,
    power: 0,
    chance: 0,
    turns: 2,
    radius: 0,
    reach: 2,
    drain: 0,
    status: null,
    statuses: null,
    cleanse: null,
    target: 'enemy',
    ...o,
  };
  s.elementName = ELEMENTS[s.element]?.name || '';
  return s;
}

/** 伤害技（八卦攻击）：tier 决定消耗 / 倍率 / 附加概率 */
function atk(key, name, element, tier, classes, lv, status, extra = {}) {
  return make({
    key, name, element, tier, classes, lv,
    kind: 'damage',
    mp: extra.mp ?? MP[tier],
    power: extra.power ?? POWER[tier],
    status,
    chance: extra.chance ?? (status ? EFF[tier] : 0),
    turns: extra.turns ?? (tier >= 3 ? 3 : 2),
    mag: extra.mag || 0,
    radius: extra.radius || 0,
    drain: extra.drain || 0,
    boost: extra.boost || null,
    weaken: extra.weaken || null,
    note: extra.note || '',
  });
}

const LIST = [
  // ---------- 坎水 · 水攻（附加混乱；水/桥 加强，林/城 减弱） ----------
  atk('jnl', '激浪', 'kan', 1, ['infantry', 'retainer'], 3, 'confuse', { boost: ['water', 'bridge'], weaken: ['forest', 'castle'] }),
  atk('shuichong', '水冲', 'kan', 2, ['sailor', 'retainer'], 15, 'confuse', { boost: ['water', 'bridge'], weaken: ['forest', 'castle'] }),
  atk('hongshui', '洪水', 'kan', 3, ['sailor', 'retainer'], 30, 'confuse', { boost: ['water', 'bridge'], weaken: ['forest', 'castle'] }),
  atk('xuanwu', '玄武海啸', 'kan', 4, ['governor'], 45, 'confuse', { boost: ['water', 'bridge'], weaken: ['forest', 'castle'] }),

  // ---------- 艮土 · 土攻（附加缓慢；山/城 加强，水/桥 减弱） ----------
  atk('rockfall', '落石', 'gen', 1, ['infantry', 'scout'], 3, 'slow', { boost: ['hill', 'castle'], weaken: ['water', 'bridge'] }),
  atk('xianxue', '陷穴', 'gen', 2, ['infantry', 'scout'], 15, 'slow', { boost: ['hill', 'castle'], weaken: ['water', 'bridge'] }),
  atk('shanbeng', '山崩', 'gen', 3, ['outrider', 'heavyinf'], 30, 'slow', { boost: ['hill', 'castle'], weaken: ['water', 'bridge'] }),
  atk('qilin', '麒麟地裂', 'gen', 4, ['vanguard'], 45, 'slow', { boost: ['hill', 'castle'], weaken: ['water', 'bridge'] }),

  // ---------- 离火 · 火攻（附加灼烧；林/城 加强，水/桥 减弱） ----------
  atk('yinhuo', '引火', 'li', 1, ['archer'], 3, 'burn', { boost: ['forest', 'castle'], weaken: ['water', 'bridge'] }),
  atk('huozhen', '火阵', 'li', 2, ['crossbow', 'horsebow', 'gunner'], 15, 'burn', { boost: ['forest', 'castle'], weaken: ['water', 'bridge'] }),
  atk('liaoyuan', '燎原', 'li', 3, ['crossbow', 'gunner'], 30, 'burn', { boost: ['forest', 'castle'], weaken: ['water', 'bridge'] }),
  atk('zhuque', '朱雀飞火', 'li', 4, ['cannon'], 45, 'burn', { boost: ['forest', 'castle'], weaken: ['water', 'bridge'] }),

  // ---------- 巽风 · 风袭（附加致盲；沙/平地 加强，林 减弱） ----------
  atk('xiefeng', '邪风', 'xun', 1, ['retainer', 'taoist'], 3, 'blind', { boost: ['plain'], weaken: ['forest'] }),
  atk('kuangfeng', '狂风', 'xun', 2, ['retainer', 'taoist'], 15, 'blind', { boost: ['plain'], weaken: ['forest'] }),
  atk('jufeng', '飓风', 'xun', 3, ['advisor', 'taoist'], 30, 'blind', { boost: ['plain'], weaken: ['forest'] }),
  atk('fenghuang', '凤凰风暴', 'xun', 4, ['strategist', 'hussar'], 45, 'blind', { boost: ['plain'], weaken: ['forest'] }),
  // 骑兵专属风袭线（附加混乱，平地加强）
  atk('tuxi', '突袭', 'xun', 2, ['cavalry'], 10, 'confuse', { boost: ['plain'], weaken: [] }),
  atk('qixi', '奇袭', 'xun', 3, ['heavycav'], 20, 'confuse', { boost: ['plain'], weaken: [] }),
  atk('weijian', '围歼', 'xun', 4, ['hussar'], 40, 'confuse', { boost: ['plain'], weaken: [] }),

  // ---------- 震雷 · 幻术（道士专属，附加麻痹；雨 加强） ----------
  atk('huanshu', '幻术', 'zhen', 1, ['taoist'], 3, 'stun', { boost: ['rain'], weaken: ['castle'], turns: 1 }),
  atk('pili', '霹雳', 'zhen', 2, ['taoist'], 15, 'stun', { boost: ['rain'], weaken: ['castle'], turns: 1 }),
  atk('tianlei', '天雷', 'zhen', 3, ['taoist'], 30, 'stun', { boost: ['rain'], weaken: ['castle'], turns: 1 }),
  atk('leiting', '雷霆万钧', 'zhen', 4, ['taoist'], 45, 'stun', { boost: ['rain'], weaken: ['castle'], turns: 1 }),

  // ---------- 坤迫 · 对敌：直接削减 / 控制 ----------
  atk('jiaoma', '叫骂', 'kun', 1, 'any', 14, 'defDown', { mag: 0.2, turns: 2, chance: 0.9, power: 0, mp: 6, target: 'enemy' }),
  atk('weibi', '威逼', 'kun', 2, ['scout', 'spy', 'beast'], 15, 'defDown', { mag: 0.3, turns: 3, chance: 0.9, power: 0, mp: 10 }),
  atk('yazhen', '压阵', 'kun', 3, ['spy', 'beast'], 30, 'defDown', { mag: 0.35, turns: 3, chance: 0.9, power: 0, mp: 14 }),
  {
    key: 'shehuo', name: '蛇惑军心', element: 'kun', tier: 4, classes: ['spy', 'beast'], lv: 45,
    kind: 'debuff', mp: 20, target: 'enemy', reach: 3, turns: 3, chance: 0.9,
    statuses: [
      { id: 'atkDown', mag: 0.35 },
      { id: 'defDown', mag: 0.35 },
      { id: 'confuse', chance: 0.5 },
    ],
    note: '顶减攻防，半概率混乱',
  },
  {
    key: 'tiaobo', name: '挑拨', element: 'kun', tier: 0, classes: 'any', lv: 20,
    kind: 'debuff', mp: 10, target: 'enemy', reach: 3, statuses: [{ id: 'confuse' }], turns: 2,
  },
  {
    key: 'lijian', name: '离间', element: 'kun', tier: 0, classes: 'any', lv: 26,
    kind: 'debuff', mp: 14, target: 'enemy', reach: 3, statuses: [{ id: 'stun' }], turns: 1,
  },
  {
    key: 'zhibu', name: '止步', element: 'kun', tier: 0, classes: 'any', lv: 22,
    kind: 'debuff', mp: 8, target: 'enemy', reach: 3, statuses: [{ id: 'hold' }], turns: 1,
  },
  {
    key: 'qianzhi', name: '牵制', element: 'kun', tier: 0, classes: 'any', lv: 24,
    kind: 'debuff', mp: 10, target: 'enemy', reach: 3, statuses: [{ id: 'noPhys' }], turns: 2,
  },
  atk('zhaoxiang', '招降', 'kun', 0, 'any', 28, null, { power: 1.0, mp: 12, drain: 0.6, note: '伤害的 60% 回复自身活力' }),
  {
    key: 'toudu', name: '投毒', element: 'kun', tier: 0, classes: 'any', lv: 20,
    kind: 'debuff', mp: 10, target: 'enemy', reach: 3, statuses: [{ id: 'poison' }], turns: 3,
  },
  {
    key: 'paoshi', name: '抛尸引秽', element: 'kun', tier: 0, classes: 'any', lv: 40,
    kind: 'debuff', mp: 22, target: 'enemy', reach: 3, radius: 1,
    statuses: [{ id: 'poison' }, { id: 'confuse' }, { id: 'slow' }], turns: 2,
    note: '范围：目标及其周围 1 格',
  },
  {
    key: 'zhangai', name: '障碍', element: 'kun', tier: 0, classes: 'any', lv: 15,
    kind: 'debuff', mp: 8, target: 'enemy', reach: 3, statuses: [{ id: 'slow' }], turns: 3,
  },
  {
    key: 'mihuo', name: '迷惑', element: 'kun', tier: 0, classes: 'any', lv: 18,
    kind: 'debuff', mp: 10, target: 'enemy', reach: 3, statuses: [{ id: 'confuse' }], turns: 2,
  },
  {
    key: 'tanting', name: '探听', element: 'kun', tier: 0, classes: 'any', lv: 20,
    kind: 'debuff', mp: 8, target: 'enemy', reach: 3, statuses: [{ id: 'weaken' }], turns: 3,
  },
  {
    key: 'meihuo', name: '魅惑', element: 'kun', tier: 0, classes: 'any', lv: 20,
    kind: 'debuff', mp: 8, target: 'enemy', reach: 3, statuses: [{ id: 'charm' }], turns: 3,
  },
  {
    key: 'mizhen', name: '密侦', element: 'kun', tier: 0, classes: 'any', lv: 22,
    kind: 'debuff', mp: 10, target: 'enemy', reach: 3, statuses: [{ id: 'noStrat' }], turns: 2,
  },

  // ---------- 兑木 · 木补：回血 / 回精力 / 解毒 ----------
  {
    key: 'baozha', name: '包扎', element: 'dui', tier: 1, classes: 'any', lv: 12,
    kind: 'heal', mp: 6, power: 0.7, target: 'ally', reach: 2, note: '医者 Lv3 就会',
  },
  { key: 'yizhi', name: '医治', element: 'dui', tier: 2, classes: ['healer'], lv: 15, kind: 'heal', mp: 10, power: 1.1, target: 'ally', reach: 2 },
  { key: 'jiuji', name: '救济', element: 'dui', tier: 3, classes: ['healer'], lv: 30, kind: 'heal', mp: 15, power: 1.6, target: 'ally', reach: 3 },
  { key: 'qinglong', name: '青龙回天', element: 'dui', tier: 4, classes: ['healer'], lv: 45, kind: 'heal', mp: 22, power: 2.3, target: 'ally', reach: 3 },
  { key: 'dianbo', name: '点拨', element: 'dui', tier: 1, classes: ['retainer'], lv: 6, kind: 'mp', mp: 4, restore: 10, target: 'ally', reach: 2 },
  { key: 'xiance', name: '献策', element: 'dui', tier: 2, classes: ['advisor'], lv: 15, kind: 'mp', mp: 6, restore: 16, target: 'ally', reach: 2 },
  { key: 'miaojie', name: '妙计', element: 'dui', tier: 3, classes: ['strategist'], lv: 30, kind: 'mp', mp: 8, restore: 24, target: 'ally', reach: 3 },
  { key: 'jiedu', name: '解毒', element: 'dui', tier: 0, classes: ['healer'], lv: 10, kind: 'cleanse', mp: 5, cleanse: ['poison'], target: 'ally', reach: 2 },
  { key: 'qingxing', name: '清醒', element: 'dui', tier: 0, classes: 'any', lv: 20, kind: 'cleanse', mp: 5, cleanse: ['confuse', 'blind'], target: 'ally', reach: 2, note: '医者 Lv10 就会' },

  // ---------- 乾金 · 强军：加攻 / 加防 / 机动与解状态 ----------
  { key: 'rally', name: '鼓舞', element: 'qian', tier: 1, classes: 'any', lv: 6, kind: 'buff', mp: 5, target: 'self', statuses: [{ id: 'atkUp' }], turns: 5, note: '雅客 Lv3 就会' },
  { key: 'zhuwei', name: '助威', element: 'qian', tier: 2, classes: ['scholar'], lv: 15, kind: 'buff', mp: 9, target: 'self', statuses: [{ id: 'atkUp' }], turns: 5 },
  { key: 'zaoshi', name: '造势', element: 'qian', tier: 3, classes: ['scholar'], lv: 30, kind: 'buff', mp: 14, target: 'self', statuses: [{ id: 'atkUp' }], turns: 5 },
  { key: 'baihu', name: '白虎立威', element: 'qian', tier: 4, classes: ['scholar'], lv: 45, kind: 'buff', mp: 20, target: 'self', statuses: [{ id: 'atkUp' }], turns: 5 },
  { key: 'dingxin', name: '定心', element: 'qian', tier: 1, classes: 'any', lv: 9, kind: 'buff', mp: 5, target: 'self', statuses: [{ id: 'defUp' }], turns: 5, note: '雅客 Lv3 就会' },
  { key: 'guzhen', name: '固阵', element: 'qian', tier: 2, classes: ['scholar'], lv: 15, kind: 'buff', mp: 9, target: 'self', statuses: [{ id: 'defUp' }], turns: 5 },
  { key: 'wengu', name: '温故', element: 'qian', tier: 3, classes: ['scholar'], lv: 30, kind: 'buff', mp: 14, target: 'self', statuses: [{ id: 'defUp' }], turns: 5 },
  { key: 'jijiang', name: '激将', element: 'qian', tier: 0, classes: 'any', lv: 18, kind: 'buff', mp: 6, target: 'self', statuses: [{ id: 'movUp' }], turns: 5 },
  { key: 'wenyan', name: '稳言', element: 'qian', tier: 0, classes: ['scholar'], lv: 20, kind: 'cleanse', mp: 6, cleanse: ['confuse', 'slow'], target: 'self', reach: 0 },
  { key: 'duice', name: '对策', element: 'qian', tier: 0, classes: ['scholar'], lv: 24, kind: 'cleanse', mp: 6, cleanse: ['atkDown', 'defDown'], target: 'self', reach: 0 },
  { key: 'wangmei', name: '望梅', element: 'qian', tier: 0, classes: ['scholar'], lv: 30, kind: 'utility', mp: 12, target: 'ally', reach: 2, effect: 'ready' },
  { key: 'chongzheng', name: '重整', element: 'qian', tier: 0, classes: ['scholar'], lv: 36, kind: 'utility', mp: 14, target: 'self', effect: 'clearAll' },
];

export const SKILLS = Object.fromEntries(LIST.map((s) => [s.key, s]));

export function skillByKey(key) {
  return SKILLS[key] || null;
}

/** 单位会的技能（按兵种 / 等级过滤掉不该会的？不 —— roster 里列的就是已学会的） */
export function skillsOf(unit) {
  return (unit?.skills || []).map((k) => SKILLS[k]).filter(Boolean);
}

export function skillOf(unit) {
  return skillsOf(unit)[0] || null;
}

export function canCast(unit, skill) {
  if (!unit || !skill) return false;
  return unit.mp >= (skill.mp || 0);
}

export function canCastAny(unit) {
  return skillsOf(unit).some((s) => canCast(unit, s));
}

/** 按八卦分组（UI 用） */
export function groupByElement(list) {
  return Object.keys(ELEMENTS)
    .map((el) => ({ element: ELEMENTS[el], list: list.filter((s) => s.element === el) }))
    .filter((g) => g.list.length);
}

/** 技能说明文案（自动拼，特殊技能可加 note） */
export function describe(skill) {
  const el = ELEMENTS[skill.element];
  const parts = [];
  if (skill.kind === 'damage') {
    parts.push(`伤害 ×${skill.power}`);
    parts.push(rangeGlyph(skill));
  } else if (skill.kind === 'heal') {
    parts.push(`回复活力 ×${skill.power}`);
    parts.push(`射程 ${skill.reach}`);
  } else if (skill.kind === 'mp') {
    parts.push(`回复精力 ${skill.restore}`);
    parts.push(`射程 ${skill.reach}`);
  } else if (skill.kind === 'cleanse') {
    parts.push(`解除 ${skill.cleanse.map((c) => STATUS[c]?.name || c).join(' / ')}`);
  } else if (skill.kind === 'buff') {
    parts.push(skill.statuses.map((s) => STATUS[s.id]?.name).join(' + ') + ` ${skill.turns} 回合`);
  } else if (skill.kind === 'debuff') {
    parts.push(skill.statuses.map((s) => STATUS[s.id]?.name).join(' + '));
  } else if (skill.kind === 'utility') {
    parts.push(skill.effect === 'ready' ? '让目标重新获得行动' : '清除自身所有状态');
  }
  if (skill.chance > 0 && skill.status) {
    parts.push(`${Math.round(skill.chance * 100)}% 附加「${STATUS[skill.status]?.name}」`);
  }
  if (skill.kind === 'damage' && skill.tier) {
    parts.push('受地形 / 天气相性修正（同系加成、被克减弱）');
  }
  if (skill.note) parts.push(skill.note);
  return `${el ? el.name + '·' + el.cat : ''}${parts.length ? '：' + parts.join('，') : ''}`;
}






