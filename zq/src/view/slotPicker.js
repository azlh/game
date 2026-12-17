// 存档槽界面：4 格，读 / 存 / 删。首页的「继续游戏」和游戏内菜单共用
import { listSlots, readSlot, writeSlot, deleteSlot, buildSaveData, applySaveData, fmtTime } from '../engine/save.js?v=18';
import { play } from '../engine/audio.js?v=18';

export async function openSlots(opts) {
  const { mode = 'load', game, onLoaded, onSaved, onClose } = opts;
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

  const close = () => {
    root.remove();
    onClose?.();
  };
  root.addEventListener('click', (e) => {
    if (e.target === root) close();
  });
  root.querySelector('.slot-close').addEventListener('click', close);

  const grid = root.querySelector('#slotGrid');
  const dirEl = root.querySelector('#slotDir');

  const render = async () => {
    grid.innerHTML = '<div class="slot-loading">读取中…</div>';
    const { dir, slots, where } = await listSlots();
    dirEl.textContent = '存档位置：' + dir + (where === 'local' ? '（旧浏览器兜底）' : '');
    grid.innerHTML = '';

    for (let i = 0; i < slots.length; i++) {
      const meta = slots[i];
      const card = document.createElement('div');
      card.className = 'slot-card' + (meta.exists ? '' : ' empty');

      if (meta.exists) {
        card.innerHTML =
          '<div class="sc-top"><b>存档 ' + meta.slot + '</b><span class="sc-time">' + fmtTime(meta.at) + '</span></div>' +
          '<div class="sc-main">' + (meta.mapName || '战局') + ' · 第 ' + (meta.turn || 1) + ' 回合</div>' +
          '<div class="sc-sub">' + (meta.player ? meta.player + ' · ' : '') + (meta.hero || '') + ' ' + (meta.clsName || '') + '</div>' +
          '<div class="sc-actions"></div>';
      } else {
        card.innerHTML =
          '<div class="sc-top"><b>存档 ' + meta.slot + '</b><span class="sc-time">空档</span></div>' +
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
          if (meta.exists && !confirm(`覆盖存档 ${meta.slot}？当前内容会被替换。`)) return;
          play('click');
          const data = buildSaveData(game);
          const res = await writeSlot(meta.slot, data);
          if (res.ok) {
            onSaved?.(meta.slot, res);
            await render();
          } else {
            alert('保存失败：' + (res.error || '未知原因'));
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
            alert('这个存档读不出来');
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
          if (!confirm(`删除存档 ${meta.slot}？不可恢复。`)) return;
          await deleteSlot(meta.slot);
          await render();
        });
        actions.appendChild(delBtn);
      }

      grid.appendChild(card);
    }
  };

  root.querySelector('#slotRefresh').addEventListener('click', render);
  await render();
  return close;
}