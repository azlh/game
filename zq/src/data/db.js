// 运行时数据库：启动时从 /api/db 读 data/db.json，写进现有的数据注册表
// 使用「就地修改」而不是重新导入，这样 engine 里已经拿到的 CLASSES / SKILLS 引用都会同步更新
// 读不到（file:// 打开、node 自测）就沿用 src/data 里的默认数据
import { CLASSES } from './classes.js?v=35';
import { SKILLS } from './skills.js?v=35';
import { SHU_UNITS, WEI_UNITS } from './roster.js?v=35';
import { MAPS } from './maps.js?v=35';

export let DB = null;

function replaceObject(target, source) {
  for (const k of Object.keys(target)) delete target[k];
  Object.assign(target, source);
}

function heroFromDb(h, db) {
  const byId = new Map(db.skills.map((s) => [s.id, s]));
  const cls = CLASSES[h.cls] || {};
  const unlock = (cls.unlock || [])
    .filter((u) => (u.lv ?? 0) <= h.lv)
    .map((u) => u.skillId);
  const skillIds = [...(h.skills || []), ...unlock];
  const skills = [...new Set(skillIds.map((id) => byId.get(id)?.key).filter(Boolean))];

  const itemById = new Map(db.items.map((i) => [i.id, i]));
  const items = (h.bag || [])
    .map((b) => {
      const it = itemById.get(b.itemId);
      return it ? { key: it.key, name: it.name, count: b.count ?? 1, desc: it.desc || '' } : null;
    })
    .filter(Boolean);

  return {
    id: h.key,
    name: h.name,
    cls: h.cls,
    lv: h.lv,
    leader: !!h.leader,
    x: h.x,
    y: h.y,
    stat: { ...h.stat },
    bio: h.bio || '',
    skills,
    items,
  };
}

/** 把 db 应用到运行时注册表（就地改） */
export function applyDb(db) {
  // ---- 兵种 ----
  const classes = {};
  for (const c of db.classes) {
    classes[c.key] = {
      key: c.key,
      name: c.name,
      tier: c.tier,
      weapon: c.weapon,
      weapons: c.weapons || [c.weapon],
      pattern: c.pattern,
      mov: c.mov,
      atkMod: c.atkMod,
      defMod: c.defMod,
      strat: c.strat || 1,
      promote: c.promote || [],
      from: c.from || [],
      block: c.block || [],
      desc: c.desc || '',
      unlock: c.unlock || [],
    };
  }
  replaceObject(CLASSES, classes);

  // ---- 技能 ----
  const skills = {};
  for (const s of db.skills) {
    skills[s.key] = {
      key: s.key,
      name: s.name,
      element: s.element,
      kind: s.kind,
      tier: s.tier || 0,
      lv: s.lv ?? 1,
      classes: s.classes === 'any' ? 'any' : s.classes || 'any',
      mp: s.mp || 0,
      power: s.power || 0,
      chance: s.chance || 0,
      turns: s.turns ?? 2,
      reach: s.reach ?? 2,
      radius: s.radius || 0,
      drain: s.drain || 0,
      status: s.status || null,
      statuses: (s.statuses || []).map((x) => ({ ...x })),
      target: s.target || 'enemy',
      note: s.note || '',
    };
  }
  replaceObject(SKILLS, skills);

  // ---- 武将 ----
  const shu = db.heroes.filter((h) => h.faction === 'shu').map((h) => heroFromDb(h, db));
  const wei = db.heroes.filter((h) => h.faction === 'wei').map((h) => heroFromDb(h, db));
  SHU_UNITS.length = 0;
  SHU_UNITS.push(...shu);
  WEI_UNITS.length = 0;
  WEI_UNITS.push(...wei);

  // ---- 战局 ----
  const m = db.maps[0];
  if (m) {
    const def = {
      id: m.key,
      name: m.name,
      intro: m.intro || '',
      maxTurns: m.maxTurns || 60,
      rows: m.rows.slice(),
      sides: [
        { faction: 'shu', units: SHU_UNITS },
        { faction: 'wei', units: WEI_UNITS },
      ],
    };
    MAPS.length = 0;
    MAPS.push(def);
  }

  DB = db;
  return db;
}

/** 启动时调用；失败返回 null（用默认数据） */
export async function loadDb() {
  try {
    const res = await fetch('/api/db', { cache: 'no-store' });
    if (!res.ok) return null;
    const db = await res.json();
    if (!db || !Array.isArray(db.classes) || !Array.isArray(db.skills)) return null;
    return applyDb(db);
  } catch {
    return null;
  }
}






