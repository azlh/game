// 调试台：直接编辑 data/db.json
// ID 规则：bz 兵种 / jn 技能 / zb 装备 / dj 道具 / wj 武将 / dj1xx 敌将 / zj 战局
// 战局的出生点：spawns（谁站在哪，ref 指向 wj / dj）+ deploy（0/1 区域，开战前只能把武将摆在这些格）
import { TERRAIN } from '../config.js?v=55';
import { WEAPONS, PATTERNS } from '../data/classes.js?v=55';
import { ELEMENTS, TIER_NAME } from '../data/skills.js?v=55';
import { canEnterTerrain } from '../engine/terrain.js?v=55';
import { STATUS } from '../engine/status.js?v=55';

const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(3, '0');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let db = null;
let tab = 'classes';
const sel = { classes: null, skills: null, heroes: null, enemies: null, items: null, maps: null };
let mapBrush = '.';
// 画布上的工具：地形笔刷 / 出生点区域笔刷 / 点格子摆人
let mapTool = { kind: 'terrain', side: 'shu', mode: 'paint' };
const spawnSel = { shu: '', wei: '' };
let search = '';
let mapMsg = '';

// ---------- 小工具 ----------
const kindLabel = { damage: '伤害', heal: '回血', mp: '回精力', buff: '增益', debuff: '减益', cleanse: '驱散', utility: '特殊' };

function tables() {
  if (!Array.isArray(db.dj)) db.dj = [];
  return {
    classes: db.classes,
    skills: db.skills,
    items: db.items,
    heroes: db.heroes,
    enemies: db.dj,
    maps: db.maps,
  };
}

function tableOf(t) {
  return tables()[t];
}

function nextId(list, prefix) {
  const re = new RegExp(`^${prefix}(\\d+)$`);
  let max = 0;
  for (const it of list) {
    const m = re.exec(it.id || '');
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `${prefix}${pad(max + 1)}`;
}

/** 某张战局里某一边摆着的人：{ref,x,y}[] */
function spawnsOf(m, side) {
  if (!m.spawns || typeof m.spawns !== 'object') m.spawns = { shu: [], wei: [] };
  if (!Array.isArray(m.spawns[side])) m.spawns[side] = [];
  return m.spawns[side];
}

/** 某张战局里某一边的出生点区域（0/1 字符行，尺寸跟地形对齐） */
function deployOf(m, side) {
  if (!m.deploy || typeof m.deploy !== 'object') m.deploy = { shu: [], wei: [] };
  const w = m.rows[0].length;
  const h = m.rows.length;
  const src = Array.isArray(m.deploy[side]) ? m.deploy[side] : [];
  const out = [];
  for (let y = 0; y < h; y++) {
    const line = String(src[y] ?? '');
    let s = '';
    for (let x = 0; x < w; x++) s += line[x] === '1' ? '1' : '0';
    out.push(s);
  }
  m.deploy[side] = out;
  return out;
}

function zoneCount(m, side) {
  return deployOf(m, side).reduce((n, r) => n + [...r].filter((c) => c === '1').length, 0);
}

function unitTableOf(side) {
  return side === 'shu' ? db.heroes : tables().enemies;
}

function unitName(side, ref) {
  return unitTableOf(side).find((u) => u.id === ref)?.name || ref;
}

function classOptions(selected) {
  return db.classes.map((c) => `<option value="${c.key}" ${c.key === selected ? 'selected' : ''}>${esc(c.name)}（${c.key}）</option>`).join('');
}
function skillOptions(selected) {
  return db.skills.map((s) => `<option value="${s.id}" ${s.id === selected ? 'selected' : ''}>${esc(s.name)}（${s.id}）</option>`).join('');
}
function itemOptions(selected) {
  return db.items.map((i) => `<option value="${i.id}" ${i.id === selected ? 'selected' : ''}>${esc(i.name)}（${i.id}）</option>`).join('');
}

function field(label, path, value, opt = {}) {
  const { type = 'text', disabled = false, hint = '', step = 'any' } = opt;
  const attrs = `data-path="${path}" data-type="${type}" ${disabled ? 'disabled' : ''}`;
  if (type === 'textarea') {
    return `<label class="field"><span>${label}</span><textarea ${attrs}>${esc(value ?? '')}</textarea>${hint ? `<em class="hint">${hint}</em>` : ''}</label>`;
  }
  return `<label class="field"><span>${label}</span><input ${attrs} type="${type === 'number' ? 'number' : 'text'}" ${type === 'number' ? `step="${step}"` : ''} value="${esc(value ?? '')}" ${disabled ? 'disabled' : ''} />${hint ? `<em class="hint">${hint}</em>` : ''}</label>`;
}

function selectField(label, path, value, options, hint = '') {
  const opts = options.map((o) => {
    const v = typeof o === 'string' ? o : o.value;
    const t = typeof o === 'string' ? o : o.label;
    return `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(t)}</option>`;
  }).join('');
  return `<label class="field"><span>${label}</span><select data-path="${path}" data-type="text">${opts}</select>${hint ? `<em class="hint">${hint}</em>` : ''}</label>`;
}

function chips(label, path, values, options, hint = '') {
  const set = new Set(values || []);
  return `<div class="field"><span>${label}</span>
    <div class="chips" data-chips="${path}">
      ${options.map((o) => {
        const v = typeof o === 'string' ? o : o.value;
        const t = typeof o === 'string' ? o : o.label;
        return `<span class="chip ${set.has(v) ? 'on' : ''}" data-val="${esc(v)}">${esc(t)}</span>`;
      }).join('')}
    </div>${hint ? `<em class="hint">${hint}</em>` : ''}</div>`;
}

function setPath(obj, path, val) {
  const parts = path.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i];
    if (cur[k] == null || typeof cur[k] !== 'object') cur[k] = /^\d+$/.test(parts[i + 1]) ? [] : {};
    cur = cur[k];
  }
  cur[parts[parts.length - 1]] = val;
}

function bindPane(item) {
  const pane = $('dbPane');
  pane.querySelectorAll('[data-path]').forEach((node) => {
    node.addEventListener('change', () => {
      const t = node.dataset.type;
      let v = node.value;
      if (t === 'number') v = node.value === '' ? null : Number(node.value);
      setPath(item, node.dataset.path, v);
      renderList();
    });
  });
  pane.querySelectorAll('[data-chips]').forEach((group) => {
    group.querySelectorAll('.chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        chip.classList.toggle('on');
        setPath(item, group.dataset.chips, [...group.querySelectorAll('.chip.on')].map((c) => c.dataset.val));
        renderList();
      });
    });
  });
}

// ---------- 列表 ----------
function renderList() {
  const list = tableOf(tab);
  const box = $('dbList');
  const q = search.trim().toLowerCase();
  const rows = (list || []).filter((it) =>
    !q || [it.id, it.key, it.name].some((s) => String(s || '').toLowerCase().includes(q))
  );
  box.innerHTML = rows.map((it) => {
    const sub = tab === 'heroes'
      ? `${it.cls} · Lv${it.lv}${it.leader ? ' · 主将' : ''}`
      : tab === 'enemies'
        ? `敌方 · ${it.cls} · Lv${it.lv}`
        : tab === 'skills'
          ? `${ELEMENTS[it.element]?.name || it.element} · ${TIER_NAME[it.tier] || '辅助'} · MP${it.mp}`
          : tab === 'classes'
            ? `T${it.tier} · ${it.weapon} · ${it.pattern}`
            : tab === 'items'
              ? `${it.kind === 'equip' ? '装备' : '道具'} ${it.slot || ''}`
              : `${it.rows?.length}×${it.rows?.[0]?.length || 0} · 己方 ${it.spawns?.shu?.length || 0} / 敌方 ${it.spawns?.wei?.length || 0}`;
    return `<div class="db-item ${sel[tab] === it.id ? 'on' : ''}" data-id="${it.id}">
      <div><span class="idtag">${it.id}</span><b>${esc(it.name)}</b></div>
      <small>${esc(it.key)} · ${esc(sub)}</small>
    </div>`;
  }).join('') || '<div class="db-item">没有匹配项</div>';

  box.querySelectorAll('.db-item[data-id]').forEach((node) => {
    node.addEventListener('click', () => {
      sel[tab] = node.dataset.id;
      renderAll();
    });
  });

  // 道具表分「装备 / 道具」两种 kind，直接给两个按钮，别用弹窗问
  const extra = $('newExtra');
  const isItems = tab === 'items';
  $('btnNew').style.display = isItems ? 'none' : '';
  if (extra) {
    extra.innerHTML = isItems
      ? '<button class="btn small" data-new="equip">＋ 装备</button><button class="btn small" data-new="item">＋ 道具</button>'
      : '';
    extra.querySelectorAll('[data-new]').forEach((b) => {
      b.addEventListener('click', () => newItemRecord(b.dataset.new));
    });
  }
}

