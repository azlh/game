// 小世界 · 灵山四合院：17 个区块的宅院大厅
// 男主以武将形态在 7×6 的格子上走动，方向键/WASD 或点击前往，空格进入所在房间
import { COLS, ROWS, ROOMS, roomAt } from '../data/estate.js?v=35';
import { avatarSrc, readAvatar } from '../data/portraits.js?v=35';
import { readPlayerName } from '../engine/save.js?v=35';
import { ACHIEVEMENTS, unlocked } from '../data/achievements.js?v=35';
import { SKILLS } from '../data/skills.js?v=35';
import { openSlots } from './slotPicker.js?v=35';
import { play } from '../engine/audio.js?v=35';
import { keymap } from './keymap.js?v=35';
import { Modal } from './ui.js?v=35';
import { EstateMenus } from './estateMenus.js?v=35';

const ACT_NAME = { save: '存档', progress: '进度', store: '仓库', council: '议事', battle: '灵山' };

export class Estate {
  constructor(opts) {
    this.opts = opts;
    this.game = opts.game;
    this.hud = opts.hud;
    this.renderer = opts.renderer;
    this.onBattle = opts.onBattle;
    this.onExit = opts.onExit;       // 回首页
    this.open = false;
    this.cx = 4;                      // 当前格
    this.cy = 4;
    this.walking = false;
    this.cleared = false;             // 灵山是否已清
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
      '<div class="est-head">' +
      '  <div class="est-title">小世界</div>' +
      '</div>' +
      '<div class="est-wrap">' +
      '  <img class="est-bg" src="assets/scenes/estate.png" alt="">' +
      '  <div class="est-veil"></div>' +
      '  <div class="est-grid" id="estGrid"></div>' +
      '</div>' +
      '<div class="est-tip" id="estTip"></div>';
    document.body.appendChild(root);

    const grid = root.querySelector('#estGrid');
    for (const m of ROOMS) {
      const d = document.createElement('div');
      d.className = 'est-room' + (m.locked ? ' locked' : '') + (m.act ? ' act' : '');
      d.dataset.id = m.id;
      d.style.gridColumn = `${m.c} / span ${m.cw || 1}`;
      d.style.gridRow = `${m.r} / span ${m.rh || 1}`;
      d.innerHTML = `<span class="est-room-name">${m.name}</span>` +
        (m.locked ? '<span class="est-lock">未解锁</span>' : '');
      d.addEventListener('click', () => this.goTo(m));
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
      // 菜单或房间面板开着时，交给它们自己处理
      if (this.menus.open || this.modalW.open) return false;
      if (a === 'up') { this.step(0, -1); return true; }
      if (a === 'down') { this.step(0, 1); return true; }
      if (a === 'left') { this.step(-1, 0); return true; }
      if (a === 'right') { this.step(1, 0); return true; }
      if (a === 'confirm') { this.enterRoom(roomAt(this.cx, this.cy), true); return true; }
      if (a === 'menu') { this.menus.show(); return true; }
      if (a === 'view') { this.menus.show(); return true; }
      return false;
    });
  }

  // ---------- 显示 ----------
  show(reason) {
    this.open = true;
    this.el.classList.remove('hidden');
    document.getElementById('app').classList.add('app-hidden');
    document.body.classList.add('estate-on');
    this.syncHero();
    this.place();
    this.say(reason || `${roomAt(this.cx, this.cy).name}`);
  }

  hide() {
    this.menus.close();
    this.open = false;
    this.el.classList.add('hidden');
    this.closeModal();
    document.body.classList.remove('estate-on');
  }

  syncHero() {
    const img = this.heroEl.querySelector('img');
    const av = avatarSrc(readAvatar());
    if (img.getAttribute('src') !== av) img.src = av;
    const name = readPlayerName() || '主公';
    this.heroEl.querySelector('.est-hero-name').textContent = name;
  }

  place() {
    this.heroEl.style.left = `${((this.cx - 0.5) / COLS) * 100}%`;
    this.heroEl.style.top = `${((this.cy - 0.5) / ROWS) * 100}%`;
    for (const d of this.gridEl.querySelectorAll('.est-room')) {
      const m = ROOMS.find((r) => r.id === d.dataset.id);
      const inside = this.cx >= m.c && this.cx < m.c + (m.cw || 1)
        && this.cy >= m.r && this.cy < m.r + (m.rh || 1);
      d.classList.toggle('here', inside);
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
    const m = roomAt(nx, ny);
    this.say(m.locked ? `${m.name}（未解锁）` : `${m.name}${m.hint ? ' · ' + m.hint : ''}`);
  }

  /** 点房间：BFS 找路，逐格走过去，到了就进 */
  goTo(room) {
    if (this.walking) return;
    const target = this.centerOf(room);
    const path = this.pathTo(target.x, target.y);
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
        setTimeout(tick, 130);
      } else {
        this.walking = false;
        this.enterRoom(roomAt(this.cx, this.cy), true);
      }
    };
    setTimeout(tick, 60);
  }

  centerOf(room) {
    const cw = room.cw || 1;
    const rh = room.rh || 1;
    return { x: Math.round(room.c + (cw - 1) / 2), y: Math.round(room.r + (rh - 1) / 2) };
  }

  pathTo(tx, ty) {
    const key = (x, y) => `${x},${y}`;
    const start = key(this.cx, this.cy);
    const prev = new Map([[start, null]]);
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

  // ---------- 进房间 ----------
  enterRoom(room, byPlayer) {
    if (!room) return;
    if (room.locked) {
      this.say(`「${room.name}」尚未解锁 —— 修好这一段时间的裂口，它大概就会开了。`);
      return;
    }
    if (!room.act) {
      if (byPlayer) this.say(`${room.name}：风从灵山掠过，松针落在青石板上。`);
      return;
    }
    play?.('open');
    if (room.act === 'save') return this.menus.openSystem('save');
    if (room.act === 'progress') return this.menus.openTask();
    if (room.act === 'store') return this.menus.openBag();
    if (room.act === 'council') this.openCouncil();
    if (room.act === 'battle') this.askBattle();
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
    if (act === 'battle') this.startBattle();
    if (act === 'exit') { this.hide(); this.onExit?.(); }
    if (act === 'close') this.closeModal();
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
        <div><b>当前位置</b><span>灵山四合院（小世界）</span></div>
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

  openCouncil() {
    this.panel('正堂 · 议事', `
      <div class="est-talk">
        <img class="est-talk-pic" src="assets/portraits/longma.png" alt="龙马">
        <div class="est-talk-txt">
          <p>「灵山外面那四只畜生，是有人放出来的。它们守着山门，也守着这一段时间的裂缝。」</p>
          <p>「你从山门打出去，把裂缝补上，这段小世界才算站稳。至于回你那个世界——一步一步来。」</p>
        </div>
      </div>
      <div class="est-sub">当前目标</div>
      <p class="est-p">出大门，击破灵山的四只灵兽（哨兵）。</p>
      <div class="est-actions">
        <button class="btn" data-act="battle">出发 · 灵山</button>
        <button class="btn ghost" data-act="close">再想想</button>
      </div>`);
  }

  askBattle() {
    this.panel('大门 · 灵山', `
      <p class="est-p">门环一响，山风灌进来。云海底下有兽声。</p>
      <p class="est-p">四只灵兽守在山门，都是哨兵的路数。</p>
      <div class="est-actions">
        <button class="btn" data-act="battle">出门迎战</button>
        <button class="btn ghost" data-act="close">退回庭院</button>
      </div>`);
  }

  // ---------- 灵山战场 ----------
  startBattle() {
    this.closeModal();
    this.hide();
    document.getElementById('app').classList.remove('app-hidden');
    this.onBattle?.();
  }
}









