import { SHU_UNITS, WEI_UNITS } from './roster.js?v=18';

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
];