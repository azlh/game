// ============================================================
// 设定文档导出器：把游戏里的所有设定抽成一份 JSON
// 由 tools/design-doc.py 调用（python tools/design-doc.py 一条命令搞定）
// 数据源：data/db.json + src/data/* + src/config.js + src/view/story.js 台词
// ============================================================
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

import db from '../data/db.json' with { type: 'json' };
import { CHAPTERS, DAYS_NOTE } from '../src/data/council.js';
import { SECTIONS, RECRUIT_NAMES } from '../src/data/chapter1.js';
import { CH1_PACE, LEVEL, EXP_GAIN, expNeedOf, enemyLvFor } from '../src/data/balance.js';
import { SKILLS, ELEMENTS, TIER_NAME } from '../src/data/skills.js';
import { CLASSES, WEAPONS, PATTERNS } from '../src/data/classes.js';
import { QUEST_DEFS, KIND_NAME } from '../src/data/quests.js';
import { ACHIEVEMENTS } from '../src/data/achievements.js';
import { ROOMS, NPCS, HOME_CELL, COLS, ROWS } from '../src/data/estate.js';
import { KINDS, KIND_ORDER } from '../src/data/bag.js';
import { MATERIAL } from '../src/data/luoshu.js';
import { STATUS } from '../src/engine/status.js';
import * as cfg from '../src/config.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(resolve(ROOT, p), 'utf8');

// ---- 版本号：从 index.html 里抓 ?v=NN ----
const indexHtml = read('index.html');
const version = (indexHtml.match(/\?v=(\d+)/) || [])[1] || '?';

// ---- 名字表 ----
const clsName = Object.fromEntries(db.classes.map((c) => [c.key, c.name]));
const weaponNameOf = {};
for (const it of db.items) if (it.slot === 'weapon' && it.weapon) weaponNameOf[it.weapon] = it.name;
for (const [k, w] of Object.entries(WEAPONS)) if (!weaponNameOf[k]) weaponNameOf[k] = w.name || k;
const skillName = Object.fromEntries(Object.entries(SKILLS).map(([k, s]) => [k, s.name]));
const heroKeyName = Object.fromEntries(db.heroes.map((h) => [h.key, h.name]));
const nameOfKey = (k) => RECRUIT_NAMES[k] || heroKeyName[k] || k;
const itemName = {};
for (const it of db.items) itemName[it.id] = it.name;
const statusName = {};
for (const [k, v] of Object.entries(STATUS || {})) statusName[k] = v.name || k;
const elementName = Object.fromEntries(Object.entries(ELEMENTS).map(([k, e]) => [k, e.name]));
// 地形 / 天气 key → 中文（技能表里的 boost / weaken 用的是这两种 key）
const tokenName = {};
for (const t of Object.values(cfg.TERRAIN)) tokenName[t.key] = t.name;
for (const w of cfg.WEATHERS) tokenName[w.key] = w.name;
const terrainOrWeatherName = (k) => tokenName[k] || k;
const KIND_OF_SKILL = {
  damage: '伤害', heal: '回血', mp: '回精力', buff: '增益', debuff: '减益',
  cleanse: '驱散', utility: '特殊',
};
const TARGET_NAME = { enemy: '敌人', ally: '友军', self: '自己' };
const arr = (v) => (Array.isArray(v) ? v : v == null || v === '' ? [] : [v]);

// ---- 章节：把 council 的 CHAPTERS 展平成一行一节 ----
const sections = [];
for (const ch of CHAPTERS) {
  for (const s of ch.sections) {
    const pace = CH1_PACE[s.id] || {};
    sections.push({
      章: `${ch.name} · ${ch.title}`,
      节: s.no,
      标题: s.title,
      战役: s.battle,
      年代: s.year,
      地图key: s.mapKey,
      回合上限: s.maxTurns,
      前置: s.req ? nameOfKey(s.req) : '',
      友军: s.ally ? `${s.ally.name}（${clsName[s.ally.cls] || s.ally.cls} Lv${s.ally.lv}）` : '',
      救援条件: s.rescue ? `已结识${nameOfKey(s.rescue.req)}才能救下` : '',
      目标: (s.goals || []).join(' / ') || s.aim || '',
      剧情: s.brief || '',
      敌方构成: (s.forces || []).map((f) => `${f.name}×${f.count}${f.leader ? '（主将）' : ''}`).join('、'),
      敌军总数: (s.forces || []).reduce((n, f) => n + (f.count || 1), 0),
      建议Lv: pace.expectLv ?? '',
      敌基准Lv: pace.enemyLv ?? '',
      通关经验: pace.clearExp ?? '',
      失败经验: pace.failExp ?? '',
      奖励: s.reward?.recruit ? `招揽 ${nameOfKey(s.reward.recruit)}` : '',
      胜利台词: (s.winText || []).join('\n'),
      失败台词: (s.loseText || []).join('\n'),
    });
  }
}

