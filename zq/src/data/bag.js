// 仓库：小世界的所有物品，存在 localStorage
const KEY = 'nz_bag';

export const KINDS = {
  dao: '道具',
  wu: '武器',
  fang: '防具',
  bao: '宝物',
  li: '礼物',
  cai: '材料',
};

export const KIND_ORDER = ['dao', 'wu', 'fang', 'bao', 'li', 'cai'];

const SEED = [
  { id: 'dj001', name: '金疮药', kind: 'dao', count: 3, note: '回复少量活力' },
  { id: 'zb001', name: '木剑', kind: 'wu', count: 1, note: '武力 +1' },
  { id: 'zb002', name: '布衣', kind: 'fang', count: 1, note: '防御 +1' },
  { id: 'cai001', name: '灵山松果', kind: 'cai', count: 5, note: '灵山松树上摘的' },
];

export function loadBag() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (Array.isArray(raw)) return raw;
  } catch {
    /* 忽略 */
  }
  saveBag(SEED);
  return SEED.map((i) => ({ ...i }));
}

export function saveBag(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* 忽略 */
  }
}

export function addItem(item) {
  const list = loadBag();
  const hit = list.find((i) => i.id === item.id);
  if (hit) hit.count += item.count || 1;
  else list.push({ ...item, count: item.count || 1 });
  saveBag(list);
  return list;
}

export function dropItem(id, n = 1) {
  const list = loadBag();
  const hit = list.find((i) => i.id === id);
  if (!hit) return list;
  hit.count -= n;
  const next = list.filter((i) => i.count > 0);
  saveBag(next);
  return next;
}

export function togglePin(id) {
  const list = loadBag();
  const hit = list.find((i) => i.id === id);
  if (hit) hit.pin = !hit.pin;
  saveBag(list);
  return list;
}