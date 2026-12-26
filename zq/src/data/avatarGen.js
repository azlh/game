// 主角形象合成（v37）：透明 PNG 像素素材 + 运行时合成上色
//
// 思路同《LPC Universal Character》《Picrew》这类捏脸系统：
//   每个部件是一张独立透明底的像素图（灰度版存明暗层次，成品色版直接贴），
//   运行时按固定图层顺序叠加，灰度部件用 multiply 乘上玩家选的色板色。
// 素材由 tools/gen_avatar_assets.py 生成到 assets/avatar/，可用 Aseprite 直接改图。
//
// 图层顺序：后发 → 脸 → 腮红 → 眼白 → 虹膜 → 睫毛 → 嘴 → 眉 → 身体 → 前发

export const SIZE = 128;

// 素材目录按模块位置解析，保证从根页或 tools/ 下的预览页打开都能取到
const ASSET_DIR = new URL('../../assets/avatar/', import.meta.url).href;
const ASSET_VER = '?v=52';

export const FACE_SHAPES = ['圆脸', '鹅蛋脸', '瓜子脸', '方脸'];
export const HAIRS = ['短发三七分', '双马尾', '长直发', '寸头'];
export const EYES = ['圆眼', '杏眼', '丹凤眼', '下垂眼', '细长眼', '星星眼'];
export const BROWS = ['自然眉', '细挑眉', '平眉', '剑眉', '浓眉'];
export const MOUTHS = ['微笑', '开口笑', '抿嘴', '虎牙', '嘟嘴'];

// 兼容旧接口：配饰并入服装，不再单独可调
export const ACCS = ['无'];

const FACE_KEYS = ['round', 'oval', 'pointed', 'square'];
const HAIR_KEYS = ['side', 'twin', 'long', 'buzz'];
const EYE_KEYS = ['round', 'almond', 'phoenix', 'droop', 'slim', 'star'];
const BROW_KEYS = ['natural', 'thin', 'straight', 'sword', 'thick'];
const MOUTH_KEYS = ['smile', 'open', 'tight', 'fang', 'pout'];

export const SKIN_PAL = [
  '#3b2418', '#4d2f1e', '#613d24', '#76502b', '#8b6234', '#a0773f', '#b48b4d',
  '#c69d5e', '#d5ad72', '#e0bb87', '#ebc99c', '#f2d7b2', '#f8e5c9', '#fdf1de',
];

export const HAIR_PAL = [
  '#0b0908', '#151110', '#221a15', '#31241b', '#432f1f', '#573c24', '#6d4b29',
  '#855c2e', '#9d6f33', '#b3853c', '#c79c4e', '#dfc07a', '#f2e3c4', '#ffffff',
];

export const BROW_PAL = HAIR_PAL;

export const EYE_PAL = [
  '#2b1a12', '#3c2517', '#4e311d', '#5f3d22', '#714a28', '#84582f', '#976938',
  '#a87a43', '#3a2a20', '#4a4a5a', '#5c7a6a', '#7a4a5a', '#3f5a7a', '#c8913a',
];

export const ACC_PAL = ['#0d0d0f', '#1f1f23', '#32323a', '#494952', '#63636d', '#7f7f8a', '#9c9ca7', '#babac4', '#d9d9e0', '#ffffff'];

const CFG_KEY = 'nz_avatar_cfg37';

const clampIdx = (v, len) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(len - 1, Math.round(n)));
};

export const DEFAULT_CFG = {
  face: 1, hair: 0, eye: 1, brow: 0, mouth: 0, acc: 0,
  hSkin: 12, hHair: 3, hEye: 1, hBrow: 3, hAcc: 0,
};

