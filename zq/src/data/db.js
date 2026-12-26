// 运行时数据库：启动时从 /api/db 读 data/db.json，写进现有的数据注册表
// 使用「就地修改」而不是重新导入，这样 engine 里已经拿到的 CLASSES / SKILLS 引用都会同步更新
// 读不到（file:// 打开、node 自测）就沿用 src/data 里的默认数据
import { CLASSES } from './classes.js?v=52';
import { SKILLS } from './skills.js?v=52';
import { SHU_UNITS, WEI_UNITS } from './roster.js?v=52';
import { applyMapDb } from './maps.js?v=52';

export let DB = null;

function replaceObject(target, source) {
  for (const k of Object.keys(target)) delete target[k];
  Object.assign(target, source);
}

/** db 记录（武将 wj / 敌将 dj 通用）→ 战场单位定义 */
function unitBuilder(db) {
  const skillById = new Map(db.skills.map((s) => [s.id, s]));
  const itemById = new Map(db.items.map((i) => [i.id, i]));
  return (h) => {
    const cls = CLASSES[h.cls] || {};
    const unlock = (cls.unlock || [])
      .filter((u) => (u.lv ?? 0) <= h.lv)
      .map((u) => u.skillId);
    const skillIds = [...(h.skills || []), ...unlock];
    const skills = [...new Set(skillIds.map((id) => skillById.get(id)?.key).filter(Boolean))];

    const items = (h.bag || [])
      .map((b) => {
        const it = itemById.get(b.itemId);
        return it ? { key: it.key, name: it.name, count: b.count ?? 1, desc: it.desc || '' } : null;
      })
      .filter(Boolean);

    const unit = {
      id: h.key,
      name: h.name,
      cls: h.cls,
      lv: h.lv,
      leader: !!h.leader,
      stat: { ...h.stat },
      bio: h.bio || '',
      skills,
      items,
    };
    // 老档案里武将自带坐标的，兼容一下；新档案按战局的 spawns 摆位
    if (Number.isFinite(h.x) && Number.isFinite(h.y)) {
      unit.x = h.x;
      unit.y = h.y;
    }
    return unit;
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

  // ---- 武将 wj（我方）/ 敌将 dj（敌方）----
  const build = unitBuilder(db);
  const shuById = new Map();
  for (const h of db.heroes) shuById.set(h.id, build(h));
  SHU_UNITS.length = 0;
  SHU_UNITS.push(...shuById.values());

  // 兼容旧档案：没有 dj 表时，敌方还是从 heroes 里按 faction 挑
  const enemyRecs = Array.isArray(db.dj) ? db.dj : db.heroes.filter((h) => h.faction === 'wei');
  const weiById = new Map();
  for (const h of enemyRecs) weiById.set(h.id, build(h));
  WEI_UNITS.length = 0;
  WEI_UNITS.push(...weiById.values());

  // ---- 战局：所有 db.maps 都进 MAPS（灵山也在里面，引用原地更新）----
  applyMapDb(db.maps, { shu: shuById, wei: weiById });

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
