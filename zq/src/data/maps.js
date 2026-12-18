import { SHU_UNITS, WEI_UNITS } from './roster.js?v=35';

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
const LINGSHAN_SHU = [
  {
    id: 'hero',
    name: '主角',
    cls: 'infantry',
    lv: 40,
    leader: true,
    x: 3,
    y: 13,
    stat: { wu: 14, zhi: 14, ti: 16, min: 14, xing: 15, le: 18 },
    skills: ['jnl', 'rockfall', 'rally', 'dingxin'],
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
export const MAPS = [
  {
    id: 'xinye',
    name: '新野前哨',
    intro: '刘备军据守新野，曹操先锋自东岸压境。夺取木桥，击破敌军主将。',
    rows: ROWS,
    sides: [
      { faction: 'shu', units: SHU_UNITS },
      { faction: 'wei', units: WEI_UNITS },
    ],
  },
  {
    id: 'lingshan',
    name: '灵山',
    intro: '四合院外，云海翻涌。四只灵兽守住山门，须得逐个击破。',
    goals: [
      '击破山门四兽：青龙 · 白虎 · 朱雀 · 玄武。',
      '主角阵亡即战役失败；四兽全灭则山门开启。',
    ],
    rows: LINGSHAN_ROWS,
    sides: [
      { faction: 'shu', units: LINGSHAN_SHU },
      { faction: 'wei', units: LINGSHAN_BEASTS },
    ],
  },
];

export const LINGSHAN_MAP = MAPS.find((m) => m.id === 'lingshan');










