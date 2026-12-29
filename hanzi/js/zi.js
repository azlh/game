/* =========================================================================
   仓颉 · CANGJIE —— 主界面交互
   1) 视图切换：主菜单 / 游戏画面（三模式均为占位）
   2) 弹层：收藏、设置、关于、存档
   3) 存档：localStorage 存取 + 导出 / 导入 JSON 文件
   ========================================================================= */

const stage = document.getElementById('stage');
const viewMenu = document.getElementById('viewMenu');
const viewSelect = document.getElementById('viewSelect');
const viewGame = document.getElementById('viewGame');
const modalRoot = document.getElementById('modalRoot');
const toastEl = document.getElementById('toast');

const SAVE_KEY = 'cangjie.save.v1';
const GAME_ID = 'cangjie';
const SAVE_VERSION = 1;

const MODES = {
  free:   { tag: '自由模式', title: '自由模式', sub: 'Free · 尚未实装' },
  puzzle: { tag: '解密模式', title: '解密模式', sub: 'Puzzle · 尚未实装' },
};

/* ---------------------------- 提示条 ---------------------------- */
let toastTimer = 0;
function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1900);
}

/* ---------------------------- 视图切换 ---------------------------- */
function showView(target) {
  [viewMenu, viewSelect, viewGame].forEach((v) => {
    if (v === target) {
      v.hidden = false;
      void v.offsetWidth;              // 强制回流，保证过渡从初始态开始（不依赖 rAF，后台标签也可靠）
      v.classList.add('is-active');
    } else if (v.classList.contains('is-active')) {
      v.classList.remove('is-active');
      setTimeout(() => {
        if (!v.classList.contains('is-active')) v.hidden = true;
      }, 340);
    } else {
      v.hidden = true;
    }
  });
}

function openMode(mode) {
  const cfg = MODES[mode];
  if (!cfg) return;
  document.getElementById('modeTag').textContent = cfg.tag;
  document.getElementById('modeTitle').textContent = cfg.title;
  document.getElementById('modeSub').textContent = cfg.sub;
  closeModal(true);
  showView(viewGame);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function backToMenu() {
  showView(viewMenu);
}

/* ---------------------------- 故事模式入口 ---------------------------- */
function backToSelect() {
  showView(viewSelect);
  refreshSelect();
}

function refreshSelect() {
  const p = window.CangjieStory ? window.CangjieStory.progress() : null;
  const hint = document.getElementById('continueHint');
  if (hint) {
    hint.textContent = p ? `上次停在「${p.chapter.no} · ${p.chapter.name}」` : '没有可继续的进度';
  }
  const chState = document.querySelector('.chapter-item[data-chapter] .chapter-state');
  if (chState) chState.textContent = p ? '进度中' : '从头开始';
}

function enterStory() {
  if (!window.CangjieStory) { toast('故事模块未加载'); return; }
  showView(viewSelect);
  refreshSelect();
}

/* ---------------------------- 弹层 ---------------------------- */
let activeModal = null;
let lastFocused = null;

const MODAL_IDS = {
  collection: 'modalCollection',
  settings: 'modalSettings',
  about: 'modalAbout',
  save: 'modalSave',
  chapters: 'modalChapters',
};

function openModal(name) {
  const id = MODAL_IDS[name];
  if (!id) return;
  lastFocused = document.activeElement;

  modalRoot.hidden = false;
  modalRoot.querySelectorAll('.modal').forEach((m) => m.removeAttribute('data-active'));
  const box = document.getElementById(id);
  box.setAttribute('data-active', '1');
  activeModal = name;

  if (name === 'save') refreshSaveStatus();
  if (name === 'collection') renderCollectionModal();

  void modalRoot.offsetWidth;
  modalRoot.classList.add('open');
  const focusable = box.querySelector('.close') || box;
  focusable.focus({ preventScroll: true });
}

function closeModal(instant) {
  if (!activeModal) return;
  activeModal = null;
  modalRoot.classList.remove('open');
  const finish = () => {
    if (modalRoot.classList.contains('open')) return;
    modalRoot.hidden = true;
    modalRoot.querySelectorAll('.modal').forEach((m) => m.removeAttribute('data-active'));
    if (lastFocused && lastFocused.focus) lastFocused.focus({ preventScroll: true });
  };
  if (instant) finish();
  else setTimeout(finish, 240);
}

/* ---------------------------- 收藏（与游戏内一致） ---------------------------- */
let colKey = 'shenzhu';

function readCards() {
  const save = readSave();
  const arr = save && save.data && Array.isArray(save.data.cards) ? save.data.cards : [];
  return new Set(arr);
}

function renderCollectionModal() {
  const D = window.CangjieData;
  const body = document.querySelector('#modalCollection .modal-body');
  if (!D || !body) return;

  const cards = readCards();
  body.classList.remove('empty');
  body.innerHTML = '';

  const wrap = document.createElement('div');
  wrap.className = 'col-modal-body';

  const nav = document.createElement('div');
  nav.className = 'cnav';
  D.COLLECTIONS.forEach((cat) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cnav-btn' + (cat.key === colKey ? ' is-on' : '');
    b.innerHTML = `<i>${cat.icon}</i><b>${cat.name}</b>`;
    b.addEventListener('click', () => { colKey = cat.key; renderCollectionModal(); });
    nav.appendChild(b);
  });

  const grid = document.createElement('div');
  grid.className = 'col-grid';
  for (let i = 0; i < D.CARDS_PER; i += 1) {
    const id = `${colKey}:${i}`;
    const data = D.CARD_DATA[id];
    const has = cards.has(id) && data;

    const card = document.createElement('div');
    card.className = 'ccard' + (has ? ' is-on' : '');

    const face = document.createElement('div');
    face.className = 'ccard-face' + (has ? '' : ' is-unknown');
    face.textContent = has ? (data.glyph || '·') : '？';
    card.appendChild(face);

    const name = document.createElement('p');
    name.className = 'ccard-name';
    name.textContent = has ? data.name : '？？？';
    card.appendChild(name);

    if (has) {
      const desc = document.createElement('p');
      desc.className = 'ccard-desc';
      desc.textContent = data.desc;
      card.appendChild(desc);
    }
    grid.appendChild(card);
  }

  wrap.appendChild(nav);
  wrap.appendChild(grid);
  body.appendChild(wrap);
}

