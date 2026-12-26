// ============================================================
// 全局配置：格子尺寸、阵营、地形表、数值系数、天气
// 想改平衡，优先改这里和数据表（data/），尽量不动引擎代码
// 成长与经验曲线统一在 data/balance.js
// ============================================================
import { LEVEL } from './data/balance.js?v=52';

export const TILE = 48;          // 每格像素
export const MAX_TURNS = 60;     // 回合上限（超过判定平局）

// 阵营（我方红、敌方蓝）
export const FACTIONS = {
  shu: { key: 'shu', name: '蜀', color: '#c2452f', dark: '#7a2416', light: '#f0b0a2' },
  wei: { key: 'wei', name: '魏', color: '#3f7fd6', dark: '#1b3f75', light: '#a9c8f5' },
};

export const PLAYER = 'shu';
export const ENEMY = 'wei';

// 地形：cost 基础移动消耗；def 防御加成（百分比）
// 通行限制、八卦相性、回合恢复等规则在 engine/terrain.js（TERRAIN_RULES）
export const TERRAIN = {
  '.': { key: 'plain',   name: '平地',  cost: 1, def: 0,  color: '#4f6f3e' },
  ',': { key: 'road',    name: '道路',  cost: 1, def: 0,  color: '#8a7a5c' },
  // 山道：灵山各战场里连接山门通道的人工石径，参数与道路一致
  'p': { key: 'trail',   name: '山道',  cost: 1, def: 0,  color: '#7b6f5e' },
  'f': { key: 'forest',  name: '树林',  cost: 2, def: 15, color: '#2f4a2b' },
  '^': { key: 'hill',    name: '山丘',  cost: 2, def: 30, color: '#6f6250' },
  's': { key: 'sand',    name: '沙漠',  cost: 1, def: 0,  color: '#c2a86b' },
  '~': { key: 'water',   name: '水域',  cost: 2, def: 0,  color: '#2b4a6d' },
  'M': { key: 'peak',    name: '高山',  cost: 9, def: 0,  color: '#8d8c92' },
  '=': { key: 'bridge',  name: '桥面',  cost: 1, def: 0,  color: '#7d613a' },
  'C': { key: 'castle',  name: '城镇',  cost: 1, def: 25, color: '#5d4d5c' },
  'v': { key: 'village', name: '村落',  cost: 1, def: 10, color: '#6a5b46' },
  'c': { key: 'camp',    name: '营寨',  cost: 1, def: 15, color: '#5c5040' },
};

// 武器相克（按武器类型）：长刃克短刃，短刃克轻射，轻射克长刃
// 隐刃 / 无刃 / 飞刃 / 重射 不参与相克
export const COUNTER = { blade: 'dagger', dagger: 'bow', bow: 'blade' };

export const MUL = {
  counter: 1.5,        // 克制
  weak: 0.72,          // 被克
  riposte: 0.7,        // 回击伤害系数
  combo: 0.6,          // 连击第二击系数
  crit: 1.45,          // 暴击伤害系数
  defScale: 0.75,      // 防御系数（调高 = 伤害更低）
  stratDefScale: 0.5,  // 策略伤害里无视的防御比例
};

// 属性 → 派生值（武力/智力/体质/敏捷/幸运/乐观 → 攻防闪避暴击等）
export const STAT = {
  hpBase: 14, hpPerTi: 1.4,        // 活力(HP)上限 = hpBase + 体质×1.4
  mpBase: 6,  mpPerZhi: 1.6,       // 精力(MP)上限 = mpBase + 智力×1.6
  moraleBase: 40, moralePerLe: 3,  // 信心上限 = moraleBase + 乐观×3
  atkPerWu: 1.0,                   // 物攻 = 武力×1.0×兵种系数
  stratPerZhi: 0.9,                // 策攻 = 智力×0.9×兵种系数
  defPerTi: 0.75,                  // 防御 = 体质×0.75×兵种系数
  lvGrowth: LEVEL.growth,          // 每级 +4% 属性（等级差在攻防/活力上都看得出来）
};

// 战斗概率与信心机制
export const COMBAT = {
  baseHit: 0.95, minHit: 0.35, maxHit: 0.98,
  dodgePerMin: 0.006,        // 敏捷 → 物攻闪避
  ripostePerMin: 0.004,      // 敏捷 → 回击率
  critPerXing: 0.005,        // 幸运 → 暴击率
  stratDodgePerXing: 0.003,  // 幸运 → 策攻闪避

  // 信心满档时额外提供的三项概率
  moraleDodge: 0.10, moraleCrit: 0.08, moraleRiposte: 0.06,

  // 连击：敏捷差达到阈值后按差值给概率
  comboNeeded: 6, comboPerPoint: 0.04, comboMax: 0.30,

  // 信心变化
  moraleHitLoss: 6, moraleCritLoss: 4, moraleComboLoss: 5, moraleMissGain: 3,
  moraleRegen: 4, moraleLowHpPenalty: 3, moraleLowHpAt: 0.3,

  stratBase: 0.90, stratPerZhi: 0.02, stratMin: 0.45, stratMax: 0.98,
};

// 天气：每回合按概率变化（晴天是常态），对移动、技能相性、地形侵蚀生效
// 相性与侵蚀细节在 engine/terrain.js
export const WEATHER_CHANGE = { rain: 0.15, heat: 0.05, wind: 0.03 };
export const WEATHERS = [
  { key: 'clear', name: '晴',  morale: 2,  strat: 0.00,  desc: '万里无云，行军无碍' },
  { key: 'rain',  name: '雨',  morale: -2, strat: 0.03,  desc: '阴雨连绵，泥泞难行；利水风雷，弱火' },
  { key: 'heat',  name: '酷热', morale: -3, strat: -0.03, desc: '赤日当空，人马疲敝；强火弱水' },
  { key: 'wind',  name: '大风', morale: 0,  strat: 0.02,  desc: '飞沙走石，弓马难稳；强风弱土' },
];

// 经验 / 转职门槛
// 经验来源与等级曲线统一放在 src/data/balance.js（一套数值，改一处全站生效）
export { LEVEL, EXP_GAIN as EXP } from './data/balance.js?v=52';
export const PROMOTE_LV = { 1: 20, 2: 40 };  // 初级 20 级、中级 40 级可转职

// 是否“主将阵亡即败”
export const LEADER_DEFEAT_ENDS = true;