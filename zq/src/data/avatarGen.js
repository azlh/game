// 主角形象生成：64×64 像素人像（比 v23 精细一倍）
// 五组部件：脸型 / 发型 / 眼型 / 眉毛 / 配饰，每组一根配色滑块
// 滑块用的是「色板序号」：肤色 黑→深棕→浅棕→米白；发/眉 纯黑→黄黑→深黄→金黄→纯白；饰品 黑→白

export const SIZE = 64;

export const FACE_SHAPES = ['菱形', '方形', '长脸', '梨形', '心形', '圆脸'];

export const HAIRS = [
  '光头', '短发中分', '短发三七分', '大背头', '长直发', '蓬松大卷', '爆炸头', '姬发式',
  '莫西干', '鲻鱼头', '双马尾', '双丸子', '高丸子头', '单马尾', '遮单眼刘海',
];

export const EYES = ['正常眼', '三白眼', '丹凤眼', '下垂眼', '眯缝眼', '金鱼眼', '深眼窝', '肿泡眼', '三角眼', '桃花眼'];

export const BROWS = ['普通眉', '断眉', '极淡眉', '连心眉', '超粗浓眉', '细挑眉', '八字眉', '剑眉', '半截眉'];

export const ACCS = ['无', '眼镜', '伤疤', '胡子', '耳环', '眼角痣'];

// 肤色：全黑 → 深棕 → 浅棕 → 米白
export const SKIN_PAL = [
  '#17100d', '#241710', '#33200f', '#452b16', '#5b3a1c', '#724926', '#8a5b31',
  '#a26e3e', '#b98450', '#cc9a63', '#dcb079', '#eac694', '#f3d8b0', '#fbeada',
];

// 发色 / 眉色：纯黑 → 黄黑 → 深黄 → 金黄 → 纯白
export const HAIR_PAL = [
  '#08080a', '#151312', '#241d17', '#38291b', '#4f3517', '#6b4513', '#8a5a10',
  '#ab7412', '#c9921a', '#dfb02e', '#f0cb52', '#f9e394', '#f7f1df', '#ffffff',
];

export const BROW_PAL = HAIR_PAL;

// 饰品色：最左纯黑，最右纯白
export const ACC_PAL = ['#000000', '#1c1c1f', '#35353a', '#4f4f56', '#6b6b73', '#8b8b93', '#ababb2', '#c9c9cf', '#e4e4e7', '#ffffff'];

const CFG_KEY = 'nz_avatar_cfg';

const clampIdx = (v, len) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(len - 1, Math.round(n)));
};

export const DEFAULT_CFG = {
  face: 1, hair: 1, eye: 0, brow: 0, acc: 0,
  hSkin: 11, hHair: 3, hEye: 3, hBrow: 3, hAcc: 0,
};

function toIdx(v, len) {
  // 旧版存的是 0–360 的色相，按比例落回色板序号
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  if (n > len - 1) return clampIdx((n / 360) * (len - 1), len);
  return clampIdx(n, len);
}

export function normalizeCfg(raw) {
  const c = { ...DEFAULT_CFG, ...(raw || {}) };
  c.face = clampIdx(c.face, FACE_SHAPES.length);
  c.hair = clampIdx(c.hair, HAIRS.length);
  c.eye = clampIdx(c.eye, EYES.length);
  c.brow = clampIdx(c.brow, BROWS.length);
  c.acc = clampIdx(c.acc, ACCS.length);
  c.hSkin = toIdx(c.hSkin, SKIN_PAL.length);
  c.hHair = toIdx(c.hHair, HAIR_PAL.length);
  c.hEye = toIdx(c.hEye, HAIR_PAL.length);
  c.hBrow = toIdx(c.hBrow, BROW_PAL.length);
  c.hAcc = toIdx(c.hAcc, ACC_PAL.length);
  return c;
}

export function loadCfg() {
  try {
    return normalizeCfg(JSON.parse(localStorage.getItem(CFG_KEY) || 'null'));
  } catch {
    return { ...DEFAULT_CFG };
  }
}

