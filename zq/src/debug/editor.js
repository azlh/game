// 调试台：直接编辑 data/db.json
// ID 规则：bz 兵种 / jn 技能 / zb 装备 / dj 道具 / wj 武将 / zj 战局，三位数
import { TERRAIN } from '../config.js?v=35';
import { WEAPONS, PATTERNS } from '../data/classes.js?v=35';
import { ELEMENTS, TIER_NAME } from '../data/skills.js?v=35';
import { STATUS } from '../engine/status.js?v=35';

const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(3, '0');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let db = null;
let tab = 'classes';
const sel = { classes: null, skills: null, heroes: null, items: null, maps: null };
let mapBrush = '.';
let spawnHeroId = '';
let search = '';

// ---------- 小工具 ----------
const kindLabel = { damage: '伤害', heal: '回血', mp: '回精力', buff: '增益', debuff: '减益', cleanse: '驱散', utility: '特殊' };

function tableOf(t) {
  return db[{ classes: 'classes', skills: 'skills', heroes: 'heroes', items: 'items', maps: 'maps' }[t]];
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

function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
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
      ? `${it.faction === 'shu' ? '我方' : '敌方'} · ${it.cls} · Lv${it.lv}`
      : tab === 'skills'
        ? `${ELEMENTS[it.element]?.name || it.element} · ${TIER_NAME[it.tier] || '辅助'} · MP${it.mp}`
        : tab === 'classes'
          ? `T${it.tier} · ${it.weapon} · ${it.pattern}`
          : tab === 'items'
            ? `${it.kind === 'equip' ? '装备' : '道具'} ${it.slot || ''}`
            : `${it.maxTurns} 回合 · ${it.rows?.length}×${it.rows?.[0]?.length || 0}`;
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
    sel[tab] = list[Math.max(0, i - 1)]?.id || null;
    renderAll();
  });
  $('btnDup').addEventListener('click', () => {
    const copy = JSON.parse(JSON.stringify(item));
    copy.id = nextId(list, prefixOf(tab));
    copy.key = `${copy.key}_copy`;
    copy.name = `${copy.name}（副本）`;
    list.push(copy);
    sel[tab] = copy.id;
    renderAll();
  });
}

