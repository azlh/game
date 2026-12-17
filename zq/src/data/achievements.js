// 成就：先做 6 个基础成就，解锁记录在 localStorage（不随存档走）
const KEY = 'nz_ach';

export const ACHIEVEMENTS = [
  { id: 'ach001', name: '初次启程', desc: '第一次进入战局', icon: '⚔' },
  { id: 'ach002', name: '天选之人', desc: '完成大五人测试，得到初始兵种', icon: '✦' },
  { id: 'ach003', name: '隐藏之才', desc: '测出隐藏职业：医者或雅客', icon: '☯' },
  { id: 'ach004', name: '沙场初捷', desc: '赢下第一场战斗', icon: '🏆' },
  { id: 'ach005', name: '逆转者', desc: '在第 10 回合之前取胜', icon: '⏳' },
  { id: 'ach006', name: '穿梭时空', desc: '累计胜利 3 场', icon: '🌌' },
];

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

function writeAll(obj) {
  try {
    localStorage.setItem(KEY, JSON.stringify(obj));
  } catch {
    /* 忽略 */
  }
}

export function unlocked() {
  return readAll();
}

export function unlock(id) {
  const all = readAll();
  if (all[id]) return false;
  all[id] = Date.now();
  writeAll(all);
  return true;
}

export function list() {
  const all = readAll();
  return ACHIEVEMENTS.map((a) => ({ ...a, at: all[a.id] || null, on: !!all[a.id] }));
}

export function count() {
  const all = readAll();
  return ACHIEVEMENTS.filter((a) => all[a.id]).length;
}

export function winCount() {
  try {
    return Number(localStorage.getItem('nz_wins') || 0);
  } catch {
    return 0;
  }
}

export function addWin() {
  const n = winCount() + 1;
  try {
    localStorage.setItem('nz_wins', String(n));
  } catch {
    /* 忽略 */
  }
  if (n >= 3) unlock('ach006');
  unlock('ach004');
  return n;
}