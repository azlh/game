// 存档：4 个槽位，优先存到玩家本机 AppData\Roaming\NiZhuanYingJieZhuan\saves\slotN.json
// （由 tools/serve.py 的 /api/save 接口写入）；接口不可用时退回 localStorage，保证还能玩
import { WEATHERS } from '../config.js?v=35';
import { recalc } from './unit.js?v=35';
import { CLASSES } from '../data/classes.js?v=35';
import { loadParty } from '../data/party.js?v=35';

export const SLOTS = 4;
const LS_PREFIX = 'nz_slot_';

export const hasApi = () => typeof fetch === 'function' && String(location.protocol).startsWith('http');

// ---------- 存档内容 ----------
export function buildSaveData(game, opts = {}) {
  const mapDef = opts.mapDef || game.mapDef;
  const units = opts.units || game.units;
  const leader = units.find((u) => u.faction === 'shu' && u.leader);
  return {
    v: 2,
    at: Date.now(),
    mapId: mapDef.id,
    mapDef: JSON.parse(JSON.stringify({ id: mapDef.id, name: mapDef.name, rows: mapDef.rows, sides: mapDef.sides || [] })),
    mapName: opts.mapName || mapDef.name,
    turn: opts.turn ?? game.turn,
    phase: opts.phase || game.phase,
    over: opts.over !== undefined ? opts.over : game.over,
    weather: opts.weather || game.weather?.key || 'clear',
    player: opts.player || readPlayerName(),
    clsName: leader ? CLASSES[leader.cls]?.name || leader.cls : '',
    hero: leader ? leader.name : '',
    // 存档所在场景：battle = 战局；estate = 灵山四合院（读档后回到小世界）
    scene: opts.scene || 'battle',
    estate: opts.estate ? { cx: opts.estate.cx, cy: opts.estate.cy, cleared: !!opts.estate.cleared } : null,
    party: loadParty(),
    logs: (Array.isArray(opts.logs) ? opts.logs : game.logs).slice(-40),
    units: units.map((u) => ({
      id: u.id,
      name: u.name,
      leader: !!u.leader,
      faction: u.faction,
      cls: u.cls,
      avatar: u.avatar || null,
      lv: u.lv,
      exp: u.exp,
      weapon: u.weapon,
      stat: { ...u.stat },
      skills: u.skills.slice(),
      items: (u.items || []).map((x) => ({ ...x })),
      bio: u.bio || '',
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
  if (data.mapDef && Array.isArray(data.mapDef.rows)) game.loadMap(data.mapDef);
  else game.reset();
  game.turn = data.turn || 1;
  game.phase = data.phase || 'shu';
  game.over = data.over || null;
  game.weather = WEATHERS.find((w) => w.key === data.weather) || WEATHERS[0];

  for (const s of data.units) {
    const u = game.units.find((x) => x.id === s.id);
    if (!u) continue;
    if (s.cls) u.cls = s.cls;
    if (s.name) u.name = s.name;
    if (s.leader !== undefined) u.leader = !!s.leader;
    if (s.avatar) u.avatar = s.avatar;
    if (Array.isArray(s.items)) u.items = s.items.map((x) => ({ ...x }));
    if (s.bio) u.bio = s.bio;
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
  // 队伍不再从旧档恢复：旧档里可能还留着已删除的调试武将，整队统一以当前名录为准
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
  for (let i = 0; i <= SLOTS; i++) slots.push(lsMeta(i));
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
    } catch (e) {
      // 服务器明确报错（4xx/5xx）时不要偷偷写 localStorage，否则界面显示成功、存档目录却是空的
      if (/^\d{3}$/.test(String(e?.message || ''))) {
        return { ok: false, error: `存档接口返回 ${e.message}` };
      }
      /* 网络不通才本地兜底 */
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







