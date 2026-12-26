// 小世界 · 灵山四合院
// 7×7 = 49 格，合并成 19 个区块。方向键 / WASD 逐格走，鼠标点击（触摸）任意格也走过去。
// 交互统一走「确认键 / 再点一下」：单纯走过格子只报地名，站在 NPC 面前要按确认（或点一下）才开口。
import { COLS, ROWS, ROOMS, NPCS, HOME_CELL, roomAtCell, npcAt, cellsOf, centerOf } from '../data/estate.js?v=55';
import { avatarSrc, readAvatar } from '../data/portraits.js?v=55';
import { readPlayerName } from '../engine/save.js?v=55';
import { ACHIEVEMENTS, unlocked } from '../data/achievements.js?v=55';
import { SKILLS } from '../data/skills.js?v=55';
import { hasQuest, stepDone } from '../data/quests.js?v=55';
import { daysInfo, DAYS_NOTE } from '../data/council.js?v=55';
import { SECTIONS } from '../data/chapter1.js?v=55';
import { CH1_PACE } from '../data/balance.js?v=55';
import { secState, isUnlocked } from '../data/chapterState.js?v=55';
import { luoState, zhengqi, zhengqiLabel, zqPercent } from '../data/luoshu.js?v=55';
import { siteState } from '../data/lingshan.js?v=55';
import { openSlots } from './slotPicker.js?v=55';
import { play } from '../engine/audio.js?v=55';
import { keymap } from './keymap.js?v=55';
import { Modal } from './ui.js?v=55';
import { EstateMenus } from './estateMenus.js?v=55';
import { estTalk } from './estateTalk.js?v=55';
import { lmScript, sgScript, hallScript, houseScript } from '../data/estateDialogue.js?v=55';

export class Estate {
  constructor(opts) {
    this.opts = opts;
    this.game = opts.game;
    this.hud = opts.hud;
    this.renderer = opts.renderer;
    this.onBattle = opts.onBattle;
    this.onChapter = opts.onChapter;
    this.onExit = opts.onExit;       // 回首页
    this.open = false;
    this.cx = HOME_CELL.c;            // 当前格（列）
    this.cy = HOME_CELL.r;            // 当前格（行）
    this.walking = false;
    this.cleared = false;             // 灵山是否已清
    this.introDone = false;
    this.menus = new EstateMenus({
      game: this.game,
      sysWin: opts.sysWin,
      onHome: () => this.onExit?.(),
      onLoad: (slot, data) => this.opts?.onLoad?.(slot, data),
    });
    this.el = this.build();
    this.modalW = new Modal({ className: 'est-modal-wrap' });
    this.bind();
  }

