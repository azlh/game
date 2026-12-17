// 存档：4 个槽位，优先存到玩家本机 AppData\Roaming\NiZhuanYingJieZhuan\saves\slotN.json
// （由 tools/serve.py 的 /api/save 接口写入）；接口不可用时退回 localStorage，保证还能玩
import { WEATHERS } from '../config.js?v=18';
import { recalc } from './unit.js?v=18';
import { CLASSES } from '../data/classes.js?v=18';

export const SLOTS = 4;
const LS_PREFIX = 'nz_slot_';

export const hasApi = () => typeof fetch === 'function' && String(location.protocol).startsWith('http');

// ---------- 存档内容 ----------
export function buildSaveData(game, opts = {}) {
  const leader = game.units.find((u) => u.faction === 'shu' && u.leader);
  return {
    v: 2,
    at: Date.now(),
    mapId: game.mapDef.id,
    mapName: game.mapDef.name,
    turn: game.turn,
    phase: game.phase,
    over: game.over,
    weather: game.weather?.key || 'clear',
    player: opts.player || readPlayerName(),
    clsName: leader ? CLASSES[leader.cls]?.name || leader.cls : '',
    logs: game.logs.slice(-40),
    units: game.units.map((u) => ({
      id: u.id,
      faction: u.faction,
      cls: u.cls,
      avatar: u.avatar || null,
      lv: u.lv,
      exp: u.exp,
      weapon: u.weapon,
      stat: { ...u.stat },
      skills: u.skills.slice(),
      x: u.x,
      y: u.y,
      hp: u.hp,
      mp: u.mp,
      morale: u.morale,
      done: !!u.done,
      status: JSON.parse(JSON.stringify(u.status || {})),
    })),
  };
}

export function applySaveData(game, data) {
  if (!data || !Array.isArray(data.units)) return false;
  game.reset();
  game.turn = data.turn || 1;
  game.phase = data.phase || 'shu';
  game.over = data.over || null;
  game.weather = WEATHERS.find((w) => w.key === data.weather) || WEATHERS[0];

  for (const s of data.units) {
    const u = game.units.find((x) => x.id === s.id);
    if (!u) continue;
    if (s.cls) u.cls = s.cls;
    if (s.avatar) u.avatar = s.avatar;
    u.lv = s.lv ?? u.lv;
    if (s.stat) u.stat = { ...s.stat };
    if (s.weapon) u.weapon = s.weapon;
    if (Array.isArray(s.skills)) u.skills = s.skills.slice();
    recalc(u, false);
    u.hp = Math.max(0, Math.min(s.hp ?? u.hp, u.maxHp));
    u.mp = Math.max(0, Math.min(s.mp ?? u.mp, u.maxMp));
    u.morale = Math.max(0, Math.min(s.morale ?? u.morale, u.maxMorale));
    u.x = s.x;
    u.y = s.y;
    u.exp = s.exp || 0;
    u.done = !!s.done;
    u.status = JSON.parse(JSON.stringify(s.status || {}));
  }

  if (Array.isArray(data.logs) && data.logs.length) game.logs = data.logs.slice();
  game.syncCtx();
  game.emit('reset');
  game.changed();
  return true;
}

// ---------- 玩家名 ----------
const NAME_KEY = 'nz_player_name';
export function readPlayerName() {
  try {
    return localStorage.getItem(NAME_KEY) || '';
  } catch {
    return '';
  }
}
export function writePlayerName(name) {
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {
    /* 忽略 */
  }
}

// ---------- 本地兜底 ----------
function lsMeta(slot) {
  try {
    const raw = localStorage.getItem(LS_PREFIX + slot);
    if (!raw) return { slot, exists: false };
    const d = JSON.parse(raw);
    const leader = d.units?.find((u) => u.leader);
    return {
      slot,
      exists: true,
      at: d.at,
      turn: d.turn,
      mapName: d.mapName,
      player: d.player,
      hero: leader?.name || '',
      clsName: d.clsName || leader?.cls || '',
      where: 'localStorage',
    };
  } catch {
    return { slot, exists: false };
  }
}

async function api(path, opts) {
  const res = await fetch(path, { cache: 'no-store', ...opts });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

// ---------- 对外：四个槽位 ----------
export async function listSlots() {
  if (hasApi()) {
    try {
      const json = await api('/api/saves');
      return { dir: json.dir, where: 'appdata', slots: json.slots };
    } catch {
      /* 落到 localStorage */
    }
  }
  const slots = [];
  for (let i = 1; i <= SLOTS; i++) slots.push(lsMeta(i));
  return { dir: '浏览器 localStorage（未启用本地存档目录）', where: 'local', slots };
}

export async function readSlot(slot) {
  if (hasApi()) {
    try {
      const json = await api('/api/save?slot=' + slot);
      return json.data;
    } catch {
      /* 继续尝试本地 */
    }
  }
  try {
    const raw = localStorage.getItem(LS_PREFIX + slot);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function writeSlot(slot, data) {
  if (hasApi()) {
    try {
      const json = await api('/api/save?slot=' + slot, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ data }),
      });
      return { ok: true, where: 'appdata', dir: json.dir, meta: json.meta };
    } catch {
      /* 本地兜底 */
    }
  }
  try {
    localStorage.setItem(LS_PREFIX + slot, JSON.stringify(data));
    return { ok: true, where: 'local' };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

export async function deleteSlot(slot) {
  if (hasApi()) {
    try {
      await api('/api/save?slot=' + slot, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'delete' }),
      });
      return true;
    } catch {
      /* 继续删本地 */
    }
  }
  try {
    localStorage.removeItem(LS_PREFIX + slot);
    return true;
  } catch {
    return false;
  }
}

export const fmtTime = (ts) => {
  if (!ts) return '';
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};