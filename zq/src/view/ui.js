// 通用界面组件：十字悬浮窗 + 标签页窗口 + 通用弹窗 + 小提示
// 约定：所有窗口都能用 方向键/摇杆 选、确认键点、返回键关；点窗外＝返回。
import { keymap } from './keymap.js?v=35';
import { play } from '../engine/audio.js?v=35';

const DIRS = ['up', 'right', 'down', 'left'];

/** 收起窗口后吃掉紧随的一次点击，免得点到棋盘上误下令 */
function swallowNextClick() {
  const eat = (e) => {
    e.stopPropagation();
    e.preventDefault();
    document.removeEventListener('click', eat, true);
  };
  document.addEventListener('click', eat, true);
  setTimeout(() => document.removeEventListener('click', eat, true), 320);
}

/** 十字悬浮窗：四个方向各一个选项（可禁用），支持键盘/手柄/鼠标/触屏 */
export class Cross {
  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'cross hidden';
    this.el.innerHTML =
      '<div class="cross-core"></div>' +
      '<button class="cross-item up" data-dir="up"></button>' +
      '<button class="cross-item right" data-dir="right"></button>' +
      '<button class="cross-item down" data-dir="down"></button>' +
      '<button class="cross-item left" data-dir="left"></button>';
    document.body.appendChild(this.el);
    this.items = {};
    this.open = false;
    this.nav = false;
    this.focus = null;

    this.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-dir]');
      if (b) this.pick(b.dataset.dir);
    });
    this.el.addEventListener('mouseover', (e) => {
      const b = e.target.closest('[data-dir]');
      if (b && !b.classList.contains('empty')) this.setFocus(b.dataset.dir, false);
    });
    // 点窗外 = 返回
    this.onOutside = (e) => {
      if (!this.open || this.el.contains(e.target)) return;
      swallowNextClick();
      this.cancel();
    };
    document.addEventListener('pointerdown', this.onOutside, true);
    this.off = keymap.use((a) => this.onAction(a));
  }

  show({ title = '', items = {}, onCancel, nav = false, at = null, className = '', focus = null } = {}) {
    this.items = items;
    this.onCancel = onCancel;
    this.nav = !!nav;
    this.el.querySelector('.cross-core').textContent = title;
    let first = null;
    for (const dir of DIRS) {
      const b = this.el.querySelector(`.cross-item.${dir}`);
      const it = items[dir];
      b.textContent = it ? it.label : '';
      b.classList.toggle('empty', !it || !!it.disabled);
      b.classList.toggle('on', false);
      if (!first && it && !it.disabled) first = dir;
    }
    this.dirAt = 0;
    this.focus = (focus && items[focus] && !items[focus].disabled ? focus : first) || null;
    if (this.focus) this.setFocus(this.focus, false);
    this.el.className = 'cross' + (className ? ' ' + className : '');
    if (at) {
      const w = 300;
      const h = 300;
      const x = Math.max(6, Math.min(window.innerWidth - w - 6, at.x - w / 2));
      const y = Math.max(6, Math.min(window.innerHeight - h - 6, at.y - h / 2));
      this.el.style.left = x + 'px';
      this.el.style.top = y + 'px';
      this.el.style.margin = '0';
    } else {
      this.el.style.left = '';
      this.el.style.top = '';
      this.el.style.margin = '';
    }
    this.el.classList.remove('hidden');
    this.open = true;
    return this;
  }

  hide() {
    this.el.classList.add('hidden');
    this.open = false;
    this.items = {};
    this.focus = null;
  }

  cancel() {
    if (!this.open) return;
    this.hide();
    play('cancel');
    this.onCancel?.();
  }

  setFocus(dir, sound = true) {
    const it = this.items[dir];
    if (!it || it.disabled) return;
    this.focus = dir;
    for (const d of DIRS) this.el.querySelector(`.cross-item.${d}`).classList.toggle('on', d === dir);
    if (sound) play('click');
  }

  pick(dir) {
    const it = this.items[dir];
    if (!it || it.disabled) return;
    play('click');
    this.hide();
    it.onPick?.();
  }

  activate() {
    if (this.focus) this.pick(this.focus);
  }

  focusDir(dir) {
    if (this.items[dir] && !this.items[dir].disabled) this.setFocus(dir);
  }

  /**
   * 方向键：先移高亮；同一方向 380ms 内再按一次 = 直接触发（↑↑ / ↓↓ / ←← / →→）
   * 也支持「移好高亮再按确认键」，两条路都不误触。
   */
  navigate(dir) {
    const it = this.items[dir];
    if (!it || it.disabled) return false;
    const now = performance.now();
    if (this.focus === dir && now - (this.dirAt || 0) < 380) {
      this.pick(dir);
      return true;
    }
    this.setFocus(dir);
    this.dirAt = now;
    return true;
  }

  onAction(a) {
    if (!this.open) return false;
    // 导航模式：方向键移高亮，确认键执行；同一方向快速连按两次也执行
    if (this.nav) {
      if (this.items[a]) {
        this.navigate(a);
        return true;
      }
      if (a === 'confirm') {
        this.activate();
        return true;
      }
      if (a === 'cancel') {
        this.cancel();
        return true;
      }
      if (DIRS.includes(a)) return true;
      return false;
    }
    // 直接模式：方向键即选
    if (this.items[a]) {
      this.pick(a);
      return true;
    }
    if (a === 'cancel') {
      this.cancel();
      return true;
    }
    if (DIRS.includes(a)) return true;
    return false;
  }
}