export function saveCfg(cfg) {
  try {
    localStorage.setItem(CFG_KEY, JSON.stringify(normalizeCfg(cfg)));
  } catch {
    /* 忽略 */
  }
}

// ---------- 基础绘制 ----------
function px(g, x, y, w, h, c) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function shade(hex, k) {
  // k<0 变暗，k>0 变亮
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let gg = (n >> 8) & 255;
  let b = n & 255;
  if (k < 0) {
    r = Math.round(r * (1 + k));
    gg = Math.round(gg * (1 + k));
    b = Math.round(b * (1 + k));
  } else {
    r = Math.round(r + (255 - r) * k);
    gg = Math.round(gg + (255 - gg) * k);
    b = Math.round(b + (255 - b) * k);
  }
  return `rgb(${r},${gg},${b})`;
}

// 脸型：控制点（t：0 额顶 → 1 下巴，v：半宽）
const PROFILES = [
  [[0, 8], [0.10, 12], [0.24, 15.5], [0.40, 17], [0.58, 15], [0.76, 11.5], [0.9, 7.5], [1, 3.5]], // 菱形
  [[0, 10], [0.14, 15], [0.34, 17], [0.58, 17.2], [0.78, 16], [0.92, 12], [1, 7]],               // 方形
  [[0, 9], [0.16, 13.5], [0.38, 15.2], [0.62, 15], [0.82, 13], [0.94, 9.5], [1, 5]],             // 长脸
  [[0, 8.5], [0.18, 12], [0.42, 14.5], [0.66, 16.5], [0.84, 17.2], [0.94, 14], [1, 8]],          // 梨形
  [[0, 11], [0.12, 15.5], [0.28, 17.6], [0.46, 16], [0.66, 12.8], [0.84, 8.6], [1, 3]],          // 心形
  [[0, 10], [0.16, 15], [0.38, 17], [0.60, 17.4], [0.80, 15.4], [0.93, 11], [1, 6]],             // 圆脸
];

const HEAD = { top: 14, chin: 45, cx: 32 };
const SX = 0.70; // 横向收窄，接近真实脸宽比

function halfAt(shape, t) {
  const pts = PROFILES[shape] || PROFILES[1];
  const x = Math.max(0, Math.min(1, t));
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const k = (x - x0) / (x1 - x0 || 1);
      // 平滑一点：中间用二次缓动，脸缘不会出现硬折角
      const s = k * k * (3 - 2 * k);
      return (y0 + (y1 - y0) * s) * SX;
    }
  }
  return pts[pts.length - 1][1] * SX;
}

const headHalf = (shape, y) => halfAt(shape, (y - HEAD.top) / (HEAD.chin - HEAD.top));

// ---------- 身体 ----------
function drawBody(g, skin, skinDark, skinLight) {
  // 脖子
  px(g, 29, 41, 6, 9, skin);
  px(g, 29, 41, 6, 3, skinDark);
  px(g, 29, 44, 2, 6, skinLight);
  // 肩
  px(g, 13, 53, 38, 11, '#20283a');
  px(g, 17, 51, 30, 3, '#20283a');
  // 衬衫
  px(g, 25, 51, 14, 13, '#dfe6ee');
  px(g, 26, 51, 12, 1, '#f3f7fb');
  // 校服外翻领
  px(g, 23, 51, 4, 7, '#2b3549');
  px(g, 37, 51, 4, 7, '#2b3549');
  px(g, 26, 51, 3, 5, '#2b3549');
  px(g, 35, 51, 3, 5, '#2b3549');
  // 领带
  px(g, 31, 52, 3, 3, '#8d3b3b');
  px(g, 31, 55, 3, 6, '#7c3232');
  px(g, 30, 54, 5, 1, '#6d2c2c');
  // 领口阴影
  px(g, 26, 50, 12, 1, 'rgba(0,0,0,.18)');
}

