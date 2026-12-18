// 灵山 · 四合院（小世界）：7×7 格，17 个区块
// 剧本背景：龙马把主角放进河图洛书的小世界，宅院是落脚点
// 布局按立面图：后罩一排 → 花园/书房/库房 → 左右厅+正堂（两翼宅邸）→ 庭院 → 宅邸丙丁 → 倒座房+大门
export const COLS = 7;
export const ROWS = 7;

// c/r 是左上角格（从 1 开始），cw/rh 是跨几格
export const ROOMS = [
  { id: 'zuo-houzhao', name: '左后罩房', c: 1, r: 1, cw: 2, locked: true },
  { id: 'qinshi', name: '寝室', c: 3, r: 1, cw: 3, act: 'save', hint: '存档 / 读档' },
  { id: 'you-houzhao', name: '右后罩房', c: 6, r: 1, cw: 2, locked: true },

  { id: 'shufang', name: '书房', c: 1, r: 2, cw: 1, act: 'progress', hint: '进度界面' },
  { id: 'huayuan', name: '花园', c: 2, r: 2, cw: 5, locked: true },
  { id: 'kufang', name: '库房', c: 7, r: 2, cw: 1, act: 'store', hint: '仓库界面' },

  { id: 'dijia-jia', name: '宅邸甲', c: 1, r: 3, cw: 1, rh: 2, locked: true },
  { id: 'zuoting', name: '左厅', c: 2, r: 3, cw: 1, locked: true },
  { id: 'zhengtang', name: '正堂', c: 3, r: 3, cw: 3, act: 'council', hint: '议事界面' },
  { id: 'youting', name: '右厅', c: 6, r: 3, cw: 1, locked: true },
  { id: 'dijia-yi', name: '宅邸乙', c: 7, r: 3, cw: 1, rh: 2, locked: true },

  { id: 'tingyuan', name: '庭院', c: 2, r: 4, cw: 5, rh: 3 },

  { id: 'dijia-bing', name: '宅邸丙', c: 1, r: 5, cw: 1, rh: 2, locked: true },
  { id: 'dijia-ding', name: '宅邸丁', c: 7, r: 5, cw: 1, rh: 2, locked: true },

  { id: 'zuo-daozuo', name: '左倒座房', c: 1, r: 7, cw: 2, locked: true },
  { id: 'damen', name: '大门', c: 3, r: 7, cw: 3, act: 'battle', hint: '通往灵山战场' },
  { id: 'you-daozuo', name: '右倒座房', c: 6, r: 7, cw: 2, locked: true },
];

/** 某格属于哪个区块 */
export function roomAt(c, r) {
  return ROOMS.find((m) => c >= m.c && c < m.c + (m.cw || 1) && r >= m.r && r < m.r + (m.rh || 1));
}