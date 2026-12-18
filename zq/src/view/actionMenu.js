// 战场指令：↑攻击 →技能 ↓待命 ←道具（统一用 Cross 十字悬浮窗渲染）
import { TILE } from '../config.js?v=35';
import { Cross } from './ui.js?v=35';

export class ActionMenu {
  constructor(stage, canvas, game, onPick) {
    this.stage = stage;
    this.canvas = canvas;
    this.game = game;
    this.onPick = onPick;
    this.cross = new Cross();
    this.open = false;
  }

  show(unit, { moved, canAttack, canSkill }) {
    const fire = (cmd) => () => {
      this.open = false;
      this.onPick(cmd);
    };
    this.open = true;
    this.cross.show({ nav: true,
      title: moved ? '指令 · 已移动' : '指令',
      className: 'cross-cmd',
      at: this.anchor(unit),
      focus: this.cross.focus,
      items: {
        up: { label: '攻击', onPick: fire('attack') },
        right: { label: '技能', disabled: !canSkill, onPick: fire('skill') },
        down: { label: '待命', onPick: fire('rest') },
        left: { label: '道具', onPick: fire('item') },
      },
      onCancel: () => {
        this.open = false;
        this.onPick('undo');
      },
    });
  }

  /** 武将所在格的屏幕坐标，十字以它为中心 */
  anchor(unit) {
    const cr = this.canvas.getBoundingClientRect();
    const map = this.game.map;
    const sx = cr.width / (map.cols * TILE);
    const sy = cr.height / (map.rows * TILE);
    return {
      x: cr.left + (unit.x + 0.5) * TILE * sx,
      y: cr.top + (unit.y + 0.5) * TILE * sy,
    };
  }

  hide() {
    if (this.open) this.cross.hide();
    this.open = false;
  }

  /** 键盘方向键：移动高亮 */
  focusDir(dir) {
    this.cross.focusDir(dir);
  }

  /** 方向键：移高亮；同一方向快按两次 = 直接触发 */
  navigate(dir) { this.cross.navigate(dir); }

  /** 确认键：执行高亮项 */
  activate() {
    this.cross.activate();
  }
}