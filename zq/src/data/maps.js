import { SHU_UNITS, WEI_UNITS } from './roster.js?v=52';

// 地图用字符绘画，每个字符一格（见 config.js 的 TERRAIN 表）
//  . 平地   , 道路   f 树林   ^ 山丘   s 沙漠   ~ 水域   M 高山   = 桥面   C 城镇   v 村落   c 营寨
const ROWS = [
  '..ff....M~~..C..',
  '..ff,....~~.^^..',
  '...,,,...~~.^^..',
  '.^^,,,,..~~.....',
  '.^^..,,..~~..ff.',
  '.....,,..~~..ff.',
  '......,,,==,,...',
  '..ff..,,.~~,,...',
  '..ff..,,.~~,,...',
  '......,,.~~,,...',
  '.^^...,,.~~,,sss',
  '..C..v,,.~~,,ssc',
];


// ---------- 灵山：四合院外的山道，四只灵兽 ----------
const LINGSHAN_ROWS = [
  'MMMM..ff....^^....ff..',
  'MM...ff.....,,.....ff.',
  'M..ff.......,,....^^..',
  '...ff....,,,,,,......f',
  '..^^.....,,,..,,....ff',
  '..^^.....,,,..,,.....f',
  '....ff....,,,,,,,.....',
  '....ff...,,,,,,,,,,...',
  '.........~~~..,,,.....',
  '........~~~~..,,,.....',
  '...vv...~~~~..,,,.....',
  '...vv....===..,,,.....',
  '..........~~...,,,....',
  '....ff....~~...,,,....',
  '....ff.........,,,..^^',
  '...............,,,..^^',
];

const BEAST_STAT = { wu: 18, zhi: 10, ti: 30, min: 16, xing: 14, le: 12 };

// 灵兽：职业统一哨兵
const beast = (id, name, lv, x, y, skills) => ({
  id,
  name,
  cls: 'scout',
  lv,
  x,
  y,
  stat: { ...BEAST_STAT },
  skills,
  items: [],
  bio: '河图洛书小世界里游荡的灵兽，守着灵山的山门，不许外人越过。',
});

// 灵山只有主角一人（出征前由战斗准备按队伍列表填入）
// 初始状态：步兵 Lv1、只会最基础的一手、背包空
const LINGSHAN_SHU = [
  {
    id: 'hero',
    name: '主角',
    cls: 'infantry',
    lv: 1,
    leader: true,
    x: 3,
    y: 13,
    stat: { wu: 12, zhi: 10, ti: 12, min: 10, xing: 10, le: 12 },
    skills: ['jnl'],
    items: [],
    bio: '从书架底下被卷进小世界的人。',
  },
];

const LINGSHAN_BEASTS = [
  beast('beast-qinglong', '青龙灵兽', 20, 18, 4, ['tuxi', 'rally']),
  beast('beast-baihu', '白虎灵兽', 21, 19, 7, ['xianxue', 'rally']),
  beast('beast-zhuque', '朱雀灵兽', 21, 15, 11, ['baozha', 'rally']),
  beast('beast-xuanwu', '玄武灵兽', 22, 18, 14, ['dingxin', 'rally']),
];

/** 以若干点为中心铺一块方形区域，返回与地形同尺寸的 0/1 行 */
function zoneRows(rows, pts, r = 1) {
  const w = rows[0].length;
  const grid = rows.map(() => new Array(w).fill('0'));
  for (const p of pts) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const x = p.x + dx;
        const y = p.y + dy;
        if (grid[y] && grid[y][x] !== undefined) grid[y][x] = '1';
      }
    }
  }
  return grid.map((c) => c.join(''));
}

// 出生点区域默认值（和 data/db.json 里的一致，file:// 打开时也用这套）
const LINGSHAN_SHU_ZONE = zoneRows(LINGSHAN_ROWS, [{ x: 2, y: 14 }], 1);
const LINGSHAN_WEI_ZONE = zoneRows(LINGSHAN_ROWS, LINGSHAN_BEASTS.map((b) => ({ x: b.x, y: b.y })), 1);

const XINYE_MAP = {
  id: 'xinye',
  key: 'xinye',
  name: '新野前哨',
  intro: '刘备军据守新野，曹操先锋自东岸压境。夺取木桥，击破敌军主将。',
  maxTurns: 60,
  rows: ROWS,
  // 没画区域 = 全图随便摆；spawns = 各战局的默认出场位置（ref 指向 db 的 wj / dj）
  deploy: { shu: [], wei: [] },
  spawns: { shu: [], wei: [] },
  sides: [
    { faction: 'shu', units: SHU_UNITS },
    { faction: 'wei', units: WEI_UNITS },
  ],
};

const LINGSHAN_DEF = {
  id: 'lingshan',
  key: 'lingshan',
  name: '灵山',
  intro: '四合院外，云海翻涌。四只灵兽守住山门，须得逐个击破。',
  maxTurns: 60,
  goals: [
    '击破山门四兽：青龙 · 白虎 · 朱雀 · 玄武。',
    '主角阵亡即战役失败；四兽全灭则山门开启。',
  ],
  rows: LINGSHAN_ROWS,
  deploy: { shu: LINGSHAN_SHU_ZONE, wei: LINGSHAN_WEI_ZONE },
  spawns: { shu: [], wei: [] },
  channels: [],
  beasts: null,
  sides: [
    { faction: 'shu', units: LINGSHAN_SHU },
    { faction: 'wei', units: LINGSHAN_BEASTS },
  ],
};

