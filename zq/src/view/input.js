import { moveRange, attackTilesFor, key } from '../engine/grid.js?v=18';
import {
  skillByKey, skillsOf, canCast, canCastAny, inRangeOf, describe,
} from '../data/skills.js?v=18';
import { playCombatEvents } from './floaters.js?v=18';
import { PLAYER } from '../config.js?v=18';

/**
 * 输入控制器：把鼠标/键盘意图翻译成引擎动作
 * 模式：idle 待命 → move 选择落点 → menu 选择指令 → target 选择目标
 */
export class Controller {
  constructor(game, renderer, hud, canvas, hooks = {}) {
    this.game = game;
    this.renderer = renderer;
    this.hud = hud;
    this.canvas = canvas;
    this.hooks = hooks;

    this.mode = 'idle';
    this.selected = null;
    this.moveInfo = null;
    this.origin = null;
    this.attackKeys = null;
    this.attackSet = null;
    this.pendingSkill = null;
    this.pendingSkill = null;
    this.skillKeys = null;
    this.skillArea = [];
    this.hover = null;
    this.hoverUnit = null;
    this.busy = false;

    renderer.ctrl = this;
    hud.setController(this);
    this.bind();
    this.hud.refresh();
  }

  bind() {
    this.canvas.addEventListener('click', (e) => this.click(e));
    // 双击任意武将（不论敌我）看详情
    this.canvas.addEventListener('dblclick', (e) => this.onDblClick(e));
    this.canvas.addEventListener('mousemove', (e) => this.onMove(e));
    this.canvas.addEventListener('mouseleave', () => {
      this.hover = null;
      this.hoverUnit = null;
      this.hud.refresh();
    });
    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.cancel();
    });
    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  // ---------- 工具 ----------
  canPlay() {
    return !this.busy && !this.game.over && this.game.phase === PLAYER;
  }

  select(unit) {
    this.selected = unit;
    this.origin = { x: unit.x, y: unit.y };
    this.mode = 'move';
    this.moveInfo = moveRange(this.game.map, unit, this.game.units);
    this.attackKeys = null;
    this.attackSet = null;
    this.pendingSkill = null;
    this.skillKeys = null;
    this.skillArea = [];
    this.hud.refresh();
  }

  clearSelection() {
    this.mode = 'idle';
    this.selected = null;
    this.moveInfo = null;
    this.attackKeys = null;
    this.attackSet = null;
    this.pendingSkill = null;
    this.skillKeys = null;
    this.skillArea = [];
    this.origin = null;
    this.hud.refresh();
  }

  cancel() {
    if (this.busy || this.game.over) return;
    if (this.mode === 'skillpick' || this.mode === 'target') {
      this.mode = 'menu';
      this.attackKeys = null;
      this.attackSet = null;
      this.skillKeys = null;
      this.pendingSkill = null;
      this.hud.refresh();
      return;
    }
    if (this.mode === 'skill') {
      this.mode = 'menu';
      this.skillKeys = null;
      this.skillArea = [];
      this.pendingSkill = null;
      this.hud.refresh();
      return;
    }
    if (this.mode === 'menu') {
      this.undoMove();
      return;
    }
    this.clearSelection();
  }

  /** 是否已经从出发点移开（决定十字菜单中间显示“撤销”还是“取消”） */
  hasMoved() {
    const u = this.selected;
    return !!(u && this.origin && (u.x !== this.origin.x || u.y !== this.origin.y));
  }

  /** 重开时清空选择状态 */
  reset() {
    this.busy = false;
    this.mode = 'idle';
    this.selected = null;
    this.moveInfo = null;
    this.origin = null;
    this.attackKeys = null;
    this.attackSet = null;
    this.pendingSkill = null;
    this.skillKeys = null;
    this.skillArea = [];
    this.hover = null;
    this.hoverUnit = null;
    this.hud.refresh();
  }

  // ---------- 鼠标 ----------
  onMove(e) {
    const t = this.renderer.toTile(e.clientX, e.clientY);
    const hu = t ? this.game.unitAt(t.x, t.y) : null;
    const moved = !this.hover || !t || this.hover.x !== t.x || this.hover.y !== t.y;
    const unitChanged = (hu?.id || null) !== (this.hoverUnit?.id || null);
    this.hover = t;
    this.hoverUnit = hu;
    if (moved && this.mode === 'skill') this.updateSkillArea();
    if (moved || unitChanged) this.hud.refresh();
  }

  /** 技能瞄准时，随光标刷新范围预览 */
  updateSkillArea() {
    const sk = this.pendingSkill;
    if (!sk || !this.hover) {
      this.skillArea = [];
      return;
    }
    this.skillArea = [];
    if (sk.radius > 0) {
      for (let dy = -sk.radius; dy <= sk.radius; dy++) {
        for (let dx = -sk.radius; dx <= sk.radius; dx++) {
          const x = this.hover.x + dx;
          const y = this.hover.y + dy;
          if (this.game.map.terrainAt(x, y)) this.skillArea.push({ x, y });
        }
      }
    } else {
      this.skillArea = [{ x: this.hover.x, y: this.hover.y }];
    }
  }

  /** 双击：打开武将详情悬浮窗（敌我皆可） */
  onDblClick(e) {
    const t = this.renderer.toTile(e.clientX, e.clientY);
    if (!t) return;
    const u = this.game.unitAt(t.x, t.y);
    if (!u) return;
    this.clearSelection();
    this.hud.openUnitModal(u);
  }

  click(e) {
    if (!this.canPlay()) return;
    const t = this.renderer.toTile(e.clientX, e.clientY);
    if (!t) {
      if (this.mode === 'move' || this.mode === 'target' || this.mode === 'skill') this.cancel();
      return;
    }
    const unit = this.game.unitAt(t.x, t.y);

    if (this.mode === 'idle') {
      if (unit && unit.faction === PLAYER && !unit.done) this.select(unit);
      return;
    }

    if (this.mode === 'move') {
      // 点自己脚下 = 原地不动，直接开指令菜单
      if (unit === this.selected) {
        this.mode = 'menu';
        this.moveInfo = null;
        this.hud.refresh();
        return;
      }
      const k = key(t.x, t.y);
      if (this.moveInfo.dist.has(k) && !unit) {
        this.game.moveUnit(this.selected, t.x, t.y);
        this.mode = 'menu';
        this.moveInfo = null;
        this.hud.refresh();
        return;
      }
      if (unit && unit.faction === PLAYER && !unit.done && unit !== this.selected) {
        this.select(unit);
        return;
      }
      this.clearSelection();
      return;
    }

    if (this.mode === 'menu') {
      // 十字菜单开着时，只有还没移动的武将可以直接切换，避免“移动后换人再移动”的漏洞
      if (!this.hasMoved() && unit && unit.faction === PLAYER && !unit.done && unit !== this.selected) {
        this.select(unit);
      }
      return;
    }

    if (this.mode === 'skillpick') {
      this.cancel();
      return;
    }

    if (this.mode === 'target') {
      if (unit && this.attackSet.has(key(t.x, t.y))) this.doAttack(unit);
      else this.cancel();
      return;
    }

    if (this.mode === 'skill') {
      if (this.skillKeys && this.skillKeys.has(key(t.x, t.y))) this.doSkill(t);
      else this.cancel();
    }
  }

  // ---------- 指令 ----------
  command(cmd) {
    if (this.game.over) return;
    if (cmd === 'end') {
      if (this.busy || this.game.phase !== PLAYER) return;
      this.clearSelection();
      this.hooks.onEndTurn?.();
      return;
    }
    if (!this.canPlay()) return;

    // 转职：promote:<兵种key>
    if (cmd.startsWith('promote:')) {
      const key = cmd.slice('promote:'.length);
      const u = this.selected;
      if (!u || !this.game.canPromote(u).includes(key)) return;
      this.game.promote(u, key);
      this.moveInfo = this.mode === 'move' ? moveRange(this.game.map, u, this.game.units) : this.moveInfo;
      this.hud.refresh();
      return;
    }

    switch (cmd) {
      case 'attack':
        if (!this.selected) return;
        this.attackKeys = attackTilesFor(this.game.map, this.selected, this.selected.x, this.selected.y);
        this.attackSet = new Set(this.attackKeys);
        this.mode = 'target';
        this.hud.refresh();
        break;
      case 'skill': {
        if (!this.selected) return;
        if (!skillsOf(this.selected).length) return;
        if (!canCastAny(this.selected)) {
          this.hud.banner('精力不足', 900);
          return;
        }
        this.mode = 'skillpick';
        this.hud.refresh();
        break;
      }
      case 'rest':
      case 'wait':
        if (this.selected) this.selected.done = true;
        this.clearSelection();
        break;
      case 'undo':
        if (this.hasMoved()) this.undoMove();
        else this.clearSelection();
        break;
      case 'cancel':
        this.cancel();
        break;
      default:
        // cast:<技能key> —— 技能窗里选了一个技能
        if (cmd.startsWith('cast:')) this.chooseSkill(cmd.slice('cast:'.length));
        break;
    }
  }

  /** 技能窗选定技能：自身技能立刻结算，选点技能进入瞄准 */
  chooseSkill(skillKey) {
    const u = this.selected;
    const sk = skillByKey(skillKey);
    if (!u || !sk) return;
    if (!canCast(u, sk)) {
      this.hud.banner(`精力不足（需要 ${sk.mp}）`, 900);
      return;
    }
    this.pendingSkill = sk;

    if (sk.target === 'self') {
      this.mode = 'menu';
      this.doSkill({ x: u.x, y: u.y });
      return;
    }

    this.skillArea = [];
    this.skillKeys = new Set();
    const map = this.game.map;
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        const isSelf = x === u.x && y === u.y;
        if (!isSelf && !inRangeOf(sk, x - u.x, y - u.y)) continue;
        const at = this.game.unitAt(x, y);
        if (sk.target === 'ally') {
          // 治疗 / 回精力 / 驱散 / 望梅：只点友军（含自己）
          if (at && at.faction === u.faction) this.skillKeys.add(key(x, y));
        } else if (at && at.faction !== u.faction) {
          this.skillKeys.add(key(x, y));
        }
      }
    }
    if (!this.skillKeys.size) {
      this.hud.banner(`${sk.name}：范围内没有可选目标`, 1100);
      this.pendingSkill = null;
      this.mode = 'menu';
      this.hud.refresh();
      return;
    }
    this.mode = 'skill';
    this.hud.banner(`${sk.name} · ${describe(sk)}`, 1600);
    this.hud.refresh();
  }

  undoMove() {
    if (!this.selected || !this.origin) return;
    this.selected.x = this.origin.x;
    this.selected.y = this.origin.y;
    this.mode = 'move';
    this.attackKeys = null;
    this.attackSet = null;
    this.moveInfo = moveRange(this.game.map, this.selected, this.game.units);
    this.hud.refresh();
  }

  doAttack(target) {
    const attacker = this.selected;
    const res = this.game.attack(attacker, target);
    if (!res) return;

    playCombatEvents(this.renderer, res);
    this.clearSelection();
    if (this.game.over) this.hud.showOver(this.game.over);
  }

  doSkill(target) {
    const caster = this.selected;
    const sk = this.pendingSkill;
    const res = this.game.useSkill(caster, sk?.key, target);
    if (!res) return;

    for (const hit of res.hits) {
      if (hit.missed) {
        this.renderer.pushFloater(hit.x, hit.y, '闪避', '#cfc7b4');
        continue;
      }
      if (hit.heal != null) {
        this.renderer.pushFloater(hit.x, hit.y, `+${hit.heal}`, '#8fe08f');
        continue;
      }
      if (hit.mp != null) {
        this.renderer.pushFloater(hit.x, hit.y, `精力 +${hit.mp}`, '#8fc4e0');
        continue;
      }
      if (hit.removed?.length || hit.statuses?.length) {
        const st = (hit.statuses || []).length ? `+${hit.statuses.length}状态` : '解除';
        this.renderer.pushFloater(hit.x, hit.y, st, '#d8c98f');
      }
      if (hit.damage > 0) {
        const friendly = hit.unit.faction === caster.faction;
        this.renderer.pushFloater(hit.x, hit.y, `-${hit.damage}`, friendly ? '#9ec1ff' : '#ff9070');
      }
      if (hit.killed) this.renderer.pushFloater(hit.x, hit.y, '溃败', '#ff6b6b');
    }
    if (!res.hits.length) {
      this.renderer.pushFloater(caster.x, caster.y, res.skill.kind === 'buff' ? '无人响应' : '落空', '#cfc7b4');
    }

    this.pendingSkill = null;
    this.clearSelection();
    if (this.game.over) this.hud.showOver(this.game.over);
  }

  // ---------- 键盘 ----------
  onKey(e) {
    // 开局剧情（黑屏测试）期间不响应棋盘快捷键
    if (document.body.classList.contains('intro-on')) return;
    if (document.getElementById('story')?.classList.contains('story-on')) return;
    // 武将详情窗开着时，Esc / 回车关窗，其余按键不穿透到棋盘
    if (this.hud.modalOpen) {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        this.hud.closeModal();
      }
      return;
    }

    // 十字菜单打开时，方向键选指令、回车确认、空格不结束回合
    if (this.mode === 'menu' && !this.busy && !this.game.over) {
      const dirs = { ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down', ArrowLeft: 'left' };
      if (dirs[e.key]) {
        e.preventDefault();
        this.hud.menuFocus(dirs[e.key]);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        this.hud.menuActivate();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        this.cancel();
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        return;
      }
    }

    if (e.key === 'Escape') {
      this.cancel();
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      this.command('end');
      return;
    }
    if (e.key === 'r' || e.key === 'R') {
      this.hooks.onRestart?.();
    }
  }

  /** 敌军阶段锁输入 */
  setBusy(v) {
    this.busy = v;
    this.hud.refresh();
  }
}