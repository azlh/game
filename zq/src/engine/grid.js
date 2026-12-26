// 网格工具：坐标、邻接、移动范围（Dijkstra）、攻击范围、路径回溯
import { effMov } from './status.js?v=52';
import { canEnterTerrain, enterCost } from './terrain.js?v=52';

export const key = (x, y) => `${x},${y}`;
export const unkey = (k) => k.split(',').map(Number);

export function inBounds(map, x, y) {
  return x >= 0 && y >= 0 && x < map.cols && y < map.rows;
}

export function dist(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function neighbors(x, y) {
  return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
}

function canEnter(map, x, y, unit) {
  const t = map.terrainAt(x, y);
  if (!t) return false;
  return canEnterTerrain(unit, t);
}

/**
 * 移动范围：返回 { dist: Map<key, 消耗>, from: Map<key, 前驱key> }
 * 包含自身格（消耗 0），表示“原地攻击”
 */
export function moveRange(map, unit, units) {
  const blocked = new Set(
    units.filter((u) => u !== unit && u.hp > 0).map((u) => key(u.x, u.y))
  );
  const start = key(unit.x, unit.y);
  const cost = new Map([[start, 0]]);
  const from = new Map([[start, null]]);
  const open = [start];

  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) {
      if (cost.get(open[i]) < cost.get(open[bi])) bi = i;
    }
    const cur = open.splice(bi, 1)[0];
    const [cx, cy] = unkey(cur);
    const base = cost.get(cur);

    for (const [nx, ny] of neighbors(cx, cy)) {
      if (!inBounds(map, nx, ny)) continue;
      if (!canEnter(map, nx, ny, unit)) continue;
      const nk = key(nx, ny);
      if (blocked.has(nk)) continue;
      const next = base + enterCost(unit, map.terrainAt(nx, ny), map.ctx || {});
      if (next > effMov(unit)) continue;
      if (!cost.has(nk) || next < cost.get(nk)) {
        cost.set(nk, next);
        from.set(nk, cur);
        if (!open.includes(nk)) open.push(nk);
      }
    }
  }

  return { dist: cost, from };
}

/** 从移动范围结果还原路径（含起点与终点） */
export function pathTo(from, targetKey) {
  const path = [];
  let cur = targetKey;
  while (cur) {
    path.unshift(unkey(cur));
    cur = from.get(cur);
  }
  return path;
}

/** 某格出发可攻击的格子（曼哈顿距离在射程内） */
export function attackTiles(map, x, y, range) {
  const [min, max] = range;
  const out = [];
  for (let ty = 0; ty < map.rows; ty++) {
    for (let tx = 0; tx < map.cols; tx++) {
      const d = Math.abs(tx - x) + Math.abs(ty - y);
      if (d >= min && d <= max) out.push(key(tx, ty));
    }
  }
  return out;
}

export function inRange(a, b, range) {
  const d = dist(a, b);
  return d >= range[0] && d <= range[1];
}

// ---------- 兵种攻击图案 ----------
// 图案总表见 data/classes.js 的 PATTERNS：
//   cross      十    上下左右 1 格
//   line2      ⁛     上下左右第 2 格
//   xcross     X     四个斜向 1 格
//   diag2      ∷     四个斜向第 2 格
//   ring1      米    周围 8 格
//   ring2      囗    第二格一圈 16 格
//   line2x     ⁛X    十字第 2 格 + 四个斜角
//   ring2line2 囗⁛   第二格一圈 + 十字第 2 格
//   range      距离区间（老版本兼容）

/**
 * 判断偏移 (dx,dy) 是否落在某个攻击图案里
 */
export function offsetHit(pattern, dx, dy, range = [1, 1]) {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  const cheb = Math.max(ax, ay);
  switch (pattern) {
    case 'cross':
      return ax + ay === 1;
    case 'line2':
      return dx * dy === 0 && ax + ay === 2;
    case 'xcross':
      return ax === 1 && ay === 1;
    case 'diag2':
      return ax === 2 && ay === 2;
    case 'ring1':
      return cheb === 1;
    case 'ring2':
      return cheb === 2;
    case 'line2x':
      return (ax === 1 && ay === 1) || (dx * dy === 0 && ax + ay === 2);
    case 'ring2line2':
      return cheb === 2 || (dx * dy === 0 && ax + ay === 2);
    case 'range':
    default: {
      const d = ax + ay;
      return d >= range[0] && d <= range[1];
    }
  }
}

/** 站在 from 格的 unit 能否打到 to 格 */
export function tileCanHit(unit, from, to) {
  if (!unit || !from || !to) return false;
  if (from.x === to.x && from.y === to.y) return false;
  return offsetHit(unit.pattern || 'range', to.x - from.x, to.y - from.y, unit.range);
}

/** unit 站在 (x,y) 时，所有可攻击的格子 key */
export function attackTilesFor(map, unit, x, y) {
  const out = [];
  for (let ty = 0; ty < map.rows; ty++) {
    for (let tx = 0; tx < map.cols; tx++) {
      if (offsetHit(unit.pattern || 'range', tx - x, ty - y, unit.range)) {
        out.push(key(tx, ty));
      }
    }
  }
  return out;
}