/* ---------------------------- 存档 ---------------------------- */
function readSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj || obj.game !== GAME_ID) return null;
    return obj;
  } catch (err) {
    return null;
  }
}

function writeSave(obj) {
  localStorage.setItem(SAVE_KEY, JSON.stringify(obj));
}

function blankSave() {
  return {
    game: GAME_ID,
    version: SAVE_VERSION,
    savedAt: new Date().toISOString(),
    data: { collection: [], progress: {} },
  };
}

function stamp(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '时间未知';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function refreshSaveStatus() {
  const el = document.getElementById('saveStatus');
  const save = readSave();
  if (!save) {
    el.textContent = '本机还没有存档，可直接导出生成一份初始存档。';
    return;
  }
  const count = save.data && Array.isArray(save.data.collection) ? save.data.collection.length : 0;
  el.textContent = `存档时间 ${stamp(save.savedAt)} · 收藏 ${count} 项`;
}

function exportSave() {
  let save = readSave();
  const isNew = !save;
  if (!save) save = blankSave();
  save.savedAt = new Date().toISOString();
  writeSave(save);

  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const name = `cangjie-save-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`;

  const blob = new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  refreshSaveStatus();
  toast(isNew ? '已生成初始存档并导出' : '存档已导出');
}

function importSaveFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const obj = JSON.parse(String(reader.result));
      if (!obj || obj.game !== GAME_ID) {
        toast('这不是仓颉的存档文件');
        return;
      }
      if (!obj.data || typeof obj.data !== 'object') obj.data = { collection: [], progress: {} };
      obj.version = SAVE_VERSION;
      obj.savedAt = obj.savedAt || new Date().toISOString();
      writeSave(obj);
      refreshSaveStatus();
      toast('存档已导入');
    } catch (err) {
      toast('存档文件已损坏，导入失败');
    }
  };
  reader.onerror = () => toast('读取文件失败');
  reader.readAsText(file, 'utf-8');
}

/* ---------------------------- 事件绑定 ---------------------------- */
document.querySelectorAll('.menu-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    const action = btn.dataset.action;
    if (action === 'story') { enterStory(); return; }
    if (action === 'free' || action === 'puzzle') { openMode(action); return; }
    openModal(action);
  });
});

document.getElementById('backBtn').addEventListener('click', backToMenu);
document.getElementById('selectBack').addEventListener('click', backToMenu);

/* 故事模式：新游戏 / 继续 / 章节 */
document.querySelectorAll('.select-opt').forEach((btn) => {
  btn.addEventListener('click', () => {
    const sel = btn.dataset.sel;
    if (sel === 'new') {
      window.CangjieStory.startFresh({ onExit: backToSelect });
      return;
    }
    if (sel === 'continue') {
      if (!window.CangjieStory.resume({ onExit: backToSelect })) toast('还没有可继续的进度');
      return;
    }
    if (sel === 'chapters') {
      refreshSelect();
      openModal('chapters');
    }
  });
});

document.querySelectorAll('.chapter-item[data-chapter]').forEach((btn) => {
  btn.addEventListener('click', () => {
    closeModal(true);
    window.CangjieStory.startChapter(btn.dataset.chapter, { onExit: backToSelect });
  });
});

modalRoot.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) closeModal();
});

document.getElementById('exportBtn').addEventListener('click', exportSave);

const importInput = document.getElementById('importInput');
document.getElementById('importBtn').addEventListener('click', () => {
  importInput.value = '';
  importInput.click();
});
importInput.addEventListener('change', () => {
  if (importInput.files && importInput.files[0]) importSaveFile(importInput.files[0]);
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (window.CangjieStory && window.CangjieStory.isActive()) return;   // 故事中由 story.js 接管
  if (activeModal) closeModal();
  else if (viewSelect.classList.contains('is-active')) backToMenu();
  else if (viewGame.classList.contains('is-active')) backToMenu();
});

/* 首屏：刷新存档状态与故事进度 */
refreshSaveStatus();
refreshSelect();
