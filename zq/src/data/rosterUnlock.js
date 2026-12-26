// 武将解锁表：开局一个都没有，主角之外的人要随剧情 / 任务逐个解锁
// （队伍里只会有主角；解锁的人再进整队与出战名单）
const KEY = 'nz_unlocked';

export function unlockedIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw.map(String) : [];
  } catch {
    return [];
  }
}

export function isUnlocked(id) {
  return unlockedIds().includes(String(id));
}

/** 解锁一个武将；返回 true 表示这次才解锁 */
export function unlockHero(id) {
  if (!id) return false;
  const list = unlockedIds();
  if (list.includes(String(id))) return false;
  list.push(String(id));
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* 忽略 */ }
  return true;
}

export function lockAllHeroes() {
  try { localStorage.setItem(KEY, '[]'); } catch { /* 忽略 */ }
}

export const unlockedCount = () => unlockedIds().length;
