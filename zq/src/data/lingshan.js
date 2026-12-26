// 灵山诸战场的足迹：去过哪里、打通了哪里
// - seen：去过（大门可以直接前往）
// - cleared：打赢过（洛书可以再打一遍）
// - first：第一次到过（灵山脚第一次去，神龟会把人强行送回来）
const KEY = 'nz_lingshan';

const SITE_DEFAULT = { seen: false, cleared: false, first: false };

function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function write(all) {
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* 忽略 */ }
}

export function siteState(key) {
  return { ...SITE_DEFAULT, ...(read()[key] || {}) };
}

export function patchSite(key, patch) {
  const all = read();
  const next = { ...SITE_DEFAULT, ...(all[key] || {}), ...(patch || {}) };
  all[key] = next;
  write(all);
  return next;
}

export const markSeen = (key) => patchSite(key, { seen: true });

export const markCleared = (key) => patchSite(key, { seen: true, cleared: true });

export const markFirst = (key) => patchSite(key, { seen: true, first: true });

/** 洛书里可以重温的战场（打赢过的） */
export const clearedSites = () => Object.keys(read()).filter((k) => read()[k]?.cleared);
