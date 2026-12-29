/* =========================================================================
   仓颉 · CANGJIE —— 故事模式引擎
   全黑演出 + 底部对话框 + 10 格能力快捷栏（可拖拽使用）
   ========================================================================= */

(function () {
  'use strict';

  /* ---------------------------- 角色 ---------------------------- */
  const PORTRAIT_CANGJIE = `
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="100" height="100" fill="#121212"/>
      <g fill="none" stroke="#ded7c8" stroke-width="2.1" stroke-linecap="round">
        <path d="M34 26c0-9 7-14 16-14s16 5 16 14"/>
        <path d="M31 27h38"/>
        <path d="M50 22c14 0 22 11 22 26 0 18-10 32-22 32S28 66 28 48c0-15 8-26 22-26z"/>
        <path d="M36 44c2-2 6-2 8 0"/><path d="M56 44c2-2 6-2 8 0"/>
        <path d="M40 54c2-2 6-2 8 0"/><path d="M53 54c2-2 6-2 8 0"/>
        <path d="M50 49v10"/>
        <path d="M50 60c-2 4-6 6-9 6"/><path d="M50 60c2 4 6 6 9 6"/>
        <path d="M50 66v12"/>
        <path d="M32 36c3-2 8-2 11 0"/><path d="M57 36c3-2 8-2 11 0"/>
      </g>
      <g fill="#ded7c8">
        <circle cx="40" cy="45" r="2.1"/><circle cx="60" cy="45" r="2.1"/>
        <circle cx="44" cy="55" r="1.8"/><circle cx="57" cy="55" r="1.8"/>
      </g>
    </svg>`;

  const SPEAKERS = {
    cangjie: { name: '仓颉', portrait: PORTRAIT_CANGJIE },
    dot: { name: '？', dotPortrait: true },
    pan: { name: '盘', dotPortrait: true },
    pangu: { name: '盘古', dotPortrait: true },
  };

  /* ---------------------------- 能力方块 ---------------------------- */
  const ABIL = {
    neg: { char: '不', cls: 'a-neg', name: '否定' },
    same: { char: '同', cls: 'a-same', name: '同义' },
    split: { char: '斤', cls: 'a-split', name: '拆分' },
  };

  /* ---------------------------- DOM ---------------------------- */
  const root = document.getElementById('story');
  const stageEl = document.getElementById('storyStage');
  const dialogueEl = document.getElementById('dialogue');
  const speakerEl = document.getElementById('speaker');
  const portraitEl = document.getElementById('portrait');
  const speakerNameEl = document.getElementById('speakerName');
  const sayTextEl = document.getElementById('sayText');
  const choicesEl = document.getElementById('choices');
  const sayHintEl = document.getElementById('sayHint');
  const closeBtn = document.getElementById('storyClose');
  const hotbarEl = document.getElementById('hotbar');

  const SAVE_KEY = 'cangjie.save.v1';
  const TYPE_SPEED = 26;

  let node = null;
  let typingTimer = 0;
  let isTyping = false;
  let fullText = '';
  let onExit = null;

  /* 背包：36 格，前 10 格就是屏幕上的快捷栏 */
  const BAG_SIZE = 36;
  const HOTBAR_SIZE = 10;
  const STACK_MAX = 99;
  const SLOT_COUNT = HOTBAR_SIZE;

  const bag = new Array(BAG_SIZE).fill(null);   // {kind:'abil',key} | {kind:'char',char,count} | {kind:'reserved'}
  const dictSet = new Set();                    // 曾经获得过的汉字（点亮字典）
  const cards = new Set();                      // 已解锁的收藏卡 id
  const bagListeners = [];

  const slotEls = [];
  for (let i = 0; i < HOTBAR_SIZE; i += 1) {
    const d = document.createElement('div');
    d.className = 'slot';
    d.dataset.slot = String(i);
    d.dataset.cell = String(i);
    hotbarEl.appendChild(d);
    slotEls.push(d);
  }

  const state = {
    splitDone: false,
    dotSquashed: false,
  };

  /* ---------------------------- 存档 ---------------------------- */
  function readSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (!obj || obj.game !== 'cangjie') return null;
      return obj;
    } catch (e) { return null; }
  }

  function writeStoryProgress(nodeId) {
    const save = readSave() || {
      game: 'cangjie', version: 1, savedAt: new Date().toISOString(),
      data: { collection: [], progress: {} },
    };
    save.savedAt = new Date().toISOString();
    save.data = save.data || {};
    save.data.progress = save.data.progress || {};
    save.data.progress.story = { node: nodeId, at: save.savedAt };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
  }

  function clearStoryProgress() {
    const save = readSave();
    if (!save || !save.data || !save.data.progress) return;
    delete save.data.progress.story;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
  }

  /* ---------------------------- 快照 / 存档位 ---------------------------- */
  const AUTO_KEY = 'cangjie.auto.v1';
  const SLOT_KEY = 'cangjie.slot.';

  function snapshot() {
    return {
      node: node ? node._id : 'intro',
      bag: bag.map((e) => (e ? Object.assign({}, e) : null)),
      dict: [...dictSet],
      cards: [...cards],
      state: { splitDone: state.splitDone, dotSquashed: state.dotSquashed },
      at: new Date().toISOString(),
    };
  }

  function persistBag() {
    const save = readSave() || {
      game: 'cangjie', version: 1, savedAt: new Date().toISOString(),
      data: { collection: [], progress: {} },
    };
    save.data = save.data || {};
    save.data.bag = bag.map((e) => (e && e.kind !== 'reserved' ? Object.assign({}, e) : null));
    save.data.dict = [...dictSet];
    save.data.cards = [...cards];
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
  }

  function autoSave() {
    try {
      localStorage.setItem(AUTO_KEY, JSON.stringify({
        game: 'cangjie', kind: 'auto', at: new Date().toISOString(), snap: snapshot(),
      }));
    } catch (e) {}
  }

  function saveToSlot(n) {
    const snap = snapshot();
    try {
      localStorage.setItem(SLOT_KEY + n, JSON.stringify({
        game: 'cangjie', kind: 'slot', n, at: snap.at, snap,
      }));
    } catch (e) {}
    return snap;
  }

  function readSlot(n) {
    try {
      const raw = localStorage.getItem(n === 0 ? AUTO_KEY : SLOT_KEY + n);
      if (!raw) return null;
      const o = JSON.parse(raw);
      if (!o || o.game !== 'cangjie' || !o.snap) return null;
      return o;
    } catch (e) { return null; }
  }

  function restore(snap) {
    if (!snap) return false;
    for (let i = 0; i < BAG_SIZE; i += 1) bag[i] = snap.bag && snap.bag[i] ? Object.assign({}, snap.bag[i]) : null;
    dictSet.clear();
    (snap.dict || []).forEach((c) => dictSet.add(c));
    cards.clear();
    (snap.cards || []).forEach((c) => cards.add(c));
    state.splitDone = !!(snap.state && snap.state.splitDone);
    state.dotSquashed = !!(snap.state && snap.state.dotSquashed);
    emitBag();
    clearStage();
    goto(snap.node || 'intro');
    return true;
  }

  function loadSlot(n) {
    const s = readSlot(n);
    if (!s) return false;
    if (root.hidden) startAt(s.snap.node || 'intro', {});
    return restore(s.snap);
  }

  function unlockCard(id) {
    if (cards.has(id)) return false;
    cards.add(id);
    emitBag();
    return true;
  }

  /* ---------------------------- 背包基础 ---------------------------- */
  function onBagChange(fn) { if (typeof fn === 'function') bagListeners.push(fn); }

  function emitBag() {
    renderHotbar();
    bagListeners.forEach((fn) => { try { fn(); } catch (e) {} });
    persistBag();
  }

  /* 功能方块固定在最前面 */
  function abilSpan() {
    let n = 0;
    while (n < BAG_SIZE && bag[n] && bag[n].kind === 'abil') n += 1;
    return n;
  }

  function isLockedCell(i) {
    const e = bag[i];
    return !!(e && (e.kind === 'abil' || e.kind === 'reserved'));
  }

  function countOf(char) {
    let s = 0;
    bag.forEach((e) => { if (e && e.kind === 'char' && e.char === char) s += e.count; });
    return s;
  }

  function stackIndex(char) {
    for (let i = 0; i < BAG_SIZE; i += 1) {
      const e = bag[i];
      if (e && e.kind === 'char' && e.char === char && e.count < STACK_MAX) return i;
    }
    return -1;
  }

  function freeIndex() {
    for (let i = 0; i < BAG_SIZE; i += 1) if (!bag[i]) return i;
    return -1;
  }

  /* 收进背包：同字叠加，满 99 再开新格 */
  function storeChar(char, n) {
    let left = n || 1;
    let last = -1;
    while (left > 0) {
      let i = stackIndex(char);
      if (i >= 0) {
        const e = bag[i];
        const add = Math.min(STACK_MAX - e.count, left);
        e.count += add;
        left -= add;
        last = i;
        continue;
      }
      i = freeIndex();
      if (i < 0) break;
      const add = Math.min(STACK_MAX, left);
      bag[i] = { kind: 'char', char, count: add };
      left -= add;
      last = i;
    }
    if (last >= 0) dictSet.add(char);
    emitBag();
    return last;
  }

  /* 获得功能方块：插到功能方块区末尾，其他方块整体后移 */
  function addAbility(key) {
    if (bag.some((e) => e && e.kind === 'abil' && e.key === key)) return -1;
    const free = freeIndex();
    if (free < 0) return -1;
    const at = Math.min(abilSpan(), free);
    for (let k = free; k > at; k -= 1) bag[k] = bag[k - 1];
    bag[at] = { kind: 'abil', key };
    dictSet.add(ABIL[key].char);            // 能力方块的字也点亮字典
    emitBag();
    flashCell(at);
    return at;
  }

  function keepAbility(key) { return addAbility(key); }

  /* 交换两个格子（功能方块、在途方块不可动） */
  function swapCells(a, b) {
    if (a === b || a < 0 || b < 0) return false;
    if (isLockedCell(a) || isLockedCell(b)) return false;
    const ea = bag[a];
    const eb = bag[b];
    if (!ea) return false;
    if (eb && (ea.kind !== 'char' || eb.kind !== 'char')) return false;
    bag[a] = eb;
    bag[b] = ea;
    emitBag();
    return true;
  }

  /* ---------------------------- 快捷栏 / 背包渲染 ---------------------------- */
  function itemEl(item) {
    const d = document.createElement('div');
    d.className = 'blk';
    if (item.kind === 'abil') {
      const a = ABIL[item.key];
      d.classList.add('blk-abil', a.cls);
      d.textContent = a.char;
      d.dataset.abil = item.key;
    } else {
      d.classList.add('blk-char');
      d.textContent = item.char;
      if (item.count > 1) {
        const c = document.createElement('span');
        c.className = 'blk-count';
        c.textContent = item.count;
        d.appendChild(c);
      }
    }
    return d;
  }

  function renderSlot(i) {
    const slot = slotEls[i];
    if (!slot) return;
    slot.innerHTML = '';
    const it = bag[i];
    if (!it || it.kind === 'reserved') {
      delete slot.dataset.drop;
      return;
    }
    slot.dataset.drop = 'item:' + i;
    slot.appendChild(itemEl(it));
  }

  function renderHotbar() {
    for (let i = 0; i < HOTBAR_SIZE; i += 1) renderSlot(i);
  }

  function flashCell(i) {
    const el = slotEls[i] ? slotEls[i].firstChild : null;
    if (!el) return;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  function slotRect(i) {
    const panelCell = document.querySelector('.gcell[data-cell="' + i + '"]');
    if (panelCell) return panelCell.getBoundingClientRect();
    if (slotEls[i]) return slotEls[i].getBoundingClientRect();
    return hotbarEl.getBoundingClientRect();
  }

  /* 在某个汉字处生成方块，停留半秒，再飞进快捷栏；快捷栏满了就飞向右上角的背包 */
  function flyBlockToSlot(char, fromRect, cb, opts) {
    const o = opts || {};
    const hold = o.hold == null ? 500 : o.hold;
    const stacked = stackIndex(char);

    let targetIdx = stacked;
    let toBackpack = false;
    if (targetIdx < 0) {
      for (let i = 0; i < HOTBAR_SIZE; i += 1) if (!bag[i]) { targetIdx = i; break; }
      if (targetIdx < 0) {
        targetIdx = freeIndex();
        toBackpack = targetIdx >= 0;          // 快捷栏满了，收进背包
      }
    }

    const el = document.createElement('div');
    el.className = 'blk blk-fly blk-char blk-spawn';
    el.textContent = char;
    el.style.left = fromRect.left + fromRect.width / 2 + 'px';
    el.style.top = fromRect.top + fromRect.height / 2 + 'px';
    document.body.appendChild(el);
    void el.offsetWidth;
    el.classList.add('pop');

    if (targetIdx < 0) {                       // 背包也满了，原处淡出
      setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translate(-50%,-50%) scale(.6)'; }, hold + 120);
      setTimeout(() => el.remove(), hold + 760);
      return -1;
    }

    if (stacked < 0) {
      bag[targetIdx] = { kind: 'reserved' };
      renderHotbar();
      setTimeout(() => {                        // 兜底：飞行若被打断，别留下空占位
        if (bag[targetIdx] && bag[targetIdx].kind === 'reserved') { bag[targetIdx] = null; emitBag(); }
      }, 4000);
    }

    let target;
    if (toBackpack) {
      const btn = document.getElementById('storyMenuBtn');
      target = btn ? btn.getBoundingClientRect()
        : { left: window.innerWidth - 60, top: 60, width: 30, height: 30 };
    } else {
      target = slotRect(targetIdx);
    }
    const dx = target.left + target.width / 2 - (fromRect.left + fromRect.width / 2);
    const dy = target.top + target.height / 2 - (fromRect.top + fromRect.height / 2);

    setTimeout(() => {
      el.style.transform = `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(.86)`;
    }, hold);

    setTimeout(() => {
      el.remove();
      const cur = bag[targetIdx];
      if (cur && cur.kind === 'char' && cur.char === char) cur.count = Math.min(STACK_MAX, cur.count + 1);
      else bag[targetIdx] = { kind: 'char', char, count: 1 };
      dictSet.add(char);
      emitBag();
      flashCell(targetIdx);
      if (toBackpack) flashBagBtn();
      if (cb) cb(targetIdx);
    }, hold + 700);
    return targetIdx;
  }

  function flashBagBtn() {
    const btn = document.getElementById('storyMenuBtn');
    if (!btn) return;
    btn.classList.remove('receiving');
    void btn.offsetWidth;
    btn.classList.add('receiving');
    setTimeout(() => btn.classList.remove('receiving'), 640);
  }

  /* ---------------------------- 打字机 ---------------------------- */
  function stopTyping() {
    clearInterval(typingTimer);
    typingTimer = 0;
    isTyping = false;
  }

  function typeText(text) {
    stopTyping();
    fullText = text;
    sayTextEl.textContent = '';
    sayTextEl.classList.add('is-typing');
    if (!text) { finishTyping(); return; }
    let i = 0;
    isTyping = true;
    typingTimer = setInterval(() => {
      i += 1;
      sayTextEl.textContent = text.slice(0, i);
      if (i >= text.length) finishTyping();
    }, TYPE_SPEED);
  }

  function finishTyping() {
    stopTyping();
    sayTextEl.textContent = fullText;
    sayTextEl.classList.remove('is-typing');
    renderChoices();
    updateHint();
    if (node && typeof node.onTyped === 'function') node.onTyped();
  }

  /* ---------------------------- 对话框渲染 ---------------------------- */
  function renderSpeaker(who) {
    const ch = who && SPEAKERS[who];
    if (!ch) {
      speakerEl.hidden = true;
      dialogueEl.classList.add('is-narrator');
      return;
    }
    speakerEl.hidden = false;
    dialogueEl.classList.remove('is-narrator');

    if (ch.dotPortrait) {
      portraitEl.innerHTML = '<div class="portrait-dot">·</div>';
    } else {
      portraitEl.innerHTML = ch.portrait;
    }

    speakerNameEl.innerHTML = '';
    [...ch.name].forEach((chr) => {
      const s = document.createElement('span');
      s.className = 'name-ch';
      s.textContent = chr;
      s.dataset.drop = 'name:' + chr;
      speakerNameEl.appendChild(s);
    });

    if (state.dotSquashed) portraitEl.classList.add('squashed');
  }

  function renderChoices() {
    choicesEl.innerHTML = '';
    if (!node || node.locked) return;
    const list = node.choices || [];
    list.forEach((c, i) => {
      const b = document.createElement('button');
      b.className = 'choice';
      b.type = 'button';
      b.textContent = c.t;
      if (i < 9) {
        const no = document.createElement('i');
        no.className = 'choice-no';
        no.textContent = String(i + 1);
        b.appendChild(no);
      }
      b.addEventListener('click', (e) => { e.stopPropagation(); pickChoice(c); });
      choicesEl.appendChild(b);
    });
  }

  function updateHint() {
    if (!node) return;
    // 纯交互节点（等着玩家拖能力方块过来）不显示「点击继续」
    const interactionOnly = !node.next && !node.choices && !node.end;
    sayHintEl.hidden = !!(node.choices && !node.locked) || interactionOnly;
    if (node.locked) sayHintEl.textContent = '';
    else if (node.end) sayHintEl.textContent = '未完待续';
    else if (node.choices) sayHintEl.textContent = '';
    else sayHintEl.textContent = '点击继续';
  }

  /* ---------------------------- 舞台 ---------------------------- */
  const stageCenter = document.createElement('div');
  stageCenter.className = 'stage-center';
  stageEl.appendChild(stageCenter);

  function clearStage() {
    stopStarfield();
    stageEl.innerHTML = '';
    stageCenter.innerHTML = '';
    stageEl.appendChild(stageCenter);
  }
  stageEl.dataset.drop = 'center';

  function elStage(cls, drop) {
    const d = document.createElement('div');
    d.className = cls;
    if (drop) d.dataset.drop = drop;
    stageCenter.appendChild(d);
    return d;
  }

  let wuxuEl = null;
  let dotEl = null;

  function showWuxu() {
    clearStage();
    wuxuEl = elStage('stage-char stage-wuxu', 'stage:wuxu');
    wuxuEl.textContent = '虚无';
  }

  function showDot() {
    clearStage();
    dotEl = elStage('stage-dot', 'stage:dot');
    if (state.dotSquashed) dotEl.classList.add('squashed');
  }

  function shatterAt(el, onDone) {
    if (!el) { if (onDone) onDone(); return; }

    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const cs = getComputedStyle(el);

    /* 白闪 */
    const flash = document.createElement('div');
    flash.className = 'shatter-flash';
    const fs = Math.max(r.width, r.height) * 1.9;
    flash.style.width = fs + 'px';
    flash.style.height = fs + 'px';
    flash.style.left = cx - fs / 2 + 'px';
    flash.style.top = cy - fs / 2 + 'px';
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 560);

    /* 冲击波圆环 */
    const ring = document.createElement('div');
    ring.className = 'shockwave';
    ring.style.left = cx + 'px';
    ring.style.top = cy + 'px';
    document.body.appendChild(ring);
    setTimeout(() => ring.remove(), 900);

    el.style.animation = 'none';

    /* 把字切成 3×2 片，各自崩开 */
    const cols = 3;
    const rows = 2;
    const total = cols * rows;
    let removed = 0;

    for (let c = 0; c < cols; c += 1) {
      for (let rr = 0; rr < rows; rr += 1) {
        const p = el.cloneNode(true);
        p.className = 'shatter-piece';
        p.style.left = r.left + 'px';
        p.style.top = r.top + 'px';
        p.style.width = r.width + 'px';
        p.style.height = r.height + 'px';
        p.style.fontFamily = cs.fontFamily;
        p.style.fontWeight = cs.fontWeight;
        p.style.fontSize = cs.fontSize;
        p.style.letterSpacing = cs.letterSpacing;
        p.style.lineHeight = cs.lineHeight;
        p.style.color = cs.color;
        p.style.textShadow = cs.textShadow;
        p.style.opacity = '1';
        p.style.clipPath = `polygon(${(c * 100) / cols}% ${(rr * 100) / rows}%, ` +
          `${((c + 1) * 100) / cols}% ${(rr * 100) / rows}%, ` +
          `${((c + 1) * 100) / cols}% ${((rr + 1) * 100) / rows}%, ` +
          `${(c * 100) / cols}% ${((rr + 1) * 100) / rows}%)`;
        document.body.appendChild(p);

        const dx = ((c + 0.5) / cols - 0.5) * (r.width * 1.15 + 90) + (Math.random() * 46 - 23);
        const dy = ((rr + 0.5) / rows - 0.5) * (r.height * 1.05 + 70) + 46 + Math.random() * 34;
        const rot = Math.random() * 56 - 28;
        const dur = 620 + Math.random() * 260;

        if (p.animate) {
          p.animate([
            { transform: 'translate(0,0) rotate(0deg) scale(1)' },
            { transform: `translate(${dx * 0.14}px, ${dy * 0.14}px) rotate(${rot * 0.14}deg) scale(.99)`, offset: 0.18 },
            { transform: `translate(${dx * 0.42}px, ${dy * 0.42}px) rotate(${rot * 0.5}deg) scale(.93)`, offset: 0.5 },
            { transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(.45)` },
          ], { duration: dur, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' });
        }
        setTimeout(() => { p.classList.add('fade'); }, dur * 0.7);
        setTimeout(() => {
          p.remove();
          removed += 1;
        }, dur + 260);
      }
    }

    el.style.opacity = '0';   // 原字立刻隐身，交给碎片去演

    /* 屏幕一震 */
    root.classList.remove('shake');
    void root.offsetWidth;
    root.classList.add('shake');
    setTimeout(() => root.classList.remove('shake'), 400);

    let finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      el.remove();
      if (onDone) onDone();
    }
    /* 碎片飞散的同时让奇点显形 */
    setTimeout(finish, 320);
    setTimeout(() => { if (removed < total) finish(); }, 1200);
  }

  /* ---------------------------- 剧本节点 ---------------------------- */
  const NODES = {
    intro: { text: '……', next: 'dark' },

    dark: {
      text: '黑暗',
      choices: [
        { t: '这是哪？', to: 'wuji' },
        { t: '离开', exit: true },
      ],
    },

    wuji: {
      text: '始为无极，无是目前的一切',
      choices: [
        { t: '继续等待', to: 'dark' },
        { t: '离开', exit: true },
        { t: '不！这里应该有东西', run: startNegation },
      ],
    },

    bu: {
      text: '质疑和好奇是一切的推动力，恭喜你，你获得了【否定】的能力，请否定掉虚无。',
    },

    qi: {
      text: '你的眼前出现了一个密度无限大，温度无限高，体积无限小的奇点。',
      locked: true,
      choices: [
        { t: '你是谁？', to: 'gu1' },
        { t: '你叫古？', to: 'gu2' },
      ],
      onEnter: playSingularity,
    },

    gu1: {
      text: '咕…',
      choices: [
        { t: '你是谁？', to: 'gu1' },
        { t: '你叫古？', to: 'gu2' },
      ],
    },

    gu2: {
      who: 'dot',
      text: '古！',
      onEnter: squashDot,
      choices: [
        { t: '你抖得变成一个盘了', to: 'fu' },
        { t: '你是盘古吗？', to: 'fu' },
      ],
    },

    fu: {
      who: 'pan',
      text: '我是说……我的斧呢？',
      choices: [
        { t: '盘古大人，你的斧子丢了吗？', to: 'cheng' },
        { t: '你真的是盘古啊', to: 'cheng' },
      ],
    },

    cheng: {
      who: 'pangu',
      text: '是古是斧还是虎，随你怎么称呼我吧……',
      next: 'find',
    },

    find: {
      who: 'pangu',
      text: '请帮我找到我的斧',
    },

    chuangshi: {
      who: 'pangu',
      text: '你和我有同样的创世之力……我助你…',
      onTyped: giveSameFromText,
      next: 'tong2',
    },

    tong2: {
      who: 'pangu',
      text: '恭喜你，你获得了【同义】的能力。',
    },

    narration: {
      text: '盘古是一股在奇点中的能量体，他有一天觉得闷得慌，不知从哪获得了一柄巨斧，大力一挥动，砍偏了，没有对称，也正因如此创造出了这个奇迹的世界……。',
      onEnter: runFinale,
      next: 'axe',
    },

    axe: {
      text: '盘古在消失之前把斧头送给了你，恭喜你获得能力【拆分】',
      onEnter: () => { ensureAftermath(); ensureSplit(); },
      next: 'hair',
    },

    hair: {
      text: '盘古的毛发变成了引力场网住了能量形成物质气团。',
      onEnter: spinRays,
      next: 'gas',
    },

    gas: {
      text: '不断有气团生成，气体坍缩形成了恒星，恒星进一步聚集成星系。你随着盘古的破碎能量残体在宇宙中飞速移动……',
      onEnter: startStarfield,
      next: 'solar',
    },

    solar: {
      text: '最终盘古的残体互相撞在了一起，盘古的眼睛首先弹出，散发出闪耀光芒，化为了太阳，其余残体坍缩成了一个星球，你摔入这颗星球陷入了沉睡……',
      onEnter: startSolar,
      next: 'blank',
    },

    blank: {
      text: '……',
      end: true,
      onEnter: blackoutNow,
    },
  };

  /* ---------------------------- 剧情动作 ---------------------------- */
  function startNegation() {
    showWuxu();
    addAbility('neg');
    goto('bu');
  }

  function playSingularity() {
    if (!dotEl) return;
    dotEl.classList.add('vibrate');
    setTimeout(() => {
      const gu = document.createElement('div');
      gu.className = 'stage-gu';
      gu.textContent = '咕';
      stageCenter.appendChild(gu);
      setTimeout(() => gu.remove(), 1500);
    }, 1200);
  }

  function squashDot() {
    state.dotSquashed = true;
    if (dotEl) dotEl.classList.add('squashed');     // 抖动保留，压扁后继续抖
    const pd = portraitEl.querySelector('.portrait-dot');
    if (pd) portraitEl.classList.add('squashed');
    unlockCard('shenzhu:0');                        // 认识盘古 → 神主卡牌
  }

  function giveSameFromText() {
    if (bag.some((it) => it && it.kind === 'abil' && it.key === 'same')) return;
    const r = sayTextEl.getBoundingClientRect();
    const from = { left: r.left + r.width * 0.55, top: r.top + 4, width: 26, height: 26 };
    setTimeout(() => {
      // 先在文字「同」处化出方块，落进背包，再变成能力方块
      flyBlockToSlot('同', from, (i) => {
        bag[i] = null;
        addAbility('same');
      });
    }, 420);
  }

  /* 否定 → 虚无 */
  function doNegate() {
    const el = wuxuEl;
    wuxuEl = null;
    shatterAt(el, () => {
      showDot();
      goto('qi');
    });
  }

  /* 否定 → 名字里的「古」：在「古」处生成「今」方块，随后收进背包 */
  function doNegateGu() {
    const findSpan = () => [...speakerNameEl.querySelectorAll('.name-ch')].find((s) => s.textContent === '古');
    if (!findSpan()) return false;

    /* 本章节里随时可用：第一次触发剧情，之后只是生成方块 */
    if (node && node._id === 'find') goto('chuangshi');

    const span = findSpan();              // goto 会重绘名字，必须重新取一次
    if (!span) return false;

    const r = span.getBoundingClientRect();
    flyBlockToSlot('今', r, null, { hold: 500 });
    return true;
  }

  /* 同义 → 「盘」：在盘处生成「碟」方块，收进背包 */
  function doSamePan() {
    const span = [...speakerNameEl.querySelectorAll('.name-ch')].find((s) => s.textContent === '盘');
    if (!span) return false;

    const r = span.getBoundingClientRect();
    flyBlockToSlot('碟', r, null, { hold: 420 });
    return true;
  }

  /* 同义 → 「古」：在古处生成「旧」方块，收进背包 */
  function doSameGu() {
    const span = [...speakerNameEl.querySelectorAll('.name-ch')].find((s) => s.textContent === '古');
    if (!span) return false;

    const r = span.getBoundingClientRect();
    flyBlockToSlot('旧', r, null, { hold: 420 });
    return true;
  }

  function negOnItem(i) {
    const it = bag[i];
    if (!it || it.kind !== 'char') return false;
    if (it.char === '旧') { it.char = '新'; emitBag(); flashCell(i); return true; }
    if (it.char === '新') { it.char = '旧'; emitBag(); flashCell(i); return true; }
    return false;
  }

  function sameOnItem(i) {
    const it = bag[i];
    if (!it || it.kind !== 'char') return false;
    if (it.char === '旧') { it.char = '古'; emitBag(); flashCell(i); return true; }
    if (it.char === '古') { it.char = '旧'; emitBag(); flashCell(i); return true; }
    return false;
  }

  /* 新 → 亲 + 斤，拖到屏幕中间 */
  function doSplit() {
    if (state.splitDone) return;
    state.splitDone = true;

    const idx = bag.findIndex((it) => it && it.kind === 'char' && it.char === '新');
    if (idx >= 0) {
      bag[idx].count -= 1;
      if (bag[idx].count <= 0) bag[idx] = null;
      emitBag();
    }

    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;

    const qin = document.createElement('div');
    qin.className = 'blk blk-char blk-fly blk-bare';
    qin.textContent = '亲';
    qin.style.left = cx - 40 + 'px';
    qin.style.top = cy + 'px';
    document.body.appendChild(qin);

    /* 亲 → 💋：去掉方块框线，停留久一点再渐隐 */
    setTimeout(() => { qin.textContent = '💋'; qin.classList.add('morph'); }, 900);
    setTimeout(() => { qin.classList.add('dissolve'); }, 2100);
    setTimeout(() => qin.remove(), 3300);

    const jin = document.createElement('div');
    jin.className = 'blk blk-char blk-fly';
    jin.textContent = '斤';
    jin.style.left = cx + 34 + 'px';
    jin.style.top = cy + 20 + 'px';
    document.body.appendChild(jin);

    const dr = dotEl ? dotEl.getBoundingClientRect() : { left: cx - 10, top: cy - 10, width: 20, height: 20 };
    const dx = dr.left + dr.width / 2 - (cx + 34);
    const dy = dr.top + dr.height / 2 - (cy + 20);

    setTimeout(() => {
      jin.style.transform = `translate(-50%,-50%) translate(${dx}px, ${dy}px) scale(.05) rotate(220deg)`;
      jin.style.opacity = '.1';
    }, 700);
    setTimeout(() => jin.remove(), 1700);

    setTimeout(() => goto('narration'), 2600);
  }

  /* 终局：点变大 → 全屏转白 → 黑色射线 → 【拆分】落下 */
  function runFinale() {
    if (dotEl) {
      dotEl.classList.remove('vibrate');
      dotEl.classList.add('grow');
    }

    const white = document.createElement('div');
    white.className = 'whiteout';
    stageEl.appendChild(white);

    setTimeout(() => { white.classList.add('on'); }, 1100);
    setTimeout(() => { root.classList.add('is-white'); }, 2100);

    const rays = document.createElement('div');
    rays.className = 'rays';
    for (let i = 0; i < 28; i += 1) {
      const l = document.createElement('i');
      l.style.transform = `rotate(${(360 / 28) * i}deg)`;
      rays.appendChild(l);
    }
    stageEl.appendChild(rays);
    setTimeout(() => rays.classList.add('on'), 2200);

    setTimeout(() => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      const b = document.createElement('div');
      b.className = 'blk blk-char blk-fly';
      b.textContent = '斤';
      b.style.left = cx + 'px';
      b.style.top = (cy - 160) + 'px';
      document.body.appendChild(b);
      setTimeout(() => { b.style.transform = 'translate(-50%,-50%) translateY(120px)'; }, 30);
      setTimeout(() => { b.remove(); addAbility('split'); }, 820);
    }, 2900);
  }

  /* ---------------------------- 第四章：创世余波 ---------------------------- */
  let starTimer = null;

  function ensureSplit() {
    if (bag.some((it) => it && it.kind === 'abil' && it.key === 'split')) return;
    addAbility('split');
  }

  /* 从章节中途进入时，补出「炸开之后」的白场 + 射线，供引力场旋转使用 */
  function ensureAftermath() {
    if (stageEl.querySelector('.rays')) return;
    clearStage();

    const white = document.createElement('div');
    white.className = 'whiteout';
    stageEl.appendChild(white);
    const rays = document.createElement('div');
    rays.className = 'rays';
    for (let i = 0; i < 28; i += 1) {
      const l = document.createElement('i');
      l.style.transform = `rotate(${(360 / 28) * i}deg)`;
      rays.appendChild(l);
    }
    stageEl.appendChild(rays);

    setTimeout(() => { white.classList.add('on'); }, 30);
    setTimeout(() => { rays.classList.add('on'); }, 120);
    setTimeout(() => { root.classList.add('is-white'); }, 200);
  }

  /* 引力场开始转动 */
  function spinRays() {
    const rays = stageEl.querySelector('.rays');
    if (rays) rays.classList.add('spin');
  }

  function stopStarfield() {
    if (starTimer) { clearInterval(starTimer); starTimer = null; }
  }

  /* 舞台清空 → 黑暗宇宙里不断冒出白色圆形 */
  function startStarfield() {
    stopStarfield();
    root.classList.remove('is-white');
    clearStage();

    const field = document.createElement('div');
    field.className = 'starfield';
    stageEl.appendChild(field);

    const spawn = () => {
      if (!field.isConnected) { stopStarfield(); return; }
      const s = 8 + Math.random() * 30;
      const i = document.createElement('i');
      i.style.width = s + 'px';
      i.style.height = s + 'px';
      i.style.left = 6 + Math.random() * 88 + 'vw';
      i.style.top = 6 + Math.random() * 70 + 'vh';
      i.style.animationDelay = (Math.random() * 0.25) + 's';
      field.appendChild(i);
      if (field.children.length > 90) field.firstElementChild.remove();
    };

    for (let k = 0; k < 14; k += 1) spawn();
    starTimer = setInterval(spawn, 170);
  }

  /* 太阳系：太阳 + 数条旋转轨道 */
  function startSolar() {
    /* 星云退场，让太阳与轨道干净地显出来 */
    stopStarfield();
    const field = stageEl.querySelector('.starfield');
    if (field) {
      field.classList.add('fade');
      setTimeout(() => field.remove(), 900);
    }

    const solar = document.createElement('div');
    solar.className = 'solar';

    const sun = document.createElement('div');
    sun.className = 'solar-sun';
    solar.appendChild(sun);

    const orbits = [
      { d: 190, dur: 6, c: '#9fd2ff' },
      { d: 300, dur: 10, c: '#e8d48a' },
      { d: 410, dur: 15, c: '#f2f2f2' },
      { d: 530, dur: 23, c: '#c59a86' },
    ];
    orbits.forEach((o, k) => {
      const orb = document.createElement('div');
      orb.className = 'orbit';
      orb.style.width = o.d + 'px';
      orb.style.height = o.d + 'px';
      orb.style.animationDuration = o.dur + 's';
      if (k % 2) orb.style.animationDirection = 'reverse';
      const p = document.createElement('i');
      p.style.background = o.c;
      orb.appendChild(p);
      solar.appendChild(orb);
    });

    stageEl.appendChild(solar);
    requestAnimationFrame(() => solar.classList.add('on'));
  }

  /* 屏幕突然一黑 */
  function blackoutNow() {
    stopStarfield();
    const b = document.createElement('div');
    b.className = 'blackout';
    stageEl.appendChild(b);
  }

  /* ---------------------------- 拖拽 ---------------------------- */
  let drag = null;

  function cellIndexOfEl(el) {
    const cell = el.closest('[data-cell]');
    return cell ? Number(cell.dataset.cell) : -1;
  }

  function startDrag(e, blk) {
    const idx = cellIndexOfEl(blk);
    if (idx < 0) return;
    const it = bag[idx];
    if (!it || it.kind === 'reserved') return;

    e.preventDefault();
    const srcRect = blk.getBoundingClientRect();
    const ghost = blk.cloneNode(true);
    ghost.classList.add('ghost');
    ghost.style.width = srcRect.width + 'px';
    ghost.style.height = srcRect.height + 'px';
    ghost.style.left = e.clientX + 'px';
    ghost.style.top = e.clientY + 'px';
    document.body.appendChild(ghost);
    blk.classList.add('dragging');

    drag = {
      key: it.kind === 'abil' ? it.key : 'char:' + it.char,
      idx,
      ghost,
      origin: blk,
      x: e.clientX,
      y: e.clientY,
    };

    window.addEventListener('pointermove', onDragMove);
    window.addEventListener('pointerup', onDragEnd);
  }

  function onDragMove(e) {
    if (!drag) return;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.ghost.style.left = e.clientX + 'px';
    drag.ghost.style.top = e.clientY + 'px';

    const under = dropTargetAt(e.clientX, e.clientY);
    document.querySelectorAll('.drop-hot').forEach((n) => n.classList.remove('drop-hot'));
    if (under) under.classList.add('drop-hot');
  }

  function dropTargetAt(x, y) {
    const el = document.elementFromPoint(x, y);
    return el ? el.closest('[data-drop]') : null;
  }

  function onDragEnd() {
    if (!drag) return;
    const d = drag;
    drag = null;
    window.removeEventListener('pointermove', onDragMove);
    window.removeEventListener('pointerup', onDragEnd);

    document.querySelectorAll('.drop-hot').forEach((n) => n.classList.remove('drop-hot'));
    d.ghost.remove();
    d.origin.classList.remove('dragging');

    const target = dropTargetAt(d.x, d.y);
    const dropId = target ? target.dataset.drop : '';

    /* 落到另一个格子上：交换位置 */
    if (target) {
      const cell = target.closest('[data-cell]');
      if (cell) {
        const to = Number(cell.dataset.cell);
        if (to !== d.idx && swapCells(d.idx, to)) return;
      }
    }

    if (!dropId || !resolveDrop(d.key, dropId)) {
      d.origin.classList.remove('deny');
      void d.origin.offsetWidth;
      d.origin.classList.add('deny');
      setTimeout(() => d.origin.classList.remove('deny'), 460);
    }
  }

  function resolveDrop(key, dropId) {
    const nid = node && node._id;

    if (key === 'neg') {
      if (dropId === 'stage:wuxu' && nid === 'bu') { doNegate(); return true; }
      // 本章任何时候都能对名字里的「古」用否定
      if (dropId === 'name:古') return doNegateGu();
      if (dropId.startsWith('item:')) return negOnItem(Number(dropId.slice(5)));
      if (dropId.startsWith('cell:')) return negOnItem(Number(dropId.slice(5)));
    }

    if (key === 'same') {
      if (dropId === 'name:盘') return doSamePan();
      if (dropId === 'name:古') return doSameGu();
      if (dropId.startsWith('item:')) return sameOnItem(Number(dropId.slice(5)));
      if (dropId.startsWith('cell:')) return sameOnItem(Number(dropId.slice(5)));
    }

    if (key === 'char:新' && (dropId === 'center' || dropId === 'stage:dot')) {
      doSplit();
      return true;
    }

    return false;
  }

  /* 快捷栏和背包面板里的方块都能拖；字典/收藏里的格子不参与 */
  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const blk = e.target.closest('.blk');
    if (!blk) return;
    if (!blk.closest('[data-cell]')) return;
    if (blk.closest('.dict-sec') || blk.closest('.col-grid')) return;
    startDrag(e, blk);
  });

  /* ---------------------------- 流程 ---------------------------- */
  function goto(nodeId) {
    const next = NODES[nodeId];
    if (!next) return;
    node = next;
    node._id = nodeId;

    renderSpeaker(next.who);
    choicesEl.innerHTML = '';
    if (typeof next.onEnter === 'function') next.onEnter();
    typeText(next.text || '');
    writeStoryProgress(nodeId);
    autoSave();
  }

  function pickChoice(c) {
    if (c.exit) { exit(); return; }
    if (typeof c.run === 'function') { c.run(); return; }
    if (c.to) goto(c.to);
  }

  function advance() {
    if (!node) return;
    if (isTyping) { finishTyping(); return; }

    // 「奇点」：点一下才给选项
    if (node.locked) {
      node.locked = false;
      renderChoices();
      updateHint();
      return;
    }
    if (node.choices) return;

    // 需要交互才能推进的节点
    if (node._id === 'bu' || node._id === 'find') return;

    if (node.next) { goto(node.next); return; }
    sayHintEl.textContent = '未完待续';
  }

  function startAt(nodeId, opts) {
    const options = opts || {};
    onExit = typeof options.onExit === 'function' ? options.onExit : onExit;
    root.hidden = false;
    root.classList.remove('is-white');
    document.body.classList.add('story-open');
    void root.offsetWidth;
    root.classList.add('on');
    if (options.fresh) {
      clearStoryProgress();
      for (let i = 0; i < BAG_SIZE; i += 1) bag[i] = null;
      dictSet.clear();
      cards.clear();
      emitBag();
      state.splitDone = false;
      state.dotSquashed = false;
      clearStage();
    }
    goto(nodeId);
  }

  function exit() {
    stopTyping();
    stopStarfield();
    if (typeof stopAuto === 'function') stopAuto();
    document.body.classList.remove('gmenu-open');
    const gm = document.getElementById('gmenu');
    if (gm) { gm.classList.remove('on'); gm.hidden = true; }
    root.classList.remove('on');
    document.body.classList.remove('story-open');
    setTimeout(() => { root.hidden = true; }, 220);
    const cb = onExit;
    if (cb) cb();
  }

  function currentProgress() {
    const save = readSave();
    const s = save && save.data && save.data.progress && save.data.progress.story;
    if (!s || !s.node || !NODES[s.node]) return null;
    return { node: s.node, at: s.at || save.savedAt, chapter: { no: '第一章', name: '无极' } };
  }

  /* ---------------------------- 事件 ---------------------------- */
  dialogueEl.addEventListener('click', (e) => {
    if (e.target.closest('.choice')) return;
    advance();
  });

  closeBtn.addEventListener('click', exit);

  /* ---------------------------- 自动播放 ---------------------------- */
  let autoTimer = 0;

  function stopAuto() {
    if (!autoTimer) return;
    clearInterval(autoTimer);
    autoTimer = 0;
    sayHintEl.classList.remove('is-auto');
    updateHint();
  }

  function toggleAuto() {
    if (autoTimer) { stopAuto(); return; }
    autoTimer = setInterval(() => {
      if (root.hidden) { stopAuto(); return; }
      if (document.body.classList.contains('gmenu-open')) return;
      if (node && node.choices && !node.locked) { stopAuto(); return; }   // 有选项就停下等玩家
      advance();
    }, 1100);
    sayHintEl.hidden = false;
    sayHintEl.classList.add('is-auto');
    sayHintEl.textContent = '自动播放中 · Ctrl+Enter 停止';
  }

  window.addEventListener('keydown', (e) => {
    if (root.hidden) return;
    const menuOpen = document.body.classList.contains('gmenu-open');
    if (e.key === 'Escape') {
      if (menuOpen) return;              // 菜单自己处理
      if (autoTimer) { stopAuto(); e.preventDefault(); return; }
      e.preventDefault(); exit(); return;
    }
    if (menuOpen) return;                // 菜单开着时不分发对话操作

    // Ctrl/⌘ + Enter：自动播放开关
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); toggleAuto(); return; }

    // 数字键 1–9：选对应选项
    if (/^[1-9]$/.test(e.key)) {
      const btns = choicesEl.querySelectorAll('.choice');
      const b = btns[Number(e.key) - 1];
      if (b) { e.preventDefault(); stopAuto(); b.click(); return; }
    }

    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (autoTimer) stopAuto(); advance(); }
  });

  /* ---------------------------- 对外接口 ---------------------------- */
  window.CangjieStory = {
    startFresh(opts) { startAt('intro', Object.assign({}, opts, { fresh: true })); },
    resume(opts) {
      const p = currentProgress();
      if (!p) return false;
      startAt(p.node, opts);
      return true;
    },
    startChapter(id, opts) { startAt(id, opts); },
    isActive() { return !root.hidden; },
    exit,
    progress: currentProgress,

    /* 给游戏内菜单用 */
    game: {
      BAG_SIZE, HOTBAR_SIZE, STACK_MAX,
      bag: () => bag,
      dict: () => dictSet,
      cards: () => cards,
      abilSpan,
      countOf,
      storeChar,
      addAbility,
      unlockCard,
      onBagChange,
      itemEl: (it) => itemEl(it),
      swapCells,
      snapshot,
      restore,
      autoSave,
      saveToSlot,
      readSlot,
      loadSlot,
      nodeId: () => (node ? node._id : null),
    },

    __debug: {
      resolve: resolveDrop,
      items: () => bag.map((it) => (it
        ? (it.kind === 'abil' ? 'abil:' + it.key
          : it.kind === 'reserved' ? 'reserved'
            : 'char:' + it.char + (it.count > 1 ? 'x' + it.count : ''))
        : null)),
      nodeId: () => (node ? node._id : null),
      state,
    },
  };
})();
