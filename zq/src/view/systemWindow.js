// 系统窗口：存档 / 操作（键位自定义）/ 设置 / 返回首页
// 小世界和战场共用
import { MenuWindow, Cross, toast, ask } from './ui.js?v=52';
import { keymap, ACTIONS, ACTION_NAME, DEFAULT_GAMEPAD, DEFAULT_KEYBOARD, KEY_LABEL } from './keymap.js?v=52';
import { settings, applyVolume, setBrightness, setTextSpeed, toggleAnim } from './settings.js?v=52';
import { listSlots, readSlot, writeSlot, deleteSlot, buildSaveData, fmtTime } from '../engine/save.js?v=52';
import { getVolume, play } from '../engine/audio.js?v=52';

export function createSystemWindow(ctx = {}) {
  const { game, onHome } = ctx;
  let slots = [];

  const win = new MenuWindow({
    title: '系统',
    tabs: () => {
      const list = [];
      // 只在剧情对话期间出现的「对话」页，位置在「存档」之前
      if (win.story) list.push({ id: 'talk', label: '对话' });
      list.push({ id: 'save', label: '存档' }, { id: 'keys', label: '操作' }, { id: 'set', label: '设置' }, { id: 'home', label: '返回首页' });
      return list;
    },
    rows: (tab) => {
      if (tab === 'talk') {
        const rows = [
          { label: '跳过剧情', value: '直接进入可操作部分', skip: true },
          { label: '快进剧情', value: '自动过对话，默认选第一项', ff: true },
          { label: '—— 对话记录（新 → 旧）——', value: '', divider: true },
        ];
        const log = (win.story?.log || []).slice().reverse();
        for (const l of log) rows.push({ label: `${l.who ? l.who + '：' : ''}${l.text}`, value: '', logRow: true });
        if (!log.length) rows.push({ label: '本章还没有对话。', value: '', logRow: true });
        return rows;
      }
      if (tab === 'save') {
        const rows = [{
          label: '自动存档',
          value: slots.find((s) => s.slot === 0 && s.time) ? fmtTime(slots.find((s) => s.slot === 0).time) : '空',
          slot: 0,
        }];
        for (let i = 1; i <= 4; i++) {
          const s = slots.find((x) => x.slot === i);
          rows.push({ label: `存档 ${i}`, value: s && s.time ? fmtTime(s.time) : '空档', slot: i });
        }
        rows.push({ label: '导出当前存档', value: '下载 JSON', exportNow: true });
        return rows;
      }
      if (tab === 'keys') {
        const rows = ACTIONS.map((a) => ({
          label: ACTION_NAME[a],
          value: `${keysLabel(a)}｜手柄 ${padLabel(a)}`,
          action: a,
        }));
        rows.push({ label: '恢复默认键位', value: '重置', reset: true });
        return rows;
      }
      if (tab === 'set') {
        return [
          { label: '音量', value: `${getVolume()}%`, setKey: 'vol' },
          { label: '亮度', value: `${settings.brightness}%`, setKey: 'bright' },
          { label: '字速', value: `${settings.textSpeed}`, setKey: 'speed' },
          { label: '战斗动画', value: settings.battleAnim ? '显示' : '不显示', setKey: 'anim' },
        ];
      }
      return [{ label: '返回首页', value: '会先问你存不存档' }];
    },
    body: (tab, self) => {
      if (tab === 'keys') {
        const bad = keymap.conflicts();
        return `<div class="mw-note">${bad.length ? `按键冲突：${bad.join('；')}` : '当前没有按键冲突'}</div>` +
          `<div class="mw-list">${self.rows().map((r, i) =>
            `<div class="mw-row${i === self.active ? ' on' : ''}" data-idx="${i}">` +
            `<span class="mw-lab">${r.label}</span><span class="mw-val">${r.value}</span></div>`).join('')}</div>` +
          '<div class="mw-note">选中一项后按确认，再按下要绑定的键（也支持手柄按钮）。鼠标与触屏不需要设置。</div>';
      }
      return null;
    },
    footer: (tab) => (tab === 'talk'
      ? '↑↓ 翻对话记录（新 → 旧） · Enter 执行 · Esc 返回'
      : tab === 'set'
        ? '↑↓ 选择 · ←→ 调整 · QE 切换标签 · Esc 返回'
        : '↑↓ 选择 · QE 切换标签 · Enter 确认 · Esc 返回'),
    onAction: (a, tab, self) => {
      if (tab === 'set') {
        const rows = self.rows();
        const r = rows[self.active];
        if (a === 'left' || a === 'right') {
          const d = a === 'left' ? -1 : 1;
          if (!r || !r.setKey) return false;
          if (r.setKey === 'vol') applyVolume(Math.max(0, Math.min(100, getVolume() + d * 5)));
          if (r.setKey === 'bright') setBrightness(settings.brightness + d * 5);
          if (r.setKey === 'speed') setTextSpeed(settings.textSpeed + d * 10);
          self.render();
          return true;
        }
        // 设置页的 QE 留给切换标签
        if (a === 'prevTab' || a === 'nextTab') return false;
      }
      return false;
    },
    onConfirm: (tab, row) => {
      const self = win;
      if (tab === 'talk') {
        if (row?.skip) { win.close(); win.story?.skip?.(); }
        else if (row?.ff) { win.close(); win.story?.fastForward?.(); }
        return;
      }
      if (tab === 'save') {
        if (row?.exportNow) return exportSave();
        openSlotCross(row?.slot ?? 1);
        return;
      }
      if (tab === 'keys') {
        if (row?.reset) {
          keymap.resetAll();
          toast('键位已恢复默认');
          self.render();
          return;
        }
        startCapture(row.action);
        return;
      }
      if (tab === 'set') {
        if (row?.setKey === 'anim') {
          toast(toggleAnim() ? '战斗动画：显示' : '战斗动画：不显示');
          self.render();
        }
        if (row?.setKey === 'vol') applyVolume(Math.min(100, getVolume() + 5));
        if (row?.setKey === 'bright') setBrightness(settings.brightness + 5);
        if (row?.setKey === 'speed') setTextSpeed(settings.textSpeed + 10);
        self.render();
        return;
      }
      if (tab === 'home') askHome();
    },
    onClose: () => {
      if (!win.tabs[win.tabIndex]) win.tabIndex = 0;  // 「对话」页消失后别停空页
      play('click');
    },
  });

  // ---------- 存档 ----------
  async function refreshSlots() {
    try {
      const res = await listSlots();
      const arr = Array.isArray(res) ? res : (res && res.slots) || [];
      slots = arr.map((s) => ({ ...s, time: s.time || s.at || 0 }));
    } catch {
      slots = [];
    }
    win.render();
  }

  function openSlotCross(slot) {
    new Cross().show({ nav: true,
      title: slot === 0 ? '自动存档' : `存档 ${slot}`,
      items: {
        up: { label: '保存', onPick: () => save(slot) },
        down: { label: '读取', onPick: () => load(slot) },
        left: { label: '删除', onPick: () => erase(slot) },
        right: { label: '导出', onPick: () => exportSlot(slot) },
      },
      onCancel: () => {},
    });
  }

  async function save(slot) {
    if (!game) return toast('这里没有可存的战局');
    try {
      const res = await writeSlot(slot, buildSaveData(game, saveOpts()));
      if (!res || res.ok === false) return toast('存档失败：' + (res?.error || '未知原因'));
      toast(`已存到${slot === 0 ? '自动存档' : `存档 ${slot}`}`);
      refreshSlots();
    } catch {
      toast('存档失败');
    }
  }

  /** 现在是什么场景：小世界里存的档，读回来也要回小世界 */
  function saveOpts() {
    const es = ctx.estate;
    if (es && es.open) {
      return { scene: 'estate', estate: { cx: es.cx, cy: es.cy, cleared: es.cleared }, ...(ctx.estateSave?.() || {}) };
    }
    return { scene: 'battle' };
  }

  async function load(slot) {
    try {
      const data = await readSlot(slot);
      if (!data) return toast('这个档位是空的');
      ctx.onLoad?.(slot, data);
      toast('读档完成');
      win.close();
    } catch {
      toast('读档失败');
    }
  }

  async function erase(slot) {
    const ok = await ask(`删除${slot === 0 ? '自动存档' : `存档 ${slot}`}？删掉就找不回来了。`, {
      ok: '删除',
      cancel: '再想想',
      title: '删除存档',
    });
    if (!ok) return;
    try {
      await deleteSlot(slot);
      toast('已删除');
      refreshSlots();
    } catch {
      toast('删除失败');
    }
  }

  async function exportSlot(slot) {
    try {
      const data = await readSlot(slot);
      if (!data) return toast('这个档位是空的');
      download(`nz-slot${slot}.json`, JSON.stringify(data));
    } catch {
      toast('导出失败');
    }
  }

  function exportSave() {
    if (!game) return toast('这里没有可导出的战局');
    download('nz-current.json', JSON.stringify(buildSaveData(game, saveOpts())));
    toast('已导出当前存档');
  }

  function download(name, text) {
    const blob = new Blob([text], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // ---------- 键位 ----------
  function keysLabel(action) {
    const keys = Object.entries(keymap.keyboard)
      .filter(([, list]) => (list || []).includes(action))
      .map(([code]) => KEY_LABEL[code] || code);
    return keys.length ? keys.join(' / ') : '未绑定';
  }

  function padLabel(action) {
    const list = keymap.gamepad[action] || [];
    const names = { 0: 'A', 1: 'B', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'View', 9: 'Menu' };
    if (action === 'up' || action === 'down' || action === 'left' || action === 'right') return '十字 / 左摇杆';
    return list.map((b) => names[b] || b).join(' / ') || '未绑定';
  }

  function startCapture(action) {
    toast('请按下新的键…');
    keymap.beginCapture((code) => {
      if (String(code).startsWith('pad:')) {
        const btn = Number(String(code).slice(4));
        keymap.bindGamepad(btn, action);
      } else {
        const conflict = keymap.bindKeyboard(code, action);
        if (conflict.length) toast(`已覆盖：${conflict.join('；')}`, 2000);
      }
      win.render();
    });
  }

  // ---------- 返回首页 ----------
  function askHome() {
    new Cross().show({ nav: true,
      title: '进度会消失，要自动存档吗？',
      focus: 'down',
      items: {
        up: {
          label: '自动存档并返回',
          onPick: async () => {
            if (game) await writeSlot(0, buildSaveData(game, saveOpts())).catch(() => {});
            win.close();
            onHome?.();
          },
        },
        left: {
          label: '直接返回',
          onPick: () => {
            win.close();
            onHome?.();
          },
        },
        down: { label: '取消', onPick: () => {} },
      },
    });
  }

  win.showTab = (tab, { onHome: h, onLoad, story } = {}) => {
    if (h) ctx.onHome = h;
    if (onLoad) ctx.onLoad = onLoad;
    if (story !== undefined) win.story = story;
    win.show(tab);
    if (tab === 'save') refreshSlots();
  };
  win.refreshSlots = refreshSlots;
  win.setGame = (g) => { ctx.game = g; };
  win.setEstate = (es) => { ctx.estate = es; };
  win.setEstateSave = (fn) => { ctx.estateSave = fn; };
  win.isSystem = true;
  return win;
}

export const KEYMAP_DEFAULTS = { DEFAULT_GAMEPAD, DEFAULT_KEYBOARD };










