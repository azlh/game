import { FACTIONS, PLAYER, ENEMY, TILE } from '../config.js?v=55';
import { CLASSES, rangeLabel, weaponsOf } from '../data/classes.js?v=55';
import { forecast, stratChance } from '../engine/combat.js?v=55';
import { tileCanHit } from '../engine/grid.js?v=55';
import { skillOf, skillsOf, canCast, canCastAny, ELEMENTS, TIER_NAME, describe } from '../data/skills.js?v=55';
import { statusList } from '../engine/status.js?v=55';
import { terrainRule, enterCost } from '../engine/terrain.js?v=55';
import { ActionMenu } from './actionMenu.js?v=55';
import { SkillMenu } from './skillMenu.js?v=55';
import { UnitModal } from './unitModal.js?v=55';
import { Cross } from './ui.js?v=55';
import { openSlots } from './slotPicker.js?v=55';
import { play, unlock as unlockAudio, getVolume, setVolume } from '../engine/audio.js?v=55';

const kindClass = {
  attack: 'log-attack',
  counter: 'log-counter',
  miss: 'log-miss',
  kill: 'log-kill',
  heal: 'log-heal',
  turn: 'log-turn',
  weather: 'log-weather',
  level: 'log-level',
  info: '',
};

// 显示的六项（乐观是隐藏属性，这里不展示）
const STATS = [
  ['wu', '武力'],
  ['zhi', '智力'],
  ['ti', '体质'],
  ['min', '敏捷'],
  ['xing', '幸运'],
];

const pct = (v) => `${Math.round(v * 100)}%`;
const one = (v) => Math.round(v * 10) / 10;