// ---------- 表单 ----------
function renderPane() {
  const pane = $('dbPane');
  if (tab === 'check') return renderCheck();

  const list = tableOf(tab);
  if (!list.length) {
    pane.innerHTML = '<h2>这张表还是空的</h2><p class="hint">点左上角「＋ 新建」添加第一条。</p>';
    return;
  }
  let item = list.find((it) => it.id === sel[tab]);
  if (!item) {
    item = list[0];
    sel[tab] = item.id;
  }

  if (tab === 'maps') return renderMapEditor(item);

  const body = {
    classes: classForm,
    skills: skillForm,
    heroes: heroForm,
    enemies: enemyForm,
    items: itemForm,
  }[tab](item);

  pane.innerHTML = `
    <h2>${esc(item.name)} <span class="pill">${item.id}</span></h2>
    ${body}
    <div class="footer-bar">
      <button class="btn" id="btnDup">复制一份</button>
      <button class="btn danger" id="btnDel">删除这条</button>
    </div>`;

  bindPane(item);
  $('btnDel').addEventListener('click', () => {
    if (!confirm(`确认删除 ${item.id} ${item.name}？（保存后才写回服务器）`)) return;
    const i = list.indexOf(item);
    list.splice(i, 1);
    // 顺手把各战局里指向他的出生点也清掉
    if (tab === 'heroes' || tab === 'enemies') {
      const side = tab === 'heroes' ? 'shu' : 'wei';
      for (const m of db.maps) {
        if (m.spawns?.[side]) m.spawns[side] = m.spawns[side].filter((s) => s.ref !== item.id);
      }
    }
    sel[tab] = list[Math.max(0, i - 1)]?.id || null;
    renderAll();
  });
  $('btnDup').addEventListener('click', () => {
    const copy = JSON.parse(JSON.stringify(item));
    copy.id = nextId(list, prefixOf(tab, item));
    copy.key = `${copy.key}_copy`;
    copy.name = `${copy.name}（副本）`;
    list.push(copy);
    sel[tab] = copy.id;
    renderAll();
  });
}

function prefixOf(t, item) {
  if (t === 'items') return item?.kind === 'item' ? 'dj' : 'zb';
  return { classes: 'bz', skills: 'jn', heroes: 'wj', enemies: 'dj', maps: 'zj' }[t];
}

// ---------- 兵种 ----------
function classForm(c) {
  const weaponOpts = Object.values(WEAPONS).map((w) => ({ value: w.key, label: `${w.name}（${w.key}）` }));
  const patternOpts = [...Object.entries(PATTERNS).map(([k, v]) => ({ value: k, label: `${v.glyph} ${v.text}（${k}）` })), { value: 'byWeapon', label: '按所持武器（byWeapon）' }];
  const classKeys = db.classes.filter((x) => x.key !== c.key).map((x) => ({ value: x.key, label: x.name }));
  const terrainKeys = Object.values(TERRAIN).map((t) => ({ value: t.key, label: t.name }));

  return `
  <div class="db-sec"><h3>基础</h3>
    <div class="grid">
      ${field('ID', 'id', c.id, { disabled: true })}
      ${field('key（引擎用）', 'key', c.key)}
      ${field('名称', 'name', c.name)}
      ${selectField('级别', 'tier', c.tier, [{ value: 1, label: '初级' }, { value: 2, label: '中级' }, { value: 3, label: '高级' }])}
      ${selectField('默认武器', 'weapon', c.weapon, weaponOpts)}
      ${selectField('攻击图案', 'pattern', c.pattern, patternOpts, '军师用 byWeapon，按武器算')}
    </div>
    ${field('说明', 'desc', c.desc, { type: 'textarea' })}
  </div>

  <div class="db-sec"><h3>数值</h3>
    <div class="grid">
      ${field('移动', 'mov', c.mov, { type: 'number', step: '1' })}
      ${field('攻击系数', 'atkMod', c.atkMod, { type: 'number', step: '0.01' })}
      ${field('防御系数', 'defMod', c.defMod, { type: 'number', step: '0.01' })}
      ${field('策攻系数', 'strat', c.strat, { type: 'number', step: '0.01' })}
    </div>
    <p class="hint">物攻 = 武力 × 攻击系数；防御 = 体质 × 0.75 × 防御系数；策攻 = 智力 × 0.9 × 策攻系数。</p>
  </div>

  <div class="db-sec"><h3>可选武器 / 不可进入地形</h3>
    <div class="grid">
      <div>${chips('可持武器', 'weapons', c.weapons, Object.values(WEAPONS).map((w) => ({ value: w.key, label: w.name })))}</div>
      <div>${chips('禁止进入', 'block', c.block, terrainKeys, '只能填地形 key（forest / hill …）')}</div>
    </div>
  </div>

  <div class="db-sec"><h3>转职关系</h3>
    <div class="grid">
      <div>${chips('可转为', 'promote', c.promote, classKeys)}</div>
      <div>${chips('来自', 'from', c.from, classKeys)}</div>
    </div>
  </div>

  <div class="db-sec"><h3>每级解锁技能</h3>
    <div class="rows" id="unlockRows">
      ${(c.unlock || []).map((u, i) => `
        <div class="row" data-i="${i}">
          <span class="hint">Lv</span><input type="number" data-unlock="lv" data-i="${i}" value="${u.lv || 1}" min="1" />
          <select data-unlock="skillId" data-i="${i}">${skillOptions(u.skillId)}</select>
          <button class="row-del" data-del="${i}">×</button>
        </div>`).join('')}
    </div>
    <div class="footer-bar" style="position:static;border:none;padding:6px 0;background:none">
      <button class="btn small" id="addUnlock">＋ 加一条解锁</button>
      <span class="hint">武将等级达到后自动习得，和武将自带的技能合并。</span>
    </div>
  </div>`;
}

