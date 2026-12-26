import { FACTIONS } from '../config.js?v=55';
import { CLASSES, rangeLabel, weaponsOf, WEAPONS } from '../data/classes.js?v=55';
import { skillsOf, canCast, ELEMENTS, TIER_NAME, describe } from '../data/skills.js?v=55';
import { statusList } from '../engine/status.js?v=55';
import { keymap } from './keymap.js?v=55';

const pct = (v) => `${Math.round(v * 100)}%`;
const one = (v) => Math.round(v * 10) / 10;
const expNeed = (u) => 24 + u.lv * 12;

const TABS = [
  { key: 'info', label: '武将' },
  { key: 'gear', label: '装备' },
  { key: 'skill', label: '技能' },
  { key: 'bio', label: '列传' },
];

/**
 * 武将详情悬浮窗：双击场上任意武将打开
 * 四页：武将数值 / 装备物品 / 技能 / 列传
 */
export class UnitModal {
  constructor(stage) {
    this.stage = stage;
    this.unit = null;
    this.tab = 'info';

    this.el = document.createElement('div');
    this.el.className = 'unit-modal hidden';
    this.el.innerHTML = `
      <div class="um-backdrop"></div>
      <div class="um-box" role="dialog" aria-modal="true">
        <button class="um-close" type="button" aria-label="关闭">×</button>
        <div class="um-head"></div>
        <div class="um-tabs"></div>
        <div class="um-body"></div>
      </div>`;
    stage.appendChild(this.el);

    this.box = this.el.querySelector('.um-box');
    this.headEl = this.el.querySelector('.um-head');
    this.tabsEl = this.el.querySelector('.um-tabs');
    this.bodyEl = this.el.querySelector('.um-body');

    this.el.querySelector('.um-close').addEventListener('click', () => this.hide());
    this.el.querySelector('.um-backdrop').addEventListener('click', () => this.hide());

    for (const t of TABS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'um-tab';
      b.dataset.tab = t.key;
      b.textContent = t.label;
      b.addEventListener('click', () => this.setTab(t.key));
      this.tabsEl.appendChild(b);
    }

    // 键盘 / 手柄：←→ 换页，返回键关闭
    this.off = keymap.use((a) => {
      if (!this.visible) return false;
      if (a === 'cancel' || a === 'menu') {
        this.hide();
        return true;
      }
      if (a === 'prevTab') { this.cycleTab(-1); return true; }
      if (a === 'nextTab') { this.cycleTab(1); return true; }
      return false;
    });
  }

  cycleTab(d) {
    const i = TABS.findIndex((t) => t.key === this.tab);
    const next = TABS[(i + d + TABS.length) % TABS.length];
    this.setTab(next.key);
  }

  get visible() {
    return !this.el.classList.contains('hidden');
  }

  show(unit, tab) {
    if (!unit) return;
    this.unit = unit;
    this.tab = tab || this.tab || 'info';
    this.render();
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
    this.unit = null;
  }

  setTab(key) {
    this.tab = key;
    this.render();
  }

  render() {
    const u = this.unit;
    if (!u) return;
    const f = FACTIONS[u.faction];
    const cls = CLASSES[u.cls];

    for (const b of this.tabsEl.children) {
      b.classList.toggle('active', b.dataset.tab === this.tab);
    }

    this.headEl.innerHTML = `
      <span class="um-name">${u.name}</span>
      <span class="chip" style="background:${f.color}">${f.name}</span>
      ${u.leader ? '<span class="chip gold">主将</span>' : ''}
      <span class="um-cls">${cls.name}<i class="tier">${'★'.repeat(u.tier)}</i>Lv${u.lv}</span>`;

    if (this.tab === 'info') this.bodyEl.innerHTML = this.renderInfo(u, cls);
    else if (this.tab === 'gear') this.bodyEl.innerHTML = this.renderGear(u, cls);
    else if (this.tab === 'skill') this.bodyEl.innerHTML = this.renderSkills(u);
    else this.bodyEl.innerHTML = this.renderBio(u, cls);
  }