// ---------- 脸 ----------
function drawFace(g, shape, skin, skinDark, skinLight) {
  for (let y = HEAD.top; y <= HEAD.chin; y++) {
    const w = headHalf(shape, y);
    px(g, HEAD.cx - w, y, w * 2, 1, skin);
    // 右侧暗部（两档，做出体积）
    px(g, HEAD.cx + w - 4, y, 3, 1, skinDark);
    px(g, HEAD.cx + w - 1.6, y, 1.6, 1, shade(skin, -0.28));
    // 左侧亮部
    px(g, HEAD.cx - w, y, 1.6, 1, skinLight);
  }
  // 颧部一点暖色
  px(g, 24, 30, 3, 2, 'rgba(226,140,120,.16)');
  px(g, 37, 30, 3, 2, 'rgba(226,140,120,.16)');
  // 下巴暗影
  const cw = headHalf(shape, HEAD.chin);
  px(g, HEAD.cx - cw, HEAD.chin - 1, cw * 2, 1, skinDark);
  // 耳朵
  const ew = headHalf(shape, 28);
  px(g, HEAD.cx - ew - 1.4, 27, 2, 5, skin);
  px(g, HEAD.cx + ew - 0.6, 27, 2, 5, skin);
  px(g, HEAD.cx - ew - 1, 28, 1, 2, skinDark);
  px(g, HEAD.cx + ew, 28, 1, 2, skinDark);
  // 鼻子（一点阴影 + 高光）
  px(g, 31.4, 32, 1.4, 3.5, skinDark);
  px(g, 31.2, 34.6, 2.6, 1, 'rgba(0,0,0,.12)');
  // 嘴
  px(g, 29.6, 37.6, 4.8, 1, 'rgba(120,60,60,.5)');
  px(g, 30.2, 38.6, 3.6, 1, 'rgba(150,80,80,.22)');
}

// ---------- 眼 ----------
const WHITE = '#f8f4ec';

function eyeBase(g, X, y, W, H, lash, white) {
  // 杏形眼：上缘窄、中间宽、下缘收
  for (let r = 0; r < H; r++) {
    const k = 0.5 + 0.5 * Math.sin((Math.PI * (r + 0.6)) / H);
    const w = Math.max(2, Math.round((W / 2) * k) * 2);
    px(g, X + (W - w) / 2, y + r, w, 1, white);
  }
  // 上眼线（一条弧，别糊成一条黑杠）
  px(g, X + 1, y, W - 2, 1, lash);
  px(g, X + 2, y - 1, W - 5, 1, shade(lash, 0.35));
}

function irisDot(g, cx, cy, iris, irisDark, size = 5) {
  const half = Math.floor(size / 2);
  for (let r = -half; r <= half; r++) {
    const w = Math.round(Math.sqrt(Math.max(0, half * half - r * r)) * 1.2) || 1;
    px(g, cx - w, cy + r, w * 2, 1, iris);
  }
  px(g, cx - 1, cy - 1, 2, 2, irisDark);
  px(g, cx - 1, cy - 1, 1, 1, '#ffffff');
  px(g, cx + 1, cy + 1, 1, 1, shade(iris, 0.15));
}

