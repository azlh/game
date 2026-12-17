// 极简音效：不加载音频文件，用 WebAudio 振荡器合成几下“点击/劈砍”的声音
// 音量存在 localStorage，菜单里的「音量」读写这里
const KEY = 'nz_volume';
let ctx = null;
let master = null;
let volume = 0.4;

try {
  const raw = localStorage.getItem(KEY);
  if (raw !== null) {
    const saved = Number(raw);
    if (Number.isFinite(saved) && saved >= 0) volume = Math.min(1, saved / 100);
  }
} catch {
  /* file:// 下 localStorage 可能不可用，忽略 */
}

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = volume;
  master.connect(ctx.destination);
  return ctx;
}

/** 浏览器要求首次用户手势后才能出声 */
export function unlock() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

export function getVolume() {
  return Math.round(volume * 100);
}

export function setVolume(pct) {
  volume = Math.max(0, Math.min(1, pct / 100));
  if (master) master.gain.value = volume;
  try {
    localStorage.setItem(KEY, String(Math.round(volume * 100)));
  } catch {
    /* 忽略 */
  }
}

const TONES = {
  click:  { f: 660, to: 660, t: 0.05, type: 'sine', gain: 0.12 },
  attack: { f: 240, to: 110, t: 0.10, type: 'square', gain: 0.14 },
  kill:   { f: 150, to: 60,  t: 0.30, type: 'sawtooth', gain: 0.16 },
  heal:   { f: 480, to: 760, t: 0.16, type: 'sine', gain: 0.12 },
  turn:   { f: 400, to: 540, t: 0.14, type: 'triangle', gain: 0.12 },
  save:   { f: 780, to: 980, t: 0.12, type: 'sine', gain: 0.12 },
};

export function play(name = 'click') {
  const c = ensure();
  if (!c || volume <= 0) return;
  const cfg = TONES[name] || TONES.click;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = cfg.type;
  o.frequency.setValueAtTime(cfg.f, c.currentTime);
  o.frequency.exponentialRampToValueAtTime(Math.max(40, cfg.to), c.currentTime + cfg.t);
  g.gain.setValueAtTime(cfg.gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + cfg.t);
  o.connect(g);
  g.connect(master);
  o.start();
  o.stop(c.currentTime + cfg.t + 0.02);
}