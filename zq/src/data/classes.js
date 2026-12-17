// ============================================================
// 兵种表：初 / 中 / 高 三级，兵种带「武器类型」与「攻击范围图案」
// 转职：初级 L20、中级 L40 可转（门槛在 config.PROMOTE_LV）
// ============================================================

// 武器类型：默认攻击图案 + 名称 + 相克归属
export const WEAPONS = {
  dagger: { key: 'dagger', name: '短刃', pattern: 'cross' },
  blade:  { key: 'blade',  name: '长刃', pattern: 'cross' },
  bow:    { key: 'bow',    name: '轻射', pattern: 'line2' },
  hidden: { key: 'hidden', name: '隐刃', pattern: 'xcross' },
  none:   { key: 'none',   name: '无刃', pattern: 'cross' },
  fly:    { key: 'fly',    name: '飞刃', pattern: 'diag2' },
  heavy:  { key: 'heavy',  name: '重射', pattern: 'ring2' },
};

// 攻击范围图案：glyph 是格斗游戏里那种符号，text 是给人读的
export const PATTERNS = {
  cross:      { glyph: '十',  text: '上下左右 1 格' },
  line2:      { glyph: '⁛',   text: '上下左右第 2 格（隔一格）' },
  xcross:     { glyph: 'X',   text: '四个斜向 1 格' },
  diag2:      { glyph: '∷',   text: '四个斜向第 2 格' },
  ring1:      { glyph: '米',  text: '周围 8 格' },
  ring2:      { glyph: '囗',  text: '第二格一圈 16 格' },
  line2x:     { glyph: '⁛X', text: '十字第 2 格 + 四个斜角' },
  ring2line2: { glyph: '囗⁛', text: '第二格一圈 + 十字第 2 格' },
  range:      { glyph: '◎',  text: '距离区间' },
};

// pattern 为 'byWeapon' 时由所持武器决定（目前只有军师）
const C = (o) => ({ mov: 3, atkMod: 1, defMod: 1, ...o });

