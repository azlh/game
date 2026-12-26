import { TERRAIN } from '../config.js?v=52';

// 把字符地图解析成引擎用的地图对象
export function parseMap(def) {
  const rows = def.rows;
  const height = rows.length;
  const width = rows[0].length;
  const cells = [];

  for (let y = 0; y < height; y++) {
    if (rows[y].length !== width) {
      throw new Error(`地图第 ${y} 行长度 ${rows[y].length}，应为 ${width}`);
    }
    for (let x = 0; x < width; x++) {
      const ch = rows[y][x];
      const terrain = TERRAIN[ch];
      if (!terrain) throw new Error(`未知地形字符 "${ch}" 于 (${x},${y})`);
      cells[y * width + x] = { ch, terrain };
    }
  }

  return {
    name: def.name,
    cols: width,
    rows: height,
    cells,
    cell(x, y) {
      if (x < 0 || y < 0 || x >= width || y >= height) return null;
      return cells[y * width + x];
    },
    terrainAt(x, y) {
      const c = this.cell(x, y);
      return c ? c.terrain : null;
    },
  };
}