function drawEye(g, type, cx, cy, iris, lash) {
  const irisDark = shade(iris, -0.45);

  if (type === 4) {
    // 眯缝眼
    px(g, cx - 6, cy + 2, 12, 2, WHITE);
    px(g, cx - 6, cy + 2, 12, 1, lash);
    px(g, cx - 2, cy + 3, 4, 1, iris);
    return;
  }

  const big = type === 5;
  const W = big ? 11 : 9;
  const H = big ? 7 : 5;
  const X = cx - Math.floor(W / 2);
  const y0 = big ? cy - 2 : cy - 1;

  eyeBase(g, X, y0, W, H, lash, WHITE);

  if (type === 1) {
    // 三白眼：瞳靠上，下面留大片眼白
    irisDot(g, cx, y0 + 2, iris, irisDark, 5);
  } else if (type === 2) {
    // 丹凤：外眼角上挑
    px(g, cx + 4, y0 - 2, 3, 1, lash);
    px(g, cx + 3, y0 - 1, 3, 1, lash);
    irisDot(g, cx + 1, y0 + 2, iris, irisDark, 5);
  } else if (type === 3) {
    // 下垂眼
    px(g, cx - 6, y0 + 3, 3, 1, lash);
    irisDot(g, cx - 1, y0 + 3, iris, irisDark, 5);
  } else if (type === 5) {
    // 金鱼眼：又大又圆
    irisDot(g, cx, y0 + 4, iris, irisDark, 7);
  } else if (type === 6) {
    // 深眼窝
    px(g, X - 1, y0 - 3, W + 2, 2, 'rgba(0,0,0,.26)');
    irisDot(g, cx, y0 + 2, iris, irisDark, 5);
  } else if (type === 7) {
    // 肿泡眼
    px(g, X - 1, y0 - 1, W + 2, 1, 'rgba(0,0,0,.18)');
    px(g, X + 1, y0, W - 2, 1, 'rgba(0,0,0,.10)');
    irisDot(g, cx, y0 + 3, iris, irisDark, 5);
  } else if (type === 8) {
    // 三角眼
    px(g, X + 1, y0, W - 2, 1, lash);
    px(g, X + 3, y0 + 1, W - 6, 1, lash);
    irisDot(g, cx + 1, y0 + 3, iris, irisDark, 5);
  } else if (type === 9) {
    // 桃花眼
    px(g, X - 1, y0 + 4, 2, 1, 'rgba(170,110,110,.35)');
    px(g, X + W, y0 + 4, 2, 1, 'rgba(170,110,110,.35)');
    irisDot(g, cx, y0 + 2, iris, irisDark, 6);
  } else {
    // 正常眼
    irisDot(g, cx, y0 + 2, iris, irisDark, 5);
  }

  // 下眼睑淡影
  const inset = Math.round(H * 0.4);
  px(g, X + inset + 1, y0 + H, W - inset * 2 - 2, 1, 'rgba(130,85,70,.16)');
}
// ---------- 眉 ----------
function drawBrow(g, type, cx, y, c) {
  const X = cx - 4;
  const soft = 'rgba(0,0,0,.18)';
  const thin = shade(c, 0.25);
  switch (type) {
    case 1: // 断眉
      px(g, X, y + 1, 4, 2, c);
      px(g, X + 6, y, 4, 2, c);
      break;
    case 2: // 极淡眉
      px(g, X, y + 1, 10, 1, soft);
      px(g, X + 1, y + 2, 8, 1, 'rgba(0,0,0,.1)');
      break;
    case 3: // 连心眉
      px(g, cx - 9, y + 1, 9, 2, c);
      px(g, cx, y + 1, 9, 2, c);
      px(g, cx - 1, y + 1, 3, 1, c);
      break;
    case 4: // 超粗浓眉
      px(g, X - 1, y, 11, 3, c);
      px(g, X, y + 3, 9, 1, soft);
      break;
    case 5: // 细挑眉
      px(g, X + 1, y + 2, 5, 1, c);
      px(g, X + 6, y + 1, 4, 1, c);
      px(g, X + 9, y, 1, 1, c);
      break;
    case 6: // 八字眉
      px(g, X, y + 2, 4, 1, c);
      px(g, X + 4, y + 1, 3, 1, c);
      px(g, X + 7, y, 3, 1, c);
      break;
    case 7: // 剑眉
      px(g, X, y + 2, 6, 1, c);
      px(g, X + 4, y + 1, 4, 1, c);
      px(g, X + 7, y, 3, 1, c);
      px(g, X + 1, y + 3, 4, 1, soft);
      break;
    case 8: // 半截眉
      px(g, X, y + 1, 5, 2, c);
      px(g, X + 6, y + 2, 1, 1, thin);
      break;
    default: // 普通眉
      px(g, X + 1, y + 1, 7, 1, c);
      px(g, X + 2, y, 5, 1, shade(c, 0.12));
  }
}

