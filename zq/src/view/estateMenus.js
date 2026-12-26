// 小世界的菜单：任务 / 整队 / 仓库 / 系统（十字悬浮窗进入）
import { MenuWindow, Cross, toast } from './ui.js?v=52';
import { UnitModal } from './unitModal.js?v=52';
import { PLAYER } from '../config.js?v=52';
import { ROOMS } from '../data/estate.js?v=52';
import { listQuests, KIND_NAME } from '../data/quests.js?v=52';
import { openQuestPanel, questPanelOpen } from './questPanel.js?v=52';
import { ACHIEVEMENTS, unlocked } from '../data/achievements.js?v=52';
import { loadParty, saveParty } from '../data/party.js?v=52';
import { loadBag, dropItem, togglePin, KINDS, KIND_ORDER } from '../data/bag.js?v=52';
import { SKILLS } from '../data/skills.js?v=52';
import { CLASSES } from '../data/classes.js?v=52';
import { TERRAIN, WEATHERS } from '../config.js?v=52';
import { recalc } from '../engine/unit.js?v=52';

const TASKS = [];

export class EstateMenus {
  constructor(opts = {}) {
    this.opts = opts;
    this.game = opts.game;
    this.cross = new Cross();
    this.party = loadParty();
    this.charIdx = 0;
    this.win = null;
    this.unitModal = null;
  }

  /** 所有列表类窗口共用一份 MenuWindow，只换配置 */
  menu(cfg) {
    if (!this.win) {
      this.win = new MenuWindow(cfg);
    } else {
      this.win.close();
      this.win.reset(cfg);
    }
    return this.win;
  }

  /** 队伍记录 → 供武将详情用的临时单位 */
  partyUnit(p) {
    if (!p) return null;
    const cls = CLASSES[p.cls] || {};
    const u = {
      id: p.id,
      name: p.name,
      cls: p.cls,
      clsName: p.clsName || cls.name || p.cls,
      faction: PLAYER,
      leader: true,
      tier: p.tier || cls.tier || 1,
      lv: p.lv || 1,
      exp: p.exp || 0,
      stat: { wu: 40, zhi: 40, ti: 40, min: 40, xing: 40, le: 40, ...(p.stat || {}) },
      hp: 1, maxHp: 1, mp: 0, maxMp: 1, morale: 1, maxMorale: 1,
      mov: cls.mov || 4,
      weapon: p.weapon || (cls.weapons && cls.weapons[0]) || 'sword',
      skills: (p.skills || []).slice(),
      items: (p.items || []).map((i) => ({ ...i })),
      bio: p.bio || '',
      avatar: p.avatar || null,
    };
    try {
      recalc(u, true);
    } catch {
      u.hp = u.maxHp = 100;
    }
    return u;
  }

  openUnit(rec) {
    if (!this.unitModal) this.unitModal = new UnitModal(document.body);
    this.unitModal.show(this.partyUnit(rec));
  }

  /** 菜单键：弹出十字悬浮窗 */
  show() {
    this.cross.show({ nav: true,
      title: '菜单',
      items: {
        up: { label: '任务', onPick: () => this.openTask() },
        right: { label: '整队', onPick: () => this.openParty() },
        left: { label: '仓库', onPick: () => this.openBag() },
        down: { label: '系统', onPick: () => this.openSystem() },
      },
    });
  }

  close() {
    this.cross.hide();
    this.win?.close();
    this.sysWin?.close();
    this.unitModal?.hide();
  }

  get open() {
    return this.cross.open || !!this.win?.open || !!this.sysWin?.open || !!this.unitModal?.visible || questPanelOpen();
  }

  isOpen() {
    return this.open;
  }

  // ---------- 任务 / 场所 / 图鉴 / 成就 ----------
  openTask() {
    this.party = loadParty();
    const win = this.menu({
      title: '任务',
      tabs: [
        { id: 'task', label: '任务' },
        { id: 'place', label: '场所' },
        { id: 'book', label: '图鉴' },
        { id: 'ach', label: '成就' },
      ],
      rows: (tab) => {
        if (tab === 'task') {
          const qs = listQuests();
          if (!qs.length) return [{ label: '还没有接到任务', value: '去和龙马、神龟聊聊' }];
          return qs.map((q) => ({
            label: `${KIND_NAME[q.kind] || ''} · ${q.name}`,
            value: q.done ? '已完成' : `${q.steps.filter((s) => s.done).length}/${q.steps.length}`,
            onPick: () => { this.win?.close(); openQuestPanel('all'); },
          }));
        }
        if (tab === 'place') {
          return ROOMS.map((r) => ({
            label: `${r.r},${r.c} ${r.name}${(r.cw || 1) > 1 || (r.rh || 1) > 1 ? `（${r.rh || 1}×${r.cw || 1}）` : ''}`,
            value: r.locked ? '年久失修' : r.act === 'battle' ? '通向灵山' : r.act ? '可进入' : '开放',
          }));
        }
        if (tab === 'ach') {
          const got = unlocked();
          return ACHIEVEMENTS.map((a) => ({ label: `${a.icon} ${a.name}`, value: got[a.id] ? '已达成' : a.desc }));
        }
        return [];
      },
      body: (tab) => (tab === 'book' ? this.bookBody() : null),
      footer: () => '↑↓ 查看 · QE/←→ 切换标签 · Esc 返回',
    });
    win.show();
  }

