// 队伍数据：小世界与战场共用，存在 localStorage
import { CLASSES } from './classes.js?v=52';

const KEY = 'nz_party_v3';

export const AFFINITY = ['陌生', '相识', '相知', '信赖', '生死之交'];

export function loadParty() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!Array.isArray(raw)) return [];
    // 旧存档修补：clsName 空着的（早期招募写漏）按兵种表补回
    return raw.map((r) => (r.clsName ? r : { ...r, clsName: CLASSES[r.cls]?.name || '' }));
  } catch {
    return [];
  }
}

export function saveParty(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* 忽略 */
  }
}

/** 由战场单位生成队伍记录 */
export function recordFromUnit(u, avatar) {
  return {
    id: u.id,
    name: u.name,
    cls: u.cls,
    clsName: u.clsName || CLASSES[u.cls]?.name || '',
    lv: u.lv || 1,
    exp: u.exp || 0,
    stat: { ...u.stat },
    skills: (u.skills || []).slice(),
    items: (u.items || []).map((i) => ({ ...i })),
    bio: u.bio || '',
    avatar: avatar || null,
    affinity: 1,
    traits: ['天选之人'],
  };
}

export function heroRecord(hero, avatar) {
  return recordFromUnit(hero, avatar);
}

/** 保证队伍里有主角；每次进入都按当前开局刷新主角的名字/兵种/头像 */
export function ensureParty(hero, avatar) {
  let list = loadParty();
  if (hero) {
    const rec = recordFromUnit(hero, avatar);
    const i = list.findIndex((r) => r.id === rec.id);
    if (i >= 0) {
      // 名字、兵种、等级、属性以战场上的主角为准，好感/特技等保留
      const old = list[i];
      list[i] = { ...old, ...rec, affinity: old.affinity ?? rec.affinity, traits: old.traits || rec.traits };
    } else {
      list = [rec, ...list];
    }
  }
  if (list.length) saveParty(list);
  return list;
}

export function partyAvatar(rec, fallback) {
  return rec.avatar || fallback;
}

/**
 * 战后回写：把战场上的经验/等级/属性同步回队伍（只同步已经在队伍里的人）
 * 敌方、友军 NPC 不在队伍里，自然被跳过
 */
export function syncPartyFromUnits(units = []) {
  const list = loadParty();
  if (!list.length) return list;
  const index = new Map(list.map((r, i) => [r.id, i]));
  for (const u of units) {
    const i = index.get(u?.id);
    if (i === undefined) continue;
    const old = list[i];
    const rec = recordFromUnit(u, old.avatar);
    list[i] = { ...old, ...rec, affinity: old.affinity ?? rec.affinity, traits: old.traits || rec.traits };
  }
  saveParty(list);
  return list;
}

/** 新武将入队（按当前队伍等级给一个合适的起始等级，不直接搬数据库里的高等级） */
export function addPartyMember(base, lv = 1, avatar = null) {
  if (!base?.id) return null;
  const list = loadParty();
  if (list.some((r) => r.id === base.id)) return list.find((r) => r.id === base.id) || null;
  const def = { ...base, lv: Math.max(1, Math.round(lv)), exp: 0 };
  const rec = recordFromUnit(def, avatar);
  list.push(rec);
  saveParty(list);
  return rec;
}

/** 队伍平均等级 */
export function partyAvgLv(list = loadParty()) {
  if (!list.length) return 1;
  return list.reduce((s, r) => s + (r.lv || 1), 0) / list.length;
}