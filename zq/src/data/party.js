// 队伍数据：小世界与战场共用，存在 localStorage
const KEY = 'nz_party_v3';

export const AFFINITY = ['陌生', '相识', '相知', '信赖', '生死之交'];

export function loadParty() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    return Array.isArray(raw) ? raw : [];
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
    clsName: u.clsName || '',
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