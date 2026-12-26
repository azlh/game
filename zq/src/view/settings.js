// 系统设置：音量 / 亮度 / 字速 / 战斗动画，存 localStorage
import { getVolume, setVolume } from '../engine/audio.js?v=55';

const KEY = 'nz_set';
const DEFAULTS = { brightness: 100, textSpeed: 40, battleAnim: true };

function read() {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) || '{}') || {}) };
  } catch {
    return { ...DEFAULTS };
  }
}

export const settings = read();

export function saveSettings() {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* 忽略 */
  }
}

export function applySettings() {
  const app = document.getElementById('app');
  if (app) app.style.filter = `brightness(${settings.brightness / 100})`;
  setVolume(getVolume()); // 保持与音量滑块一致
}

export function setBrightness(v) {
  settings.brightness = Math.max(30, Math.min(130, Math.round(v)));
  applySettings();
  saveSettings();
}

export function setTextSpeed(v) {
  settings.textSpeed = Math.max(0, Math.min(100, Math.round(v)));
  saveSettings();
}

export function toggleAnim() {
  settings.battleAnim = !settings.battleAnim;
  saveSettings();
  return settings.battleAnim;
}

export function applyVolume(v) {
  setVolume(v);
}




