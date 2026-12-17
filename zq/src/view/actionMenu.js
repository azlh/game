import { TILE } from '../config.js?v=18';
import { CLASSES } from '../data/classes.js?v=18';

const ARROW = { up: '↑', down: '↓', left: '←', right: '→', center: '·' };

// 十字操作格：↑攻击 →技能 ↓休息 ←道具 中间撤销
const CELLS = [
  { cmd: 'attack', label: '攻击', dir: 'up' },
  { cmd: 'skill', label: '技能', dir: 'right', locked: true },
  { cmd: 'rest', label: '休息', dir: 'down' },
  { cmd: 'item', label: '道具', dir: 'left', locked: true },
  { cmd: 'undo', label: '撤销', dir: 'center' },
];

const DIR_TO_CMD = { up: 'attack', right: 'skill', down: 'rest', left: 'item' };

export class ActionMenu {
  constructor(stage, canvas, game, onPick) {
    this.stage = stage;
    this.canvas = canvas;
    this.game = game;
    this.onPick = onPick;
    this.sig = '';
    this.focusCmd = 'attack';

    this.el = document.createElement('div');
    this.el.className = 'action-menu hidden';
    this.el.setAttribute('role', 'menu');

    this.cells = {};
    for (const c of CELLS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `am-cell am-${c.dir}`;
      btn.dataset.cmd = c.cmd;
      btn.innerHTML = `<b>${c.label}</b><i>${ARROW[c.dir]}</i>`;
      btn.addEventListener('click', () => {
        if (btn.classList.contains('disabled')) return;
        this.onPick(c.cmd);
      });
      btn.addEventListener('mouseenter', () => {
        if (!btn.classList.contains('disabled')) this.setFocus(c.cmd);
      });
      this.el.appendChild(btn);
      this.cells[c.cmd] = btn;
    }
    stage.appendChild(this.el);
  }

  setEnabled(cmd, on) {
    const cell = this.cells[cmd];
    if (!cell) return;
    cell.classList.toggle('disabled', !on);
    cell.disabled = !on;
  }

  setFocus(cmd) {
    for (const key of Object.keys(this.cells)) this.cells[key].classList.remove('focused');
    const cell = this.cells[cmd];
    if (!cell || cell.classList.contains('disabled')) return;
    cell.classList.add('focused');
    this.focusCmd = cmd;
  }

  /** 方向键移动高亮，无对应可选项时原地不动 */
  focusDir(dir) {
    const cmd = DIR_TO_CMD[dir];
    if (cmd && !this.cells[cmd]?.classList.contains('disabled')) this.setFocus(cmd);
  }

  /** 确认当前高亮项 */
  activate() {
    const cell = this.cells[this.focusCmd];
    if (!cell || cell.classList.contains('disabled')) return;
    this.onPick(this.focusCmd);
  }

  show(unit, { moved, canAttack, canSkill }) {
    const sig = [unit.id, unit.x, unit.y, moved, canAttack, canSkill].join('|');
    this.el.classList.remove('hidden');

    if (sig !== this.sig) {
      this.sig = sig;
      this.setEnabled('attack', true); // 没有目标也允许点开看攻击范围
      this.setEnabled('rest', true);
      this.setEnabled('undo', true);
      this.setEnabled('skill', !!canSkill);
      this.setEnabled('item', false);

      const undoLabel = this.cells.undo.querySelector('b');
      const undoArrow = this.cells.undo.querySelector('i');
      undoLabel.textContent = moved ? '撤销' : '取消';
      undoArrow.textContent = moved ? '回原位' : '关闭';

      this.setFocus('attack');

      this.el.classList.remove('anim');
      void this.el.offsetWidth;
      this.el.classList.add('anim');
    }

    this.position(unit);
  }

  position(unit) {
    const cr = this.canvas.getBoundingClientRect();
    const sr = this.stage.getBoundingClientRect();
    if (!cr.width || !cr.height) return;

    const map = this.game.map;
    const sx = cr.width / (map.cols * TILE);
    const sy = cr.height / (map.rows * TILE);
    const baseX = cr.left - sr.left;
    const baseY = cr.top - sr.top;
    const cx = baseX + (unit.x + 0.5) * TILE * sx;
    const cy = baseY + (unit.y + 0.5) * TILE * sy;

    const w = this.el.offsetWidth || 206;
    const h = this.el.offsetHeight || 206;
    const clamp = (v, min, max) => Math.max(min, Math.min(v, max));

    this.el.style.left = clamp(cx - w / 2, baseX + 2, baseX + cr.width - w - 2) + 'px';
    this.el.style.top = clamp(cy - h / 2, baseY + 2, baseY + cr.height - h - 2) + 'px';
  }

  hide() {
    this.el.classList.add('hidden');
    this.sig = '';
  }

  /** 给 HUD 用：地块禁入兵种的中文名 */
  static blockNames(t) {
    return (t.block || []).map((k) => CLASSES[k]?.name || k).join('、');
  }
}