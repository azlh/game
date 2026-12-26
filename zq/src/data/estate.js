// 灵山 · 四合院（小世界）：7×7 = 49 格，合并成 19 个区块
//
// 地块 id 统一用「行,列」（1 起），和策划表一致（界面上不显示，只用于沟通）：
//   | 1,1 1,2 1,3 1,4 1,5 1,6 1,7 |  第 1 行是后罩房一排
//   ……
//   | 7,1 … 7,7 |                    第 7 行是空地 / 大门
//
// 合并规则（按策划表）：
//   3,1→2,1 书房   3,7→2,7 库房   3,3→3,2 左厅   3,5→3,6 右厅
//   4,2→4,1 宅邸甲 4,6→4,7 宅邸乙 5,2→5,1 宅邸丙 5,6→5,7 宅邸丁
//   6,2→6,1 左倒座 6,6→6,7 右倒座 7,2→7,1 左空地 7,6→7,7 右空地
//   庭院 = 以 5,4 为中心的九格（第 4-6 行 × 第 3-5 列）
//   大门 = 7,3 - 7,5 三格
export const COLS = 7;
export const ROWS = 7;

// r/c 是左上角格（行 / 列，1 起），rh/cw 是跨几格
export const ROOMS = [
  // ---------- 第 1 行：后罩房 ----------
  { id: 'zuo-houzhao', name: '左后罩房', r: 1, c: 1, rh: 1, cw: 2,
    info: '位于后院的左方后罩房，有双层，可以住两个人。' },
  { id: 'qinshi', name: '寝室', r: 1, c: 3, rh: 1, cw: 3, act: 'save',
    info: '这是我的住所。', hint: '系统菜单' },
  { id: 'you-houzhao', name: '右后罩房', r: 1, c: 6, rh: 1, cw: 2, locked: true, task: 'repair' },

  // ---------- 第 2 行：书房 / 花园 / 库房 ----------
  { id: 'shufang', name: '书房', r: 2, c: 1, rh: 2, cw: 1, act: 'progress', hint: '进度界面' },
  { id: 'huayuan', name: '花园', r: 2, c: 2, rh: 1, cw: 5, info: '花木半枯，土还是松的。' },
  { id: 'kufang', name: '库房', r: 2, c: 7, rh: 2, cw: 1, act: 'store', hint: '仓库界面' },

  // ---------- 第 3 行：左右厅 / 正堂 ----------
  { id: 'zuoting', name: '左厅', r: 3, c: 2, rh: 1, cw: 2, info: '左厅空着，桌案上落了一层灰。' },
  { id: 'zhengtang', name: '正堂', r: 3, c: 4, rh: 1, cw: 1, act: 'council', hint: '议事界面' },
  { id: 'youting', name: '右厅', r: 3, c: 5, rh: 1, cw: 2, info: '右厅的窗纸破了一角，风穿堂而过。' },

  // ---------- 第 4-6 行：宅邸 / 庭院 / 倒座房 ----------
  { id: 'dijia-jia', name: '宅邸甲', r: 4, c: 1, rh: 1, cw: 2, locked: true, task: 'repair' },
  { id: 'dijia-yi', name: '宅邸乙', r: 4, c: 6, rh: 1, cw: 2, locked: true, task: 'repair' },
  { id: 'dijia-bing', name: '宅邸丙', r: 5, c: 1, rh: 1, cw: 2, locked: true, task: 'repair' },
  { id: 'dijia-ding', name: '宅邸丁', r: 5, c: 6, rh: 1, cw: 2, locked: true, task: 'repair' },
  { id: 'zuo-daozuo', name: '左倒座房', r: 6, c: 1, rh: 1, cw: 2, locked: true, task: 'repair' },
  { id: 'you-daozuo', name: '右倒座房', r: 6, c: 6, rh: 1, cw: 2, locked: true, task: 'repair' },
  // 庭院：以 5,4 为中心的九格，主角每次回小世界都落在正中那一格
  { id: 'tingyuan', name: '庭院', r: 4, c: 3, rh: 3, cw: 3, labelAt: { r: 5, c: 3 } },

  // ---------- 第 7 行：空地 / 大门 ----------
  { id: 'zuo-kongdi', name: '左空地', r: 7, c: 1, rh: 1, cw: 2, info: '空地一角堆着旧瓦。' },
  { id: 'damen', name: '大门', r: 7, c: 3, rh: 1, cw: 3, act: 'battle', hint: '通往灵山战场' },
  { id: 'you-kongdi', name: '右空地', r: 7, c: 6, rh: 1, cw: 2, info: '空地一角堆着旧瓦。' },
];

// 站在庭院里的两位：只做「头像框 + 名字」，不占区块，走到跟前按确认/点一下才说话
export const NPCS = [
  { id: 'lm', name: '龙马', r: 4, c: 4, pic: 'assets/portraits/lm.png' },
  { id: 'sg', name: '神龟', r: 6, c: 4, pic: 'assets/portraits/sg.png' },
];

/** 主角每次回小世界落脚的格（庭院正中） */
export const HOME_CELL = { r: 5, c: 4 };

/** 「行,列」 */
export const cellId = (r, c) => `${r},${c}`;

/** 区块覆盖的所有格 */
export function cellsOf(m) {
  const out = [];
  for (let r = m.r; r < m.r + (m.rh || 1); r += 1) {
    for (let c = m.c; c < m.c + (m.cw || 1); c += 1) out.push([r, c]);
  }
  return out;
}

/** 按「行,列」取区块 */
export function roomAtCell(r, c) {
  return ROOMS.find((m) => r >= m.r && r < m.r + (m.rh || 1) && c >= m.c && c < m.c + (m.cw || 1));
}

/** 兼容旧调用：roomAt(列, 行) */
export function roomAt(c, r) {
  return roomAtCell(r, c);
}

/** 站在这一格的 NPC（没有就返回 null） */
export function npcAt(r, c) {
  return NPCS.find((n) => n.r === r && n.c === c) || null;
}

/** 区块的可站立格（多格区块取中心） */
export function centerOf(m) {
  return { c: Math.round(m.c + ((m.cw || 1) - 1) / 2), r: Math.round(m.r + ((m.rh || 1) - 1) / 2) };
}