  // ---------- 第一页：数值 ----------
  renderInfo(u, cls) {
    const hpR = (u.hp / u.maxHp) * 100;
    const mpR = u.maxMp ? (u.mp / u.maxMp) * 100 : 0;
    const morR = (u.morale / u.maxMorale) * 100;
    const statItems = [
      ['武力', u.stat.wu, '物攻'],
      ['智力', u.stat.zhi, '策攻 / 精力'],
      ['体质', u.stat.ti, '防御 / 活力'],
      ['敏捷', u.stat.min, '闪避 / 回击'],
      ['幸运', u.stat.xing, '暴击 / 策防'],
    ]
      .map(
        ([name, val, hint]) => `
        <div class="um-stat">
          <span class="um-stat-name">${name}</span>
          <b class="um-stat-val">${val}</b>
          <span class="um-stat-hint">${hint}</span>
        </div>`
      )
      .join('');

    return `
      <div class="um-top">
        <div class="um-avatar" style="background:linear-gradient(160deg, ${FACTIONS[u.faction].color}, ${FACTIONS[u.faction].dark})">
          ${u.avatar ? `<img class="um-avatar-img" src="${u.avatar}" alt="${u.name}" />` : `<span>${u.name}</span><em>Lv ${u.lv}</em>`}
        </div>
        <div class="um-id">
          <div class="um-idrow"><span>兵种</span><b>${cls.name}</b><i class="tier">${'★'.repeat(u.tier)}</i></div>
          <div class="um-idrow"><span>等级</span><b>Lv ${u.lv}</b></div>
          <div class="um-idrow"><span>经验</span><b>${Math.round(u.exp)} / ${expNeed(u)}</b></div>
          <div class="um-idrow"><span>移动</span><b>${u.mov}</b></div>
          <div class="um-idrow"><span>攻击范围</span><b class="wide">${rangeLabel(u.cls, u.weapon)}</b></div>
        </div>
      </div>

      <div class="um-gauges">
        <div class="um-gauge">
          <span class="um-gauge-label">活力</span>
          <div class="um-gauge-bar"><i style="width:${hpR}%;background:#5ec97a"></i></div>
          <span class="um-gauge-val">${u.hp} / ${u.maxHp}</span>
        </div>
        <div class="um-gauge">
          <span class="um-gauge-label">精力</span>
          <div class="um-gauge-bar"><i style="width:${mpR}%;background:#6aa0ff"></i></div>
          <span class="um-gauge-val">${u.mp} / ${u.maxMp}</span>
        </div>
        <div class="um-gauge">
          <span class="um-gauge-label">信心</span>
          <div class="um-gauge-bar"><i style="width:${morR}%;background:#e0b64a"></i></div>
          <span class="um-gauge-val">${u.morale} / ${u.maxMorale}</span>
        </div>
      </div>

      <div class="um-stats">${statItems}</div>

      <div class="um-mini">
        <span>物攻 <b>${one(u.atkP)}</b></span>
        <span>策攻 <b>${one(u.atkS)}</b></span>
        <span>防御 <b>${one(u.def)}</b></span>
        <span>闪避 <b>${pct(u.dodge)}</b></span>
        <span>暴击 <b>${pct(u.crit)}</b></span>
        <span>回击 <b>${pct(u.riposte)}</b></span>
        <span>策防 <b>${pct(u.stratDodge)}</b></span>
      </div>

      <div class="um-status">
        ${statusList(u).length
          ? statusList(u).map((s) => `<span class="um-st" style="border-color:${s.color};color:${s.color}" title="${s.desc}">${s.name} ${s.turns}</span>`).join('')
          : '<span class="um-note">当前没有状态</span>'}
      </div>`;
  }

  // ---------- 第二页：装备与物品 ----------
  renderGear(u, cls) {
    const weapon = WEAPONS[u.weapon];
    const usable = weaponsOf(u.cls).join(' / ');
    const slots = [
      ['武器', `${weapon ? weapon.name : '—'}`, '决 定 攻 击 范 围'],
      ['护甲', '未装备', '提升防御 / 体质'],
      ['坐骑', '未装备', '提升移动 / 敏捷'],
      ['饰品', '未装备', '提升幸运 / 信心'],
    ]
      .map(
        ([name, val, hint]) => `
        <div class="um-slot">
          <span class="um-slot-name">${name}</span>
          <b class="um-slot-val ${val === '未装备' ? 'empty' : ''}">${val}</b>
          <span class="um-slot-hint">${hint}</span>
        </div>`
      )
      .join('');

    const items = (u.items?.length ? u.items : [])
      .map((i) => `<li><b>${i.name}</b> × ${i.count}<i>${i.desc || ''}</i></li>`)
      .join('') || '<li class="empty">道具栏是空的</li>';

    return `
      <p class="um-section-title">装备</p>
      <div class="um-slots">${slots}</div>
      <p class="um-note">${cls.name}可持武器：${usable}</p>
      <p class="um-section-title">物品</p>
      <ul class="um-items">${items}</ul>
      <p class="um-note">转职时会自动消耗「专职要义 / 精通总纲」，其余道具暂未开放使用。</p>`;
  }

  // ---------- 第三页：技能 ----------
  renderSkills(u) {
    const list = skillsOf(u);
    if (!list.length) return '<p class="um-note">这个武将还没有技能。</p>';
    const rows = list
      .map((s) => {
        const ok = canCast(u, s);
        const el = ELEMENTS[s.element];
        const tier = s.tier ? TIER_NAME[s.tier] : '辅助';
        return `
        <div class="um-skill ${ok ? '' : 'dry'}" style="border-left-color:${el?.color || '#888'}">
          <div class="um-skill-head">
            <b>${el?.glyph || ''} ${s.name}</b>
            <span class="um-skill-tag" style="color:${el?.color || '#ccc'}">${el?.name || ''}·${tier}</span>
            <span class="um-skill-mp">精力 ${s.mp}</span>
          </div>
          <p>${describe(s)}</p>
        </div>`;
      })
      .join('');
    return `<p class="um-section-title">已习得 ${list.length} 项</p><div class="um-skills">${rows}</div>`;
  }

  // ---------- 第四页：列传 ----------
  renderBio(u, cls) {
    return `
      <div class="um-bio">
        <p class="um-bio-name">${u.name}</p>
        <p class="um-bio-text">${u.bio || '此人来历不详，尚待补录。'}</p>
        <p class="um-note">${cls.name}：${cls.desc}</p>
      </div>`;
  }
}