  // ---------- DOM ----------
  build() {
    const root = document.createElement('div');
    root.id = 'estate';
    root.className = 'estate hidden';
    root.innerHTML =
      '<img class="est-cloud" src="assets/scenes/clouds.png" alt="">' +
      '<div class="est-veil"></div>' +
      '<div class="est-head">' +
      '  <div class="est-title">小世界</div>' +
      '</div>' +
      '<div class="est-wrap">' +
      '  <img class="est-bg" src="assets/scenes/estate.png" alt="">' +
      '  <div class="est-grid" id="estGrid"></div>' +
      '</div>' +
      '<div class="est-tip" id="estTip"></div>';
    document.body.appendChild(root);

    const grid = root.querySelector('#estGrid');
    for (const m of ROOMS) {
      for (const [r, c] of cellsOf(m)) {
        const d = document.createElement('div');
        const kind = m.act === 'battle' ? 'door' : m.locked ? 'locked' : m.act ? 'act' : 'plain';
        d.className = `est-cell z-${kind}`;
        d.dataset.zone = m.id;
        d.dataset.cell = `${r},${c}`;
        d.style.gridColumn = `${c}`;
        d.style.gridRow = `${r}`;
        // 只在区块边界画外框，同一个区块内部不画线 → 视觉上仍是一整块
        if (r === m.r) d.classList.add('b-t');
        if (r === m.r + (m.rh || 1) - 1) d.classList.add('b-b');
        if (c === m.c) d.classList.add('b-l');
        if (c === m.c + (m.cw || 1) - 1) d.classList.add('b-r');
        d.addEventListener('click', () => this.tap(r, c));
        grid.appendChild(d);
      }
      // 区块名字只标一次，默认贴在区块底边中点（labelAt 可指定贴在哪一格的底边）
      const la = m.labelAt
        ? { x: m.labelAt.c - 0.5, y: m.labelAt.r - 1 }
        : { x: m.c + (m.cw || 1) / 2 - 0.5, y: m.r + (m.rh || 1) - 1 };
      const lab = document.createElement('div');
      lab.className = 'est-zlabel';
      lab.dataset.zone = m.id;
      lab.style.left = `${(la.x / COLS) * 100}%`;
      lab.style.top = `${(la.y / ROWS) * 100}%`;
      lab.textContent = m.name;
      grid.appendChild(lab);
    }

    // NPC 头像框：贴在对应格子上，点它就走过去并说话
    for (const n of NPCS) {
      const d = document.createElement('div');
      d.className = 'est-npcm';
      d.dataset.npc = n.id;
      d.style.left = `${((n.c - 0.5) / COLS) * 100}%`;
      d.style.top = `${((n.r - 0.5) / ROWS) * 100}%`;
      d.innerHTML = `<img src="${n.pic}" alt=""><span>${n.name}</span>`;
      d.addEventListener('click', (e) => {
        e.stopPropagation();
        this.tap(n.r, n.c);
      });
      grid.appendChild(d);
    }

    const hero = document.createElement('div');
    hero.className = 'est-hero';
    hero.id = 'estHero';
    hero.innerHTML = `<img src="${avatarSrc(readAvatar())}" alt=""><span class="est-hero-name"></span>`;
    grid.appendChild(hero);

    this.tip = root.querySelector('#estTip');
    this.heroEl = hero;
    this.gridEl = grid;
    return root;
  }

  bind() {
    keymap.use((a) => {
      if (!this.open) return false;
      if (estTalk.open) return false;
      if (this.menus.open || this.modalW.open) return false;
      if (a === 'up') { this.step(0, -1); return true; }
      if (a === 'down') { this.step(0, 1); return true; }
      if (a === 'left') { this.step(-1, 0); return true; }
      if (a === 'right') { this.step(1, 0); return true; }
      if (a === 'confirm') { this.interactAt(this.cy, this.cx, true); return true; }
      if (a === 'menu') { this.menus.show(); return true; }
      if (a === 'view') { this.menus.show(); return true; }
      return false;
    });
  }

  // ---------- 显示 ----------
  show(reason) {
    this.open = true;
    // 每次回到小世界，主角都站在庭院正中（5,4）
    this.cx = HOME_CELL.c;
    this.cy = HOME_CELL.r;
    this.el.classList.remove('hidden');
    document.getElementById('app').classList.add('app-hidden');
    document.body.classList.add('estate-on');
    this.syncHero();
    this.place();
    this.say(reason || this.hereName());
    // 第一次进小世界：龙马自己找上门
    if (!this.introDone && !hasQuest('main_errors')) {
      this.introDone = true;
      setTimeout(() => { if (this.open && !estTalk.open) this.talk('lm'); }, 620);
    }
  }

  hide() {
    this.menus.close();
    estTalk.close();
    this.open = false;
    this.el.classList.add('hidden');
    this.closeModal();
    document.body.classList.remove('estate-on');
  }

  syncHero() {
    const img = this.heroEl.querySelector('img');
    const av = avatarSrc(readAvatar());
    if (img.getAttribute('src') !== av) img.src = av;
    this.heroEl.querySelector('.est-hero-name').textContent = readPlayerName() || '主公';
  }

  hereName() {
    const n = npcAt(this.cy, this.cx);
    if (n) return n.name;
    const m = roomAtCell(this.cy, this.cx);
    return m ? m.name : '庭院';
  }