/** 标签页窗口：标题 + 标签 + 列表/自定义内容 */
export class MenuWindow {
  constructor(opts = {}) {
    this.opts = opts;
    this.tabIndex = 0;
    this.active = 0;
    this.open = false;
    this.el = document.createElement('div');
    this.el.className = 'mw hidden';
    this.el.innerHTML =
      '<div class="mw-panel">' +
      '  <div class="mw-head">' +
      '    <div class="mw-title"></div>' +
      '    <div class="mw-tabs"></div>' +
      '    <button class="mw-x" aria-label="关闭">×</button>' +
      '  </div>' +
      '  <div class="mw-body"></div>' +
      '  <div class="mw-foot"></div>' +
      '</div>';
    document.body.appendChild(this.el);
    this.el.querySelector('.mw-x').addEventListener('click', () => this.close());
    // 点窗外＝返回
    this.el.addEventListener('pointerdown', (e) => {
      if (e.target === this.el) {
        swallowNextClick();
        this.close();
      }
    });
    this.el.addEventListener('click', (e) => {
      const row = e.target.closest('.mw-row');
      if (row && row.dataset.idx != null) {
        this.active = Number(row.dataset.idx);
        if (this.dragged) {
          this.dragged = false;
          return;
        }
        this.render();
        if (this.opts.onRowClick) this.opts.onRowClick(this.rows()[this.active], this.active, this);
        else this.confirm();
        return;
      }
      const tab = e.target.closest('.mw-tab');
      if (tab) {
        this.tabIndex = Number(tab.dataset.idx);
        this.active = 0;
        this.render();
      }
    });
    this.off = keymap.use((a) => this.onAction(a));
  }

  get tabs() {
    const t = this.opts.tabs;
    return typeof t === 'function' ? t() || [] : t || [];
  }

  get tab() {
    return this.tabs[this.tabIndex] || { id: 'default', label: '' };
  }

  rows() {
    const fn = this.opts.rows;
    return fn ? fn(this.tab.id) || [] : [];
  }

  show(tabId) {
    if (tabId) {
      const i = this.tabs.findIndex((t) => t.id === tabId);
      if (i >= 0) this.tabIndex = i;
    }
    this.open = true;
    this.el.classList.remove('hidden');
    this.render();
    play('open');
  }

  close() {
    if (!this.open) return;
    this.open = false;
    this.el.classList.add('hidden');
    play('cancel');
    this.opts.onClose?.();
  }

  /** 换成另一套配置复用同一个窗口（标题/标签/行都各写一遍的问题集中到这里） */
  reset(opts = {}) {
    this.opts = opts;
    this.tabIndex = 0;
    this.active = 0;
    if (this.open) this.render();
  }