// ---------- 发 ----------
function cap(g, shape, y0, y1, grow, c) {
  for (let y = y0; y <= y1; y++) {
    let w;
    if (y < HEAD.top) {
      // 头顶用一段椭圆收口，别切出一个平顶
      const k = Math.min(1, (HEAD.top - y) / 7);
      w = (headHalf(shape, HEAD.top) + grow) * Math.sqrt(Math.max(0, 1 - k * k));
      w = Math.max(4.5, w);
    } else {
      w = headHalf(shape, y) + grow;
      // 底缘稍微收一点，别切成一圈硬边
      if (y > y1 - 4) w -= (y - (y1 - 4)) * 0.85;
    }
    px(g, HEAD.cx - w, y, w * 2, 1, c);
  }
}

function hairStrand(g, x, y, w, h, c, hi) {
  px(g, x, y, w, h, c);
  if (hi) px(g, x, y, Math.max(1, w * 0.4), 1, shade(c, 0.22));
}

function drawHair(g, style, shape, c, hl, skin) {
  const dark = shade(c, -0.25);
  const skull = (y) => headHalf(shape, Math.max(y, HEAD.top));

  switch (style) {
    case 0: { // 光头：薄薄一层发根
      for (let y = HEAD.top; y < HEAD.top + 6; y++) {
        const w = skull(y) - 1;
        px(g, HEAD.cx - w, y, w * 2, 1, 'rgba(0,0,0,.10)');
      }
      px(g, HEAD.cx - 6, HEAD.top + 1, 3, 1, 'rgba(255,255,255,.10)');
      break;
    }
    case 1: { // 短发中分
      cap(g, shape, 9, 20, 1.2, dark);
      cap(g, shape, 9, 18, 0.5, c);
      // 中缝：露出一点额头，看起来才是「分」开的
      for (let y = 14; y <= 19; y++) {
        px(g, 31.5, y, 1.2, 1, skin);
      }
      px(g, 31, 9, 2, 5, shade(c, -0.3));
      // 两侧垂落
      px(g, HEAD.cx - skull(20) - 1, 17, 3, 8, c);
      px(g, HEAD.cx + skull(20) - 2, 17, 3, 8, c);
      px(g, 20, 11, 6, 1, hl);
      px(g, 38, 11, 6, 1, hl);
      break;
    }
    case 2: { // 短发三七分
      cap(g, shape, 9, 19, 1.2, dark);
      cap(g, shape, 9, 17, 0.5, c);
      // 分缝在右起三分之一处，偏过去的一片压到额角
      px(g, 36, 9, 2, 9, shade(c, 0.2));
      px(g, 19, 15, 14, 7, c);
      px(g, 20, 16, 12, 1, hl);
      px(g, 38, 14, 8, 6, c);
      px(g, 39, 15, 6, 1, hl);
      px(g, HEAD.cx - skull(22) - 2, 21, 4, 6, c);
      break;
    }
    case 3: { // 大背头
      cap(g, shape, 8, 17, 2.2, dark);
      cap(g, shape, 8, 15, 0.6, c);
      // 往上梳起的体积
      px(g, 22, 6, 20, 3, c);
      px(g, 24, 4, 16, 2, c);
      px(g, 26, 5, 8, 1, hl);
      // 梳齿高光
      px(g, 24, 9, 2, 7, 'rgba(255,255,255,.13)');
      px(g, 30, 8, 2, 8, 'rgba(255,255,255,.10)');
      px(g, 36, 9, 2, 7, 'rgba(255,255,255,.08)');
      px(g, HEAD.cx - skull(20) - 1, 18, 3, 5, c);
      px(g, HEAD.cx + skull(20) - 2, 18, 3, 5, c);
      break;
    }
    case 4: { // 长直发
      cap(g, shape, 9, 20, 1.5, dark);
      cap(g, shape, 9, 18, 0.6, c);
      px(g, 18, 18, 8, 1, hl);
      px(g, 38, 18, 8, 1, hl);
      // 两侧长发，顺着脸缘往下
      for (let y = 18; y <= 52; y++) {
        const w = skull(y) + 1.6;
        px(g, HEAD.cx - w, y, 5, 1, y > 44 ? shade(c, -0.12) : c);
        px(g, HEAD.cx + w - 5, y, 5, 1, y > 44 ? shade(c, -0.12) : c);
      }
      px(g, 19, 26, 2, 22, shade(c, -0.2));
      px(g, 43, 26, 2, 22, shade(c, -0.2));
      break;
    }
    case 5: { // 蓬松大卷
      cap(g, shape, 8, 19, 0.8, dark);
      cap(g, shape, 8, 17, -0.4, c);
      // 一圈卷团，让轮廓毛起来
      const puffs = [[15, 19, 5], [21, 11, 5], [30, 7, 6], [40, 8, 5], [47, 14, 5], [50, 22, 4], [12, 26, 4], [52, 26, 4], [17, 25, 4], [47, 27, 4]];
      for (const [x, y, r] of puffs) {
        px(g, x - r, y, r * 2, 1, dark);
        px(g, x - r + 1, y + 1, r * 2 - 2, r, c);
        px(g, x - r + 2, y + 1, 2, 1, hl);
      }
      px(g, 26, 12, 4, 1, 'rgba(255,255,255,.16)');
      px(g, 14, 27, 3, 4, c);
      px(g, 47, 27, 3, 4, c);
      break;
    }
    case 6: { // 爆炸头
      for (let y = 3; y <= 31; y++) {
        const t = (y - 3) / 28;
        const bulge = 13 + 11 * Math.sin(Math.PI * Math.min(1, t * 1.05));
        px(g, 32 - bulge, y, bulge * 2, 1, dark);
        if (y >= 5 && y <= 29) px(g, 32 - bulge + 1, y, (bulge - 1) * 2, 1, c);
      }
      // 卷毛纹理
      for (const [x, y] of [[11, 13], [18, 7], [27, 5], [37, 6], [46, 10], [52, 16], [9, 22], [54, 23], [15, 27], [49, 28], [24, 11], [41, 13], [30, 9]]) {
        px(g, x, y, 3, 2, shade(c, 0.2));
      }
      px(g, 24, 7, 4, 1, 'rgba(255,255,255,.14)');
      break;
    }    case 7: { // 姬发式
      cap(g, shape, 9, 20, 1.4, dark);
      cap(g, shape, 9, 18, 0.2, c);
      // 齐刘海（压到眉毛上方）
      for (let y = 15; y <= 19; y++) {
        const w = skull(y) - 0.5;
        px(g, HEAD.cx - w, y, w * 2, 1, y === 19 ? shade(c, -0.18) : c);
      }
      px(g, 21, 16, 8, 1, hl);
      // 两侧齐颊直发
      for (let y = 19; y <= 46; y++) {
        const w = skull(y) + 1.2;
        px(g, HEAD.cx - w, y, 5, 1, c);
        px(g, HEAD.cx + w - 5, y, 5, 1, c);
      }
      px(g, 17, 26, 1, 20, shade(c, -0.22));
      px(g, 46, 26, 1, 20, shade(c, -0.22));
      break;
    }
    case 8: { // 莫西干
      // 两侧剃到发根，只留一点青茬
      for (let y = HEAD.top - 1; y < 26; y++) {
        const w = skull(y) - 0.5;
        px(g, HEAD.cx - w, y, w * 2, 1, 'rgba(0,0,0,.14)');
      }
      // 中间一撮立起来
      px(g, 28, 8, 8, 3, dark);
      px(g, 27, 9, 10, 12, c);
      px(g, 29, 6, 6, 3, c);
      px(g, 30, 5, 4, 1, c);
      px(g, 30, 10, 2, 9, hl);
      px(g, 33, 12, 1, 7, shade(c, 0.12));
      px(g, 27, 20, 10, 1, dark);
      break;
    }    case 9: { // 鲻鱼头
      cap(g, shape, 9, 19, 1.2, dark);
      cap(g, shape, 9, 17, 0.5, c);
      px(g, 20, 15, 10, 2, c);
      px(g, 34, 15, 10, 2, c);
      // 后颈留长
      px(g, 19, 20, 6, 17, c);
      px(g, 39, 20, 6, 17, c);
      px(g, 18, 33, 5, 6, shade(c, -0.12));
      px(g, 41, 33, 5, 6, shade(c, -0.12));
      px(g, 22, 10, 6, 1, hl);
      break;
    }
    case 10: { // 双马尾
      cap(g, shape, 9, 19, 1.4, dark);
      cap(g, shape, 9, 17, 0.2, c);
      px(g, 21, 15, 9, 3, c);
      px(g, 34, 15, 9, 3, c);
      for (const sx of [5, 47]) {
        for (let y = 14; y <= 54; y++) {
          const t = (y - 14) / 40;
          const w = 5.4 - 2.2 * t + (y % 8 < 4 ? 1 : 0);
          px(g, sx + 4 - w, y, w * 2, 1, y < 18 ? dark : c);
        }
        px(g, sx + 1, 18, 7, 2, shade(c, -0.36)); // 发带
        px(g, sx + 3, 22, 2, 16, shade(c, -0.22));
      }
      px(g, 14, 18, 3, 1, hl);
      px(g, 46, 18, 3, 1, hl);
      break;
    }
    case 11: { // 双丸子
      cap(g, shape, 10, 19, 1.2, dark);
      cap(g, shape, 10, 17, 0.2, c);
      for (const bx of [15, 49]) {
        px(g, bx - 6, 4, 12, 1, c);
        px(g, bx - 7, 5, 14, 6, c);
        px(g, bx - 6, 11, 12, 1, c);
        px(g, bx - 4, 6, 4, 2, hl);
        px(g, bx - 3, 12, 6, 1, shade(c, -0.3));
      }
      px(g, 27, 13, 10, 3, c);
      break;
    }
    case 12: { // 高丸子头
      cap(g, shape, 10, 19, 1.2, dark);
      cap(g, shape, 10, 17, 0.2, c);
      px(g, 26, 1, 12, 1, c);
      px(g, 25, 2, 14, 8, c);
      px(g, 27, 10, 10, 1, c);
      px(g, 28, 3, 4, 3, hl);
      px(g, 30, 10, 4, 1, shade(c, -0.3));
      px(g, 22, 14, 8, 1, hl);
      px(g, 34, 14, 8, 1, hl);
      break;
    }
    case 13: { // 单马尾
      cap(g, shape, 9, 19, 1.2, dark);
      cap(g, shape, 9, 17, 0.5, c);
      px(g, 20, 15, 9, 3, c);
      px(g, 36, 14, 10, 3, c);
      // 右侧一束
      for (let y = 17; y <= 53; y++) {
        const t = (y - 17) / 36;
        const w = 4.2 - 1.4 * t;
        px(g, 50 - w + (t > 0.6 ? 1 : 0), y, w * 2, 1, y < 21 ? dark : c);
      }
      px(g, 47, 18, 8, 2, shade(c, -0.34));
      px(g, 51, 25, 2, 16, shade(c, -0.2));
      px(g, 21, 10, 6, 1, hl);
      break;
    }
    default: { // 14 遮单眼刘海
      cap(g, shape, 9, 21, 1.6, dark);
      cap(g, shape, 9, 19, 0.2, c);
      // 斜刘海压住左眼
      for (let y = 18; y <= 33; y++) {
        const w = 6 + (y - 18) * 0.9;
        px(g, 32 - w - 4, y, w + 4, 1, y > 31 ? shade(c, -0.12) : c);
      }
      px(g, 20, 19, 10, 2, hl);
      px(g, 24, 21, 3, 10, shade(c, -0.18));
      px(g, 18, 26, 3, 8, c);
      px(g, 43, 20, 4, 8, c);
      break;
    }
  }
}