  place() {
    this.heroEl.style.left = `${((this.cx - 0.5) / COLS) * 100}%`;
    this.heroEl.style.top = `${((this.cy - 0.5) / ROWS) * 100}%`;
    this.heroEl.classList.toggle('on-npc', !!npcAt(this.cy, this.cx));
    const zone = roomAtCell(this.cy, this.cx);
    for (const d of this.gridEl.querySelectorAll('.est-cell')) {
      d.classList.toggle('here', !!zone && d.dataset.zone === zone.id);
    }
  }

  say(text) {
    this.tip.textContent = text;
    this.tip.classList.remove('pop');
    void this.tip.offsetWidth;
    this.tip.classList.add('pop');
  }

  // ---------- 走动 ----------
  step(dx, dy) {
    if (this.walking) return;
    const nx = Math.min(COLS, Math.max(1, this.cx + dx));
    const ny = Math.min(ROWS, Math.max(1, this.cy + dy));
    if (nx === this.cx && ny === this.cy) return;
    this.cx = nx;
    this.cy = ny;
    this.place();
    play?.('step');
    const n = npcAt(ny, nx);
    if (n) {
      this.say(`${n.name} · 按确认交谈`);
      return;
    }
    const m = roomAtCell(ny, nx);
    if (!m) return;
    this.say(
      m.act === 'battle' ? `${m.name} · 出门就是灵山`
        : m.locked ? `${m.name} · 年久失修`
          : m.name,
    );
  }

  /** 点到某一格：走过去，到了才交互（NPC 也靠这一下开口） */
  tap(r, c) {
    if (this.walking || this.menus.open || this.modalW.open || estTalk.open) return;
    const path = this.pathTo(c, r);
    if (!path.length) return;
    this.walking = true;
    let i = 0;
    const tick = () => {
      if (!this.open) { this.walking = false; return; }
      const p = path[i++];
      this.cx = p.x;
      this.cy = p.y;
      this.place();
      if (i < path.length) {
        setTimeout(tick, 78);
      } else {
        this.walking = false;
        this.interactAt(r, c, true);
      }
    };
    setTimeout(tick, 40);
  }

  /** 点区块名（旧接口保留）：走到区块中心 */
  goTo(room) {
    const p = centerOf(room);
    this.tap(p.r, p.c);
  }

