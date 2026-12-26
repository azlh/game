// 洛书：归神龟管，要先给它找一样材料才肯开
// - 玄龟甲片：灵山仙顶的妖兽身上带的甲片（打赢仙顶即可拾到一片）
// - 开了之后可以把打过的战役再打一遍（练级 / 补收隐藏宝物）
// - 正气值：跟着主角一路的选择走，最后影响结局
const KEY = 'nz_luo';
const ZQ_KEY = 'nz_zhengqi';

export const MATERIAL = {
  id: 'xuangui',
  name: '玄龟甲片',
  desc: '灵山仙顶的妖兽护身的甲片，硬得像石头，神龟认得这东西。',
};

export const LUO_DEFAULT = { asked: false, unlocked: false, material: false, given: false };

export function luoState() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    return { ...LUO_DEFAULT, ...(raw && typeof raw === 'object' ? raw : {}) };
  } catch {
    return { ...LUO_DEFAULT };
  }
}

export function setLuo(patch) {
  const next = { ...luoState(), ...(patch || {}) };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* 忽略 */ }
  return next;
}

/** 在灵山仙顶拾到材料（只在还没交给神龟时补一片） */
export function gainMaterial() {
  const s = luoState();
  if (s.given) return false;
  if (s.material) return false;
  setLuo({ material: true });
  return true;
}

export function giveMaterial() {
  const s = luoState();
  if (!s.material) return false;
  setLuo({ material: false, given: true, unlocked: true });
  return true;
}

// ---------- 正气值（-100 ~ 100） ----------
export function zhengqi() {
  const n = Number(localStorage.getItem(ZQ_KEY));
  return Number.isFinite(n) ? Math.max(-100, Math.min(100, n)) : 0;
}

export function addZhengqi(d) {
  const n = Math.max(-100, Math.min(100, zhengqi() + (Number(d) || 0)));
  try { localStorage.setItem(ZQ_KEY, String(n)); } catch { /* 忽略 */ }
  return n;
}

export function zhengqiLabel(v = zhengqi()) {
  if (v >= 60) return '浩然';
  if (v >= 20) return '清正';
  if (v > -20) return '平常';
  if (v > -60) return '偏私';
  return '浊气缠身';
}

/** 给界面用的百分比（-100..100 → 0..100，50 为中间） */
export const zqPercent = (v = zhengqi()) => Math.round((v + 100) / 2);
