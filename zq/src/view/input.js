import { moveRange, attackTilesFor, key } from '../engine/grid.js?v=55';
import {
  skillByKey, skillsOf, canCast, canCastAny, inRangeOf, describe,
} from '../data/skills.js?v=55';
import { playCombatEvents } from './floaters.js?v=55';
import { keymap } from './keymap.js?v=55';
import { Cross, MenuWindow, Modal, toast } from './ui.js?v=55';
import { settings } from './settings.js?v=55';
import { terrainRule } from '../engine/terrain.js?v=55';
import { PLAYER } from '../config.js?v=55';
import { loadBag, KINDS } from '../data/bag.js?v=55';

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
    keymap.use((a) => this.onAction(a));
    this.cursor = { x: 3, y: 4 };
  }

  // ---------- 工具 ----------
  canPlay() {
    return !this.busy && !this.game.over && this.game.phase === PLAYER;
  }

  select(unit) {
    this.selected = unit;
    this.setCursor(unit.x, unit.y);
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
    this.cursor = null;
    const lead = this.game.units.find((u) => u.leader) || this.game.units[0];
    this.renderer.centerOn(lead ? lead.x : this.game.map.cols / 2, lead ? lead.y : this.game.map.rows / 2);
    if (lead) this.cursor = { x: lead.x, y: lead.y };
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
    this.setCursor(t.x, t.y);
    this.confirmTile(t);
  }

  /** 把确认（鼠标左键 / 手柄 A / 回车）落在一个格子上 */
  confirmTile(t) {
    const unit = this.game.unitAt(t.x, t.y);

    if (this.mode === 'idle') {
      if (unit && unit.faction === PLAYER && !unit.done) this.select(unit);
      else this.openFieldMenu();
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
      case 'item':
        this.openBattleBag();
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

  // ---------- 统一动作（键盘 / 手柄 / 滚轮 / 触屏） ----------
  onAction(a) {
    if (document.body.classList.contains('estate-on')) return false;
    if (document.body.classList.contains('intro-on')) return false;
    if (document.getElementById('story')?.classList.contains('story-on')) return false;
    if (document.getElementById('prep') && !document.getElementById('prep').classList.contains('hidden')) return false;

    if (this.hud.modalOpen) {
      if (a === 'cancel' || a === 'confirm') {
        this.hud.closeModal();
        return true;
      }
      return false;
    }

    if (a === 'view') { this.openWorldMap(); return true; }
    if (a === 'info') { this.inspectCursor(); return true; }

    if (a === 'prevTab' || a === 'nextTab') {
      this.cycleUnits(a === 'nextTab' ? 1 : -1);
      return true;
    }

    if (this.mode === 'menu' && !this.busy && !this.game.over) {
      if (a === 'up' || a === 'down' || a === 'left' || a === 'right') {
        this.hud.menuPick(a);
        return true;
      }
      if (a === 'confirm') { this.hud.menuActivate(); return true; }
      if (a === 'cancel') { this.cancel(); return true; }
      return true;
    }

    if (a === 'endTurn') { this.command('end'); return true; }
    if (a === 'menu') { this.openFieldMenu(); return true; }
    if (a === 'cancel') { this.cancel(); return true; }

    if (a === 'up' || a === 'down' || a === 'left' || a === 'right') {
      this.moveCursor(a);
      return true;
    }
    if (a === 'confirm') {
      if (!this.canPlay()) return true;
      const t = this.cursor || this.hover;
      if (t) this.confirmTile({ x: t.x, y: t.y });
      return true;
    }
    return false;
  }

  // ---------- 光标 ----------
  setCursor(x, y) {
    this.cursor = { x, y };
    this.hover = { x, y };
    this.hoverUnit = this.game.unitAt(x, y);
    if (this.mode === 'skill') this.updateSkillArea();
    this.renderer.focusTile(x, y);
    this.hud.refresh();
  }

  moveCursor(dir) {
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
    const base = this.cursor || this.hover || { x: 0, y: 0 };
    const nx = Math.max(0, Math.min(this.game.map.cols - 1, base.x + d[0]));
    const ny = Math.max(0, Math.min(this.game.map.rows - 1, base.y + d[1]));
    this.setCursor(nx, ny);
  }

  /** Q/E、手柄 L/R、滚轮：在我方未待机武将之间切换 */
  cycleUnits(dir) {
    if (this.busy || this.game.over || this.game.phase !== PLAYER) return;
    const list = this.game.aliveUnits(PLAYER).filter((u) => !u.done);
    if (!list.length) { toast('没有可行动的武将了'); return; }
    const cur = this.selected || list.find((u) => this.cursor && u.x === this.cursor.x && u.y === this.cursor.y);
    let idx = list.indexOf(cur);
    idx = idx < 0 ? 0 : (idx + dir + list.length) % list.length;
    const u = list[idx];
    if (this.mode !== 'idle') this.clearSelection();
    this.setCursor(u.x, u.y);
    this.select(u);
    toast(`${u.name} · ${u.clsName}`, 700);
  }

  /** X：武将看详情，空地看地形 */
  inspectCursor() {
    const u = this.hoverUnit;
    if (u) {
      this.hud.openUnitModal(u);
      return;
    }
    const t = this.hover ? this.game.map.terrainAt(this.hover.x, this.hover.y) : null;
    if (!t) return;
    const rule = terrainRule(t.key);
    const lines = [`${t.name}（${t.key}）`];
    if (t.def) lines.push(`守备加成 ${t.def}%`);
    if (rule.hurt) lines.push(rule.hurt);
    if (rule.healHp) lines.push(`每回合回复活力 ${rule.healHp}%`);
    if (rule.mov) lines.push(`通行消耗 ${rule.mov}`);
    toast(lines.join(' · '), 2200);
  }

  // ---------- 空地十字菜单 ----------
  openFieldMenu() {
    this.fieldCross ||= new Cross();
    this.fieldCross.show({ nav: true,
      title: this.hoverUnit ? this.hoverUnit.name : '此处',
      items: {
        up: { label: '战役任务', onPick: () => this.openCampaign() },
        down: { label: '系统', onPick: () => this.hooks.onSystem?.() },
        left: { label: '全局地图', onPick: () => this.openWorldMap() },
        right: { label: '兵将信息', onPick: () => this.showForces() },
      },
    });
  }

  /** 战场「道具」：直接看角色背包 */
  openBattleBag() {
    this.bagModal ||= new Modal({ className: 'bag-modal' });
    const items = loadBag();
    const order = ['dao', 'wu', 'fang', 'bao', 'li', 'cai'];
    const body = order.map((k) => {
      const list = items.filter((i) => i.kind === k);
      if (!list.length) return '';
      return `<div class="nz-sec">${KINDS[k] || k}</div><ul class="nz-goals">` +
        list.map((i) => `<li>${i.name} <b>×${i.count}</b>${i.note ? ` <span class="muted">${i.note}</span>` : ''}</li>`).join('') +
        '</ul>';
    }).join('');
    this.bagModal.show({ nav: true,
      title: '道具 · 背包',
      body: body || '<p class="nz-text">背包是空的。</p>',
      foot: '<button class="nz-btn ghost" data-act="close">返回</button>',
    });
    this.bagModal.el.querySelector('[data-act="close"]')?.addEventListener('click', () => this.bagModal.close());
    this.mode = 'idle';
    this.hud.refresh();
  }

  /** 战役任务：获胜目标 / 撤退 / 战报 */
  openCampaign() {
    const g = this.game;
    const def = g.mapDef || {};
    const goal = (def.goals && def.goals[0]) || this.hooks.objective?.() || def.intro || '击破敌军主将。';
    const extra = (def.goals ? def.goals.slice(1) : []).filter((t) => t && t !== goal);
    this.campaign ||= new Modal({ className: 'campaign-modal' });
    const foot = '<button class="nz-btn" data-act="log">战报</button>' +
      '<button class="nz-btn ghost" data-act="retreat">撤退</button>' +
      '<button class="nz-btn ghost" data-act="close">继续作战</button>';
    this.campaign.show({ nav: true,
      title: `战役任务 · ${def.name || '战局'}`,
      body:
        '<div class="nz-sec">获胜目标</div><ul class="nz-goals">' +
        `<li>${goal}</li>${extra.map((t) => `<li>${t}</li>`).join('')}` +
        '</ul>' +
        '<div class="nz-sec">撤 退</div><p class="nz-text">离开战场，退回灵山四合院。本战役的进度不会保留。</p>' +
        '<div class="nz-sec">战 报</div><p class="nz-text">查看本场战役的完整战报。</p>',
      foot,
    });
    this.campaign.el.querySelectorAll('[data-act]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = b.dataset.act;
        this.campaign.close();
        if (act === 'log') this.openBattleLog();
        if (act === 'retreat') this.hooks.onRetreat?.();
      });
    });
  }

  /** 战报窗 */
  openBattleLog() {
    const logs = (this.game.logs || []).slice().reverse();
    this.logModal ||= new Modal({ className: 'log-modal' });
    this.logModal.show({ nav: true,
      title: '战 报',
      body: `<ol class="nz-loglist">${
        logs.map((e) => `<li class="lg-${e.kind || 'info'}">${e.text}</li>`).join('') ||
        '<li class="nz-empty">还没有战报。</li>'
      }</ol>`,
    });
  }

  /** 当前战役的兵将信息，QE 切换敌我 */
  showForces() {
    const win = new MenuWindow({
      title: '兵将信息',
      tabs: [{ id: 'shu', label: '我军' }, { id: 'wei', label: '敌军' }],
      rows: (tab) => this.game.units
        .filter((u) => (tab === 'shu' ? u.faction === PLAYER : u.faction !== PLAYER))
        .map((u) => ({
          label: `${u.name} · ${u.clsName}`,
          value: `Lv.${u.lv} 活力 ${u.hp}/${u.maxHp}`,
          unit: u,
        })),
      onConfirm: (tab, row) => row?.unit && this.hud.openUnitModal(row.unit),
    });
    win.show();
  }

  /** 全局像素地图（大图） */
  openWorldMap() {
    const modal = document.createElement('div');
    modal.className = 'map-modal';
    const w = 660;
    const h = Math.round((660 / this.game.map.cols) * this.game.map.rows);
    modal.innerHTML = `<div class="map-panel"><canvas width="${w}" height="${h}"></canvas>` +
      '<div class="map-cap">红点我军 · 蓝点敌军 · 方框为当前视野（Esc 关闭）</div></div>';
    document.body.appendChild(modal);
    const cv = modal.querySelector('canvas');
    this.renderer.drawMini(cv.getContext('2d'), w, h, { camera: true });
    const off = keymap.use((a) => {
      if (a === 'cancel' || a === 'confirm' || a === 'view') {
        modal.remove();
        off();
        return true;
      }
      return false;
    });
    modal.addEventListener('click', () => {
      modal.remove();
      off();
    });
  }
  /** 敌军阶段锁输入 */
  setBusy(v) {
    this.busy = v;
    this.hud.refresh();
  }
}