export const MAPS = [XINYE_MAP, LINGSHAN_DEF];

// 注意：applyMapDb 就地改这个对象，所以引用一直有效
export const LINGSHAN_MAP = LINGSHAN_DEF;

/** 某一边的出生点区域；null = 没限制（全图可摆） */
export function deployCells(mapDef, side) {
  const rows = mapDef?.deploy?.[side];
  if (!Array.isArray(rows) || !rows.length) return null;
  const out = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === '1') out.push({ x, y });
  });
  return out.length ? out : null;
}

function normDeploy(deploy, rows) {
  const h = rows.length || 0;
  const w = rows[0]?.length || 0;
  const side = (src) => {
    if (!Array.isArray(src) || !src.length) return [];
    const out = [];
    for (let y = 0; y < h; y++) {
      const line = String(src[y] ?? '');
      let s = '';
      for (let x = 0; x < w; x++) s += line[x] === '1' ? '1' : '0';
      out.push(s);
    }
    return out;
  };
  return { shu: side(deploy?.shu), wei: side(deploy?.wei) };
}

function normSpawns(spawns) {
  const side = (src) =>
    (Array.isArray(src) ? src : [])
      .filter((s) => s && s.ref && Number.isFinite(s.x) && Number.isFinite(s.y))
      .map((s) => ({ ref: String(s.ref), x: s.x, y: s.y }));
  return { shu: side(spawns?.shu), wei: side(spawns?.wei) };
}

/** 山门通道：踩上去会有事发生（to = 换到哪张战局；没有 to 就是封着的） */
function normChannels(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((c) => c && Number.isFinite(c.x) && Number.isFinite(c.y) && c.name)
    .map((c) => ({ x: c.x, y: c.y, name: String(c.name), to: c.to ? String(c.to) : '', note: c.note || '' }));
}

/** 妖兽配置：不成战的图没有这段（null） */
function normBeasts(b) {
  if (!b || typeof b !== 'object') return null;
  const pool = Array.isArray(b.pool) ? b.pool.map(String).filter(Boolean) : [];
  if (!pool.length) return null;
  return {
    pool,
    perParty: Number(b.perParty) > 0 ? Number(b.perParty) : 2,
    lvScale: Number.isFinite(Number(b.lvScale)) ? Number(b.lvScale) : 1,
    cls: b.cls ? String(b.cls) : 'beast',
    skills: Array.isArray(b.skills) ? b.skills.map(String) : ['weibi'],
  };
}

function setSide(def, faction, units) {
  const i = (def.sides || []).findIndex((s) => s.faction === faction);
  if (i >= 0) def.sides[i].units = units;
  else (def.sides = def.sides || []).push({ faction, units });
}

/**
 * 用 db 的战局记录刷新运行时地图（原地改，引用不变）
 * @param records db.maps
 * @param byId { shu: Map<wjId, unit>, wei: Map<djId, unit> }
 */
export function applyMapDb(records, byId) {
  if (!Array.isArray(records) || !records.length) return;
  const known = new Map(MAPS.map((m) => [m.id, m]));
  const next = [];
  for (const r of records) {
    const def = known.get(r.key) || { id: r.key, name: r.name, sides: [] };
    def.id = r.key || def.id;
    def.key = r.key || def.key || def.id;
    def.name = r.name || def.name || r.key;
    def.intro = r.intro || '';
    def.maxTurns = r.maxTurns || 60;
    if (Array.isArray(r.goals)) def.goals = r.goals.slice();
    def.rows = (Array.isArray(r.rows) && r.rows.length ? r.rows : def.rows || []).slice();
    def.deploy = normDeploy(r.deploy, def.rows);
    def.spawns = normSpawns(r.spawns);
    def.channels = normChannels(r.channels);
    def.beasts = normBeasts(r.beasts);
    // 章节战役：节 id / 敌将构成都由战局记录带（调试台能读能改）
    def.chapter = r.chapter || def.chapter || '';
    def.section = r.section || def.section || '';
    def.subtitle = r.subtitle || def.subtitle || '';
    def.forces = Array.isArray(r.forces) ? r.forces.map((f) => ({
      name: f.name || '敌军',
      cls: f.cls || 'infantry',
      count: Math.max(1, Number(f.count) || 1),
      leader: !!f.leader,
      place: (Array.isArray(f.place) ? f.place : [])
        .filter((p) => Number.isFinite(p?.x) && Number.isFinite(p?.y))
        .map((p) => ({ x: p.x, y: p.y })),
    })) : [];

    // 我方：只有摆过人才重建，否则沿用模板（灵山那个「主角」是引擎的模板，不能丢）
    if (def.spawns.shu.length) {
      setSide(def, 'shu', def.spawns.shu
        .map((s) => (byId?.shu?.get(s.ref) ? { ...byId.shu.get(s.ref), x: s.x, y: s.y } : null))
        .filter(Boolean));
    }
    // 敌方：db 里给了 spawns 就完全照它来（清了就是没敌人）
    if (r.spawns) {
      setSide(def, 'wei', def.spawns.wei
        .map((s) => (byId?.wei?.get(s.ref) ? { ...byId.wei.get(s.ref), x: s.x, y: s.y } : null))
        .filter(Boolean));
    }
    next.push(def);
  }
  MAPS.length = 0;
  MAPS.push(...next);
}
