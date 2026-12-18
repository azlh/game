// 存档槽界面：4 格，读 / 存 / 删。首页的「继续游戏」和游戏内菜单共用
import { listSlots, readSlot, writeSlot, deleteSlot, buildSaveData, applySaveData, fmtTime } from '../engine/save.js?v=35';
import { play } from '../engine/audio.js?v=35';
import { keymap } from './keymap.js?v=35';
import { ask, toast } from './ui.js?v=35';

export async function openSlots(opts) {
  const { mode = 'load', game, onLoaded, onSaved, onClose, scene, estate } = opts;
  const root = document.createElement('div');
  root.className = 'slot-modal';
  root.innerHTML =
    '<div class="slot-panel">' +
    '  <div class="slot-head">' +
    '    <span class="slot-title">' + (mode === 'save' ? '存档' : '读档') + '</span>' +
    '    <button class="slot-close" aria-label="关闭">×</button>' +
    '  </div>' +
    '  <div class="slot-grid" id="slotGrid"><div class="slot-loading">读取中…</div></div>' +
    '  <div class="slot-foot"><span id="slotDir"></span><button class="btn small" id="slotRefresh">刷新</button></div>' +
    '</div>';
  document.body.appendChild(root);

  let focus = 0;
  let off = null;
  const close = () => {
    off?.();
    root.remove();
    onClose?.();
  };
  root.addEventListener('click', (e) => {
    if (e.target === root) close();
  });
  root.querySelector('.slot-close').addEventListener('click', close);

  const grid = root.querySelector('#slotGrid');
  const dirEl = root.querySelector('#slotDir');

  // 键盘 / 手柄：上下选格，确认读（存），返回关闭
  const cards = () => [...grid.querySelectorAll('.slot-card')];
  const mark = () => cards().forEach((c, i) => c.classList.toggle('kb-on', i === focus));
  off = keymap.use((a) => {
    if (!document.body.contains(root)) return false;
    const list = cards();
    if (!list.length) return false;
    if (a === 'up' || a === 'down') {
      focus = (focus + (a === 'down' ? 1 : -1) + list.length) % list.length;
      mark();
      list[focus].scrollIntoView({ block: 'nearest' });
      play('click');
      return true;
    }
    if (a === 'confirm') {
      const btn = list[focus]?.querySelector('.btn.primary') || list[focus]?.querySelector('button');
      if (btn) btn.click();
      return true;
    }
    if (a === 'cancel' || a === 'menu') {
      close();
      return true;
    }
    return false;
  });

  const render = async () => {
    grid.innerHTML = '<div class="slot-loading">读取中…</div>';
    const { dir, slots, where } = await listSlots();
    dirEl.textContent = '存档位置：' + dir + (where === 'local' ? '（旧浏览器兜底）' : '');
    grid.innerHTML = '';
    focus = 0;

    for (let i = 0; i < slots.length; i++) {
      const meta = slots[i];
      const card = document.createElement('div');
      card.className = 'slot-card' + (meta.exists ? '' : ' empty');

      const name = meta.slot === 0 ? '自动存档' : '存档 ' + meta.slot;
      const who = [meta.player, meta.hero && meta.hero !== meta.player ? meta.hero : '', meta.clsName].filter(Boolean).join(' · ');

      if (meta.exists) {
        card.innerHTML =
          '<div class="sc-top"><b>' + name + '</b><span class="sc-time">' + fmtTime(meta.at) + '</span></div>' +
          '<div class="sc-main">' + (meta.mapName || '战局') + ' · 第 ' + (meta.turn || 1) + ' 回合</div>' +
          '<div class="sc-sub">' + who + '</div>' +
          '<div class="sc-actions"></div>';
      } else {
        card.innerHTML =
          '<div class="sc-top"><b>' + name + '</b><span class="sc-time">空档</span></div>' +
          '<div class="sc-main empty-text">－ 空 －</div>' +
          '<div class="sc-sub">' + (mode === 'save' ? '可以把当前进度存在这里' : '还没有存档') + '</div>' +
          '<div class="sc-actions"></div>';
      }

      const actions = card.querySelector('.sc-actions');

      if (mode === 'save') {
        const saveBtn = document.createElement('button');
        saveBtn.className = 'btn small primary';
        saveBtn.textContent = meta.exists ? '覆盖' : '保存到此';
        saveBtn.addEventListener('click', async () => {
          if (meta.exists) {
            const ok = await ask(`覆盖存档 ${meta.slot}？当前内容会被替换。`, { ok: '覆盖', cancel: '取消', title: '覆盖存档' });
            if (!ok) return;
          }
          play('click');
          const data = buildSaveData(game, { scene, estate });
          const res = await writeSlot(meta.slot, data);
          if (res.ok) {
            onSaved?.(meta.slot, res);
            await render();
          } else {
            toast('保存失败：' + (res.error || '未知原因'), 2000);
          }
        });
        actions.appendChild(saveBtn);
      } else if (meta.exists) {
        const loadBtn = document.createElement('button');
        loadBtn.className = 'btn small primary';
        loadBtn.textContent = '读取';
        loadBtn.addEventListener('click', async () => {
          play('click');
          const data = await readSlot(meta.slot);
          if (!data) {
            toast('这个存档读不出来', 1800);
            return;
          }
          if (game && applySaveData(game, data)) {
            onLoaded?.(meta.slot, data);
            close();
          } else {
            onLoaded?.(meta.slot, data);
            close();
          }
        });
        actions.appendChild(loadBtn);
      }

      if (meta.exists) {
        const delBtn = document.createElement('button');
        delBtn.className = 'btn small danger';
        delBtn.textContent = '删除';
        delBtn.addEventListener('click', async () => {
          const ok = await ask(`删除存档 ${meta.slot}？不可恢复。`, { ok: '删除', cancel: '再想想', title: '删除存档' });
          if (!ok) return;
          await deleteSlot(meta.slot);
          await render();
        });
        actions.appendChild(delBtn);
      }

      grid.appendChild(card);
    }
    mark();
  };

  root.querySelector('#slotRefresh').addEventListener('click', render);
  await render();
  return close;
}