  bookBody() {
    const got = unlocked();
    const cls = Object.values(CLASSES);
    const skills = Object.values(SKILLS);
    const terrains = Object.values(TERRAIN);
    const weathers = WEATHERS;
    const party = this.party;
    const itemKinds = Object.values(KINDS);
    const unitIds = party.map((p) => p.name).join('、') || '尚无';
    const sec = (title, list) => `<div class="mw-sec"><b>${title}</b><div class="mw-chips">${
      list.map((n) => `<span class="mw-chip">${n}</span>`).join('')}</div></div>`;
    return sec(`武将（${party.length}）`, [unitIds]) +
      sec(`兵种（${cls.length}）`, cls.map((c) => c.name)) +
      sec(`技能（${skills.length}）`, skills.slice(0, 28).map((s) => s.name)) +
      sec(`地形（${terrains.length}）`, terrains.map((t) => t.name)) +
      sec(`天气（${weathers.length}）`, weathers.map((w) => w.name)) +
      sec(`宝物类别（${itemKinds.length}）`, itemKinds) +
      `<div class="mw-note">成就已达成 ${ACHIEVEMENTS.filter((a) => got[a.id]).length} / ${ACHIEVEMENTS.length}</div>`;
  }

  // ---------- 整队 ----------
  openParty() {
    this.party = loadParty();
    const win = this.menu({
      title: '整队',
      tabs: [
        { id: 'state', label: '角色状态' },
        { id: 'bag', label: '角色背包' },
        { id: 'skill', label: '角色技能' },
        { id: 'trait', label: '角色特技' },
        { id: 'love', label: '角色好感' },
        { id: 'bio', label: '角色介绍' },
      ],
      rows: (tab) => {
        if (tab === 'state') {
          return this.party.map((p, i) => ({
            label: `${i === this.charIdx ? '▸ ' : '　'}${p.name} · ${p.clsName || p.cls}`,
            value: `Lv.${p.lv}`,
          }));
        }
        return [];
      },
      body: (tab) => (tab === 'state' ? null : this.charBody(tab)),
      footer: () => '↑↓ 选人 · C/Y 或点击看详情 · 拖拽/确认键排序 · ←→/QE 换页',
      onAction: (a, tab, self) => {
        if (tab === 'state' && (a === 'up' || a === 'down')) {
          const d = a === 'down' ? 1 : -1;
          if (this.party.length) {
            this.charIdx = (this.charIdx + d + this.party.length) % this.party.length;
            self.active = this.charIdx;
            self.render();
          }
          return true;
        }
        return false;
      },
      // 点击行 = 看详情（排序交给拖拽和确认键）
      onRowClick: (row, idx) => {
        this.charIdx = idx;
        this.openUnit(this.party[idx]);
      },
      // 键盘 C / 手柄 Y = 看详情
      onInfo: (tab, row, idx) => {
        if (tab !== 'state') return;
        this.charIdx = idx;
        this.openUnit(this.party[idx]);
      },
      onConfirm: (tab, row, idx) => {
        if (tab !== 'state') return;
        this.charIdx = idx;
        if (idx > 0) {
          const [p] = this.party.splice(idx, 1);
          this.party.splice(idx - 1, 0, p);
          this.charIdx = idx - 1;
          saveParty(this.party);
          toast(`${p.name} 上移一位`);
          win.render();
        } else {
          toast('已经在最前面了');
        }
      },
      onDrag: (from, to) => {
        if (from === to || !this.party[from]) return;
        const [p] = this.party.splice(from, 1);
        this.party.splice(to, 0, p);
        this.charIdx = to;
        saveParty(this.party);
        toast(`${p.name} 移到第 ${to + 1} 位`);
        win.render();
      },
    });
    win.show();
  }

