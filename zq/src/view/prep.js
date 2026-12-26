// 战斗准备：开始战役 / 出战选人 / 出击位置 / 菜单 / 退却
import { parseMap } from '../engine/map.js?v=52';
import { canEnterTerrain } from '../engine/terrain.js?v=52';
import { deployCells } from '../data/maps.js?v=52';
import { keymap } from './keymap.js?v=52';
import { play } from '../engine/audio.js?v=52';

const MENU = [
  { id: 'start', label: '开始战役', sub: '出发' },
  { id: 'pick', label: '出战选人', sub: '选择出场武将' },
  { id: 'place', label: '出击位置', sub: '调整开场站位' },
  { id: 'sys', label: '菜单', sub: '系统窗口' },
  { id: 'quit', label: '退却', sub: '返回小世界' },
];

export class BattlePrep {
  constructor() {
    this.el = document.createElement('div');
    this.el.id = 'prep';
    this.el.className = 'prep hidden';
    document.body.appendChild(this.el);
    this.open = false;
    this.mode = 'menu';
    this.active = 0;
    this.unitIdx = 0;
    this.off = keymap.use((a) => this.onAction(a));
  }

  /**
   * @param {object} opts
   *  mapDef, party(队伍记录), capacity(出战上限), positions(预设站位)
   *  onStart(selectedRecords, positions), onRetreat(), onSystem()
   */
  show(opts) {
    this.opts = opts;
    this.map = parseMap(opts.mapDef);
    // 出生点区域：null = 这张图没画区域，全图随便摆
    this.zone = deployCells(opts.mapDef, 'shu');
    this.warn = '';
    const cap = Math.min(opts.capacity || 6, opts.party.length || 1);
    this.picked = opts.party.slice(0, cap);
    // 队伍中的主角优先
    this.picked.sort((a, b) => (b.id === 'hero' ? 1 : 0) - (a.id === 'hero' ? 1 : 0));
    this.positions = this.placeAll(opts.positions || []);
    this.active = 0;
    this.mode = 'menu';
    this.open = true;
    this.el.classList.remove('hidden');
    this.render();
  }

  /** 区域转成 "x,y" 集合，顺序按行扫下来的先后 */
  zoneSet() {
    if (!this.zone) return null;
    return new Set(this.zone.map((c) => `${c.x},${c.y}`));
  }

  /**
   * 按出生点区域把 N 个武将摆好：先占预设位置，占不下就顺着区域找空格
   */
  placeAll(seed = []) {
    const zoneSet = this.zoneSet();
    const used = new Set();
    const n = this.picked.length;
    const out = new Array(n);
    const free = (i, x, y) => {
      if (used.has(`${x},${y}`)) return false;
      if (zoneSet && !zoneSet.has(`${x},${y}`)) return false;
      return canEnterTerrain(this.picked[i]?.cls, this.map.terrainAt(x, y));
    };
    for (let i = 0; i < n; i++) {
      const s = seed[i];
      if (!s) continue;
      if (free(i, s.x, s.y)) {
        out[i] = { x: s.x, y: s.y };
        used.add(`${s.x},${s.y}`);
      }
    }
    const cells = this.zone
      ? this.zone
      : Array.from({ length: this.map.rows }, (_, y) => ({ y }))
          .flatMap(({ y }) => Array.from({ length: this.map.cols }, (_, x) => ({ x, y })));
    for (let i = 0; i < n; i++) {
      if (out[i]) continue;
      const c = cells.find((p) => free(i, p.x, p.y));
      if (c) {
        out[i] = { x: c.x, y: c.y };
        used.add(`${c.x},${c.y}`);
      }
    }
    return out.filter(Boolean);
  }

  hide() {
    this.open = false;
    this.el.classList.add('hidden');
  }

  onAction(a) {
    if (!this.open) return false;
    if (this.mode === 'pick') {
      if (a === 'up' || a === 'down') {
        const n = this.opts.party.length;
        this.unitIdx = (this.unitIdx + (a === 'down' ? 1 : -1) + n) % n;
        this.render();
        return true;
      }
      if (a === 'confirm') {
        this.togglePick(this.opts.party[this.unitIdx]);
        return true;
      }
      if (a === 'cancel') {
        this.mode = 'menu';
        this.render();
        return true;
      }
      return true;
    }
    if (this.mode === 'place') {
      if (a === 'up' || a === 'down') {
        const n = this.picked.length;
        if (n) this.unitIdx = (this.unitIdx + (a === 'down' ? 1 : -1) + n) % n;
        this.render();
        return true;
      }
      if (a === 'cancel') {
        this.mode = 'menu';
        this.render();
        return true;
      }
      return true;
    }
    // 菜单
    if (a === 'up' || a === 'down') {
      this.active = (this.active + (a === 'down' ? 1 : -1) + MENU.length) % MENU.length;
      this.render();
      return true;
    }
    if (a === 'confirm') {
      this.act(MENU[this.active].id);
      return true;
    }
    if (a === 'cancel') {
      this.act('quit');
      return true;
    }
    return false;
  }

  act(id) {
    play('click');
    if (id === 'start') return this.startBattle();
    if (id === 'pick') { this.mode = 'pick'; this.unitIdx = 0; this.render(); return; }
    if (id === 'place') { this.mode = 'place'; this.unitIdx = 0; this.render(); return; }
    if (id === 'sys') { this.opts.onSystem?.(); return; }
    if (id === 'quit') { this.hide(); this.opts.onRetreat?.(); }
  }

  togglePick(rec) {
    if (!rec) return;
    const i = this.picked.findIndex((p) => p.id === rec.id);
    if (i >= 0) {
      if (this.picked.length <= 1) return; // 至少留一个
      this.picked.splice(i, 1);
    } else {
      const cap = this.opts.capacity || 6;
      if (this.picked.length >= cap) return; // 上限由战役决定
      this.picked.push(rec);
    }
    this.positions = this.placeAll(this.positions);
    this.render();
  }

