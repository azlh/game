// 状态表：技能造成的增益 / 减益
// 单位身上存 status = { [id]: { turns, mag } }，每回合开始减 1 层并结算持续伤害
export const STATUS = {
  // ---- 增益 ----
  atkUp:   { name: '攻强', kind: 'buff', color: '#e0a33c', desc: '物攻 / 策攻 +35%' },
  defUp:   { name: '防固', kind: 'buff', color: '#8fb6c9', desc: '防御 +35%' },
  movUp:   { name: '疾行', kind: 'buff', color: '#9ad08f', desc: '移动 +2' },

  // ---- 减益 ----
  atkDown: { name: '攻弱', kind: 'debuff', color: '#b0705f', desc: '物攻 / 策攻下降' },
  defDown: { name: '防脆', kind: 'debuff', color: '#b0705f', desc: '防御下降' },
  slow:    { name: '缓慢', kind: 'debuff', color: '#7f93a8', desc: '移动 -2（最少 1）' },
  stun:    { name: '麻痹', kind: 'debuff', color: '#8a5cd6', desc: '本回合无法行动' },
  hold:    { name: '止步', kind: 'debuff', color: '#8a5cd6', desc: '本回合不能移动' },
  poison:  { name: '中毒', kind: 'debuff', color: '#4f9e5a', desc: '每回合损失 8% 活力' },
  burn:    { name: '灼烧', kind: 'debuff', color: '#c2452f', desc: '每回合损失 10% 活力' },
  blind:   { name: '致盲', kind: 'debuff', color: '#6b6b74', desc: '命中 -20%' },
  confuse: { name: '混乱', kind: 'debuff', color: '#b06ac9', desc: '50% 几率无法行动' },
  noPhys:  { name: '封武', kind: 'debuff', color: '#a06a6a', desc: '不能普通攻击' },
  noStrat: { name: '封策', kind: 'debuff', color: '#8a5cd6', desc: '不能使用策略' },
  weaken:  { name: '减策', kind: 'debuff', color: '#6b9ec9', desc: '策攻 -30%' },
  charm:   { name: '魅惑', kind: 'debuff', color: '#c96a9e', desc: '物攻 -30%' },
};

export const isDebuff = (id) => STATUS[id]?.kind === 'debuff';

function bag(u) {
  if (!u.status) u.status = {};
  return u.status;
}

export function hasStatus(u, id) {
  const s = u?.status?.[id];
  return !!(s && s.turns > 0);
}

export function addStatus(u, id, turns, mag) {
  if (!u || !STATUS[id] || turns <= 0) return false;
  const b = bag(u);
  const cur = b[id];
  b[id] = { turns: Math.max(turns, cur ? cur.turns : 0), mag: mag || (cur ? cur.mag : 0) || 0 };
  return true;
}

export function removeStatus(u, ids) {
  if (!u || !u.status) return [];
  const out = [];
  for (const id of ids) {
    if (u.status[id]) {
      delete u.status[id];
      out.push(id);
    }
  }
  return out;
}

export function clearAllStatus(u) {
  if (!u) return;
  u.status = {};
}

export function statusList(u) {
  if (!u || !u.status) return [];
  return Object.entries(u.status)
    .filter(([, v]) => v.turns > 0)
    .map(([id, v]) => ({ id, ...STATUS[id], turns: v.turns, mag: v.mag || 0 }));
}

// ---- 派生修正 ----
export function atkMul(u) {
  let m = 1;
  if (hasStatus(u, 'atkUp')) m *= 1.35;
  if (hasStatus(u, 'atkDown')) m *= 1 - (u.status.atkDown.mag || 0.25);
  if (hasStatus(u, 'charm')) m *= 0.7;
  return m;
}

export function stratMul(u) {
  let m = 1;
  if (hasStatus(u, 'atkUp')) m *= 1.3;
  if (hasStatus(u, 'atkDown')) m *= 1 - (u.status.atkDown.mag || 0.25);
  if (hasStatus(u, 'weaken')) m *= 0.7;
  return m;
}

export function defMul(u) {
  let m = 1;
  if (hasStatus(u, 'defUp')) m *= 1.35;
  if (hasStatus(u, 'defDown')) m *= 1 - (u.status.defDown.mag || 0.25);
  return m;
}

export function hitDelta(u) {
  return hasStatus(u, 'blind') ? -0.2 : 0;
}

export function movDelta(u) {
  let d = 0;
  if (hasStatus(u, 'movUp')) d += 2;
  if (hasStatus(u, 'slow')) d -= 2;
  return d;
}

/** 实际移动力（止步时只能原地） */
export function effMov(u) {
  if (hasStatus(u, 'hold') || hasStatus(u, 'stun')) return 0;
  return Math.max(1, u.mov + movDelta(u));
}

/**
 * 回合开始的持续结算：掉血 + 层数递减
 * 返回 { damage, expired: [状态名] }
 */
export function tickStatuses(u) {
  let damage = 0;
  const expired = [];
  if (!u.status) return { damage, expired };
  for (const [id, v] of Object.entries(u.status)) {
    if (v.turns <= 0) continue;
    if (id === 'poison') damage += Math.max(2, Math.round(u.maxHp * 0.08));
    if (id === 'burn') damage += Math.max(2, Math.round(u.maxHp * 0.1));
  }
  for (const [id, v] of Object.entries(u.status)) {
    v.turns -= 1;
    if (v.turns <= 0) {
      delete u.status[id];
      expired.push(STATUS[id].name);
    }
  }
  return { damage, expired };
}

/** 回合开始时是否直接失去行动 */
export function turnBlocked(u, rng) {
  if (hasStatus(u, 'stun')) return '麻痹';
  if (hasStatus(u, 'confuse') && rng() < 0.5) return '混乱';
  return null;
}