  charBody(tab) {
    const p = this.party[this.charIdx];
    if (!p) return '<div class="mw-empty">队伍里还没有人。</div>';
    if (tab === 'bag') {
      const items = p.items || [];
      return `<div class="mw-sec"><b>${p.name} 的行装</b></div>` +
        (items.length
          ? `<div class="mw-list">${items.map((i) => `<div class="mw-row"><span class="mw-lab">${i.name || '无名之物'}</span><span class="mw-val">×${i.count || 1}</span></div>`).join('')}</div>`
          : '<div class="mw-empty">背包是空的。</div>');
    }
    if (tab === 'skill') {
      const list = (p.skills || []).map((id) => SKILLS[id]?.name || id);
      return `<div class="mw-sec"><b>${p.name} 的武艺</b></div><div class="mw-chips">${
        list.map((n) => `<span class="mw-chip">${n}</span>`).join('') || '<span class="mw-chip">尚未习得</span>'}</div>`;
    }
    if (tab === 'trait') {
      return `<div class="mw-sec"><b>特技</b></div><div class="mw-chips">${
        (p.traits || []).map((t) => `<span class="mw-chip">${t}</span>`).join('') || '<span class="mw-chip">无</span>'}</div>`;
    }
    if (tab === 'love') {
      const hearts = '★★★★★'.slice(0, p.affinity || 1) + '☆☆☆☆☆'.slice(0, 5 - (p.affinity || 1));
      return `<div class="mw-sec"><b>好感</b></div><div class="mw-p">${hearts}（${(p.affinity || 1)} / 5）</div>` +
        '<div class="mw-note">一起上阵、送礼物可以提升好感。</div>';
    }
    const st = p.stat || {};
    return `<div class="mw-sec"><b>${p.name}</b></div>` +
      `<div class="mw-p">${p.clsName || p.cls} · Lv.${p.lv}</div>` +
      `<div class="mw-p">武力 ${st.wu ?? '—'} · 智力 ${st.zhi ?? '—'} · 体质 ${st.ti ?? '—'} · 敏捷 ${st.min ?? '—'} · 幸运 ${st.xing ?? '—'}</div>` +
      `<div class="mw-p">${p.bio || '来历不明。'}</div>`;
  }

  // ---------- 仓库 ----------
  openBag() {
    this.bag = loadBag();
    const win = this.menu({
      title: '仓库',
      tabs: [
        { id: 'all', label: '全部物品' },
        ...KIND_ORDER.map((k) => ({ id: k, label: KINDS[k] })),
      ],
      rows: (tab) => this.bagRows(tab),
      footer: () => '↑↓ 选物 · QE/←→ 换页 · 确认键打开操作 · Esc 返回',
      onConfirm: (tab, row) => {
        if (!row) return;
        this.itemCross(row.item);
      },
    });
    win.show();
  }

  bagRows(tab) {
    const list = (this.bag || loadBag()).slice();
    list.sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0));
    const filtered = tab === 'all' ? list : list.filter((i) => i.kind === tab);
    return filtered.map((i) => ({
      label: `${i.pin ? '★ ' : ''}${i.name}`,
      value: `×${i.count}`,
      item: i,
    }));
  }

  itemCross(item) {
    this.cross.show({ nav: true,
      title: `${item.name} ×${item.count}`,
      items: {
        up: { label: '给予角色', onPick: () => this.giveItem(item) },
        right: { label: '标记重要', onPick: () => { togglePin(item.id); this.bag = loadBag(); this.win.render(); toast('已标记'); } },
        down: { label: '丢弃', onPick: () => { dropItem(item.id, 1); this.bag = loadBag(); this.win.render(); toast(`丢掉了 1 个${item.name}`); } },
        left: { label: '使用', onPick: () => toast(`使用了${item.name}（效果待接入战斗）`) },
      },
    });
  }

  giveItem(item) {
    const win = this.menu({
      title: `把${item.name}给谁`,
      rows: () => this.party.map((p) => ({ label: p.name, value: p.clsName || p.cls })),
      onConfirm: (tab, row, idx) => {
        const p = this.party[idx];
        if (!p) return;
        p.items = p.items || [];
        const hit = p.items.find((i) => i.id === item.id);
        if (hit) hit.count = (hit.count || 1) + 1;
        else p.items.push({ id: item.id, name: item.name, count: 1 });
        saveParty(this.party);
        dropItem(item.id, 1);
        this.bag = loadBag();
        win.close();
        toast(`${item.name} 给了 ${p.name}`);
        this.openBag();
      },
    });
    win.show();
  }

  // ---------- 系统（与战场、剧情共用同一个实例） ----------
  openSystem(tab = 'save') {
    if (!this.sysWin) {
      this.sysWin = this.opts.sysWin || null;
      if (!this.sysWin) return;
    }
    this.sysWin.showTab(tab, { onHome: () => this.opts.onHome?.(), onLoad: (slot, data) => this.opts.onLoad?.(slot, data) });
  }
}