  startBattle() {
    if (!this.picked.length) return;
    this.hide();
    this.opts.onStart?.(this.picked, this.positions);
  }

  // ---------- 渲染 ----------
  render() {
    if (!this.open) return;
    const cap = this.opts.capacity || 6;
    const map = this.opts.mapDef;
    this.el.innerHTML =
      '<div class="prep-panel">' +
      '  <div class="prep-left">' +
      `    <div class="prep-title">战斗准备 · ${map.name}</div>` +
      `    <div class="prep-sub">${map.intro || ''}<br>出战上限 ${cap} 人 · 已选 ${this.picked.length} 人</div>` +
      '    <div class="prep-menu">' +
      MENU.map((m, i) =>
        `<button class="prep-item${i === this.active && this.mode === 'menu' ? ' on' : ''}" data-id="${m.id}">` +
        `${m.label}<span>${m.sub}</span></button>`).join('') +
      '    </div>' +
      '  </div>' +
      '  <div class="prep-right">' +
      '    <div class="prep-map"><canvas id="prepMap"></canvas></div>' +
      '    <div class="prep-list">' +
      this.opts.party.map((p, i) => {
        const on = this.picked.some((x) => x.id === p.id);
        const hot = this.mode !== 'menu' && i === this.unitIdx;
        return `<div class="prep-unit${on ? ' on' : ''}${hot ? ' hot' : ''}" data-unit="${i}" ` +
          `style="${hot ? 'outline:1px solid rgba(240,220,160,.8)' : ''}">` +
          `<span>${p.name} · ${p.clsName || p.cls}</span><span>Lv.${p.lv}${on ? ' ✓' : ''}</span></div>`;
      }).join('') +
      '    </div>' +
      `    <div class="prep-hint">${this.hint()}</div>` +
      '  </div>' +
      '</div>';

    this.el.querySelectorAll('.prep-item').forEach((b) => {
      b.addEventListener('click', () => {
        const i = MENU.findIndex((m) => m.id === b.dataset.id);
        this.active = i;
        this.act(b.dataset.id);
      });
    });
    this.el.querySelectorAll('.prep-unit').forEach((b) => {
      b.addEventListener('click', () => {
        this.unitIdx = Number(b.dataset.unit);
        if (this.mode === 'pick') this.togglePick(this.opts.party[this.unitIdx]);
        else this.render();
      });
    });
    this.drawPreview();
  }

  hint() {
    if (this.warn) return this.warn;
    if (this.mode === 'pick') return '↑↓ 选人 · 确认键加入/移出 · Esc 返回';
    if (this.mode === 'place') {
      return this.zone
        ? '↑↓ 换武将 · 点击青色区域内的格子放人 · Esc 返回'
        : '↑↓ 换武将 · 点击地图格子放人 · Esc 返回';
    }
    return '↑↓ 选择 · 确认键进入 · Esc 退却';
  }

  drawPreview() {
    const cv = this.el.querySelector('#prepMap');
    if (!cv) return;
    const cols = this.map.cols;
    const rows = this.map.rows;
    const cell = Math.max(8, Math.floor(360 / cols));
    cv.width = cols * cell;
    cv.height = rows * cell;
    const ctx = cv.getContext('2d');
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        ctx.fillStyle = this.map.terrainAt(x, y).color;
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
    // 出生点区域：开战前只能把武将摆在这些格子里
    if (this.zone) {
      for (const { x, y } of this.zone) {
        ctx.fillStyle = 'rgba(120,214,255,.22)';
        ctx.fillRect(x * cell, y * cell, cell, cell);
        ctx.strokeStyle = 'rgba(150,226,255,.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x * cell + 0.5, y * cell + 0.5, cell - 1, cell - 1);
      }
    }
    this.picked.forEach((p, i) => {
      const pos = this.positions[i] || this.defaultPos(i);
      if (!pos) return;
      ctx.fillStyle = i === this.unitIdx && this.mode === 'place' ? '#ffe9a8' : '#e8604a';
      ctx.beginPath();
      ctx.arc(pos.x * cell + cell / 2, pos.y * cell + cell / 2, Math.max(4, cell * 0.32), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a1408';
      ctx.font = `700 ${Math.max(8, cell * 0.5)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), pos.x * cell + cell / 2, pos.y * cell + cell / 2);
    });

    cv.onclick = (e) => {
      if (this.mode !== 'place') return;
      const r = cv.getBoundingClientRect();
      const x = Math.floor(((e.clientX - r.left) / r.width) * cols);
      const y = Math.floor(((e.clientY - r.top) / r.height) * rows);
      const unit = this.picked[this.unitIdx];
      const zoneSet = this.zoneSet();
      if (zoneSet && !zoneSet.has(`${x},${y}`)) {
        this.warn = '只能摆在青色的出生点区域里';
        this.render();
        return;
      }
      if (!canEnterTerrain(unit?.cls, this.map.terrainAt(x, y))) {
        this.warn = `${unit?.name || '这个兵种'}进不了这格地形`;
        this.render();
        return;
      }
      if (this.positions.some((p, i) => i !== this.unitIdx && p && p.x === x && p.y === y)) {
        this.warn = '这一格已经有人了';
        this.render();
        return;
      }
      this.warn = '';
      this.positions[this.unitIdx] = { x, y };
      this.render();
    };
  }

  defaultPos(i) {
    const src = this.opts.mapDef.sides.find((s) => s.faction === 'shu')?.units?.[i];
    return src ? { x: src.x, y: src.y } : { x: 2, y: this.map.rows - 2 };
  }
}




