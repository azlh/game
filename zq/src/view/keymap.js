// 统一输入层：键盘 / 手柄 / 鼠标滚轮 / 触屏长按 都翻译成同一套动作
// 动作：up down left right confirm cancel menu view prevTab nextTab
// 鼠标左键=confirm、右键=cancel 由各界面自己的点击逻辑处理，这里只管滚轮与长按

export const ACTION_NAME = {
  up: '上',
  down: '下',
  left: '左',
  right: '右',
  confirm: '确认',
  cancel: '取消',
  menu: '菜单',
  view: '查看地图',
  prevTab: '上一个标签',
  nextTab: '下一个标签',
  info: '查看详情',
  endTurn: '结束回合',
};

export const ACTIONS = Object.keys(ACTION_NAME);

// 一个物理键可以绑定多个动作（按顺序尝试，被消费就停），E 默认既是“下一个标签”又是“菜单”
export const DEFAULT_KEYBOARD = {
  ArrowUp: ['up'],
  ArrowDown: ['down'],
  ArrowLeft: ['left'],
  ArrowRight: ['right'],
  KeyW: ['up'],
  KeyS: ['down'],
  KeyA: ['left'],
  KeyD: ['right'],
  Space: ['confirm'],
  Enter: ['confirm'],
  Escape: ['cancel'],
  Backspace: ['cancel'],
  Home: ['menu'],
  KeyR: ['menu'],          // 菜单
  KeyE: ['nextTab'],       // 下一个标签
  KeyQ: ['prevTab'],
  PageDown: ['nextTab'],
  PageUp: ['prevTab'],
  Delete: ['view'],
  KeyC: ['info'],          // 查看详情
  KeyX: ['endTurn'],       // 结束回合
};

export const KEY_LABEL = {
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  KeyW: 'W', KeyA: 'A', KeyS: 'S', KeyD: 'D',
  Space: '空格', Enter: 'Enter', Escape: 'Esc', Backspace: 'Backspace',
  Home: 'Home', KeyE: 'E', KeyR: 'R', KeyQ: 'Q', KeyC: 'C', KeyX: 'X',
  Delete: 'Delete', PageUp: 'PgUp', PageDown: 'PgDn',
};

// 手柄：0 A / 1 B / 2 X / 3 Y / 4 LB / 5 RB / 6 LT / 7 RT / 8 View / 9 Menu
export const DEFAULT_GAMEPAD = {
  confirm: ['0'],
  cancel: ['1'],
  nextTab: ['4', '6'],
  prevTab: ['5', '7'],
  view: ['8'],
  menu: ['9'],
  info: ['3'],             // Y 查看详情
  endTurn: ['2'],          // X 结束回合
};

const KEY_STORE = 'nz_keys2';

function loadStore() {
  try {
    return JSON.parse(localStorage.getItem(KEY_STORE) || '{}') || {};
  } catch {
    return {};
  }
}

function saveStore(v) {
  try {
    localStorage.setItem(KEY_STORE, JSON.stringify(v));
  } catch {
    /* 忽略 */
  }
}

export class KeyMap {
  constructor() {
    const saved = loadStore();
    this.keyboard = { ...DEFAULT_KEYBOARD, ...(saved.keyboard || {}) };
    this.gamepad = { ...DEFAULT_GAMEPAD, ...(saved.gamepad || {}) };
    this.consumers = [];
    this.held = new Map();       // 手柄重复节流
    this.padIndex = null;
    this.rafId = 0;
    this.longPress = 0;
  }

  /** 注册一个消费者；返回注销函数。后注册的先收到动作 */
  use(fn) {
    this.consumers.push(fn);
    return () => {
      const i = this.consumers.indexOf(fn);
      if (i >= 0) this.consumers.splice(i, 1);
    };
  }

  dispatch(action, meta = {}) {
    if (!action) return false;
    for (let i = this.consumers.length - 1; i >= 0; i--) {
      const fn = this.consumers[i];
      try {
        if (fn(action, meta)) return true;
      } catch (err) {
        console.warn('输入处理出错', action, err);
      }
    }
    return false;
  }

