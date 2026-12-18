// 主角头像：新形象由 avatarGen 生成 dataURL 存下来；旧的 p01..p10 预设仍然兼容
export const PORTRAITS = [
  { id: 'p01', label: '短发 · 偏白' },
  { id: 'p02', label: '寸头 · 深肤' },
  { id: 'p03', label: '微卷中分' },
  { id: 'p04', label: '侧分 · 利落' },
  { id: 'p05', label: '刺猬头 · 小麦' },
  { id: 'p06', label: '板寸 · 古铜' },
  { id: 'p07', label: '齐刘海 · 白净' },
  { id: 'p08', label: '半长碎发' },
  { id: 'p09', label: '短发 · 戴眼镜' },
  { id: 'p10', label: '浅棕染发' },
];

export const AVATAR_KEY = 'nz_avatar';

/** id 可以是预设编号、dataURL，或已经是 assets/ 路径 */
export const avatarSrc = (id) => {
  if (!id) return 'assets/portraits/p01.png';
  if (id.startsWith('data:') || id.startsWith('assets/')) return id;
  if (PORTRAITS.some((p) => p.id === id)) return `assets/portraits/${id}.png`;
  return 'assets/portraits/p01.png';
};

export function readAvatar() {
  try {
    const v = localStorage.getItem(AVATAR_KEY);
    return v || 'p01';
  } catch {
    return 'p01';
  }
}

export function writeAvatar(id) {
  try {
    localStorage.setItem(AVATAR_KEY, id);
  } catch {
    /* 忽略 */
  }
}