// ---------- 配饰 ----------
function drawAcc(g, style, c, skinDark) {
  const line = c;
  switch (style) {
    case 1: { // 眼镜
      px(g, 20, 24, 11, 1, line);
      px(g, 20, 30, 11, 1, line);
      px(g, 20, 24, 1, 7, line);
      px(g, 30, 24, 1, 7, line);
      px(g, 34, 24, 11, 1, line);
      px(g, 34, 30, 11, 1, line);
      px(g, 34, 24, 1, 7, line);
      px(g, 44, 24, 1, 7, line);
      px(g, 31, 25, 3, 1, line);
      px(g, 21, 25, 3, 1, 'rgba(255,255,255,.35)');
      px(g, 35, 25, 3, 1, 'rgba(255,255,255,.35)');
      break;
    }
    case 2: { // 伤疤
      px(g, 39, 21, 2, 9, line);
      px(g, 38, 25, 4, 1, line);
      px(g, 39, 23, 1, 2, shade(line, 0.3));
      break;
    }
    case 3: { // 胡子
      px(g, 27, 39, 10, 1, line);
      px(g, 28, 40, 8, 1, line);
      px(g, 29, 41, 6, 1, shade(line, -0.2));
      px(g, 30, 37.5, 4, 1, shade(line, 0.15));
      break;
    }
    case 4: { // 耳环
      px(g, 14, 31, 2, 3, line);
      px(g, 48, 31, 2, 3, line);
      px(g, 15, 34, 1, 1, shade(line, 0.35));
      px(g, 48, 34, 1, 1, shade(line, 0.35));
      break;
    }
    case 5: { // 眼角痣
      px(g, 35, 31, 2, 1, line);
      px(g, 23, 31, 1, 1, shade(line, 0.4));
      break;
    }
    default:
      break;
  }
}