  start() {
    if (this._started) return;
    this._started = true;

    window.addEventListener('keydown', (e) => {
      if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
      if (this.captureCb) {
        e.preventDefault();
        const cb = this.captureCb;
        this.captureCb = null;
        cb(e.code || e.key);
        return;
      }
      const list = this.keyboard[e.code] || this.keyboard[e.key];
      if (!list) return;
      if (e.repeat) {
        // 长按方向键允许连发，其它键不重复
        if (list[0] !== 'up' && list[0] !== 'down' && list[0] !== 'left' && list[0] !== 'right') return;
      }
      let used = false;
      for (const a of list) {
        if (this.dispatch(a, { source: 'keyboard', code: e.code })) {
          used = true;
          break;
        }
      }
      if (used) e.preventDefault();
    });

    // 鼠标滚轮 = 上下切换标签
    window.addEventListener('wheel', (e) => {
      if (document.body.classList.contains('intro-on')) return;
      if (Math.abs(e.deltaY) < 4) return;
      const a = e.deltaY < 0 ? 'prevTab' : 'nextTab';
      if (this.dispatch(a, { source: 'wheel' })) e.preventDefault();
    }, { passive: false });

    // 触屏长按 = 取消
    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      clearTimeout(this.longPress);
      this.longPress = setTimeout(() => {
        this.dispatch('cancel', { source: 'touch' });
      }, 520);
    });
    const clearLong = () => clearTimeout(this.longPress);
    document.addEventListener('pointerup', clearLong);
    document.addEventListener('pointercancel', clearLong);
    document.addEventListener('pointermove', clearLong);

    // 右键 = 取消（各界面自己也会处理，这里兜一层按键语义）
    this._poll();
  }

  // ---------- 手柄 ----------
  _poll() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && [...pads].find((p) => p && p.connected);
    if (pad) {
      const now = performance.now();
      const fire = (act) => {
        const t = this.held.get(act) || 0;
        if (now - t < 170) return;
        this.held.set(act, now);
        this.dispatch(act, { source: 'gamepad' });
      };
      const pressed = (i) => !!(pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > 0.5));
      const ax = pad.axes[0] || 0;
      const ay = pad.axes[1] || 0;
      if (ay < -0.55 || pressed(12)) fire('up');
      if (ay > 0.55 || pressed(13)) fire('down');
      if (ax < -0.55 || pressed(14)) fire('left');
      if (ax > 0.55 || pressed(15)) fire('right');
      if (this.captureCb) {
        for (let i = 0; i < pad.buttons.length; i++) {
          if (pressed(i)) {
            const cb = this.captureCb;
            this.captureCb = null;
            cb('pad:' + i);
            break;
          }
        }
      } else {
        for (const [act, list] of Object.entries(this.gamepad)) {
          if (list.some((b) => pressed(Number(b)))) fire(act);
        }
      }
    }
    this.rafId = requestAnimationFrame(() => this._poll());
  }

  /** 进入“按一个键”的捕获状态（键位自定义用） */
  beginCapture(cb) {
    this.captureCb = cb;
  }

  // ---------- 键位编辑 ----------
  /** 把某个键从其它动作上摘掉，再绑到 action 上 */
  bindKeyboard(code, action) {
    const conflict = this.conflictsFor(code, action);
    for (const key of Object.keys(this.keyboard)) {
      if (key === code) continue;
      this.keyboard[key] = (this.keyboard[key] || []).filter((a) => a !== action);
    }
    const cur = this.keyboard[code] || [];
    this.keyboard[code] = [...new Set([...cur, action])];
    saveStore({ keyboard: this.keyboard, gamepad: this.gamepad });
    return conflict;
  }

  bindGamepad(button, action) {
    for (const [act, list] of Object.entries(this.gamepad)) {
      if (act === action) continue;
      this.gamepad[act] = list.filter((b) => b !== String(button));
    }
    const cur = this.gamepad[action] || [];
    this.gamepad[action] = [...new Set([...cur, String(button)])];
    saveStore({ keyboard: this.keyboard, gamepad: this.gamepad });
  }

  unbindKeyboard(code, action) {
    this.keyboard[code] = (this.keyboard[code] || []).filter((a) => a !== action);
    saveStore({ keyboard: this.keyboard, gamepad: this.gamepad });
  }

  resetAll() {
    this.keyboard = JSON.parse(JSON.stringify(DEFAULT_KEYBOARD));
    this.gamepad = JSON.parse(JSON.stringify(DEFAULT_GAMEPAD));
    saveStore({ keyboard: this.keyboard, gamepad: this.gamepad });
  }

  /** 某个键当前绑了哪些动作 */
  actionsOf(code) {
    return this.keyboard[code] || [];
  }

  /** 会与 action 冲突的既有绑定说明（含同一个键上的其它动作） */
  conflictsFor(code, action) {
    const list = (this.keyboard[code] || []).filter((a) => a !== action);
    return list.map((a) => `${KEY_LABEL[code] || code} 已用于「${ACTION_NAME[a] || a}」`);
  }

  /** 全局冲突自检（含多键同动作允许、但同键多动作会提示） */
  conflicts() {
    const out = [];
    const map = new Map();
    for (const [code, list] of Object.entries(this.keyboard)) {
      for (const a of list || []) {
        const k = `${code}`;
        if (!map.has(k)) map.set(k, []);
        map.get(k).push(a);
      }
    }
    for (const [code, list] of map) {
      if (list.length > 1) {
        out.push(`${KEY_LABEL[code] || code}：${list.map((a) => ACTION_NAME[a] || a).join(' / ')}`);
      }
    }
    return out;
  }

  /** 某动作的按键说明，给界面上写提示 */
  label(action) {
    const keys = Object.entries(this.keyboard)
      .filter(([, list]) => (list || []).includes(action))
      .map(([code]) => KEY_LABEL[code] || code);
    return keys.slice(0, 2).join(' / ');
  }
}

export const keymap = new KeyMap();