// ---- 人物集 ----
const heroes = db.heroes.map((h) => ({
  ID: h.id,
  键: h.key,
  姓名: h.name,
  兵种: clsName[h.cls] || h.cls,
  兵种key: h.cls,
  等级: h.lv,
  主将: h.leader ? '是' : '',
  武: h.stat?.wu ?? '',
  智: h.stat?.zhi ?? '',
  体: h.stat?.ti ?? '',
  敏: h.stat?.min ?? '',
  性: h.stat?.xing ?? '',
  德: h.stat?.le ?? '',
  技能: arr(h.skills).map((k) => `${skillName[k] || k}(${k})`).join('、'),
  道具: arr(h.bag).map((b) => `${itemName[b.itemId] || b.itemId}×${b.count}`).join('、'),
  列传: h.bio || '',
}));
const foes = db.dj.map((h) => ({
  ID: h.id, 键: h.key, 姓名: h.name, 兵种: clsName[h.cls] || h.cls, 等级: h.lv,
  武: h.stat?.wu, 智: h.stat?.zhi, 体: h.stat?.ti, 敏: h.stat?.min, 性: h.stat?.xing, 德: h.stat?.le,
  技能: arr(h.skills).map((k) => skillName[k] || k).join('、'),
  列传: h.bio || '',
}));

// ---- 兵种 ----
const classes = db.classes.map((c) => ({
  ID: c.id, key: c.key, 名称: c.name, 层级: c.tier,
  默认武器: weaponNameOf[c.weapon] || c.weapon,
  可持武器: arr(c.weapons).map((w) => weaponNameOf[w] || w).join('、'),
  攻击图案: PATTERNS[c.pattern]
    ? `${c.pattern} ${PATTERNS[c.pattern].glyph}（${PATTERNS[c.pattern].text}）`
    : `${c.pattern}（按武器决定射程）`,
  移动: c.mov, 攻击系数: c.atkMod, 防御系数: c.defMod, 策略系数: c.strat,
  可转职至: arr(c.promote).map((k) => clsName[k] || k).join('、'),
  由谁转来: arr(c.from).map((k) => clsName[k] || k).join('、'),
  不可进入地形: arr(c.block).map((t) => cfg.TERRAIN[t]?.name || t).join('、'),
  描述: c.desc || '',
}));

// ---- 技能 ----
const skills = Object.values(SKILLS).map((s) => ({
  ID: s.id || '', key: s.key, 名称: s.name,
  八卦: elementName[s.element] || s.element,
  类型: KIND_OF_SKILL[s.kind] || s.kind,
  分级: TIER_NAME[s.tier] ?? s.tier,
  解锁等级: s.lv,
  可用兵种: arr(s.classes).map((k) => clsName[k] || k).join('、'),
  精力: s.mp, 倍率: s.power, 附加率: s.chance, 持续回合: s.turns,
  射程: s.reach, 范围半径: s.radius, 吸血: s.drain,
  主状态: s.status ? (statusName[s.status] || s.status) : '',
  复合状态: arr(s.statuses).map((x) => {
    if (typeof x === 'string') return statusName[x] || x;
    const nm = statusName[x.id] || x.id || '';
    return [nm, x.mag ? `强度${x.mag}` : '', x.chance ? `概率${Math.round(x.chance * 100)}%` : '']
      .filter(Boolean).join(' ');
  }).join('、'),
  目标: TARGET_NAME[s.target] || s.target,
  地形加成: arr(s.boost).map(terrainOrWeatherName).join('、'),
  地形削弱: arr(s.weaken).map(terrainOrWeatherName).join('、'),
  说明: s.note || '',
}));