export class Hud {
  constructor(game, hooks = {}) {
    this.game = game;
    this.hooks = hooks;
    this.ctrl = null;
    this.logCount = 0;
    this.bannerTimer = 0;

    const $ = (id) => document.getElementById(id);
    this.el = {
      turnTag: $('turnTag'),
      phaseTag: $('phaseTag'),
      weatherTag: $('weatherTag'),
      unitCard: $('unitCard'),
      commands: $('commands'),
      forceList: $('forceList'),
      log: $('log'),
      hint: $('hint'),
      banner: $('banner'),
      overlay: $('overlay'),
      overTitle: $('overTitle'),
      overText: $('overText'),
      btnEndTurn: $('btnEndTurn'),
      btnRestart: $('btnRestart'),
      btnAgain: $('btnAgain'),
      barUnit: $('barUnit'),
      tileInfo: $('tileInfo'),
      stage: $('stage'),
      mapName: $('mapName'),
      btnMenu: $('btnMenu'),
      menuPop: $('menuPop'),
      volRange: $('volRange'),
      volVal: $('volVal'),
      volRow: $('volRow'),
    };

    this.menu = new ActionMenu(this.el.stage, document.getElementById('board'), game, (cmd) =>
      this.hooks.onCommand?.(cmd)
    );
    this.skillMenu = new SkillMenu(
      this.el.stage,
      document.getElementById('board'),
      game,
      (key) => this.hooks.onCommand?.(key === 'cancel' ? 'cancel' : `cast:${key}`)
    );
    this.modal = new UnitModal(this.el.stage);

    this.el.commands?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-cmd]');
      if (!btn || btn.disabled) return;
      this.hooks.onCommand?.(btn.dataset.cmd);
    });
    this.el.btnEndTurn?.addEventListener('click', () => this.hooks.onCommand?.('end'));
    this.el.btnRestart?.addEventListener('click', () => this.hooks.onRestart?.());
    this.el.btnAgain?.addEventListener('click', () => this.hooks.onRestart?.());
    this.setupMenu();
    document.addEventListener('pointerdown', () => unlockAudio(), { once: true });

    game.on('log', (entry) => this.appendLog(entry));
    game.on('change', () => this.refresh());
    game.on('reset', () => this.renderLog());

    this.renderLog(); // 初始战报（reset 事件在 HUD 创建前已发出）
  }

  setController(ctrl) {
    this.ctrl = ctrl;
  }

  // ---------- 顶栏菜单：直接唤出系统窗口（存档 / 操作 / 设置 / 返回首页） ----------
  setupMenu() {
    const { btnMenu } = this.el;
    if (!btnMenu) return;
    btnMenu.addEventListener('click', (e) => {
      e.stopPropagation();
      unlockAudio();
      play('click');
      this.hooks.onSystem?.();
    });
  }

  // ---------- 主刷新 ----------
  refresh() {
    const g = this.game;
    const c = this.ctrl;

    this.el.turnTag.textContent = `第 ${g.turn} 回合`;
    if (this.el.mapName) this.el.mapName.textContent = g.mapDef?.name || '战局';
    this.el.phaseTag.textContent = g.phase === PLAYER ? '我方行动' : '敌方行动';
    this.el.phaseTag.className = 'tag ' + (g.phase === PLAYER ? 'own' : 'foe');
    if (this.el.weatherTag && g.weather) {
      this.el.weatherTag.textContent = `${g.weather.name} · ${g.isNight ? '夜' : '日'}`;
      this.el.weatherTag.title = `${g.weather.desc}${g.isNight ? '｜夜间：仅己方周围 3 格可见，行军 +1 消耗（间谍除外）' : '｜白天：视野开阔'}`;
      this.el.weatherTag.classList.toggle('night', !!g.isNight);
    }

    // 瞄准敌人时优先展示敌方卡片，方便查看战斗预测
    const aiming =
      c && c.mode === 'target' && c.hoverUnit && c.selected && c.hoverUnit.faction !== c.selected.faction;
    const focus = aiming ? c.hoverUnit : (c && c.selected) || (c && c.hoverUnit) || null;
    this.renderUnitCard(focus);
    this.renderInfoBar(focus);
    this.renderCommands();
    this.renderForces();

    // 十字指令菜单：只在“已选武将、等待指令”时出现
    if (c && c.mode === 'menu' && c.selected && !g.over) {
      this.menu.show(c.selected, {
        moved: c.hasMoved(),
        canAttack: this.hasTarget(c.selected),
        canSkill: this.hasSkill(c.selected),
      });
    } else {
      this.menu.hide();
    }

    // 技能选择悬浮窗
    if (c && c.mode === 'skillpick' && c.selected && !g.over) {
      this.skillMenu.show(c.selected);
    } else {
      this.skillMenu.hide();
    }

    const canEnd = g.phase === PLAYER && !g.over && !(c && c.busy);
    if (this.el.btnEndTurn) this.el.btnEndTurn.disabled = !canEnd;
    if (this.el.hint) this.el.hint.textContent = this.hintText();
    this.renderOverlays();
    this.checkAllDone();
  }

  /** 我方全员待机：问一句要不要结束本轮 */
  checkAllDone() {
    const g = this.game;
    const c = this.ctrl;
    if (this.lastTurn !== g.turn) {
      this.lastTurn = g.turn;
      this.endAsked = false;
    }
    const mine = g.aliveUnits(PLAYER);
    const left = mine.filter((u) => !u.done);
    if (!c || g.over || g.phase !== PLAYER || !mine.length) {
      this.endAsked = false;
      return;
    }
    if (left.length) return;
    if (this.endAsked || c.busy || c.mode !== 'idle' || this.modeBlocking()) return;
    this.endAsked = true;
    clearTimeout(this.endTimer);
    this.endTimer = setTimeout(() => {
      if (this.game.over || this.game.phase !== PLAYER) return;
      if (this.game.aliveUnits(PLAYER).some((u) => !u.done)) return;
      if (this.modeBlocking()) return;
      this.endCross ||= new Cross();
      this.endCross.show({ nav: true,
        title: '全员待机，结束本轮？',
        focus: 'down',
        items: {
          up: { label: '结束回合', onPick: () => this.hooks.onCommand?.('end') },
          down: { label: '再看看', onPick: () => {} },
        },
      });
    }, 360);
  }

  /** 有别的窗口开着时先不弹 */
  modeBlocking() {
    return !!(this.modal.visible || this.menu.cross.open || !this.skillMenu.el.classList.contains('hidden') || this.endCross?.open);
  }

  /** 左下地形说明 + 光标处武将简表 + 右下小地图 */
  renderOverlays() {
    const c = this.ctrl;
    const g = this.game;
    const hintEl = document.getElementById('terrainHint');
    if (hintEl) {
      const spot = c?.hover || c?.cursor || c?.selected;
      const t = spot ? g.map.terrainAt(spot.x, spot.y) : g.map.terrainAt(0, 0);
      if (t) {
        const rule = terrainRule(t.key);
        const bits = [t.name];
        if (t.def) bits.push(`守 ${t.def}%`);
        if (rule.hurt) bits.push(rule.hurt);
        if (rule.healHp) bits.push(`回血 ${rule.healHp}%`);
        hintEl.textContent = bits.join(' · ');
      }
    }
    const peek = document.getElementById('unitPeek');
    const u = c?.hoverUnit || (c?.cursor ? g.unitAt(c.cursor.x, c.cursor.y) : null);
    if (peek) {
      if (u && g.isVisible(u.x, u.y, PLAYER) && c?.mode !== 'menu') {
        const terr = g.map.terrainAt(u.x, u.y);
        peek.innerHTML =
          `<b>${u.name}</b> · ${u.clsName}${u.faction === PLAYER ? '' : '（敌）'}<br>` +
          `Lv.${u.lv} · 活力 <span class="pk-hp">${u.hp}/${u.maxHp}</span> · 精力 ${u.mp}/${u.maxMp}<br>` +
          `${terr ? terr.name : ''}${u.done ? ' · 已行动' : ''}`;
        peek.classList.remove('hidden');
      } else {
        peek.classList.add('hidden');
      }
    }
    // 光标走到小地图底下时，小地图与左侧地块说明换位（不做半透明）
    const hudEl = document.getElementById('battleHud');
    const mini = document.getElementById('minimap');
    const board = document.getElementById('board');
    const renderer = c?.renderer;
    if (hudEl && mini && board && renderer) {
      const spot = c.cursor || c.hover || c.selected;
      const br = board.getBoundingClientRect();
      const stage = document.getElementById('stage') || board.parentElement;
      const sr = stage.getBoundingClientRect();
      let under = false;
      if (spot && br.width && br.height && renderer.vw && renderer.vh) {
        // 小地图「默认」位置：stage 右下角内缩 12px（位置不受 swap 影响，避免换位后互相追赶）
        const mw = mini.offsetWidth || 160;
        const mh = mini.offsetHeight || 116;
        const pad = 12;
        const ml = sr.right - pad - mw;
        const mt = sr.bottom - pad - mh;
        const cs = br.width / (renderer.vw / TILE);
        const csy = br.height / (renderer.vh / TILE);
        const cx = br.left + ((spot.x * TILE - renderer.cam.x) / renderer.vw) * br.width;
        const cy = br.top + ((spot.y * TILE - renderer.cam.y) / renderer.vh) * br.height;
        // 光标格与小地图矩形有交叠就算遮挡；完全移出后才复位
        under = cx < ml + mw && cx + cs > ml && cy < mt + mh && cy + csy > mt;
      }
      hudEl.classList.toggle('swap', under);
    }
  }

  hintText() {
    const c = this.ctrl;
    const g = this.game;
    if (g.over) return '战斗结束';
    if (g.phase === ENEMY) return '敌军行动中…';
    if (!c) return '';
    switch (c.mode) {
      case 'move':
        return '点击蓝色格子移动，点击其他我方武将可切换选择，右键取消';
      case 'menu':
        return '十字指令：↑攻击 · ↓待命 · →技能 · ←道具（方向键选，确认键执行；同方向连按两次也直接执行）';
      case 'target': {
        const hasEnemy = c.attackSet
          ? this.game.aliveUnits().some(
              (e) => e.faction !== (c.selected?.faction ?? '') && c.attackSet.has(`${e.x},${e.y}`)
            )
          : false;
        return hasEnemy
          ? '点击红格内的敌军发动攻击，右键返回'
          : '红格内没有敌人（这是你的攻击范围），右键返回';
      }
      case 'skillpick':
        return '技能窗里点一个技能：选点技能会进入瞄准，自身技能立刻结算；右键返回指令';
      case 'skill':
        return `点击亮起的格子施放${c.pendingSkill?.name || '技能'}（橙色为波及范围，实际只结算命中的单位），右键返回`;
      default:
        return '点击我方武将（未变暗的）下达指令 · 双击武将看详情';
    }
  }

  // ---------- 武将卡 ----------
  renderUnitCard(u) {
    if (!this.el.unitCard) return;
    if (!u) {
      this.el.unitCard.innerHTML = '<p class="muted">点击场上的武将查看详情。</p>';
      return;
    }
    const f = FACTIONS[u.faction];
    const t = this.game.map.terrainAt(u.x, u.y);
    const terr = t
      ? `${t.name}${t.def ? ` · 防御 +${t.def}%` : ''}${
          terrainRule(t.key).healHp ? ` · 回复活力 ${terrainRule(t.key).healHp}% / 精力 ${terrainRule(t.key).healMp || 0}%` : ''
        }`
      : '—';
    const hpR = Math.max(0, (u.hp / u.maxHp) * 100);
    const mpR = u.maxMp ? Math.max(0, (u.mp / u.maxMp) * 100) : 0;
    const morR = Math.max(0, (u.morale / u.maxMorale) * 100);
    const c = this.ctrl;
    const sk = (c && c.mode === 'skill' && c.pendingSkill) || skillOf(u);

    // 战斗预测（瞄准敌方时）
    let extra = '';
    if (c && c.mode === 'target' && c.selected && u.faction !== c.selected.faction && c.attackSet?.has?.(`${u.x},${u.y}`)) {
      const fc = forecast(this.game.map, c.selected, u);
      const effText = fc.eff > 1 ? '克制 ×1.5' : fc.eff < 1 ? '被克 ×0.72' : '无相克';
      extra = `
        <div class="forecast">
          <div class="fc-row"><span>基础伤害</span><b class="${fc.lethal ? 'danger' : ''}">${fc.damage}${fc.lethal ? ' · 可击破' : ''}</b></div>
          <div class="fc-row"><span>命中 / 暴击</span><b>${pct(fc.hit)} / ${pct(fc.crit)}</b></div>
          <div class="fc-row"><span>连击几率</span><b>${fc.combo > 0 ? pct(fc.combo) : '—'}</b></div>
          <div class="fc-row"><span>相克关系</span><b>${effText}</b></div>
          <div class="fc-row"><span>敌方回击</span><b>${fc.canRiposte ? `${pct(fc.riposteChance)} · ${fc.riposteDamage}` : '无'}</b></div>
          <div class="fc-row"><span>期望伤害</span><b>${fc.expected}</b></div>
        </div>`;
    }

    // 策略命中预览（技能瞄准时）
    if (c && c.mode === 'skill' && c.selected && u.faction !== c.selected.faction && sk) {
      const chance = stratChance(c.selected, u, this.game.weather?.strat || 0);
      extra = `
        <div class="forecast">
          <div class="fc-row"><span>${sk.name}命中</span><b>${pct(chance)}</b></div>
          <div class="fc-row"><span>目标策防</span><b>${pct(u.stratDodge)}</b></div>
        </div>`;
    }

    const statRows = STATS.map(
      ([k, label]) => `<div><dt>${label}</dt><dd>${u.stat[k]}</dd></div>`
    ).join('');

    const promote = this.game.canPromote(u);

    this.el.unitCard.innerHTML = `
      <div class="unit-head">
        <span class="unit-name">${u.name}</span>
        <span class="chip" style="background:${f.color}">${f.name}</span>
        ${u.leader ? '<span class="chip gold">主将</span>' : ''}
        <span class="unit-cls">${u.clsName}<i class="tier">${'★'.repeat(u.tier)}</i> · Lv${u.lv}</span>
      </div>
      <div class="gauges">
        <div class="hpbar"><i style="width:${hpR}%;background:${hpR > 60 ? '#5ec97a' : hpR > 30 ? '#e0b64a' : '#d6553f'}"></i>
          <span>活力 ${u.hp} / ${u.maxHp}</span>
        </div>
        <div class="mpbar"><i style="width:${mpR}%"></i><span>精力 ${u.mp} / ${u.maxMp}</span></div>
        <div class="morbar"><i style="width:${morR}%"></i><span>信心 ${u.morale} / ${u.maxMorale}</span></div>
      </div>
      <dl class="stats six">${statRows}</dl>
      <dl class="stats">
        <div><dt>物攻</dt><dd>${one(u.atkP)}</dd></div>
        <div><dt>策攻</dt><dd>${one(u.atkS)}</dd></div>
        <div><dt>防御</dt><dd>${one(u.def)}</dd></div>
        <div><dt>移动</dt><dd>${u.mov}</dd></div>
      </dl>
      <dl class="stats">
        <div><dt>闪避</dt><dd>${pct(u.dodge)}</dd></div>
        <div><dt>暴击</dt><dd>${pct(u.crit)}</dd></div>
        <div><dt>回击</dt><dd>${pct(u.riposte)}</dd></div>
        <div><dt>策防</dt><dd>${pct(u.stratDodge)}</dd></div>
      </dl>
      <p class="terrain">地形：${terr}</p>
      <p class="range-note">武器：${weaponsOf(u.cls).join(' / ')} · 经验 ${Math.round(u.exp)} / ${24 + u.lv * 12}</p>
      <p class="range-note">攻击范围：${rangeLabel(u.cls, u.weapon)}</p>
      <p class="muted small">${CLASSES[u.cls].desc}</p>
      <div class="status-row">${
        statusList(u).length
          ? statusList(u).map((s) => `<span class="st-chip" style="border-color:${s.color};color:${s.color}" title="${s.desc}">${s.name}${s.turns}</span>`).join('')
          : '<span class="muted small">无状态</span>'
      }</div>
      ${skillsOf(u)
        .map((s) => {
          const el = ELEMENTS[s.element];
          const tier = s.tier ? TIER_NAME[s.tier] : '辅助';
          return `<p class="skill-note" style="border-left-color:${el?.color || '#666'}">${el?.glyph || ''} ${s.name}（${el?.name || ''}·${tier}，精力 ${s.mp}）：${describe(s)}</p>`;
        })
        .join('')}
      ${promote.length ? `<p class="promote-note">可转职：${promote.map((k) => CLASSES[k].name).join(' / ')}</p>` : ''}
      ${extra}`;
  }

  // ---------- 底部信息栏 ----------
  renderInfoBar(focus) {
    const c = this.ctrl;
    const hover = c && c.hover;
    if (!this.el.barUnit || !this.el.tileInfo) return;

    if (focus) {
      const f = FACTIONS[focus.faction];
      this.el.barUnit.innerHTML = `
        <span class="dot" style="background:${f.color}"></span>
        <b>${focus.name}</b>
        <em>${focus.clsName} · Lv${focus.lv}${focus.leader ? ' · 主将' : ''}</em>
        <span class="hp-mini">${focus.hp}/${focus.maxHp}</span>
        <span class="mp-mini">精 ${focus.mp}</span>
        <span class="mor-mini">信 ${focus.morale}</span>`;
    } else {
      this.el.barUnit.innerHTML = '<span class="muted">未选择武将</span>';
    }

    const t = hover ? this.game.map.terrainAt(hover.x, hover.y) : null;
    if (!t) {
      this.el.tileInfo.innerHTML = '<span class="muted">光标移到棋盘上查看地块</span>';
      return;
    }

    const tags = [];
    const rule = terrainRule(t.key);
    const mover = (c && (c.selected || c.hoverUnit)) || { cls: 'infantry' };
    const cost = mover ? enterCost(mover, t, this.game.map.ctx || {}) : t.cost;
    if (!Number.isFinite(cost)) tags.push('不可通行');
    else if (cost > t.cost) tags.push('通行变慢');
    if (rule.boost) tags.push(`利${(ELEMENTS[rule.boost]?.cat || '')[0] || ''}`);
    if (rule.weak) tags.push(`弱${(ELEMENTS[rule.weak]?.cat || '')[0] || ''}`);

    this.el.tileInfo.innerHTML = `
      <span class="tile-swatch" style="background:${t.color}"></span>
      <span class="tile-name">${t.name}</span>
      <span class="tile-meta">移动 ${Number.isFinite(cost) ? cost : '—'} · 防御 +${t.def || 0}% · (${hover.x},${hover.y})</span>
      ${tags.map((x) => `<span class="tile-tag">${x}</span>`).join('')}
      ${rule.note ? `<span class="tile-meta">${rule.note}</span>` : ''}`;
  }

  // 供控制器调用（键盘操作十字菜单）
  menuFocus(dir) {
    this.menu.focusDir(dir);
  }
  /** 方向键：移高亮；同一方向快按两次 = 直接执行（↑↑攻击 ↓↓待命 →→技能 ←←道具） */
  menuPick(dir) {
    this.menu.navigate(dir);
  }

  menuActivate() {
    this.menu.activate();
  }

  // ---------- 指令 ----------
  renderCommands() {
    const c = this.ctrl;
    const g = this.game;
    const box = this.el.commands;
    if (!box) return;
    if (!c || g.over) {
      box.innerHTML = '<p class="muted">—</p>';
      return;
    }

    const u = c.selected;
    if (c.mode === 'menu' && u) {
      const promote = this.game.canPromote(u);
      box.innerHTML =
        '<p class="muted small">十字指令：<br>↑攻击 · ↓待命 · →技能 · ←道具<br>确认键执行，返回键撤销</p>' +
        (promote.length
          ? `<p class="muted small">转职（等级已够，转完属性立刻重算）：</p>` +
            promote
              .map(
                (k) =>
                  `<button class="btn ghost" data-cmd="promote:${k}">转 ${CLASSES[k].name}</button>`
              )
              .join('')
          : '');
      return;
    }
    if (c.mode === 'skillpick') {
      const list = skillsOf(u);
      box.innerHTML =
        '<p class="muted small">选择要施放的技能：</p>' +
        list
          .map((s) => {
            const ok = canCast(u, s);
            const el = ELEMENTS[s.element];
            return `<button class="btn ghost" data-cmd="cast:${s.key}" ${ok ? '' : 'disabled'}>${el?.glyph || ''} ${s.name}（${s.mp}）</button>`;
          })
          .join('') +
        '<button class="btn ghost" data-cmd="cancel">取消</button>';
      return;
    }
    if (c.mode === 'skill') {
      const sk = c.pendingSkill || skillOf(u);
      box.innerHTML = `
        <p class="muted small">${sk ? `${sk.name}（精力 ${sk.mp}，当前 ${u?.mp}）：${describe(sk)}` : ''}<br>点亮的格子内点击选点（只打中一格一敌），右键返回</p>
        <button class="btn ghost" data-cmd="cancel">取消施放</button>`;
      return;
    }
    if (c.mode === 'target') {
      box.innerHTML = `<button class="btn ghost" data-cmd="cancel">取消瞄准</button>`;
      return;
    }
    if (c.mode === 'move') {
      box.innerHTML = `<button class="btn ghost" data-cmd="cancel">取消</button>`;
      return;
    }
    box.innerHTML = '<p class="muted">选择武将后显示可用指令。</p>' +
      (g.phase === PLAYER ? '<button class="btn primary" data-cmd="end">结束回合（X）</button>' : '');
  }

  hasTarget(u) {
    if (!u) return false;
    return this.game.aliveUnits().some((e) => e.faction !== u.faction && tileCanHit(u, u, e));
  }

  hasSkill(u) {
    return canCastAny(u);
  }

  // ---------- 武将详情悬浮窗 ----------
  openUnitModal(u) {
    this.modal.show(u);
  }

  /** 有弹窗时优先关弹窗，返回 true 表示已消费这次按键 */
  closeModal() {
    if (this.modal.visible) {
      this.modal.hide();
      return true;
    }
    return false;
  }

  get modalOpen() {
    return this.modal.visible;
  }

  // ---------- 战况 ----------
  renderForces() {
    if (!this.el.forceList) return;
    const g = this.game;
    const row = (faction) => {
      const s = g.forceSummary(faction);
      const f = FACTIONS[faction];
      const pctv = (s.ratio * 100).toFixed(0);
      return `
        <div class="force-row">
          <span class="dot" style="background:${f.color}"></span>
          <span class="force-name">${f.name}军</span>
          <span class="force-count">${s.count} / ${s.total} 队</span>
          <div class="mini-bar"><i style="width:${pctv}%;background:${f.color}"></i></div>
        </div>`;
    };
    this.el.forceList.innerHTML = row(PLAYER) + row(ENEMY);
  }

  // ---------- 战报 ----------
  renderLog() {
    if (!this.el.log) return;
    this.el.log.innerHTML = '';
    this.logCount = 0;
    for (const e of this.game.logs) this.appendLog(e, false);
  }

  appendLog(entry, scroll = true) {
    // 音效：只给关键事件出声，避免刷屏
    if (scroll) {
      if (entry.kind === 'attack') play('attack');
      else if (entry.kind === 'kill') play('kill');
      else if (entry.kind === 'heal') play('heal');
      else if (entry.kind === 'turn') play('turn');
    }
    if (!this.el.log) return;
    const li = document.createElement('li');
    li.className = kindClass[entry.kind] || '';
    li.textContent = entry.text;
    this.el.log.prepend(li);
    this.logCount++;
    while (this.el.log.children.length > 40) this.el.log.lastElementChild.remove();
  }

  // ---------- 提示 / 结束 ----------
  banner(text, ms = 900) {
    const el = this.el.banner;
    el.textContent = text;
    el.classList.remove('hidden');
    el.classList.add('show');
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => {
      el.classList.remove('show');
      el.classList.add('hidden');
    }, ms);
  }

  showOver(result) {
    const map = {
      win: ['大 捷', '敌军溃散，此战我军得胜。'],
      lose: ['败 走', '主将阵亡，全军撤退。'],
      draw: ['相 持', '回合耗尽，双方各自收兵。'],
    };
    const [title, text] = map[result] || ['战斗结束', ''];
    this.el.overTitle.textContent = title;
    this.el.overText.textContent = text;
    this.el.overlay.classList.remove('hidden');
  }

  hideOver() {
    this.el.overlay.classList.add('hidden');
  }
}