  pathTo(tx, ty) {
    const key = (x, y) => `${x},${y}`;
    if (this.cx === tx && this.cy === ty) return [{ x: tx, y: ty }];
    const prev = new Map([[key(this.cx, this.cy), null]]);
    const q = [{ x: this.cx, y: this.cy }];
    while (q.length) {
      const cur = q.shift();
      if (cur.x === tx && cur.y === ty) break;
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (nx < 1 || ny < 1 || nx > COLS || ny > ROWS) continue;
        const k = key(nx, ny);
        if (prev.has(k)) continue;
        prev.set(k, cur);
        q.push({ x: nx, y: ny });
      }
    }
    if (!prev.has(key(tx, ty))) return [];
    const out = [];
    let cur = { x: tx, y: ty };
    while (cur && !(cur.x === this.cx && cur.y === this.cy)) {
      out.unshift(cur);
      cur = prev.get(key(cur.x, cur.y));
    }
    return out;
  }

  // ---------- 交互 ----------
  /** 站在 (行,列) 上「确认 / 再点一下」触发的事 */
  interactAt(r, c, byPlayer) {
    const n = npcAt(r, c);
    if (n) return this.talk(n.id);

    const room = roomAtCell(r, c);
    if (!room) return;

    if (room.act === 'save') {
      this.menus.openSystem();
      this.say('这是我的住所。');
      return;
    }
    if (room.act === 'progress') { play?.('open'); return this.menus.openTask(); }
    if (room.act === 'store') { play?.('open'); return this.menus.openBag(); }
    if (room.act === 'council') { play?.('open'); return this.enterCouncil(); }
    if (room.act === 'battle') { play?.('open'); return this.askBattle(); }
    if (room.task === 'repair') return this.talkHouse(room);
    if (room.info) {
      if (byPlayer) this.say(room.info);
      return;
    }
    if (byPlayer) this.say(room.name);
  }

  talk(which) {
    if (estTalk.open) return;
    this.menus.close();
    const ctx = { say: (t) => this.say(t) };
    const lines = which === 'lm' ? lmScript(ctx) : sgScript(ctx);
    estTalk.show(lines);
  }

  talkHouse(room) {
    this.menus.close();
    const ctx = { say: (t) => this.say(t) };
    estTalk.show(houseScript(room.name, ctx));
  }

  // ---------- 面板 ----------
  panel(title, html) {
    this.modalW.show({ nav: true,
      title,
      body: html,
      onClose: () => {},
    });
    this.modalW.el.querySelectorAll('[data-act]').forEach((b) => {
      b.addEventListener('click', () => this.panelAction(b.dataset.act));
    });
  }

  closeModal() {
    this.modalW.close();
  }

  panelAction(act) {
    if (act === 'save') this.openSlotsModal('save');
    if (act === 'load') this.openSlotsModal('load');
    if (act === 'exit') { this.hide(); this.onExit?.(); }
    if (act === 'close') this.closeModal();
    if (act === 'council') this.openCouncil();
    if (act === 'hetu') this.openHetu();
    if (act === 'next') this.enterNextSection();
    if (act === 'luoshu') this.openLuoshu();
    if (act === 'huanling') this.openHuanling();
    if (act.startsWith('go:')) this.startBattle(act.slice(3));
    if (act.startsWith('sec:')) this.startChapter(act.slice(4));
  }

  openSave() {
    this.panel('寝室 · 存档', `
      <p class="est-p">床铺还是凉的，桌上有一盏没点的灯。在这里可以把这一路的行迹记下来。</p>
      <div class="est-actions">
        <button class="btn" data-act="save">存档</button>
        <button class="btn" data-act="load">读档</button>
        <button class="btn ghost" data-act="close">离开</button>
      </div>`);
  }

  openSlotsModal(mode) {
    openSlots({
      mode,
      game: this.game,
      scene: 'estate',
      estate: { cx: this.cx, cy: this.cy, cleared: this.cleared },
      ...(this.opts?.saveExtra?.() || {}),
      onLoaded: (slot, data) => {
        if (this.opts?.onLoad) this.opts.onLoad(slot, data);
        else this.show('读档完毕。');
      },
      onSaved: () => this.show('已记下。'),
      onClose: () => this.show('寝室'),
    });
  }

  openProgress() {
    const g = this.game;
    const hero = g.units.find((u) => u.leader) || g.units[0];
    const got = unlocked();
    const gotN = ACHIEVEMENTS.filter((a) => got[a.id]).length;
    const wins = Number(localStorage.getItem('nz_wins') || 0);
    const openRooms = ROOMS.filter((r) => !r.locked).map((r) => r.name).join('、');
    const closed = ROOMS.filter((r) => r.locked).length;
    this.panel('书房 · 进度', `
      <div class="est-kv">
        <div><b>章回</b><span>第一章 · 河图洛书</span></div>
        <div><b>当前位置</b><span>灵山四合院 · ${this.hereName()}</span></div>
        <div><b>主将</b><span>${hero.name} · ${hero.clsName} Lv.${hero.lv}</span></div>
        <div><b>战绩</b><span>胜 ${wins} 场 · 灵山${this.cleared ? '已清' : '未清'}</span></div>
        <div><b>成就</b><span>${gotN} / ${ACHIEVEMENTS.length}</span></div>
        <div><b>已开房间</b><span>${openRooms}</span></div>
        <div><b>未解锁</b><span>${closed} 处（随剧情推进开启）</span></div>
      </div>
      <div class="est-actions"><button class="btn ghost" data-act="close">合上书</button></div>`);
  }

  openStore() {
    const hero = this.game.units.find((u) => u.leader) || this.game.units[0];
    const items = hero.items || [];
    const skillNames = (hero.skills || []).map((id) => SKILLS[id]?.name || id);
    this.panel('库房 · 仓库', `
      <p class="est-p">架上摆着几件旧物，都还带着别处的尘土。</p>
      <div class="est-sub">行装</div>
      ${items.length
        ? '<ul class="est-list">' + items.map((i) => `<li>${i.name || '无名之物'}${i.count ? ` ×${i.count}` : ''}</li>`).join('') + '</ul>'
        : '<p class="est-empty">空空如也，只有一层薄灰。</p>'}
      <div class="est-sub">已习技能</div>
      <p class="est-p">${skillNames.join('、') || '尚未习得'}</p>
      <div class="est-actions"><button class="btn ghost" data-act="close">离开库房</button></div>`);
  }

  /** 正堂：先看图（完成主线分点），之后是议事堂窗口 */
  enterCouncil() {
    if (hasQuest('main_errors') && !stepDone('main_errors', 'hall')) {
      this.menus.close();
      estTalk.show(hallScript({ say: (t) => this.say(t) }), () => this.openCouncil());
      return;
    }
    this.openCouncil();
  }

  /** 议事堂：河图 / 洛书 / 唤灵 */
  openCouncil() {
    const days = daysInfo();
    const luo = luoState();
    const ch1 = days.list[0];
    const chInfo = ch1?.counts?.total ? `第一章 ${ch1.counts.cleared}/${ch1.counts.total} 节` : '';
    this.panel('正堂 · 议事堂', `
      <div class="est-talk">
        <img class="est-talk-pic" src="assets/portraits/lm.png" alt="龙马">
        <div class="est-talk-txt">
          <p>「河图看路，洛书回头。要唤灵……那是以后的事。」</p>
        </div>
      </div>
      <div class="council-rows pair">
        <button class="council-row" data-act="hetu">
          <b>河图</b>
          <span>天数 ${days.pct}%${chInfo ? ` · ${chInfo}` : ''}${days.next ? ` · 下一节：${days.next.no} ${days.next.title}` : ' · 世界线已到尽头'}</span>
        </button>
        <button class="council-row" data-act="luoshu">
          <b>洛书</b>
          <span>${luo.unlocked ? `再战旧役 · 正气 ${zhengqi()}（${zhengqiLabel()}）` : '归神龟管 · 尚未开启'}</span>
        </button>
        <button class="council-row wide" data-act="huanling">
          <b>唤灵</b>
          <span>尚未实装</span>
        </button>
      </div>
      <div class="est-actions"><button class="btn ghost" data-act="close">离开正堂</button></div>`);
  }

  /** 河图：天数进度 + 第一章六节（进入下一节战役） */
  openHetu() {
    const days = daysInfo();
    const chapter = days.chapter;
    const ticks = days.list.map((ch) => `
      <div class="hetu-tick${ch.done ? ' on' : ''}">
        <i></i><span>${ch.name}</span><em>${ch.done ? '已过' : ch.counts.total ? `${ch.counts.cleared}/${ch.counts.total} 节` : ch.title}</em>
      </div>`).join('');
    let sectionHtml = '';
    if (chapter && chapter.sections.length) {
      const rows = chapter.sections.map((s) => {
        const st = secState(s.id);
        const open = isUnlocked(SECTIONS, s.id);
        const pace = CH1_PACE[s.id];
        const status = st.cleared ? '已过 · 可重打'
          : st.failed ? '未救下 · 可重打'
            : open ? '可进入' : '未解锁';
        const lvHint = pace ? ` · 建议 Lv${pace.expectLv}` : '';
        const cls = `council-row${st.cleared ? ' done' : ''}${open ? '' : ' locked'}`;
        const body = `<b>${s.no} ${s.title} · ${s.battle}</b><span>${s.year} · ${status}${lvHint}</span>`;
        return open
          ? `<button class="${cls}" data-act="sec:${s.id}">${body}</button>`
          : `<div class="${cls}">${body}</div>`;
      }).join('');
      sectionHtml = `
        <div class="est-sub">第一章 · 战国（${chapter.counts.cleared}/${chapter.counts.total} 节）</div>
        <div class="council-rows">${rows}</div>`;
    }
    this.panel('河图 · 天数', `
      <div class="hetu-bar"><i style="width:${days.pct}%"></i><b>${days.pct}%</b></div>
      <p class="est-p">${DAYS_NOTE}</p>
      <div class="hetu-ticks">${ticks}</div>
      ${sectionHtml}
      <div class="est-actions">
        <button class="btn" data-act="next"${days.next ? '' : ' disabled'}>${days.next ? `前往 ${days.next.no} ${days.next.title}` : '已无下一节'}</button>
        <button class="btn ghost" data-act="council">回议事堂</button>
      </div>`);
  }

  /** 河图的「下一节」：地图还没做就先说明状况 */
  enterNextSection() {
    const next = daysInfo().next;
    if (!next) { this.say('河图已经到头了。'); return; }
    this.startChapter(next.id);
  }

  /** 进某一节章节战役（真正的开战在 main.js） */
  startChapter(id) {
    this.closeModal();
    this.hide();
    document.getElementById('app').classList.remove('app-hidden');
    this.onChapter?.(id);
  }

  /** 洛书：神龟开过之后，重温打过的战役 + 正气值 */
  openLuoshu() {
    const luo = luoState();
    if (!luo.unlocked) {
      this.panel('洛书 · 未启', `
        <p class="est-p">洛书上蒙着一层水汽，手按上去，只有一个龟壳的印子。</p>
        <p class="est-p">龙马：「洛书归神龟管，我插不上手。要开它，去庭院南边求它。」</p>
        <div class="est-actions"><button class="btn ghost" data-act="council">回议事堂</button></div>`);
      return;
    }
    const zq = zhengqi();
    const sites = [['lingshan_peak', '灵山仙顶'], ['lingshan_foot', '灵山脚']]
      .filter(([k]) => siteState(k).cleared);
    const oldSections = SECTIONS.filter((s) => secState(s.id).cleared);
    this.panel('洛书 · 旧役', `
      <div class="zq-bar">
        <span>正气值 ${zq}（${zhengqiLabel(zq)}）</span>
        <div><i style="width:${zqPercent(zq)}%"></i></div>
      </div>
      <p class="est-p">打过的仗都记在洛书上，想再打一遍就点它——练级、补收漏掉的东西都行。</p>
      <div class="council-rows">
        ${sites.length
          ? sites.map(([k, n]) => `<button class="council-row" data-act="go:${k}"><b>${n}</b><span>再战一场</span></button>`).join('')
          : ''}
        ${oldSections.map((s) => `<button class="council-row" data-act="sec:${s.id}"><b>${s.no} ${s.title}</b><span>${s.battle} · 再战一场</span></button>`).join('')}
        ${!sites.length && !oldSections.length ? '<p class="est-empty">还没有打完的战役。</p>' : ''}
      </div>
      <div class="est-actions"><button class="btn ghost" data-act="council">回议事堂</button></div>`);
  }

  openHuanling() {
    this.panel('唤灵 · 未实装', `
      <p class="est-p">堂角有一座空着的灵位，牌面朝下扣着。</p>
      <p class="est-p">龙马：「唤灵还没通。等它亮了，你自然知道怎么用。」</p>
      <div class="est-actions"><button class="btn ghost" data-act="council">回议事堂</button></div>`);
  }

  /** 大门：灵山仙顶随时能去；去过的灵山脚可以直接前往 */
  askBattle() {
    const peak = siteState('lingshan_peak');
    const foot = siteState('lingshan_foot');
    const rows = [
      `<button class="council-row" data-act="go:lingshan_peak">
        <b>灵山仙顶</b><span>妖兽随队伍变强 · 数量为出战人数 2 倍${peak.cleared ? ' · 已清' : ''}</span>
      </button>`,
    ];
    if (foot.seen) {
      rows.push(`<button class="council-row" data-act="go:lingshan_foot">
        <b>灵山脚</b><span>离仙顶远、正气淡 · 妖兽 3 倍且更凶${foot.cleared ? ' · 已清' : ''}</span>
      </button>`);
    }
    this.panel('大门 · 灵山', `
      <p class="est-p">门环一响，山风灌进来。云海底下有兽声。</p>
      <div class="council-rows">${rows.join('')}</div>
      <div class="est-actions"><button class="btn ghost" data-act="close">退回庭院</button></div>`);
  }

  // ---------- 灵山战场 ----------
  startBattle(key = 'lingshan_peak') {
    this.closeModal();
    this.hide();
    document.getElementById('app').classList.remove('app-hidden');
    this.onBattle?.(key);
  }
}