/** 把 cfg 画到 64×64 的逻辑画布上 */
export function drawAvatar(ctx, cfg) {
  const c = normalizeCfg(cfg);
  const skin = SKIN_PAL[c.hSkin];
  const skinDark = shade(skin, -0.16);
  const skinLight = shade(skin, 0.14);
  const hair = HAIR_PAL[c.hHair];
  const hairHi = shade(hair, 0.28);
  const brow = BROW_PAL[c.hBrow];
  const iris = shade(HAIR_PAL[c.hEye], -0.15);
  const lash = shade(brow, -0.25);
  const acc = ACC_PAL[c.hAcc];

  // 背景：深色立绘底
  px(ctx, 0, 0, SIZE, SIZE, '#1b2431');
  px(ctx, 0, 0, SIZE, 28, '#243146');
  px(ctx, 0, 50, SIZE, 14, '#18202c');
  for (let i = 0; i < 6; i++) px(ctx, 6 + i * 11, 8 + (i % 3) * 6, 2, 2, 'rgba(255,255,255,.05)');

  drawBody(ctx, skin, skinDark, skinLight);
  drawFace(ctx, c.face, skin, skinDark, skinLight);

  const eyeY = 27;
  drawEye(ctx, c.eye, 26, eyeY, iris, lash);
  drawEye(ctx, c.eye, 38, eyeY, iris, lash);

  const browY = 21 + (c.brow === 4 ? -1 : 0);
  drawBrow(ctx, c.brow, 26, browY, brow);
  drawBrow(ctx, c.brow, 38, browY, brow);

  drawHair(ctx, c.hair, c.face, hair, hairHi, skin);
  drawAcc(ctx, c.acc, acc, skinDark);

  // 头发盖住额头后补一点投影
  if (c.hair !== 0) {
    for (let y = 18; y <= 20; y++) px(ctx, 27, y, 12, 1, 'rgba(0,0,0,.07)');
  }
}

/** 生成 dataURL（64×64，放大交给 CSS 的 pixelated） */
export function avatarDataUrl(cfg) {
  const cv = document.createElement('canvas');
  cv.width = SIZE;
  cv.height = SIZE;
  drawAvatar(cv.getContext('2d'), cfg);
  return cv.toDataURL('image/png');
}

/** 预览：把 64×64 画到给定 canvas 上 */
export function paintPreview(canvas, cfg) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const cv = document.createElement('canvas');
  cv.width = SIZE;
  cv.height = SIZE;
  drawAvatar(cv.getContext('2d'), cfg);
  ctx.drawImage(cv, 0, 0, canvas.width, canvas.height);
}


