  switchTab(d) {
    if (!this.tabs.length) return false;
    this.tabIndex = (this.tabIndex + d + this.tabs.length) % this.tabs.length;
    this.active = 0;
    this.render();
    play('click');
    return true;
  }

  render() {
    if (!this.open) return;
    const op = this.opts;
    this.el.querySelector('.mw-title').textContent =
      typeof op.title === 'function' ? op.title(this.tab.id) : op.title || '';

    this.el.querySelector('.mw-tabs').innerHTML = this.tabs
      .map((t, i) => `<button class="mw-tab${i === this.tabIndex ? ' on' : ''}" data-idx="${i}">${t.label}</button>`)
      .join('');

    const body = this.el.querySelector('.mw-body');
    const custom = op.body?.(this.tab.id, this);
    if (custom != null) {
      body.innerHTML = custom;
      body.querySelector('.mw-active')?.scrollIntoView({ block: 'nearest' });
    } else {
      const list = this.rows();
      if (this.active > list.length - 1) this.active = Math.max(0, list.length - 1);
      body.innerHTML = `<div class="mw-list">${list
        .map((r, i) => {
          const val = r.value != null ? `<span class="mw-val${r.danger ? ' danger' : ''}">${r.value}</span>` : '';
          return `<div class="mw-row${i === this.active ? ' on' : ''}" data-idx="${i}">` +
            `<span class="mw-lab">${r.label || ''}</span>${val}</div>`;
        })
        .join('') || '<div class="mw-empty">这里还什么都没有。</div>'}</div>`;
      body.querySelector('.mw-row.on')?.scrollIntoView({ block: 'nearest' });
      if (op.onDrag) this.bindDrag(body);
    }

    const hint = op.footer
      ? op.footer(this.tab.id)
      : `↑↓ 选择 · ←→ 切换标签 · ${keymap.label('confirm') || 'Enter'} 确认 · ${keymap.label('cancel') || 'Esc'} 返回`;
    this.el.querySelector('.mw-foot').textContent = hint;
  }

  /** 按住行拖拽换位（整队用） */
  bindDrag(body) {
    body.querySelectorAll('.mw-row').forEach((row) => {
      row.draggable = true;
      row.addEventListener('dragstart', (e) => {
        this.dragFrom = Number(row.dataset.idx);
        this.dragged = true;
        row.classList.add('dragging');
        try { e.dataTransfer.setData('text/plain', row.dataset.idx); } catch { /* 忽略 */ }
      });
      row.addEventListener('dragover', (e) => {
        e.preventDefault();
        row.classList.add('drop');
      });
      row.addEventListener('dragleave', () => row.classList.remove('drop'));
      row.addEventListener('drop', (e) => {
        e.preventDefault();
        row.classList.remove('drop');
        const to = Number(row.dataset.idx);
        if (Number.isFinite(this.dragFrom) && this.dragFrom !== to) this.opts.onDrag(this.dragFrom, to);
      });
      row.addEventListener('dragend', () => {
        row.classList.remove('dragging');
        body.querySelectorAll('.mw-row').forEach((r) => r.classList.remove('drop'));
        setTimeout(() => { this.dragged = false; }, 0);
      });
    });
  }

  confirm() {
    const op = this.opts;
    if (op.onConfirm) {
      op.onConfirm(this.tab.id, this.rows()[this.active], this.active);
      return;
    }
    const r = this.rows()[this.active];
    r?.onPick?.();
    this.render();
  }