function toIdx(v, len) {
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
  c.mouth = clampIdx(c.mouth, MOUTHS.length);
  c.acc = 0;
  c.hSkin = toIdx(c.hSkin, SKIN_PAL.length);
  c.hHair = toIdx(c.hHair, HAIR_PAL.length);
  c.hEye = toIdx(c.hEye, EYE_PAL.length);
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

// ================= 素材清单与加载 =================
const BACK_HAIR = { side: [], twin: ['hair_twin_back'], long: ['hair_long_back'], buzz: [] };
const FRONT_HAIR = { side: ['hair_side'], twin: ['hair_twin_front'], long: ['hair_twin_front'], buzz: ['hair_buzz'] };

function assetList() {
  const list = [];
  for (const k of FACE_KEYS) list.push('face_' + k);
  list.push('face_blush');
  for (const k of EYE_KEYS) list.push(`eye_${k}_sclera`, `eye_${k}_iris`, `eye_${k}_lash`);
  for (const k of BROW_KEYS) list.push('brow_' + k);
  for (const k of MOUTH_KEYS) list.push('mouth_' + k);
  for (const k of ['hair_side', 'hair_twin_back', 'hair_twin_front', 'hair_long_back', 'hair_buzz']) list.push(k);
  list.push('body_school');
  return list;
}

const imgs = new Map();
let loadPromise = null;
let ready = false;
const waiters = new Set();

const TINT_OF = (name) => {
  if (name.startsWith('face_')) return 'skin';
  if (name.startsWith('hair_')) return 'hair';
  if (name.startsWith('brow_')) return 'brow';
  if (name.endsWith('_iris')) return 'eye';
  return null;
};

function loadOne(name) {
  return new Promise((resolve) => {
    const im = new Image();
    im.onload = () => { imgs.set(name, im); resolve(true); };
    im.onerror = () => { resolve(false); };   // 单张失败不阻塞整体
    im.src = ASSET_DIR + name + '.png' + ASSET_VER;
  });
}

/** 预载全部部件；返回 Promise，完成后通知订阅者重绘 */
export function ensureAssets() {
  if (!loadPromise) {
    loadPromise = Promise.all(assetList().map(loadOne)).then(() => {
      ready = true;
      waiters.forEach((fn) => { try { fn(); } catch { /* 忽略 */ } });
    });
  }
  return loadPromise;
}

/** 素材就绪后回调（已就绪则立刻执行） */
export function onAssets(cb) {
  if (ready) { cb(); return; }
  waiters.add(cb);
  ensureAssets();
}

export const assetsReady = () => ready;

// ================= 合成 =================
const tintCache = new Map();

function tinted(img, name, color) {
  const key = name + '|' + color;
  const hit = tintCache.get(key);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  cv.width = SIZE;
  cv.height = SIZE;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = color;
  g.fillRect(0, 0, SIZE, SIZE);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(img, 0, 0);
  tintCache.set(key, cv);
  return cv;
}

function layers(cfg) {
  const hair = HAIR_KEYS[cfg.hair];
  const eye = 'eye_' + EYE_KEYS[cfg.eye] + '_';
  const out = [];
  for (const n of BACK_HAIR[hair]) out.push([n, 'hair']);
  out.push(['face_' + FACE_KEYS[cfg.face], 'skin'], ['face_blush', null],
    [eye + 'sclera', null], [eye + 'iris', 'eye'], [eye + 'lash', null],
    ['mouth_' + MOUTH_KEYS[cfg.mouth], null], ['brow_' + BROW_KEYS[cfg.brow], 'brow'],
    ['body_school', null]);
  for (const n of FRONT_HAIR[hair]) out.push([n, 'hair']);
  return out;
}

function palette(cfg) {
  return {
    skin: SKIN_PAL[cfg.hSkin], hair: HAIR_PAL[cfg.hHair],
    brow: BROW_PAL[cfg.hBrow], eye: EYE_PAL[cfg.hEye],
  };
}

export function drawAvatar(ctx, cfg) {
  const c = normalizeCfg(cfg);
  const pal = palette(c);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SIZE, SIZE);
  for (const [name, tint] of layers(c)) {
    const img = imgs.get(name);
    if (!img) continue;
    const key = tint || TINT_OF(name);
    ctx.drawImage(key ? tinted(img, name, pal[key]) : img, 0, 0);
  }
}

export function avatarDataUrl(cfg) {
  const cv = document.createElement('canvas');
  cv.width = SIZE;
  cv.height = SIZE;
  drawAvatar(cv.getContext('2d'), cfg);
  return cv.toDataURL('image/png');
}

export function paintPreview(canvas, cfg) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const cv = document.createElement('canvas');
  cv.width = SIZE;
  cv.height = SIZE;
  drawAvatar(cv.getContext('2d'), cfg);
  ctx.drawImage(cv, 0, 0, canvas.width, canvas.height);
  // 素材还在路上：就绪后自动补一帧
  if (!ready) onAssets(() => paintPreview(canvas, cfg));
}