// ---- 道具 ----
const items = db.items.map((i) => ({
  ID: i.id, key: i.key, 名称: i.name,
  分类: KINDS[i.kind] || i.kind, 装备位: i.slot || '',
  武器: i.weapon ? (weaponNameOf[i.weapon] || i.weapon) : '',
  攻: i.atk ?? '', 防: i.def ?? '', 移: i.mov ?? '',
  说明: i.desc || '',
}));

// ---- 地图 ----
const tileCount = (map, ch) => map.rows.join('').split('').filter((c) => c === ch).length;
const maps = db.maps.map((m) => {
  const deployS = (m.deploy?.shu || []).join('').split('').filter((c) => c === '1').length;
  const deployW = (m.deploy?.wei || []).join('').split('').filter((c) => c === '1').length;
  const forces = (m.forces || []).map((f) => `${f.name}×${f.count}${f.leader ? '(主将)' : ''}`).join('、');
  return {
    ID: m.id, key: m.key, 名称: m.name,
    尺寸: `${m.rows?.[0]?.length || 0} 列 × ${m.rows?.length || 0} 行`,
    回合上限: m.maxTurns,
    目标: (m.goals || []).join(' / '),
    入场文本: m.intro || '',
    我方出生区格数: deployS || (m.spawns?.shu?.length ?? 0),
    敌方出生区格数: deployW,
    我方默认站位: (m.spawns?.shu || []).length,
    敌方默认站位: (m.spawns?.wei || []).length,
    敌将构成: forces,
    妖兽池: m.beasts ? m.beasts.pool.join('、') : '',
    妖兽参数: m.beasts ? `数量=出战人数×${m.beasts.perParty}，等级=队伍平均Lv×${m.beasts.lvScale ?? 1}` : '',
    山道通道: (m.channels || []).map((c) => `${c.name}(${c.x},${c.y})${c.to ? '→' + c.to : ''}`).join('；'),
    桥面格数: tileCount(m, '='),
    山道格数: tileCount(m, 'p'),
    树林格数: tileCount(m, 'f'),
    山丘格数: tileCount(m, '^'),
    水域格数: tileCount(m, '~'),
  };
});

// ---- 数值 ----
const STAT_ROWS = [
  ['活力(HP)上限', 'hpBase + 体质 × hpPerTi', `${cfg.STAT.hpBase} + 体质 × ${cfg.STAT.hpPerTi}`],
  ['精力(MP)上限', 'mpBase + 智力 × mpPerZhi', `${cfg.STAT.mpBase} + 智力 × ${cfg.STAT.mpPerZhi}`],
  ['信心上限', 'moraleBase + 乐观 × moralePerLe', `${cfg.STAT.moraleBase} + 乐观 × ${cfg.STAT.moralePerLe}`],
  ['物理攻击', '武力 × atkPerWu × 兵种攻击系数', `武力 × ${cfg.STAT.atkPerWu} × atkMod`],
  ['策略攻击', '智力 × stratPerZhi × 兵种策略系数', `智力 × ${cfg.STAT.stratPerZhi} × strat`],
  ['防御', '体质 × defPerTi × 兵种防御系数', `体质 × ${cfg.STAT.defPerTi} × defMod`],
  ['等级成长', '每级属性 +4%（线性）', `g = 1 + (Lv-1) × ${cfg.STAT.lvGrowth}`],
];
const COMBAT_ROWS = Object.entries(cfg.COMBAT).map(([k, v]) => [`COMBAT.${k}`, String(v)]);
const MUL_ROWS = Object.entries(cfg.MUL).map(([k, v]) => [`MUL.${k}`, String(v)]);
const EXP_TABLE = [];
for (let lv = 1; lv <= 20; lv++) {
  EXP_TABLE.push({ 等级: lv, 本级所需经验: expNeedOf(lv), 累计到本级: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].slice(0, lv - 1).reduce((n, l) => n + expNeedOf(l), 0) });
}
const ENEMY_LV = [];
for (let lv = 1; lv <= 10; lv++) {
  ENEMY_LV.push({
    等级: lv,
    敌武: 8 + Math.round(lv * 1.2), 敌智: 8 + lv, 敌体: 6 + lv, 敌敏: 8 + lv, 敌性: 8 + lv, 敌德: 8 + lv,
    友武: 9 + lv, 友智: 10 + lv * 2, 友体: 10 + lv * 2, 友敏: 9 + lv, 友性: 9 + lv, 友德: 12 + lv,
    追级后敌Lv: enemyLvFor('ch1s6', lv),
  });
}