function prefixOf(t) {
  return { classes: 'bz', skills: 'jn', heroes: 'wj', items: '', maps: 'zj' }[t];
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

// ---------- 武将 ----------
function heroForm(h) {
  const stats = [['wu', '武力'], ['zhi', '智力'], ['ti', '体质'], ['min', '敏捷'], ['xing', '幸运'], ['le', '乐观']];
  return `
  <div class="db-sec"><h3>基础</h3>
    <div class="grid">
      ${field('ID', 'id', h.id, { disabled: true })}
      ${field('key', 'key', h.key)}
      ${field('姓名', 'name', h.name)}
      ${selectField('阵营', 'faction', h.faction, [{ value: 'shu', label: '我方（蜀）' }, { value: 'wei', label: '敌方（魏）' }])}
      ${selectField('兵种', 'cls', h.cls, db.classes.map((c) => ({ value: c.key, label: `${c.name}（${c.key}）` })))}
      ${field('等级', 'lv', h.lv, { type: 'number', step: '1' })}
      ${field('出生 X', 'x', h.x, { type: 'number', step: '1' })}
      ${field('出生 Y', 'y', h.y, { type: 'number', step: '1' })}
      ${selectField('主将', 'leader', h.leader ? '1' : '0', [{ value: '0', label: '否' }, { value: '1', label: '是' }])}
    </div>
    ${field('列传', 'bio', h.bio, { type: 'textarea' })}
  </div>

  <div class="db-sec"><h3>六维</h3>
    <div class="grid">
      ${stats.map(([k, l]) => field(l, `stat.${k}`, h.stat?.[k], { type: 'number', step: '1' })).join('')}
    </div>
    <p class="hint">乐观是隐藏属性，只影响信心上限。初始兵种 + Lv20 才能转职，实际转职门槛在 config.js。</p>
  </div>

  <div class="db-sec"><h3>自带技能</h3>
    ${chips('技能', 'skills', h.skills, db.skills.map((s) => ({ value: s.id, label: `${s.name}` })), '再加上兵种的「每级解锁」，就是实战会的全部技能')}
  </div>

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
function renderMapEditor(m) {
  const chars = Object.keys(TERRAIN);
  const pane = $('dbPane');
  pane.innerHTML = `
    <h2>${esc(m.name)} <span class="pill">${m.id}</span></h2>
    <div class="db-sec"><h3>战局属性</h3>
      <div class="grid">
        ${field('ID', 'id', m.id, { disabled: true })}
        ${field('key', 'key', m.key)}
        ${field('战局名', 'name', m.name)}
        ${field('回合上限', 'maxTurns', m.maxTurns, { type: 'number', step: '1' })}
        ${field('宽（列）', 'colsCount', m.rows[0].length, { type: 'number', step: '1' })}
        ${field('高（行）', 'rowCount', m.rows.length, { type: 'number', step: '1' })}
      </div>
      ${field('简介', 'intro', m.intro, { type: 'textarea' })}
    </div>

    <div class="db-sec"><h3>地形笔刷</h3>
      <div class="palette" id="palette">
        ${chars.map((ch) => {
          const t = TERRAIN[ch];
          return `<button class="pal-btn ${mapBrush === ch ? 'on' : ''}" data-ch="${ch}">
            <span class="pal-sw" style="background:${t.color}"></span>${esc(t.name)} <code>${ch}</code>
          </button>`;
        }).join('')}
      </div>
      <p class="hint">左键落笔，按住拖动可连续刷；右键擦成平地。</p>
      <div class="map-wrap" style="margin-top:8px">
        <canvas id="mapCanvas"></canvas>
        <div>
          <div class="field" style="margin-bottom:8px">
            <span>出生点工具</span>
            <select id="spawnHero">${['<option value="">（关闭）</option>', ...db.heroes.map((h) => `<option value="${h.id}">${esc(h.name)}（${h.id}）</option>`)].join('')}</select>
          </div>
          <p class="hint">选一个武将，再点格子 = 改他的出生点。</p>
          <p class="hint mono" id="mapInfo"></p>
        </div>
      </div>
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
  $('spawnHero').addEventListener('change', (e) => { spawnHeroId = e.target.value; drawMap(m); });
  pane.querySelectorAll('[data-row]').forEach((input) => {
    input.addEventListener('change', () => {
      m.rows[Number(input.dataset.row)] = input.value;
      drawMap(m);
    });
  });
  pane.querySelectorAll('.pal-btn').forEach((b) => {
    b.addEventListener('click', () => {
      mapBrush = b.dataset.ch;
      pane.querySelectorAll('.pal-btn').forEach((x) => x.classList.toggle('on', x === b));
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
    const w = Math.max(4, Math.min(40, Number(e.target.value) || 16));
    m.rows = m.rows.map((r) => (r.length < w ? r + '.'.repeat(w - r.length) : r.slice(0, w)));
    renderAll();
  });
  pane.querySelector('[data-path="rowCount"]').addEventListener('change', (e) => {
    const h = Math.max(4, Math.min(40, Number(e.target.value) || 12));
    const w = m.rows[0].length;
    while (m.rows.length < h) m.rows.push('.'.repeat(w));
    if (m.rows.length > h) m.rows.length = h;
    renderAll();
  });

  drawMap(m);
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

  const paint = (x, y) => {
    if (y < 0 || y >= rows || x < 0 || x >= cols) return;
    m.rows[y] = m.rows[y].slice(0, x) + mapBrush + m.rows[y].slice(x + 1);
  };
  let drawing = false;

  const redraw = () => {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const t = TERRAIN[m.rows[y][x]] || TERRAIN['.'];
        ctx.fillStyle = t.color;
        ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.strokeRect(x * CELL + 0.5, y * CELL + 0.5, CELL, CELL);
      }
    }
    // 出生点
    for (const h of db.heroes) {
      if (!Number.isFinite(h.x) || !Number.isFinite(h.y)) continue;
      ctx.fillStyle = h.faction === 'shu' ? '#c2452f' : '#3f7fd6';
      ctx.beginPath();
      ctx.arc(h.x * CELL + CELL / 2, h.y * CELL + CELL / 2, CELL * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(h.name.slice(0, 1), h.x * CELL + CELL / 2, h.y * CELL + CELL / 2);
    }
    const info = $('mapInfo');
    if (info) info.textContent = `画布 ${cols}×${rows} · 笔刷 ${TERRAIN[mapBrush]?.name || mapBrush}（${mapBrush}）`;
  };

  const toCell = (e) => {
    const r = cv.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) * (cols * CELL / r.width)) / CELL);
    const y = Math.floor(((e.clientY - r.top) * (rows * CELL / r.height)) / CELL);
    return { x, y };
  };

  cv.onmousedown = (e) => {
    e.preventDefault();
    const { x, y } = toCell(e);
    if (spawnHeroId) {
      const h = db.heroes.find((k) => k.id === spawnHeroId);
      if (h) { h.x = x; h.y = y; }
    } else {
      drawing = true;
      paint(x, y);
    }
    redraw();
  };
  cv.onmousemove = (e) => {
    if (drawing) {
      const { x, y } = toCell(e);
      paint(x, y);
      redraw();
    }
  };
  window.onmouseup = () => { drawing = false; };
  cv.oncontextmenu = (e) => {
    e.preventDefault();
    const { x, y } = toCell(e);
    if (y >= 0 && y < rows && x >= 0 && x < cols) {
      m.rows[y] = m.rows[y].slice(0, x) + '.' + m.rows[y].slice(x + 1);
      redraw();
    }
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
  dup(db.classes, '兵种');
  dup(db.skills, '技能');
  dup(db.heroes, '武将');
  dup(db.items, '装备道具');
  dup(db.maps, '战局');

  const classKeys = new Set(db.classes.map((c) => c.key));
  const skillIds = new Set(db.skills.map((s) => s.id));
  const itemIds = new Set(db.items.map((i) => i.id));
  const weaponKeys = new Set(Object.keys(WEAPONS));
  const statusKeys = new Set(Object.keys(STATUS));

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
  for (const h of db.heroes) {
    if (!classKeys.has(h.cls)) issues.push([`武将 ${h.id} 的兵种不存在：${h.cls}`, 'bad']);
    for (const sid of h.skills || []) if (!skillIds.has(sid)) issues.push([`武将 ${h.id} 的技能不存在：${sid}`, 'bad']);
    for (const b of h.bag || []) if (!itemIds.has(b.itemId)) issues.push([`武将 ${h.id} 的道具不存在：${b.itemId}`, 'bad']);
  }
  for (const m of db.maps) {
    const w = m.rows[0]?.length || 0;
    m.rows.forEach((r, i) => {
      if (r.length !== w) issues.push([`战局 ${m.id} 第 ${i + 1} 行长度 ${r.length} ≠ ${w}`, 'bad']);
      for (const ch of r) if (!TERRAIN[ch]) issues.push([`战局 ${m.id} 第 ${i + 1} 行有未知地形字符「${ch}」`, 'bad']);
    });
    for (const h of db.heroes) {
      if (h.x >= w || h.y >= m.rows.length || h.x < 0 || h.y < 0) {
        issues.push([`武将 ${h.id} 的出生点 (${h.x},${h.y}) 超出战局 ${m.id} 范围`, 'warn']);
      }
    }
  }
  const shu = db.heroes.filter((h) => h.faction === 'shu').length;
  const wei = db.heroes.filter((h) => h.faction === 'wei').length;
  if (!db.heroes.some((h) => h.faction === 'shu' && h.leader)) issues.push(['我方没有设置主将（leader）', 'warn']);
  if (!db.heroes.some((h) => h.faction === 'wei' && h.leader)) issues.push(['敌方没有设置主将（leader）', 'warn']);

  $('dbPane').innerHTML = `
    <h2>数据校验</h2>
    <p class="hint">我方 ${shu} 人 / 敌方 ${wei} 人 · 兵种 ${db.classes.length} · 技能 ${db.skills.length} · 装备道具 ${db.items.length} · 战局 ${db.maps.length}</p>
    <div class="check-list">
      ${issues.length
        ? issues.map(([t, k]) => `<div class="check-item ${k}">${esc(t)}</div>`).join('')
        : '<div class="check-item">没发现问题，可以保存。ID / key 唯一，引用都在。</div>'}
    </div>`;
}