  onAction(a) {
    if (!this.open) return false;
    if (this.opts.onAction && this.opts.onAction(a, this.tab.id, this)) return true;

    if (a === 'info') {
      const row = this.rows()[this.active];
      if (this.opts.onInfo) {
        this.opts.onInfo(this.tab.id, row, this.active, this);
        return true;
      }
      return false;
    }

    const list = this.rows();
    if (a === 'up' || a === 'down') {
      if (!list.length) return true;
      const d = a === 'down' ? 1 : -1;
      this.active = (this.active + d + list.length) % list.length;
      this.render();
      play('click');
      return true;
    }
    if (a === 'prevTab') return this.switchTab(-1);
    if (a === 'nextTab') return this.switchTab(1);
    // 左右键不切标签：留给页面内的滑块 / 子项（QE 才是唯一切页键）
    if (a === 'left' || a === 'right') return false;
    if (a === 'confirm') {
      this.confirm();
      return true;
    }
    if (a === 'cancel') {
      this.close();
      return true;
    }
    return false;
  }
}

/** 通用弹窗：标题 + 正文 + 底部按钮，全键控 */
export class Modal {
  constructor({ className = '' } = {}) {
    this.el = document.createElement('div');
    this.el.className = 'nz-modal hidden ' + className;
    this.el.innerHTML =
      '<div class="nz-backdrop"></div>' +
      '<div class="nz-panel" role="dialog" aria-modal="true">' +
      '  <div class="nz-head"><span class="nz-title"></span><button class="nz-close" type="button" aria-label="关闭">×</button></div>' +
      '  <div class="nz-body"></div>' +
      '  <div class="nz-foot"></div>' +
      '</div>';
    document.body.appendChild(this.el);
    this.el.querySelector('.nz-close').addEventListener('click', () => this.close());
    this.el.querySelector('.nz-backdrop').addEventListener('click', () => this.close());
    this.open = false;
    this.focus = 0;
    this.off = keymap.use((a) => this.onAction(a));
  }

  actions() {
    return [...this.el.querySelectorAll('.nz-body button:not([disabled]), .nz-foot button:not([disabled])')];
  }

  mark() {
    const list = this.actions();
    list.forEach((b, i) => b.classList.toggle('kb-on', i === this.focus));
    list[this.focus]?.scrollIntoView({ block: 'nearest' });
  }

  show({ title = '', body = '', foot = '', onClose, focus = 0 } = {}) {
    this.el.querySelector('.nz-title').textContent = title;
    this.el.querySelector('.nz-body').innerHTML = body;
    this.el.querySelector('.nz-foot').innerHTML = foot;
    this.onClose = onClose;
    this.focus = focus;
    this.open = true;
    this.el.classList.remove('hidden');
    this.mark();
    play('open');
    return this;
  }

  close() {
    if (!this.open) return;
    this.open = false;
    this.el.classList.add('hidden');
    play('cancel');
    this.onClose?.();
  }

  onAction(a) {
    if (!this.open) return false;
    const list = this.actions();
    if (a === 'up' || a === 'left') {
      this.focus = (this.focus - 1 + list.length) % (list.length || 1);
      this.mark();
      play('click');
      return true;
    }
    if (a === 'down' || a === 'right') {
      this.focus = (this.focus + 1) % (list.length || 1);
      this.mark();
      play('click');
      return true;
    }
    if (a === 'confirm') {
      list[this.focus]?.click();
      return true;
    }
    if (a === 'cancel') {
      this.close();
      return true;
    }
    return false;
  }
}

/** 游戏内二选一确认框（替代 window.confirm） */
export function ask(text, { ok = '确定', cancel = '取消', title = '确认' } = {}) {
  return new Promise((resolve) => {
    const m = new Modal();
    let done = false;
    const finish = (v) => {
      if (done) return;
      done = true;
      m.close();
      resolve(v);
    };
    m.show({ nav: true,
      title,
      body: `<p class="nz-text">${text}</p>`,
      foot: `<button class="nz-btn ghost" data-answer="0">${cancel}</button>` +
        `<button class="nz-btn primary" data-answer="1">${ok}</button>`,
      onClose: () => finish(false),
    });
    m.el.querySelectorAll('[data-answer]').forEach((b) =>
      b.addEventListener('click', () => finish(b.dataset.answer === '1'))
    );
    // 默认停在「确定」上
    m.focus = 1;
    m.mark();
  });
}

let toastEl = null;
let toastTimer = 0;
export function toast(text, ms = 1400) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'toast';
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = text;
  toastEl.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('on'), ms);
}