import { TILE } from '../config.js?v=35';
import {
  skillsOf, canCast, ELEMENTS, TIER_NAME, describe, groupByElement,
} from '../data/skills.js?v=35';

/**
 * 技能选择悬浮窗：选「技能」指令后在武将旁边弹出
 * 顶部一排八卦元素筛选（🌊🪨🔥🌪⚡🌿☀🌑），下面按元素分组列出技能
 */
export class SkillMenu {
  constructor(stage, canvas, game, onPick) {
    this.stage = stage;
    this.canvas = canvas;
    this.game = game;
    this.onPick = onPick;
    this.filter = 'all';
    this.unit = null;
    this.sig = '';

    this.el = document.createElement('div');
    this.el.className = 'skill-menu hidden';
    this.el.innerHTML = `
      <div class="sm-title">选择技能</div>
      <div class="sm-tabs"></div>
      <div class="sm-list"></div>`;
    this.tabsEl = this.el.querySelector('.sm-tabs');
    this.listEl = this.el.querySelector('.sm-list');

    stage.appendChild(this.el);
  }

  show(unit) {
    this.unit = unit;
    const list = skillsOf(unit);
    const sig = this.filter + '|' + unit.id + '|' + list.map((s) => s.key + (canCast(unit, s) ? 1 : 0)).join(',');
    if (sig !== this.sig) {
      this.sig = sig;
      this.render(unit, list);
    }
    this.el.classList.remove('hidden');
    this.position(unit);
  }

  render(unit, list) {
    // 元素筛选条
    const used = Object.keys(ELEMENTS).filter((k) => list.some((s) => s.element === k));
    this.tabsEl.innerHTML = '';
    const mkTab = (key, label, color) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sm-tab' + (this.filter === key ? ' on' : '');
      b.textContent = label;
      if (color) b.style.color = color;
      b.addEventListener('click', () => {
        this.filter = key;
        this.sig = '';
        this.show(unit);
      });
      this.tabsEl.appendChild(b);
    };
    mkTab('all', '全部');
    for (const k of used) mkTab(k, ELEMENTS[k].glyph, ELEMENTS[k].color);

    // 技能列表
    this.listEl.innerHTML = '';
    const shown = this.filter === 'all' ? list : list.filter((s) => s.element === this.filter);

    for (const g of groupByElement(shown)) {
      const head = document.createElement('div');
      head.className = 'sm-group';
      head.style.color = g.element.color;
      head.textContent = `${g.element.glyph} ${g.element.name} · ${g.element.cat}`;
      this.listEl.appendChild(head);

      for (const s of g.list) {
        const ok = canCast(unit, s);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sm-item' + (ok ? '' : ' disabled');
        btn.disabled = !ok;
        btn.style.borderLeftColor = g.element.color;
        const tier = s.tier ? TIER_NAME[s.tier] : '辅助';
        btn.innerHTML = `<b>${s.name}</b><i>${tier} · 精力 ${s.mp}${s.target === 'self' ? ' · 自身' : ''}</i>`;
        btn.title = describe(s);
        btn.addEventListener('click', () => {
          if (!ok) return;
          this.onPick(s.key);
        });
        this.listEl.appendChild(btn);
      }
    }

    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'sm-item sm-cancel';
    cancel.innerHTML = '<b>取消</b><i>返回</i>';
    cancel.addEventListener('click', () => this.onPick('cancel'));
    this.listEl.appendChild(cancel);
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

    const w = this.el.offsetWidth || 210;
    const h = this.el.offsetHeight || 180;
    const clamp = (v, min, max) => Math.max(min, Math.min(v, max));

    let left = cx + TILE * 0.5 * sx + 6;
    if (left + w > baseX + cr.width - 4) left = cx - w - TILE * 0.5 * sx - 6;
    this.el.style.left = clamp(left, baseX + 4, baseX + cr.width - w - 4) + 'px';
    this.el.style.top = clamp(cy - h / 2, baseY + 4, baseY + cr.height - h - 4) + 'px';
  }

  hide() {
    this.el.classList.add('hidden');
    this.sig = '';
    this.unit = null;
  }
}






