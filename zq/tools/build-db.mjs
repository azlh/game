// 把当前 src/data/*.js 的默认数据导出成 data/db.json（初始档案）
// 用法：node tools/build-db.mjs
// 之后所有增删改都在调试界面 / data/db.json 里做，这个脚本只在需要覆盖回默认时才跑
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CLASSES, WEAPONS, PATTERNS } from '../src/data/classes.js';
import { SKILLS } from '../src/data/skills.js';
import { SHU_UNITS, WEI_UNITS } from '../src/data/roster.js';
import { MAPS } from '../src/data/maps.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const pad = (n) => String(n).padStart(3, '0');

// ---------- 兵种 ----------
const classes = Object.values(CLASSES).map((c, i) => ({
  id: `bz${pad(i + 1)}`,
  key: c.key,
  name: c.name,
  tier: c.tier,
  weapon: c.weapon,
  weapons: (c.weapons || [c.weapon]).slice(),
  pattern: c.pattern || 'cross',
  mov: c.mov,
  atkMod: c.atkMod,
  defMod: c.defMod,
  strat: c.strat || 1,
  promote: (c.promote || []).slice(),
  from: (c.from || []).slice(),
  block: (c.block || []).slice(),
  desc: c.desc || '',
  // 每级解锁的技能（技能 id），默认空，由调试界面绑定
  unlock: [],
}));

// ---------- 技能 ----------
const skills = Object.values(SKILLS).map((s, i) => ({
  id: `jn${pad(i + 1)}`,
  key: s.key,
  name: s.name,
  element: s.element,
  kind: s.kind,
  tier: s.tier || 0,
  lv: s.lv ?? 1,
  classes: Array.isArray(s.classes) ? s.classes.slice() : s.classes || 'any',
  mp: s.mp ?? 0,
  power: s.power ?? 0,
  chance: s.chance ?? 0,
  turns: s.turns ?? 2,
  reach: s.reach ?? 2,
  radius: s.radius ?? 0,
  drain: s.drain ?? 0,
  status: s.status || '',
  statuses: s.statuses ? JSON.parse(JSON.stringify(s.statuses)) : [],
  target: s.target || 'enemy',
  note: s.note || '',
}));

// ---------- 装备 / 道具 ----------
const items = [];
let zbN = 0;
let djN = 0;
for (const w of Object.values(WEAPONS)) {
  items.push({
    id: `zb${pad(++zbN)}`,
    key: w.key,
    name: w.name,
    kind: 'equip',
    slot: 'weapon',
    weapon: w.key,
    atk: 0,
    def: 0,
    mov: 0,
    desc: `武器：${w.name}（默认攻击范围 ${PATTERNS[w.pattern]?.glyph || '十'}）`,
  });
}
for (const p of [
  ['armor', '护甲', 'def', '提升防御'],
  ['mount', '坐骑', 'mov', '提升移动'],
  ['trinket', '饰品', 'luck', '提升幸运'],
]) {
  items.push({
    id: `zb${pad(++zbN)}`,
    key: p[0],
    name: p[1],
    kind: 'equip',
    slot: p[2] === 'def' ? 'armor' : p[2] === 'mov' ? 'mount' : 'trinket',
    weapon: '',
    atk: 0,
    def: 0,
    mov: 0,
    desc: `${p[3]}（未实装效果）`,
  });
}
const DEFAULT_ITEMS = [
  { key: 'zhuanzhi', name: '专职要义', count: 2, desc: '初始兵种 Lv20 时转职为中级兵种' },
  { key: 'jingtong', name: '精通总纲', count: 1, desc: '中级兵种 Lv40 时转职为高级兵种' },
  { key: 'yaoshang', name: '伤药', count: 3, desc: '恢复少量活力（暂未开放使用）' },
  { key: 'xingshen', name: '醒神散', count: 2, desc: '解除混乱/麻痹（暂未开放使用）' },
];
for (const d of DEFAULT_ITEMS) {
  items.push({
    id: `dj${pad(++djN)}`,
    key: d.key,
    name: d.name,
    kind: 'item',
    slot: '',
    weapon: '',
    atk: 0,
    def: 0,
    mov: 0,
    count: d.count,
    desc: d.desc,
  });
}

// ---------- 武将 ----------
const skillKeyToId = new Map(skills.map((s) => [s.key, s.id]));
const itemKeyToId = new Map(items.map((i) => [i.key, i.id]));
const toRecord = (u) => ({
  name: u.name,
  cls: u.cls,
  lv: u.lv,
  leader: !!u.leader,
  stat: { ...u.stat },
  bio: u.bio || '',
  skills: u.skills === 'ALL' ? skills.map((s) => s.id) : (u.skills || []).map((k) => skillKeyToId.get(k)).filter(Boolean),
  bag: (u.items || []).map((it) => ({ itemId: itemKeyToId.get(it.key), count: it.count })),
});

const heroes = SHU_UNITS.map((u, i) => ({ id: `wj${pad(i + 1)}`, key: u.id, ...toRecord(u) }));

// 敌将：默认收编灵山那张图的敌方
const lingshan = MAPS.find((m) => m.id === 'lingshan');
const enemyUnits = lingshan?.sides.find((s) => s.faction === 'wei')?.units || [];
const enemies = enemyUnits.map((u, i) => ({ id: `dj${101 + i}`, key: u.id, ...toRecord(u) }));

// ---------- 战局 ----------
const maps = MAPS.map((m, i) => ({
  id: `zj${pad(i + 1)}`,
  key: m.id,
  name: m.name,
  intro: m.intro || '',
  maxTurns: m.maxTurns || 60,
  ...(m.goals ? { goals: m.goals.slice() } : {}),
  rows: m.rows.slice(),
  deploy: {
    shu: (m.deploy?.shu || []).slice(),
    wei: (m.deploy?.wei || []).slice(),
  },
  spawns: { shu: [], wei: [] },
}));

const db = {
  version: 2,
  updatedAt: new Date().toISOString(),
  meta: {
    note: 'ID 规则：bz 兵种 / jn 技能 / zb 装备 / dj 道具 / wj 武将 / zj 战局 / dj1xx 敌将',
    spawns: "战局.spawns.{shu,wei} = [{ref:'wj001'|'dj101', x, y}]，默认出场位置",
    deploy: '战局.deploy.{shu,wei} = 与地形同尺寸的 0/1 行，1 = 开战前可以把人摆在这一格',
  },
  classes,
  skills,
  items,
  heroes,
  dj: enemies,
  maps,
};

const out = path.join(ROOT, 'data');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'db.json'), JSON.stringify(db, null, 2), 'utf8');
fs.writeFileSync(path.join(out, 'db.orig.json'), JSON.stringify(db, null, 2), 'utf8');
console.log(
  `db.json 写出：兵种 ${classes.length} / 技能 ${skills.length} / 装备道具 ${items.length} / 武将 ${heroes.length} / 敌将 ${enemies.length} / 战局 ${maps.length}`
);