// ---------- 技能 ----------
function skillForm(s) {
  const classKeys = db.classes.map((c) => ({ value: c.key, label: c.name }));
  const statusOpts = [{ value: '', label: '（无）' }, ...Object.entries(STATUS).map(([k, v]) => ({ value: k, label: `${v.name}（${k}）` }))];
  const elOpts = Object.values(ELEMENTS).map((e) => ({ value: e.key, label: `${e.glyph} ${e.name}·${e.cat}` }));
  return `
  <div class="db-sec"><h3>基础</h3>
    <div class="grid">
      ${field('ID', 'id', s.id, { disabled: true })}
      ${field('key', 'key', s.key)}
      ${field('名称', 'name', s.name)}
      ${selectField('八卦分类', 'element', s.element, elOpts)}
      ${selectField('类型', 'kind', s.kind, Object.entries(kindLabel).map(([v, l]) => ({ value: v, label: `${l}（${v}）` })))}
      ${selectField('等级', 'tier', s.tier, [{ value: 0, label: '辅助（不分级）' }, { value: 1, label: '初级' }, { value: 2, label: '中级' }, { value: 3, label: '高级' }, { value: 4, label: '超级' }])}
      ${field('解锁等级', 'lv', s.lv, { type: 'number', step: '1' })}
      ${selectField('目标', 'target', s.target, [{ value: 'enemy', label: '敌人' }, { value: 'ally', label: '友军' }, { value: 'self', label: '自己' }])}
    </div>
  </div>

  <div class="db-sec"><h3>数值</h3>
    <div class="grid">
      ${field('精力消耗', 'mp', s.mp, { type: 'number', step: '1' })}
      ${field('伤害倍率', 'power', s.power, { type: 'number', step: '0.05' })}
      ${field('附加状态概率', 'chance', s.chance, { type: 'number', step: '0.05' })}
      ${field('持续回合', 'turns', s.turns, { type: 'number', step: '1' })}
      ${field('射程（辅助技）', 'reach', s.reach, { type: 'number', step: '1' })}
      ${field('半径（范围技）', 'radius', s.radius, { type: 'number', step: '1' })}
      ${field('吸血比例', 'drain', s.drain, { type: 'number', step: '0.1' })}
      ${selectField('附加状态', 'status', s.status, statusOpts, '伤害技按等级给概率')}
    </div>
  </div>

  <div class="db-sec"><h3>可用兵种</h3>
    ${chips('兵种（不选 = any 全部）', 'classes', Array.isArray(s.classes) ? s.classes : [], classKeys, '留空表示任何兵种都能用')}
  </div>

  <div class="db-sec"><h3>复合状态（减益 / 增益）</h3>
    <div class="rows" id="statusRows">
      ${(s.statuses || []).map((x, i) => `
        <div class="row">
          <select data-status="id" data-i="${i}">${statusOpts.map((o) => `<option value="${o.value}" ${o.value === x.id ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>
          <span class="hint">概率</span><input type="number" step="0.05" data-status="chance" data-i="${i}" value="${x.chance ?? ''}" placeholder="默认" />
          <span class="hint">强度</span><input type="number" step="0.05" data-status="mag" data-i="${i}" value="${x.mag ?? ''}" placeholder="默认" />
          <button class="row-del" data-delstatus="${i}">×</button>
        </div>`).join('')}
    </div>
    <div class="footer-bar" style="position:static;border:none;padding:6px 0;background:none">
      <button class="btn small" id="addStatus">＋ 加一条状态</button>
    </div>
    ${field('备注', 'note', s.note, { type: 'textarea' })}
  </div>`;
}

// ---------- 武将 / 敌将 ----------
const STATS = [['wu', '武力'], ['zhi', '智力'], ['ti', '体质'], ['min', '敏捷'], ['xing', '幸运'], ['le', '乐观']];

function heroForm(h) {
  return `
  <div class="db-sec"><h3>基础</h3>
    <div class="grid">
      ${field('ID', 'id', h.id, { disabled: true })}
      ${field('key', 'key', h.key)}
      ${field('姓名', 'name', h.name)}
      ${selectField('兵种', 'cls', h.cls, db.classes.map((c) => ({ value: c.key, label: `${c.name}（${c.key}）` })))}
      ${field('等级', 'lv', h.lv, { type: 'number', step: '1' })}
      ${selectField('主将', 'leader', h.leader ? '1' : '0', [{ value: '0', label: '否' }, { value: '1', label: '是' }], '主角由引擎单独补 leader，这里只影响名录里标星')}
    </div>
    ${field('列传', 'bio', h.bio, { type: 'textarea' })}
    <p class="hint">出生位置不在这里填——去「战局 zj」页，按每张战局单独摆。</p>
  </div>

  <div class="db-sec"><h3>六维</h3>
    <div class="grid">
      ${STATS.map(([k, l]) => field(l, `stat.${k}`, h.stat?.[k], { type: 'number', step: '1' })).join('')}
    </div>
    <p class="hint">乐观是隐藏属性，只影响信心上限。初始兵种 + Lv20 才能转职，实际转职门槛在 config.js。</p>
  </div>

  <div class="db-sec"><h3>自带技能</h3>
    ${chips('技能', 'skills', h.skills, db.skills.map((s) => ({ value: s.id, label: `${s.name}` })), '再加上兵种的「每级解锁」，就是实战会的全部技能')}
  </div>

  ${bagSection(h)}
  `;
}

function enemyForm(e) {
  return `
  <div class="db-sec"><h3>基础</h3>
    <div class="grid">
      ${field('ID', 'id', e.id, { disabled: true })}
      ${field('key', 'key', e.key)}
      ${field('名称', 'name', e.name)}
      ${selectField('兵种', 'cls', e.cls, db.classes.map((c) => ({ value: c.key, label: `${c.name}（${c.key}）` })))}
      ${field('等级', 'lv', e.lv, { type: 'number', step: '1' })}
      ${selectField('主将', 'leader', e.leader ? '1' : '0', [{ value: '0', label: '否' }, { value: '1', label: '是' }], '敌方主将被击破即胜，可以给 BOSS 打开')}
    </div>
    ${field('简介', 'bio', e.bio, { type: 'textarea' })}
    <p class="hint">敌将 ID 从 dj101 起（dj001-0xx 是道具，避开不混）。摆到哪张战局，去「战局 zj」页的敌方出生点工具。</p>
  </div>

  <div class="db-sec"><h3>六维</h3>
    <div class="grid">
      ${STATS.map(([k, l]) => field(l, `stat.${k}`, e.stat?.[k], { type: 'number', step: '1' })).join('')}
    </div>
  </div>

  <div class="db-sec"><h3>自带技能</h3>
    ${chips('技能', 'skills', e.skills, db.skills.map((s) => ({ value: s.id, label: `${s.name}` })), '和兵种的「每级解锁」合并')}
  </div>

  ${bagSection(e)}
  `;
}

function bagSection(h) {
  return `
  <div class="db-sec"><h3>道具栏</h3>
    <div class="rows" id="bagRows">
      ${(h.bag || []).map((b, i) => `
        <div class="row">
          <select data-bag="itemId" data-i="${i}">${itemOptions(b.itemId)}</select>
          <input type="number" step="1" min="0" data-bag="count" data-i="${i}" value="${b.count ?? 1}" />
          <button class="row-del" data-delbag="${i}">×</button>
        </div>`).join('')}
    </div>
    <div class="footer-bar" style="position:static;border:none;padding:6px 0;background:none">
      <button class="btn small" id="addBag">＋ 加一件道具</button>
    </div>
  </div>`;
}

// ---------- 装备 / 道具 ----------
function itemForm(it) {
  return `
  <div class="db-sec"><h3>基础</h3>
    <div class="grid">
      ${field('ID', 'id', it.id, { disabled: true })}
      ${field('key', 'key', it.key)}
      ${field('名称', 'name', it.name)}
      ${selectField('种类', 'kind', it.kind, [{ value: 'equip', label: '装备（zb）' }, { value: 'item', label: '道具（dj）' }])}
      ${selectField('装备位', 'slot', it.slot, [{ value: '', label: '（无）' }, { value: 'weapon', label: '武器' }, { value: 'armor', label: '护甲' }, { value: 'mount', label: '坐骑' }, { value: 'trinket', label: '饰品' }])}
      ${selectField('对应武器', 'weapon', it.weapon, [{ value: '', label: '（非武器）' }, ...Object.values(WEAPONS).map((w) => ({ value: w.key, label: w.name }))])}
      ${field('默认可叠数量', 'count', it.count ?? 1, { type: 'number', step: '1' })}
    </div>
    <div class="grid">
      ${field('攻击加成', 'atk', it.atk, { type: 'number', step: '1' })}
      ${field('防御加成', 'def', it.def, { type: 'number', step: '1' })}
      ${field('移动加成', 'mov', it.mov, { type: 'number', step: '1' })}
    </div>
    ${field('说明', 'desc', it.desc, { type: 'textarea' })}
  </div>`;
}

// ---------- 战局编辑器 ----------
const SIDE_NAME = { shu: '己方', wei: '敌方' };

/** 山门通道 ↔ 文本（x,y,名称[,目标 key] 一行一条） */
const channelsText = (m) =>
  (m.channels || []).map((c) => `${c.x},${c.y},${c.name}${c.to ? `,${c.to}` : ''}`).join('\n');

/** 章节敌将构成 ↔ 文本（名称 | 兵种 | 数量 | 主将0/1 | x,y x,y … 一行一队） */
const forcesText = (m) => (m.forces || []).map((f) => [
  f.name, f.cls, f.count ?? 1, f.leader ? 1 : 0,
  (f.place || []).map((p) => `${p.x},${p.y}`).join(' '),
].join(' | ')).join('\n');

function parseForces(text) {
  return String(text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split('|').map((s) => s.trim());
      if (!parts[0] || !parts[1]) return null;
      const place = (parts[4] || '').split(/[\s;；]+/).map((p) => {
        const [x, y] = p.split(/[,，]/).map(Number);
        return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
      }).filter(Boolean);
      return {
        name: parts[0],
        cls: parts[1],
        count: Math.max(1, Number(parts[2]) || 1),
        leader: String(parts[3] || '') === '1',
        place,
      };
    })
    .filter(Boolean);
}

function parseChannels(text) {  return String(text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(/[,，]/).map((s) => s.trim());
      const x = Number(parts[0]);
      const y = Number(parts[1]);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !parts[2]) return null;
      return { x, y, name: parts[2], to: parts[3] || '' };
    })
    .filter(Boolean);
}

function renderMapEditor(m) {
  const chars = Object.keys(TERRAIN);
  const pane = $('dbPane');
  const w = m.rows[0].length;
  const h = m.rows.length;
  deployOf(m, 'shu');
  deployOf(m, 'wei');

  pane.innerHTML = `
    <h2>${esc(m.name)} <span class="pill">${m.id}</span></h2>
    <div class="db-sec"><h3>战局属性</h3>
      <div class="grid">
        ${field('ID', 'id', m.id, { disabled: true })}
        ${field('key', 'key', m.key, { hint: '引擎用：灵山是 lingshan' })}
        ${field('战局名', 'name', m.name)}
        ${field('回合上限', 'maxTurns', m.maxTurns, { type: 'number', step: '1' })}
        ${field('宽（列）', 'colsCount', w, { type: 'number', step: '1' })}
        ${field('高（行）', 'rowCount', h, { type: 'number', step: '1' })}
        ${field('章节 key', 'chapter', m.chapter, { hint: '第一章填 ch1；普通战局空着' })}
        ${field('节 key', 'section', m.section, { hint: 'ch1s1…ch1s6；河图按这个进' })}
        ${field('副标题', 'subtitle', m.subtitle)}
      </div>
      ${field('简介', 'intro', m.intro, { type: 'textarea' })}
    </div>

    <div class="db-sec"><h3>地形笔刷</h3>
      <div class="palette" id="palette">
        ${chars.map((ch) => {
          const t = TERRAIN[ch];
          return `<button class="pal-btn ${mapTool.kind === 'terrain' && mapBrush === ch ? 'on' : ''}" data-ch="${ch}">
            <span class="pal-sw" style="background:${t.color}"></span>${esc(t.name)} <code>${ch}</code>
          </button>`;
        }).join('')}
      </div>
      <p class="hint">左键落笔，按住拖动连续刷；右键擦成平地。</p>
    </div>

    <div class="db-sec"><h3>出生点工具</h3>
      <div class="map-wrap">
        <canvas id="mapCanvas"></canvas>
        <div class="map-side">
          ${spawnToolBox(m, 'shu')}
          ${spawnToolBox(m, 'wei')}
          <p class="hint mono" id="mapInfo"></p>
        </div>
      </div>
    </div>

    <div class="db-sec"><h3>山道与妖兽</h3>
      <label class="field"><span>山道通道（每行 x,y,名称[,目标战局 key]）</span>
        <textarea id="chText" class="mono" rows="6">${esc(channelsText(m))}</textarea>
        <em class="hint">踩上去换图的写目标 key（如 lingshan_foot）；不写就是封着的山口。格子地形要刷成「山道 p」。</em>
      </label>
      <div class="grid">
        <label class="field"><span>妖兽池（逗号分隔）</span><input id="beastPool" type="text" value="${esc((m.beasts?.pool || []).join('，'))}" /></label>
        <label class="field"><span>每名出战者的妖兽数</span><input id="beastPer" type="number" step="0.5" value="${esc(m.beasts?.perParty ?? '')}" /></label>
        <label class="field"><span>妖兽等级系数</span><input id="beastLv" type="number" step="0.1" value="${esc(m.beasts?.lvScale ?? '')}" /></label>
      </div>
      <em class="hint">填了妖兽池的战局，敌方在开战时按队伍等级 / 出战人数现场生成，不用预先摆 spawns。</em>
    </div>

    <div class="db-sec"><h3>敌将构成（章节战役）</h3>
      <label class="field"><span>每行：名称 | 兵种 | 数量 | 主将(0/1) | 出场格 x,y</span>
        <textarea id="foeText" class="mono" rows="8">${esc(forcesText(m))}</textarea>
        <em class="hint">主将死=胜利，必须有一队标 1。出场格留空就从敌方出生区顺排；兵种写 classes 的 key（infantry / archer / spy …）。</em>
      </label>
    </div>

    <div class="db-sec"><h3>原始字符行（可直接改）</h3>
      <div class="rows">
        ${m.rows.map((r, i) => `<div class="row"><span class="hint">${pad(i + 1)}</span><input class="mono" data-row="${i}" value="${esc(r)}" style="flex:1" /></div>`).join('')}
      </div>
    </div>

    <div class="footer-bar">
      <button class="btn" id="btnDup">复制一份</button>
      <button class="btn danger" id="btnDel">删除这条</button>
    </div>`;

  bindPane(m);
  pane.querySelectorAll('[data-row]').forEach((input) => {
    input.addEventListener('change', () => {
      m.rows[Number(input.dataset.row)] = input.value;
      renderAll();
    });
  });
  // 山道通道与妖兽配置：直接写回战局记录（保存时会一起进 db.json）
  const chText = $('chText');
  chText?.addEventListener('change', () => {
    m.channels = parseChannels(chText.value);
    mapMsg = `通道 ${m.channels.length} 处`;
    refreshToolUI(m);
    drawMap(m);
    renderList();
  });
  const foeText = $('foeText');
  foeText?.addEventListener('change', () => {
    m.forces = parseForces(foeText.value);
    mapMsg = `敌将 ${m.forces.reduce((s, f) => s + f.count, 0)} 人`;
  });
  const ensureBeasts = () => {    if (!m.beasts) m.beasts = { pool: [], perParty: 2, lvScale: 1, cls: 'beast', skills: ['weibi'] };
    return m.beasts;
  };
  $('beastPool')?.addEventListener('change', () => {
    const pool = $('beastPool').value.split(/[,，、\s]+/).map((s) => s.trim()).filter(Boolean);
    if (!pool.length) { m.beasts = null; return; }
    ensureBeasts().pool = pool;
  });
  $('beastPer')?.addEventListener('change', () => {
    const v = Number($('beastPer').value);
    ensureBeasts().perParty = Number.isFinite(v) && v > 0 ? v : 2;
  });
  $('beastLv')?.addEventListener('change', () => {
    const v = Number($('beastLv').value);
    ensureBeasts().lvScale = Number.isFinite(v) && v > 0 ? v : 1;
  });
  pane.querySelectorAll('.pal-btn[data-ch]').forEach((b) => {
    b.addEventListener('click', () => {
      mapBrush = b.dataset.ch;
      mapTool = { kind: 'terrain', side: mapTool.side, mode: 'paint' };
      refreshToolUI(m);
      drawMap(m);
    });
  });
  // 出生点工具：刷区域 / 擦区域 / 铺满 / 清空
  pane.querySelectorAll('[data-zone]').forEach((b) => {
    b.addEventListener('click', () => {
      const side = b.dataset.zone;
      const act = b.dataset.act;
      const grid = deployOf(m, side);
      if (act === 'paint' || act === 'erase') {
        mapTool = { kind: 'deploy', side, mode: act };
        refreshToolUI(m);
        return;
      }
      const fill = act === 'fill' ? '1' : '0';
      m.deploy[side] = grid.map((row) => row.replace(/[01]/g, fill));
      mapTool = { kind: 'deploy', side, mode: act === 'fill' ? 'erase' : 'paint' };
      refreshToolUI(m);
      drawMap(m);
      renderList();
    });
  });
  // 选人：选了谁，再去画布点格子
  pane.querySelectorAll('[data-pick]').forEach((row) => {
    row.addEventListener('click', () => {
      const side = row.dataset.side;
      spawnSel[side] = row.dataset.pick;
      mapTool = { kind: 'unit', side, mode: 'place' };
      refreshToolUI(m);
      drawMap(m);
    });
  });
  // 列表上的 ×：撤走这个人
  pane.querySelectorAll('[data-unplace]').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const side = b.dataset.side;
      m.spawns[side] = spawnsOf(m, side).filter((s) => s.ref !== b.dataset.unplace);
      mapMsg = `撤走 ${unitName(side, b.dataset.unplace)}`;
      renderAll();
    });
  });

  $('btnDel').addEventListener('click', () => {
    if (!confirm(`确认删除战局 ${m.id} ${m.name}？`)) return;
    const list = db.maps;
    list.splice(list.indexOf(m), 1);
    sel.maps = list[0]?.id || null;
    renderAll();
  });
  $('btnDup').addEventListener('click', () => {
    const copy = JSON.parse(JSON.stringify(m));
    copy.id = nextId(db.maps, 'zj');
    copy.key = `${copy.key}_copy`;
    copy.name = `${copy.name}（副本）`;
    db.maps.push(copy);
    sel.maps = copy.id;
    renderAll();
  });

  // 宽高变化时补齐 / 裁剪
  pane.querySelector('[data-path="colsCount"]').addEventListener('change', (e) => {
    const nw = Math.max(4, Math.min(40, Number(e.target.value) || 16));
    m.rows = m.rows.map((r) => (r.length < nw ? r + '.'.repeat(nw - r.length) : r.slice(0, nw)));
    trimSpawns(m);
    renderAll();
  });
  pane.querySelector('[data-path="rowCount"]').addEventListener('change', (e) => {
    const nh = Math.max(4, Math.min(40, Number(e.target.value) || 12));
    const nw = m.rows[0].length;
    while (m.rows.length < nh) m.rows.push('.'.repeat(nw));
    if (m.rows.length > nh) m.rows.length = nh;
    trimSpawns(m);
    renderAll();
  });

  drawMap(m);
}

function trimSpawns(m) {
  const w = m.rows[0].length;
  const h = m.rows.length;
  for (const side of ['shu', 'wei']) {
    m.spawns[side] = spawnsOf(m, side).filter((s) => s.x >= 0 && s.y >= 0 && s.x < w && s.y < h);
    deployOf(m, side);
  }
}

function spawnToolBox(m, side) {
  const units = unitTableOf(side);
  const placed = spawnsOf(m, side);
  const zone = zoneCount(m, side);
  const onZone = mapTool.kind === 'deploy' && mapTool.side === side;
  const rows = units.map((u) => {
    const at = placed.find((s) => s.ref === u.id);
    const on = mapTool.kind === 'unit' && mapTool.side === side && spawnSel[side] === u.id;
    return `<div class="unit-row${on ? ' on' : ''}${at ? ' at' : ''}" data-pick="${u.id}" data-side="${side}">
      <span class="idtag">${u.id}</span><b>${esc(u.name)}</b>
      <small>${esc(u.cls)} · Lv${u.lv}</small>
      <span class="pos">${at ? `(${at.x},${at.y})` : '未放置'}</span>
      ${at ? `<button class="row-del" data-unplace="${u.id}" data-side="${side}" title="撤走">×</button>` : ''}
    </div>`;
  }).join('');
  return `<div class="tool-box">
    <h4>${SIDE_NAME[side]}出生点 <span class="hint">区域 ${zone} 格</span></h4>
    <div class="palette">
      <button class="pal-btn ${onZone && mapTool.mode === 'paint' ? 'on' : ''}" data-zone="${side}" data-act="paint"><span class="pal-sw" style="background:${side === 'shu' ? '#4aa0c8' : '#b45a4a'}"></span>刷区域</button>
      <button class="pal-btn ${onZone && mapTool.mode === 'erase' ? 'on' : ''}" data-zone="${side}" data-act="erase"><span class="pal-sw" style="background:#2b303a"></span>擦区域</button>
      <button class="pal-btn" data-zone="${side}" data-act="fill">铺满全图</button>
      <button class="pal-btn" data-zone="${side}" data-act="clear">清空</button>
    </div>
    <p class="hint">区域只是浮在地形上的一层，不改地形。先刷区域，再点下面的名字，最后点地图格子放默认出场位置；再点同一格就撤走。</p>
    <div class="unit-list">${rows}</div>
  </div>`;
}

/** 只更新工具的选中态，不整页重绘（拖动刷地形时不打断） */
function refreshToolUI(m) {
  const pane = $('dbPane');
  pane.querySelectorAll('.pal-btn[data-ch]').forEach((b) => {
    b.classList.toggle('on', mapTool.kind === 'terrain' && b.dataset.ch === mapBrush);
  });
  pane.querySelectorAll('[data-zone]').forEach((b) => {
    const on = mapTool.kind === 'deploy' && mapTool.side === b.dataset.zone && b.dataset.act === mapTool.mode;
    b.classList.toggle('on', on);
  });
  pane.querySelectorAll('[data-pick]').forEach((row) => {
    row.classList.toggle('on', mapTool.kind === 'unit' && row.dataset.side === mapTool.side && row.dataset.pick === spawnSel[row.dataset.side]);
  });
}

function drawMap(m) {
  const cv = $('mapCanvas');
  if (!cv) return;
  const CELL = 26;
  const cols = m.rows[0].length;
  const rows = m.rows.length;
  cv.width = cols * CELL;
  cv.height = rows * CELL;
  const ctx = cv.getContext('2d');

  const inMap = (x, y) => y >= 0 && y < rows && x >= 0 && x < cols;
  const setTerrain = (x, y, ch) => {
    if (!inMap(x, y)) return;
    m.rows[y] = m.rows[y].slice(0, x) + ch + m.rows[y].slice(x + 1);
  };
  const setZone = (side, x, y, on) => {
    if (!inMap(x, y)) return;
    const grid = deployOf(m, side);
    grid[y] = grid[y].slice(0, x) + (on ? '1' : '0') + grid[y].slice(x + 1);
  };
  let drawing = false;

  const redraw = () => {
    // 地形
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const t = TERRAIN[m.rows[y][x]] || TERRAIN['.'];
        ctx.fillStyle = t.color;
        ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.strokeRect(x * CELL + 0.5, y * CELL + 0.5, CELL, CELL);
      }
    }
    // 出生点区域：浮在地形上的一层，不改地形字符
    const zones = { shu: deployOf(m, 'shu'), wei: deployOf(m, 'wei') };
    for (const side of ['shu', 'wei']) {
      const fill = side === 'shu' ? 'rgba(90,190,235,0.28)' : 'rgba(220,110,80,0.28)';
      const line = side === 'shu' ? 'rgba(150,226,255,0.55)' : 'rgba(255,175,150,0.55)';
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if (zones[side][y]?.[x] !== '1') continue;
          ctx.fillStyle = fill;
          ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
          ctx.strokeStyle = line;
          ctx.strokeRect(x * CELL + 1.5, y * CELL + 1.5, CELL - 3, CELL - 3);
        }
      }
    }
    // 已摆好的人
    for (const side of ['shu', 'wei']) {
      for (const s of spawnsOf(m, side)) {
        const picked = mapTool.kind === 'unit' && mapTool.side === side && spawnSel[side] === s.ref;
        ctx.fillStyle = side === 'shu' ? '#c2452f' : '#3f7fd6';
        ctx.beginPath();
        ctx.arc(s.x * CELL + CELL / 2, s.y * CELL + CELL / 2, CELL * 0.34, 0, Math.PI * 2);
        ctx.fill();
        if (picked) {
          ctx.strokeStyle = '#ffe9a8';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.lineWidth = 1;
        }
        ctx.fillStyle = '#fff';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText((unitName(side, s.ref) || '?').slice(0, 1), s.x * CELL + CELL / 2, s.y * CELL + CELL / 2);
      }
    }
    const info = $('mapInfo');
    if (info) {
      const tool = mapTool.kind === 'terrain'
        ? `地形 ${TERRAIN[mapBrush]?.name || mapBrush}（${mapBrush}）`
        : mapTool.kind === 'deploy'
          ? `${SIDE_NAME[mapTool.side]}区域 · ${mapTool.mode === 'erase' ? '擦除' : '落笔'}`
          : `摆人 · ${SIDE_NAME[mapTool.side]} ${unitName(mapTool.side, spawnSel[mapTool.side]) || '（先点列表选人）'}`;
      info.textContent = [
        `画布 ${cols}×${rows}`,
        tool,
        `区域 己${zoneCount(m, 'shu')}/敌${zoneCount(m, 'wei')}`,
        `摆放 己${spawnsOf(m, 'shu').length}/敌${spawnsOf(m, 'wei').length}`,
        mapMsg,
      ].filter(Boolean).join(' · ');
    }
  };

  const toCell = (e) => {
    const r = cv.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) * (cols * CELL / r.width)) / CELL);
    const y = Math.floor(((e.clientY - r.top) * (rows * CELL / r.height)) / CELL);
    return { x, y };
  };

  const clickUnit = (x, y) => {
    const side = mapTool.side;
    const ref = spawnSel[side];
    const spawns = spawnsOf(m, side);
    if (!ref) {
      mapMsg = '先在右边列表里点一个名字';
      return;
    }
    const hit = spawns.find((s) => s.x === x && s.y === y);
    if (hit && hit.ref === ref) {
      m.spawns[side] = spawns.filter((s) => s !== hit);
      mapMsg = `撤走 ${unitName(side, ref)}`;
      renderAll();
      return;
    }
    const unit = unitTableOf(side).find((u) => u.id === ref);
    if (!canEnterTerrain(unit?.cls, TERRAIN[m.rows[y]?.[x]])) {
      mapMsg = `${unit?.name || ref} 进不了 ${TERRAIN[m.rows[y]?.[x]]?.name || '这格'}地形`;
      redraw();
      return;
    }
    // 同一格只站一个人：先清掉占着这格的人
    m.spawns[side] = spawns.filter((s) => s.ref !== ref && !(s.x === x && s.y === y));
    m.spawns[side].push({ ref, x, y });
    const zoneGrid = deployOf(m, side);
    const outside = zoneCount(m, side) > 0 && zoneGrid[y]?.[x] !== '1';
    mapMsg = `${unitName(side, ref)} → (${x},${y})${outside ? '（不在出生点区域里，开战会吸附到区域内）' : ''}`;
    renderAll();
  };

  cv.onmousedown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const { x, y } = toCell(e);
    if (!inMap(x, y)) return;
    if (mapTool.kind === 'terrain') {
      drawing = true;
      setTerrain(x, y, mapBrush);
    } else if (mapTool.kind === 'deploy') {
      drawing = true;
      setZone(mapTool.side, x, y, mapTool.mode !== 'erase');
    } else {
      clickUnit(x, y);
      return;
    }
    redraw();
  };
  cv.onmousemove = (e) => {
    if (!drawing) return;
    const { x, y } = toCell(e);
    if (!inMap(x, y)) return;
    if (mapTool.kind === 'terrain') setTerrain(x, y, mapBrush);
    else if (mapTool.kind === 'deploy') setZone(mapTool.side, x, y, mapTool.mode !== 'erase');
    redraw();
  };
  window.onmouseup = () => {
    if (!drawing) return;
    drawing = false;
    renderAll(); // 松手后再刷列表，拖动期间不动 DOM
  };
  cv.oncontextmenu = (e) => {
    e.preventDefault();
    const { x, y } = toCell(e);
    if (!inMap(x, y)) return;
    if (mapTool.kind === 'deploy') setZone(mapTool.side, x, y, false);
    else setTerrain(x, y, '.');
    redraw();
  };
  redraw();
}

// ---------- 校验 ----------
function renderCheck() {
  const issues = [];
  const dup = (arr, label) => {
    const seen = new Map();
    for (const it of arr) seen.set(it.id, (seen.get(it.id) || 0) + 1);
    for (const [id, n] of seen) if (n > 1) issues.push([`${label} ID 重复：${id} ×${n}`, 'bad']);
    const keys = new Map();
    for (const it of arr) keys.set(it.key, (keys.get(it.key) || 0) + 1);
    for (const [k, n] of keys) if (n > 1) issues.push([`${label} key 重复：${k} ×${n}`, 'bad']);
  };
  const dj = tables().enemies;
  dup(db.classes, '兵种');
  dup(db.skills, '技能');
  dup(db.heroes, '武将');
  dup(dj, '敌将');
  dup(db.items, '装备道具');
  dup(db.maps, '战局');

  const classKeys = new Set(db.classes.map((c) => c.key));
  const skillIds = new Set(db.skills.map((s) => s.id));
  const itemIds = new Set(db.items.map((i) => i.id));
  const weaponKeys = new Set(Object.keys(WEAPONS));
  const statusKeys = new Set(Object.keys(STATUS));
  const heroIds = new Set(db.heroes.map((h) => h.id));
  const enemyIds = new Set(dj.map((h) => h.id));

  for (const c of db.classes) {
    for (const p of c.promote || []) if (!classKeys.has(p)) issues.push([`兵种 ${c.id} 的转职目标不存在：${p}`, 'bad']);
    for (const p of c.from || []) if (!classKeys.has(p)) issues.push([`兵种 ${c.id} 的来源不存在：${p}`, 'bad']);
    for (const w of c.weapons || [c.weapon]) if (!weaponKeys.has(w)) issues.push([`兵种 ${c.id} 的武器不存在：${w}`, 'bad']);
    for (const u of c.unlock || []) if (!skillIds.has(u.skillId)) issues.push([`兵种 ${c.id} 解锁了不存在的技能：${u.skillId}`, 'bad']);
  }
  for (const s of db.skills) {
    if (!ELEMENTS[s.element]) issues.push([`技能 ${s.id} 的八卦分类无效：${s.element}`, 'bad']);
    if (s.status && !statusKeys.has(s.status)) issues.push([`技能 ${s.id} 的主状态无效：${s.status}`, 'bad']);
    for (const x of s.statuses || []) if (!statusKeys.has(x.id)) issues.push([`技能 ${s.id} 的复合状态无效：${x.id}`, 'bad']);
    if (Array.isArray(s.classes)) {
      for (const k of s.classes) if (!classKeys.has(k)) issues.push([`技能 ${s.id} 绑定了不存在的兵种：${k}`, 'warn']);
    }
  }
  for (const [label, list] of [['武将', db.heroes], ['敌将', dj]]) {
    for (const h of list) {
      if (!classKeys.has(h.cls)) issues.push([`${label} ${h.id} 的兵种不存在：${h.cls}`, 'bad']);
      for (const sid of h.skills || []) if (!skillIds.has(sid)) issues.push([`${label} ${h.id} 的技能不存在：${sid}`, 'bad']);
      for (const b of h.bag || []) if (!itemIds.has(b.itemId)) issues.push([`${label} ${h.id} 的道具不存在：${b.itemId}`, 'bad']);
    }
  }
  for (const m of db.maps) {
    const w = m.rows[0]?.length || 0;
    const h = m.rows.length || 0;
    m.rows.forEach((r, i) => {
      if (r.length !== w) issues.push([`战局 ${m.id} 第 ${i + 1} 行长度 ${r.length} ≠ ${w}`, 'bad']);
      for (const ch of r) if (!TERRAIN[ch]) issues.push([`战局 ${m.id} 第 ${i + 1} 行有未知地形字符「${ch}」`, 'bad']);
    });

    for (const side of ['shu', 'wei']) {
      const label = `${m.id} ${SIDE_NAME[side]}`;
      const list = m.spawns?.[side] || [];
      const seen = new Set();
      for (const s of list) {
        const ids = side === 'shu' ? heroIds : enemyIds;
        if (!ids.has(s.ref)) issues.push([`战局 ${label} 的出生点指向不存在的${side === 'shu' ? '武将' : '敌将'}：${s.ref}`, 'bad']);
        if (s.x < 0 || s.y < 0 || s.x >= w || s.y >= h) {
          issues.push([`战局 ${label} 的 ${s.ref} 出生点 (${s.x},${s.y}) 出界`, 'bad']);
          continue;
        }
        const k = `${s.x},${s.y}`;
        if (seen.has(k)) issues.push([`战局 ${label} 有两个人摆在 (${s.x},${s.y})`, 'bad']);
        seen.add(k);
        const unit = (side === 'shu' ? db.heroes : dj).find((u) => u.id === s.ref);
        const t = TERRAIN[m.rows[s.y][s.x]];
        if (unit && t && !canEnterTerrain(unit.cls, t)) {
          issues.push([`战局 ${label} 的 ${unit.name} 站在 ${t.name} 上，开战就挪不动`, 'warn']);
        }
      }

      const zone = m.deploy?.[side];
      if (Array.isArray(zone) && zone.length) {
        if (zone.length !== h) issues.push([`战局 ${label} 出生点区域 ${zone.length} 行，地形 ${h} 行`, 'bad']);
        zone.forEach((r, i) => {
          if (r.length !== w) issues.push([`战局 ${label} 出生点区域第 ${i + 1} 行长度 ${r.length} ≠ ${w}`, 'bad']);
          for (let x = 0; x < r.length; x++) {
            if (r[x] !== '1') continue;
            const t = TERRAIN[m.rows[i]?.[x]];
            if (t?.key === 'peak') issues.push([`战局 ${label} 区域包含高山 (${x},${i})，没人进得去`, 'warn']);
          }
        });
      }
    }

    // 山门通道：不能出界、要踩在山道上、目标战局要存在
    const mapKeys = new Set(db.maps.map((x) => x.key));
    for (const c of m.channels || []) {
      if (c.x < 0 || c.y < 0 || c.x >= w || c.y >= h) {
        issues.push([`战局 ${m.id} 的「${c.name}」标在 (${c.x},${c.y})，出界了`, 'bad']);
        continue;
      }
      const t = TERRAIN[m.rows[c.y][c.x]];
      if (t?.key !== 'trail') issues.push([`战局 ${m.id} 的「${c.name}」站在${t?.name || '未知地形'}上，应该是山道 p`, 'warn']);
      if (c.to && !mapKeys.has(c.to)) issues.push([`战局 ${m.id} 的「${c.name}」指向不存在的战局 ${c.to}`, 'bad']);
    }
    // 妖兽配置
    if (m.beasts) {
      if (!Array.isArray(m.beasts.pool) || !m.beasts.pool.length) issues.push([`战局 ${m.id} 开了妖兽配置却没有妖兽池`, 'bad']);
      if (!(Number(m.beasts.perParty) > 0)) issues.push([`战局 ${m.id} 的妖兽倍数不是正数`, 'warn']);
      if (!(Number(m.beasts.lvScale) > 0)) issues.push([`战局 ${m.id} 的妖兽等级系数不是正数`, 'warn']);
    }

    // 章节战役：敌将构成
    if (m.section) {
      const clsKeys = new Set(db.classes.map((c) => c.key));
      const fo = Array.isArray(m.forces) ? m.forces : [];
      if (!fo.length) issues.push([`章节战局 ${m.id}（${m.section}）没有敌将构成`, 'bad']);
      if (fo.length && !fo.some((f) => f.leader)) issues.push([`章节战局 ${m.id} 没有标主将（leader=1），击破主将没法判胜`, 'bad']);
      let total = 0;
      for (const f of fo) {
        total += Number(f.count) || 1;
        if (!clsKeys.has(f.cls)) issues.push([`章节战局 ${m.id} 的「${f.name}」兵种 ${f.cls} 不存在`, 'bad']);
        for (const p of f.place || []) {
          if (p.x < 0 || p.y < 0 || p.x >= w || p.y >= h) issues.push([`章节战局 ${m.id} 的「${f.name}」出场格 (${p.x},${p.y}) 出界`, 'bad']);
        }
      }
      const zoneCount = (m.deploy?.wei || []).join('').split('1').length - 1;
      const placed = fo.every((f) => (f.place || []).length >= (f.count || 1));
      if (total && !placed && total > zoneCount) {
        issues.push([`章节战局 ${m.id} 的敌将 ${total} 人，敌方出生区只有 ${zoneCount} 格`, 'warn']);
      }
    }
  }
  const shu = db.heroes.length;
  const wei = dj.length;
  if (!db.heroes.some((h) => h.leader)) issues.push(['我方没有设置主将（leader）', 'warn']);
  if (!dj.some((h) => h.leader)) issues.push(['敌将里没有主将（leader），击破主将这类胜负判定用不上', 'warn']);

  $('dbPane').innerHTML = `
    <h2>数据校验</h2>
    <p class="hint">我方 ${shu} 人 / 敌将 ${wei} 个 · 兵种 ${db.classes.length} · 技能 ${db.skills.length} · 装备道具 ${db.items.length} · 战局 ${db.maps.length}</p>
    <div class="check-list">
      ${issues.length
        ? issues.map(([t, k]) => `<div class="check-item ${k}">${esc(t)}</div>`).join('')
        : '<div class="check-item">没发现问题，可以保存。ID / key 唯一，引用都在。</div>'}
    </div>`;
}

// ---------- 新建 ----------
function newItemRecord(kind) {
  const list = tableOf('items');
  const isEquip = kind === 'equip';
  const id = nextId(list, isEquip ? 'zb' : 'dj');
  const rec = {
    id, key: id, name: isEquip ? '新装备' : '新道具',
    kind: isEquip ? 'equip' : 'item', slot: isEquip ? 'weapon' : '',
    weapon: '', atk: 0, def: 0, mov: 0, count: 1, desc: '',
  };
  list.push(rec);
  sel.items = id;
  renderAll();
}

function newRecord() {
  if (tab === 'check') return;
  const list = tableOf(tab);
  if (tab === 'items') return newItemRecord('item');
  const prefix = prefixOf(tab);
  const id = nextId(list, prefix);
  let rec;
  if (tab === 'classes') {
    rec = { id, key: id, name: '新兵种', tier: 1, weapon: 'dagger', weapons: ['dagger'], pattern: 'cross', mov: 3, atkMod: 1, defMod: 1, strat: 1, promote: [], from: [], block: [], desc: '', unlock: [] };
  } else if (tab === 'skills') {
    rec = { id, key: id, name: '新技能', element: 'gen', kind: 'damage', tier: 1, lv: 3, classes: 'any', mp: 5, power: 0.9, chance: 0, turns: 2, reach: 2, radius: 0, drain: 0, status: '', statuses: [], target: 'enemy', note: '' };
  } else if (tab === 'heroes') {
    rec = { id, key: id, name: '新武将', cls: db.classes[0]?.key || 'infantry', lv: 1, leader: false, stat: { wu: 10, zhi: 10, ti: 10, min: 10, xing: 10, le: 10 }, bio: '', skills: [], bag: [] };
  } else if (tab === 'enemies') {
    rec = { id, key: id, name: '新敌将', cls: db.classes[0]?.key || 'scout', lv: 1, leader: false, stat: { wu: 12, zhi: 8, ti: 12, min: 10, xing: 10, le: 10 }, bio: '', skills: [], bag: [] };
  } else if (tab === 'maps') {
    const src = db.maps[0];
    const w = src?.rows[0]?.length || 16;
    const h = src?.rows.length || 12;
    rec = {
      id, key: id, name: '新战局', intro: '', maxTurns: 60,
      rows: Array.from({ length: h }, () => '.'.repeat(w)),
      // 新战局不带任何人：要谁自己摆
      deploy: { shu: [], wei: [] },
      spawns: { shu: [], wei: [] },
    };
    mapTool = { kind: 'terrain', side: 'shu', mode: 'paint' };
    mapMsg = '';
  }
  list.push(rec);
  sel[tab] = id;
  renderAll();
}

// ---------- 保存 / 载入 ----------
async function save() {
  const status = $('dbStatus');
  status.textContent = '保存中…';
  status.className = 'db-status';
  try {
    const res = await fetch('/api/db', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(db) });
    const json = await res.json();
    if (!res.ok || json.error) throw new Error(json.error || res.status);
    const c = json.counts;
    status.textContent = `已保存 · 兵种 ${c.classes} / 技能 ${c.skills} / 武将 ${c.heroes} / 敌将 ${c.dj ?? '-'} / 装备道具 ${c.items} / 战局 ${c.maps}`;
    status.className = 'db-status ok';
  } catch (e) {
    status.textContent = `保存失败：${e.message}（用 python tools/serve.py 启动才带接口）`;
    status.className = 'db-status err';
  }
}

async function load() {
  const status = $('dbStatus');
  try {
    const res = await fetch('/api/db', { cache: 'no-store' });
    if (!res.ok) throw new Error(res.status);
    db = await res.json();
    if (!Array.isArray(db.dj)) db.dj = [];
    status.textContent = `已载入 · 兵种 ${db.classes.length} / 技能 ${db.skills.length} / 武将 ${db.heroes.length} / 敌将 ${db.dj.length} / 装备道具 ${db.items.length} / 战局 ${db.maps.length}`;
    status.className = 'db-status ok';
    renderAll();
  } catch (e) {
    status.textContent = `载入失败：${e.message}。请用 python tools/serve.py 打开本页。`;
    status.className = 'db-status err';
  }
}

// ---------- 事件 ----------
$('dbTabs').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tab]');
  if (!b) return;
  tab = b.dataset.tab;
  mapMsg = '';
  [...$('dbTabs').children].forEach((x) => x.classList.toggle('on', x === b));
  renderAll();
});
$('btnSave').addEventListener('click', save);
$('btnReload').addEventListener('click', () => { if (confirm('放弃未保存的修改，重新从服务器载入？')) load(); });
$('btnReset').addEventListener('click', async () => {
  if (!confirm('恢复成默认档案（data/db.orig.json）？当前修改会丢。')) return;
  const res = await fetch('/api/db/reset', { method: 'POST', body: '{}' });
  const json = await res.json().catch(() => ({}));
  if (json.reset) load();
  else $('dbStatus').textContent = '恢复失败';
});
$('btnNew').addEventListener('click', newRecord);
$('dbSearch').addEventListener('input', (e) => { search = e.target.value; renderList(); });
$('btnExport').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'db.json';
  a.click();
  URL.revokeObjectURL(a.href);
});
$('btnImport').addEventListener('click', () => $('fileInput').click());
$('fileInput').addEventListener('change', async (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  try {
    const json = JSON.parse(await f.text());
    if (!json.classes || !json.skills) throw new Error('缺少 classes / skills');
    db = json;
    if (!Array.isArray(db.dj)) db.dj = [];
    renderAll();
    $('dbStatus').textContent = '已导入到内存，记得点保存';
  } catch (err) {
    $('dbStatus').textContent = `导入失败：${err.message}`;
    $('dbStatus').className = 'db-status err';
  }
});

// 表单里的动态行：解锁 / 状态 / 背包
$('dbPane').addEventListener('click', (e) => {
  const addUnlock = e.target.id === 'addUnlock';
  const addStatus = e.target.id === 'addStatus';
  const addBag = e.target.id === 'addBag';
  const delUnlock = e.target.dataset.del;
  const delStatus = e.target.dataset.delstatus;
  const delBag = e.target.dataset.delbag;
  if (!addUnlock && !addStatus && !addBag && delUnlock == null && delStatus == null && delBag == null) return;

  const list = tableOf(tab);
  const item = list.find((x) => x.id === sel[tab]);
  if (!item) return;
  if (addUnlock) item.unlock = [...(item.unlock || []), { lv: 20, skillId: db.skills[0]?.id }];
  if (addStatus) item.statuses = [...(item.statuses || []), { id: 'atkDown', chance: '', mag: '' }];
  if (addBag) item.bag = [...(item.bag || []), { itemId: db.items[0]?.id, count: 1 }];
  if (delUnlock != null) item.unlock.splice(Number(delUnlock), 1);
  if (delStatus != null) item.statuses.splice(Number(delStatus), 1);
  if (delBag != null) item.bag.splice(Number(delBag), 1);
  renderAll();
});
$('dbPane').addEventListener('change', (e) => {
  const t = e.target;
  const list = tableOf(tab);
  const item = list.find((x) => x.id === sel[tab]);
  if (!item) return;
  if (t.dataset.unlock) {
    const i = Number(t.dataset.i);
    const v = t.dataset.unlock === 'lv' ? Number(t.value) : t.value;
    item.unlock[i][t.dataset.unlock] = v;
  }
  if (t.dataset.status) {
    const i = Number(t.dataset.i);
    const key = t.dataset.status;
    const v = key === 'id' ? t.value : t.value === '' ? '' : Number(t.value);
    if (v === '' || v === null) delete item.statuses[i][key];
    else item.statuses[i][key] = v;
  }
  if (t.dataset.bag) {
    const i = Number(t.dataset.i);
    item.bag[i][t.dataset.bag] = t.dataset.bag === 'count' ? Number(t.value) : t.value;
  }
  // 主将用字符串编辑，写回布尔
  if (t.dataset.path === 'leader') item.leader = t.value === '1';
});

function renderAll() {
  renderList();
  renderPane();
}

load();

// 快捷键
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    save();
  }
});