// ---- 台词抽取：story.js / estateDialogue.js ----
function blocksOf(src) {
  const out = [];
  for (let i = 0; i < src.length; i++) {
    if (src[i] !== '{') continue;
    let depth = 0;
    for (let j = i; j < src.length; j++) {
      if (src[j] === '{') depth++;
      else if (src[j] === '}') { depth--; if (depth === 0) { out.push(src.slice(i, j + 1)); break; } }
    }
  }
  return out;
}
const unq = (s) => s.replace(/\\'/g, "'").replace(/`/g, '').replace(/\$\{N\}/g, '主角');
function field(block, name) {
  const re = new RegExp(`\\b${name}:\\s*(?:'((?:[^'\\\\]|\\\\.)*)'|\`([^\`]*)\`|([a-zA-Z0-9_.]+))`);
  const m = block.match(re);
  if (!m) return '';
  const v = unq((m[1] ?? m[2] ?? m[3] ?? '')).trim();
  return v === 'null' ? '' : v;
}
// 只取块里第一个嵌套 { 之前的部分当标量字段，避免把子选项的台词算到父块上
const scalarOf = (b) => {
  const nested = b.indexOf('{', 1);
  return nested > 0 ? b.slice(0, nested) : b;
};
function scrape(src, sceneHint) {
  const rows = [];
  const seen = new Set();
  for (const b of blocksOf(src)) {
    if (b.length > 900) continue;
    const head = scalarOf(b);
    const text = field(head, 'text');
    const label = field(head, 'label');
    const mark = field(head, 'mark');
    if (!text && !label) continue;
    const who = field(head, 'who');
    const row = {
      场景: sceneHint(b),
      说话人: who ? ({ lm: '龙马', sg: '神龟', me: '主角', friend: '陆晨', lib: '图书管理员' }[who] || who)
        : (text.startsWith('（') ? '旁白' : ''),
      台词: text || `〔选项〕${label}`,
      选项跳转: label ? (field(head, 'to') ? `→ ${field(head, 'to')}` : '') : '',
      背景: field(head, 'bg'),
      好感: field(head, 'favor'),
    };
    const key = `${row.场景}|${row.说话人}|${row.台词}|${row.选项跳转}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push(row);
  }
  return rows;
}
const storySrc = read('src/view/story.js');
const bgName = { black: '黑屏', room: '房间', library: '图书馆', shelf: '书架区', void: '小世界', battle: '战场' };
const storyLines = scrape(storySrc, (b) => bgName[field(b, 'bg')] || '序章');
const estateSrc = read('src/data/estateDialogue.js');
function sceneOfFn(src) {
  const marks = [...src.matchAll(/export function (\w+)\(/g)].map((m) => ({ name: m[1], at: m.index }));
  return (b) => {
    const pos = src.indexOf(b);
    let name = '对话';
    for (const m of marks) if (m.at <= pos) name = m.name;
    return ({ lmScript: '龙马对话', sgScript: '神龟对话', hallScript: '议事堂', houseScript: '宅邸修缮' })[name] || name;
  };
}
const estateLines = scrape(estateSrc, sceneOfFn(estateSrc));

// ---- 小世界 ----
const grid = [];
for (let r = 1; r <= ROWS; r++) {
  const row = [];
  for (let c = 1; c <= COLS; c++) {
    const room = ROOMS.find((m) => r >= m.r && r < m.r + (m.rh || 1) && c >= m.c && c < m.c + (m.cw || 1));
    const npc = NPCS.find((n) => n.r === r && n.c === c);
    const home = r === HOME_CELL.r && c === HOME_CELL.c ? '★' : '';
    row.push(`${room ? room.name : '（空白）'}${npc ? '·' + npc.name : ''}${home}`);
  }
  grid.push({ 行: r, ...Object.fromEntries(row.map((v, i) => [`${r},${i + 1}`, v])) });
}
const rooms = ROOMS.map((m) => ({
  区块: m.name, 起始格: `${m.r},${m.c}`,
  覆盖: `${m.rh || 1} 行 × ${m.cw || 1} 列`,
  交互: ({ save: '系统菜单（存档）', progress: '进度界面', store: '仓库界面', council: '议事堂', battle: '通往灵山战场' })[m.act] || '仅文本提示',
  可进入: m.locked ? '否（年久失修）' : '是',
  任务: m.task === 'repair' ? '修缮住房（支线）' : '',
  提示文本: m.info || (m.locked ? '房屋年久失修无法住人，也许可以修复？' : ''),
}));

// ---- 任务 / 成就 / 地形 / 天气 ----
const quests = QUEST_DEFS.map((q) => ({
  任务ID: q.id, 类型: KIND_NAME[q.kind] || q.kind, 名称: q.name,
  接取人: q.giver === 'lm' ? '龙马（主线）' : q.giver === 'sg' ? '神龟（支线）' : q.giver,
  介绍: q.intro || '',
  分点: (q.steps || []).map((s, i) => `${i + 1}. ${s.text}`).join('\n'),
}));
const terrains = Object.values(cfg.TERRAIN).map((t) => ({
  符号: Object.keys(cfg.TERRAIN).find((k) => cfg.TERRAIN[k] === t),
  名称: t.name, key: t.key, 移动消耗: t.cost, 防御加成: `${t.def}%`,
  配色: t.color,
}));

const out = {
  meta: {
    title: '逆转英杰传 · 游戏设定总表',
    version: `v${version}`,
    generatedAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
    dbVersion: db.version,
    dbUpdatedAt: db.updatedAt,
    counts: {
      classes: db.classes.length, skills: db.skills.length, items: db.items.length,
      heroes: db.heroes.length, dj: db.dj.length, maps: db.maps.length,
      sections: sections.length, quests: QUEST_DEFS.length, achievements: ACHIEVEMENTS.length,
      rooms: ROOMS.length,
    },
  },
  sections, heroes, foes, classes, skills, items, maps,
  numbers: {
    STAT_ROWS, COMBAT_ROWS, MUL_ROWS, EXP_TABLE, ENEMY_LV,
    LEVEL, EXP_GAIN, CH1_PACE, MAX_TURNS: cfg.MAX_TURNS, TILE: cfg.TILE,
    PROMOTE_LV: cfg.PROMOTE_LV, LEADER_DEFEAT_ENDS: cfg.LEADER_DEFEAT_ENDS,
    COUNTER: cfg.COUNTER, WEATHER_CHANGE: cfg.WEATHER_CHANGE,
    weathers: cfg.WEATHERS,
  },
  storyLines, estateLines, grid, rooms,
  quests, achievements: ACHIEVEMENTS.map((a) => ({ ID: a.id, 名称: a.name, 说明: a.desc, 图标: a.icon })),
  terrains, kinds: { KINDS, KIND_ORDER }, luoMaterial: MATERIAL, daysNote: DAYS_NOTE,
  npcs: NPCS.map((n) => ({ 角色: n.name, id: n.id, 格子: `${n.r},${n.c}`, 头像: n.pic })),
  sources: ['data/db.json', 'src/config.js', 'src/data/balance.js', 'src/data/chapter1.js',
    'src/data/classes.js', 'src/data/skills.js', 'src/data/quests.js', 'src/data/estate.js',
    'src/data/estateDialogue.js', 'src/data/council.js', 'src/data/luoshu.js',
    'src/data/achievements.js', 'src/view/story.js'],
};

const target = resolve(ROOT, 'tools/_design.json');
writeFileSync(target, JSON.stringify(out), 'utf8');
console.log(JSON.stringify({
  ok: true, out: target, bytes: statSync(target).size,
  version: out.meta.version, counts: out.meta.counts,
  storyLines: storyLines.length, estateLines: estateLines.length,
}));