// ---------- 新建 ----------
function newRecord() {
  if (tab === 'check') return;
  const list = tableOf(tab);
  if (tab === 'items') {
    const isEquip = confirm('新建装备（确定）还是道具（取消）？');
    const prefix = isEquip ? 'zb' : 'dj';
    const id = nextId(list, prefix);
    const rec = {
      id, key: id, name: isEquip ? '新装备' : '新道具',
      kind: isEquip ? 'equip' : 'item', slot: isEquip ? 'weapon' : '',
      weapon: '', atk: 0, def: 0, mov: 0, count: 1, desc: '',
    };
    list.push(rec);
    sel.items = id;
    renderAll();
    return;
  }
  const prefix = prefixOf(tab);
  const id = nextId(list, prefix);
  let rec;
  if (tab === 'classes') {
    rec = { id, key: id, name: '新兵种', tier: 1, weapon: 'dagger', weapons: ['dagger'], pattern: 'cross', mov: 3, atkMod: 1, defMod: 1, strat: 1, promote: [], from: [], block: [], desc: '', unlock: [] };
  } else if (tab === 'skills') {
    rec = { id, key: id, name: '新技能', element: 'gen', kind: 'damage', tier: 1, lv: 3, classes: 'any', mp: 5, power: 0.9, chance: 0, turns: 2, reach: 2, radius: 0, drain: 0, status: '', statuses: [], target: 'enemy', note: '' };
  } else if (tab === 'heroes') {
    rec = { id, key: id, name: '新武将', faction: 'shu', cls: db.classes[0]?.key || 'infantry', lv: 1, leader: false, x: 1, y: 1, stat: { wu: 10, zhi: 10, ti: 10, min: 10, xing: 10, le: 10 }, bio: '', skills: [], bag: [] };
  } else if (tab === 'maps') {
    const src = db.maps[0];
    const w = src?.rows[0]?.length || 16;
    const h = src?.rows.length || 12;
    rec = { id, key: id, name: '新战局', intro: '', maxTurns: 60, rows: Array.from({ length: h }, () => '.'.repeat(w)) };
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
    status.textContent = `已保存 · 兵种 ${json.counts.classes} / 技能 ${json.counts.skills} / 武将 ${json.counts.heroes} / 装备道具 ${json.counts.items} / 战局 ${json.counts.maps}`;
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
    status.textContent = `已载入 · 兵种 ${db.classes.length} / 技能 ${db.skills.length} / 武将 ${db.heroes.length} / 装备道具 ${db.items.length} / 战局 ${db.maps.length}`;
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
  // 武将主将用字符串编辑，写回布尔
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






