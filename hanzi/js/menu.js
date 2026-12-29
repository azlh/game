/* =========================================================================
   仓颉 · CANGJIE —— 游戏内菜单（Tab / · 唤出）
   背包 36 格（前 10 格＝快捷栏） / 字典 128 字 / 收集 / 设置 / 存档
   ========================================================================= */

(function () {
  'use strict';

  const S = window.CangjieStory;
  if (!S || !S.game) return;
  const G = S.game;

  const rootEl = document.getElementById('gmenu');
  const titleEl = document.getElementById('gmenuTitle');
  const tabsEl = document.getElementById('gmenuTabs');
  const bodyEl = document.getElementById('gmenuBody');
  const openBtn = document.getElementById('storyMenuBtn');
  if (!rootEl || !bodyEl) return;

  const TABS = [
    { key: 'bag', icon: '🎒', name: '背包' },
    { key: 'dict', icon: '📝', name: '字典' },
    { key: 'col', icon: '📖', name: '收集' },
    { key: 'set', icon: '⚙', name: '设置' },
    { key: 'save', icon: '📌', name: '存档' },
  ];

  /* 字典：125 个基础部件，分 12 区（来自共用数据 data/hanzi-data.js） */
  const DICT = (window.HANZI ? window.HANZI.regions : []).map((r) => ({
    name: r.name,
    chars: r.codes.map((code) => window.HanziCore.part(code).char),
  }));

  const COLLECTIONS = [
    { key: 'shenzhu', icon: '👤', name: '神主' },
    { key: 'qishou', icon: '🐉', name: '奇兽' },
    { key: 'jieri', icon: '🎆', name: '节日' },
    { key: 'jingshen', icon: '☯', name: '精神' },
    { key: 'miaohui', icon: '⭐️', name: '庙会' },
    { key: 'shenqi', icon: '🪓', name: '神器' },
  ];
  const CARDS_PER = 36;

  /* 已实装的收藏卡内容 */
  const CARD_DATA = {
    'shenzhu:0': {
      name: '盘古',
      glyph: '·',
      desc: '奇点中醒来的能量体。是古、是斧还是虎，随你怎么称呼他。',
    },
  };

  /* 收藏数据给主菜单的「收藏」弹层共用 */
  window.CangjieData = { COLLECTIONS, CARDS_PER, CARD_DATA };

  let current = 'bag';
  let colKey = 'shenzhu';

  /* ---------------------------- 工具 ---------------------------- */
  function el(tag, cls, text) {
    const d = document.createElement(tag);
    if (cls) d.className = cls;
    if (text != null) d.textContent = text;
    return d;
  }

  function stamp(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '时间未知';
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function cellEl(i, extraCls) {
    const c = el('div', 'gcell' + (extraCls ? ' ' + extraCls : ''));
    c.dataset.cell = String(i);
    c.dataset.drop = 'cell:' + i;
    const it = G.bag()[i];
    if (it && it.kind !== 'reserved') {
      c.appendChild(G.itemEl(it));
      if (it.kind === 'abil') c.classList.add('is-locked');
    }
    return c;
  }

  /* ---------------------------- 背包 ---------------------------- */
  function renderBag() {
    const wrap = el('div', 'gpane gpane-bag');

    wrap.appendChild(el('p', 'gpane-hint', '快捷栏 · 前 10 格（拖拽可调换汉字方块的位置；功能方块固定在最前，不可移动）'));
    const bar = el('div', 'gbar');
    for (let i = 0; i < G.HOTBAR_SIZE; i += 1) bar.appendChild(cellEl(i));
    wrap.appendChild(bar);

    wrap.appendChild(el('p', 'gpane-hint', '背包 · 其余 26 格'));
    const grid = el('div', 'ggrid');
    for (let i = G.HOTBAR_SIZE; i < G.BAG_SIZE; i += 1) grid.appendChild(cellEl(i));
    wrap.appendChild(grid);

    const used = G.bag().filter((e) => e && e.kind !== 'reserved').length;
    wrap.appendChild(el('p', 'gpane-note', `已用 ${used} / ${G.BAG_SIZE} 格 · 同类方块叠加，单格上限 ${G.STACK_MAX}`));
    return wrap;
  }

  /* ---------------------------- 字典 ---------------------------- */
  function renderDict() {
    const wrap = el('div', 'gpane gpane-dict');

    const nav = el('div', 'dnav');
    DICT.forEach((sec, idx) => {
      const b = el('button', 'dnav-btn');
      b.type = 'button';
      b.dataset.sec = String(idx);
      b.innerHTML = `<b>${sec.name}</b><span>${sec.chars.length}</span>`;
      b.addEventListener('click', () => {
        const target = wrap.querySelector(`[data-sec-block="${idx}"]`);
        if (target) target.scrollIntoView({ block: 'start', behavior: 'smooth' });
      });
      nav.appendChild(b);
    });
    wrap.appendChild(nav);

    const scroll = el('div', 'dscroll');
    DICT.forEach((sec, idx) => {
      const block = el('section', 'dict-sec');
      block.dataset.secBlock = String(idx);

      const head = el('h3', 'dict-sec-head');
      head.appendChild(el('b', null, sec.name));
      const got = sec.chars.filter((c) => G.dict().has(c)).length;
      head.appendChild(el('span', null, `${got} / ${sec.chars.length}`));
      block.appendChild(head);

      const grid = el('div', 'dgrid');
      sec.chars.forEach((chr) => {
        const has = G.dict().has(chr);
        const c = el('div', 'dcell' + (has ? ' is-on' : ''), chr);
        if (has) {
          c.title = '点击取出一块';
          c.addEventListener('click', () => { G.storeChar(chr, 1); });
        }
        grid.appendChild(c);
      });
      block.appendChild(grid);
      scroll.appendChild(block);
    });
    wrap.appendChild(scroll);
    return wrap;
  }

  /* ---------------------------- 收集 ---------------------------- */
  function renderCol() {
    const wrap = el('div', 'gpane gpane-col');

    const nav = el('div', 'cnav');
    COLLECTIONS.forEach((cat) => {
      const b = el('button', 'cnav-btn' + (cat.key === colKey ? ' is-on' : ''));
      b.type = 'button';
      b.innerHTML = `<i>${cat.icon}</i><b>${cat.name}</b>`;
      b.addEventListener('click', () => { colKey = cat.key; render(); });
      nav.appendChild(b);
    });
    wrap.appendChild(nav);

    /* 每个类型 36 张，目前只实装第一张（神主 · 盘古） */
    const main = el('div', 'gcol-main');
    const scroll = el('div', 'col-scroll');
    let seen = 0;
    const grid = el('div', 'col-grid');
    for (let i = 0; i < CARDS_PER; i += 1) {
      const id = `${colKey}:${i}`;
      const data = CARD_DATA[id];
      const has = G.cards().has(id) && data;
      if (has) seen += 1;
      const card = el('div', 'ccard' + (has ? ' is-on' : ''));

      if (has) {
        const face = el('div', 'ccard-face');
        face.textContent = data.glyph || '·';
        card.appendChild(face);
        card.appendChild(el('p', 'ccard-name', data.name));
        card.appendChild(el('p', 'ccard-desc', data.desc));
      } else {
        card.appendChild(el('div', 'ccard-face is-unknown', '？'));
        card.appendChild(el('p', 'ccard-name', '？？？'));
      }
      grid.appendChild(card);
    }
    scroll.appendChild(grid);
    main.appendChild(scroll);
    main.appendChild(el('p', 'gpane-note', `${COLLECTIONS.find((c) => c.key === colKey).name} · 已收集 ${seen} / ${CARDS_PER}`));
    wrap.appendChild(main);
    return wrap;
  }

  /* ---------------------------- 设置 ---------------------------- */
  function renderSet() {
    const wrap = el('div', 'gpane gpane-set');
    const list = el('ul', 'gset-list');
    ['形象', '语言', '画面', '音量', '控制'].forEach((name) => {
      const li = el('li', 'gset-row');
      li.appendChild(el('span', 'gset-name', name));
      li.appendChild(el('span', 'gset-status', '未实装'));
      list.appendChild(li);
    });
    wrap.appendChild(list);
    wrap.appendChild(el('p', 'gpane-note', '与主菜单「设置」中的选项一致，内容尚待实装。'));
    return wrap;
  }

  /* ---------------------------- 存档 ---------------------------- */
  function renderSave() {
    const wrap = el('div', 'gpane gpane-save');
    const meta = [
      { n: 0, name: '自动存档', note: '每次推进剧情自动写入' },
      { n: 1, name: '存档位 1', note: '手动保存' },
      { n: 2, name: '存档位 2', note: '手动保存' },
      { n: 3, name: '存档位 3', note: '手动保存' },
    ];

    meta.forEach((m) => {
      const info = G.readSlot(m.n);
      const box = el('div', 'save-slot' + (m.n === 0 ? ' is-auto' : ''));

      const head = el('div', 'save-slot-head');
      head.appendChild(el('b', null, m.name));
      head.appendChild(el('span', 'save-slot-time', info ? stamp(info.at) : '空'));
      box.appendChild(head);

      box.appendChild(el('p', 'save-slot-note', info
        ? `停在第「${nodeName(info.snap.node)}」句 · 方块 ${info.snap.bag.filter((e) => e && e.kind !== 'reserved').length} 格`
        : m.note));
      const acts = el('div', 'save-slot-acts');
      if (m.n > 0) {
        const bSave = el('button', 'save-btn', '保存');
        bSave.type = 'button';
        bSave.addEventListener('click', () => { G.saveToSlot(m.n); render(); });
        acts.appendChild(bSave);
      }
      const bLoad = el('button', 'save-btn is-ghost', m.n === 0 ? '继续' : '读取');
      bLoad.type = 'button';
      bLoad.disabled = !info;
      bLoad.addEventListener('click', () => {
        if (!G.loadSlot(m.n)) return;
        close();
      });
      acts.appendChild(bLoad);
      box.appendChild(acts);
      wrap.appendChild(box);
    });

    wrap.appendChild(el('p', 'gpane-note', '存档保存在本机浏览器；自动存档每句台词更新一次。'));
    return wrap;
  }

  function nodeName(id) {
    const map = {
      intro: '……', dark: '黑暗', wuji: '始为无极', bu: '获得否定', qi: '奇点',
      gu1: '咕…', gu2: '古！', fu: '我的斧呢', cheng: '随你怎么称呼',
      find: '请帮我找到我的斧', chuangshi: '创世之力', tong2: '获得同义', narration: '尾声',
    };
    return map[id] || id || '起点';
  }

  /* ---------------------------- 渲染调度 ---------------------------- */
  function render() {
    const tab = TABS.find((t) => t.key === current) || TABS[0];
    titleEl.textContent = tab.name;
    [...tabsEl.children].forEach((b) => {
      b.classList.toggle('is-on', b.dataset.tab === current);
    });

    bodyEl.innerHTML = '';
    if (current === 'bag') bodyEl.appendChild(renderBag());
    else if (current === 'dict') bodyEl.appendChild(renderDict());
    else if (current === 'col') bodyEl.appendChild(renderCol());
    else if (current === 'set') bodyEl.appendChild(renderSet());
    else bodyEl.appendChild(renderSave());
  }

  /* ---------------------------- 开关 ---------------------------- */
  let isOpen = false;

  function open(tab) {
    if (!S.isActive()) return;
    current = tab || 'bag';
    isOpen = true;
    rootEl.hidden = false;
    document.body.classList.add('gmenu-open');
    render();
    void rootEl.offsetWidth;
    rootEl.classList.add('on');
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    rootEl.classList.remove('on');
    document.body.classList.remove('gmenu-open');
    setTimeout(() => { if (!isOpen) rootEl.hidden = true; }, 200);
  }

  function toggle(tab) {
    if (isOpen && !rootEl.hidden) { close(); return; }
    open(tab);
  }

  tabsEl.addEventListener('click', (e) => {
    const b = e.target.closest('.gtab');
    if (!b) return;
    current = b.dataset.tab;
    render();
  });

  openBtn.addEventListener('click', () => toggle('bag'));

  const closeBtn = document.getElementById('gmenuClose');
  if (closeBtn) closeBtn.addEventListener('click', close);

  /* 点到容器外面也关掉 */
  window.addEventListener('pointerdown', (e) => {
    if (!isOpen) return;
    if (e.target.closest('#gmenu') || e.target.closest('#storyMenuBtn')) return;
    close();
  }, true);

  window.addEventListener('keydown', (e) => {
    if (!S.isActive()) return;
    const isTab = e.key === 'Tab';
    const isDot = e.key === '`' || e.key === '~' || e.key === '·';
    if (!isTab && !isDot) {
      if (isOpen && e.key === 'Escape') { e.preventDefault(); close(); }
      return;
    }
    e.preventDefault();
    if (isOpen) { close(); return; }
    open(isDot ? 'save' : 'bag');
  });

  /* 背包数据变了：面板开着就重绘 */
  G.onBagChange(() => { if (isOpen) render(); });
})();