export const CLASSES = {
  // ---------------- 初级兵种 ----------------
  infantry: C({
    key: 'infantry', name: '步兵', tier: 1, weapon: 'dagger', pattern: 'cross', mov: 3,
    atkMod: 1.0, defMod: 1.15, promote: ['sailor', 'heavyinf'],
    desc: '攻守均衡，短刃近战，转水手或重步',
  }),
  cavalry: C({
    key: 'cavalry', name: '骑兵', tier: 1, weapon: 'blade', pattern: 'cross', mov: 5,
    atkMod: 1.15, defMod: 0.9, block: ['forest', 'hill'], promote: ['heavycav', 'chariot'],
    desc: '机动最高，长刃劈砍，进不了森林山地',
  }),
  archer: C({
    key: 'archer', name: '弓兵', tier: 1, weapon: 'bow', pattern: 'line2', mov: 3,
    atkMod: 0.95, defMod: 0.8, promote: ['crossbow', 'gunner', 'horsebow'],
    desc: '隔一格放箭，贴身完全打不到',
  }),
  scout: C({
    key: 'scout', name: '哨兵', tier: 1, weapon: 'hidden', pattern: 'xcross', mov: 4,
    atkMod: 1.0, defMod: 0.9, block: ['forest', 'hill'], promote: ['outrider', 'beast', 'spy'],
    desc: '隐刃只打四个斜角，出手狠但不耐打；进不了森林山地',
  }),
  retainer: C({
    key: 'retainer', name: '门客', tier: 1, weapon: 'none', pattern: 'cross', mov: 3,
    atkMod: 1.0, defMod: 1.0, promote: ['advisor', 'spy'],
    desc: '无刃近身，杂学傍身，可转谋士',
  }),
  healer: C({
    key: 'healer', name: '医者', tier: 1, weapon: 'fly', pattern: 'diag2', mov: 3,
    atkMod: 0.85, defMod: 0.95,
    desc: '飞刃自斜后方出手，只有四个斜向第 2 格能打',
  }),
  scholar: C({
    key: 'scholar', name: '雅客', tier: 1, weapon: 'none', pattern: 'cross', mov: 3,
    atkMod: 0.9, defMod: 1.05,
    desc: '文士出身，无刃近战，防御略强',
  }),
  taoist: C({
    key: 'taoist', name: '道士', tier: 1, weapon: 'none', pattern: 'cross', mov: 3,
    atkMod: 0.9, defMod: 1.0, strat: 1.15,
    desc: '无刃上阵，策攻有加成',
  }),

  // ---------------- 中级兵种（初级 L20 转） ----------------
  sailor: C({
    key: 'sailor', name: '水手', tier: 2, weapon: 'blade', pattern: 'cross', mov: 3,
    atkMod: 1.1, defMod: 1.15, from: ['infantry'], promote: ['governor'],
    desc: '长刃十字近战，水战出身',
  }),
  heavyinf: C({
    key: 'heavyinf', name: '重步', tier: 2, weapon: 'dagger', weapons: ['dagger', 'blade'],
    pattern: 'ring1', mov: 2, atkMod: 1.1, defMod: 1.3, from: ['infantry'],
    desc: '重甲厚盾，米字八格全覆盖，走不快',
  }),
  chariot: C({
    key: 'chariot', name: '战车', tier: 2, weapon: 'blade', pattern: 'ring1', mov: 4,
    atkMod: 1.2, defMod: 1.1, from: ['infantry', 'cavalry'],
    desc: '碾阵冲锋，米字八格',
  }),
  heavycav: C({
    key: 'heavycav', name: '重骑', tier: 2, weapon: 'blade', pattern: 'cross', mov: 4,
    atkMod: 1.3, defMod: 1.05, from: ['cavalry'], block: ['forest', 'hill'],
    promote: ['hussar'],
    desc: '人马俱甲，长刃十字，冲阵主力',
  }),
  horsebow: C({
    key: 'horsebow', name: '弓骑', tier: 2, weapon: 'bow', pattern: 'line2x', mov: 5,
    atkMod: 1.0, defMod: 0.85, from: ['archer', 'cavalry'],
    desc: '骑射，十字第 2 格与四斜角都能打',
  }),
  crossbow: C({
    key: 'crossbow', name: '弩兵', tier: 2, weapon: 'bow', pattern: 'line2x', mov: 3,
    atkMod: 1.15, defMod: 0.85, from: ['archer'],
    desc: '强弩，十字第 2 格与四斜角',
  }),
  gunner: C({
    key: 'gunner', name: '砲手', tier: 2, weapon: 'heavy', pattern: 'ring2', mov: 2,
    atkMod: 1.2, defMod: 0.8, from: ['archer'], promote: ['cannon'],
    desc: '投石，打第二格一圈，移动很慢',
  }),
  outrider: C({
    key: 'outrider', name: '斥候', tier: 2, weapon: 'hidden', pattern: 'ring1', mov: 5,
    atkMod: 0.95, defMod: 0.9, from: ['scout'], promote: ['vanguard'],
    desc: '跑得最快，米字八格',
  }),
  beast: C({
    key: 'beast', name: '兽使', tier: 2, weapon: 'hidden', pattern: 'ring1', mov: 4,
    atkMod: 1.2, defMod: 1.0, from: ['scout'],
    desc: '驱使猛兽，米字八格',
  }),
  spy: C({
    key: 'spy', name: '间谍', tier: 2, weapon: 'hidden', weapons: ['hidden', 'fly'],
    pattern: 'line2x', mov: 4, atkMod: 1.05, defMod: 0.85, from: ['scout', 'retainer'],
    desc: '暗器，十字第 2 格与四斜角',
  }),
  advisor: C({
    key: 'advisor', name: '谋士', tier: 2, weapon: 'none', pattern: 'cross', mov: 3,
    atkMod: 0.85, defMod: 0.9, strat: 1.25, from: ['retainer'], promote: ['strategist'],
    desc: '无刃上阵，策攻高，转军师',
  }),

  // ---------------- 高级兵种（中级 L40 转） ----------------
  governor: C({
    key: 'governor', name: '都督', tier: 3, weapon: 'blade', pattern: 'ring1', mov: 4,
    atkMod: 1.25, defMod: 1.25, from: ['sailor'],
    desc: '水陆总督，米字八格，攻守兼备',
  }),
  hussar: C({
    key: 'hussar', name: '骠骑', tier: 3, weapon: 'blade', pattern: 'ring1', mov: 5,
    atkMod: 1.4, defMod: 1.05, from: ['heavycav'], block: ['forest', 'hill'],
    desc: '轻骑精锐，米字八格',
  }),
  cannon: C({
    key: 'cannon', name: '炮车', tier: 3, weapon: 'heavy', pattern: 'ring2line2', mov: 2,
    atkMod: 1.3, defMod: 0.9, from: ['gunner'],
    desc: '重炮，第二格一圈再添十字第 2 格',
  }),
  vanguard: C({
    key: 'vanguard', name: '踏白', tier: 3, weapon: 'hidden', pattern: 'ring1', mov: 5,
    atkMod: 1.25, defMod: 1.0, from: ['outrider'],
    desc: '斥候中的精锐，米字八格',
  }),
  strategist: C({
    key: 'strategist', name: '军师', tier: 3, weapon: 'none',
    weapons: ['none', 'blade', 'dagger', 'bow'],
    pattern: 'byWeapon', mov: 4, atkMod: 1.0, defMod: 1.05, strat: 1.4, from: ['advisor'],
    desc: '攻击范围由所持武器决定：轻射为 ⁛X，其余为米',
  }),
};

/** 兵种实际使用的攻击图案（军师按武器） */
export function patternOf(clsKey, weaponKey) {
  const c = CLASSES[clsKey];
  if (!c) return 'range';
  if (c.pattern === 'byWeapon') {
    const w = weaponKey || c.weapon;
    return w === 'bow' ? 'line2x' : 'ring1';
  }
  return c.pattern || WEAPONS[c.weapon]?.pattern || 'cross';
}

/** 兵种可用的武器列表（HUD 展示「短刃/长刃」用） */
export function weaponsOf(clsKey) {
  const c = CLASSES[clsKey];
  if (!c) return [];
  return (c.weapons || [c.weapon]).map((k) => WEAPONS[k].name);
}

/** HUD 里的攻击范围文字，例如「X 斜角十字 · 四个斜向 1 格」 */
export function rangeLabel(clsKey, weaponKey) {
  const p = PATTERNS[patternOf(clsKey, weaponKey)];
  return p ? `${p.glyph} ${p.text}` : '—';
}

/** 转职候选（只看兵种树，不管等级） */
export function promotesOf(clsKey) {
  return (CLASSES[clsKey]?.promote || []).map((k) => CLASSES[k]);
}