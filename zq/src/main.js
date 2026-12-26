import { MAPS, LINGSHAN_MAP } from './data/maps.js?v=55';
import { CLASSES } from './data/classes.js?v=55';
import { recalc } from './engine/unit.js?v=55';
import { loadDb } from './data/db.js?v=55';
import { Game } from './engine/state.js?v=55';
import { computePlan } from './engine/ai.js?v=55';
import { Renderer } from './view/renderer.js?v=55';
import { Hud } from './view/hud.js?v=55';
import { Controller } from './view/input.js?v=55';
import { playCombatEvents } from './view/floaters.js?v=55';
import { play } from './engine/audio.js?v=55';
import { Intro } from './view/intro.js?v=55';
import { Story } from './view/story.js?v=55';
import { readAvatar } from './data/portraits.js?v=55';
import { readPlayerName, writePlayerName, applySaveData } from './engine/save.js?v=55';
import { Home } from './view/home.js?v=55';
import { Estate } from './view/estate.js?v=55';
import { TurtleTutorial } from './view/tutorial.js?v=55';
import { doneStep as doneQuestStep } from './data/quests.js?v=55';
import { keymap } from './view/keymap.js?v=55';
import { BattlePrep } from './view/prep.js?v=55';
import { createSystemWindow } from './view/systemWindow.js?v=55';
import { applySettings } from './view/settings.js?v=55';
import { ensureParty, saveParty } from './data/party.js?v=55';
import { loadParty } from './data/party.js?v=55';
import { syncPartyFromUnits, addPartyMember, partyAvgLv } from './data/party.js?v=55';
import { unlockedIds, unlockHero } from './data/rosterUnlock.js?v=55';
import { SHU_UNITS } from './data/roster.js?v=55';
import { SECTIONS, getSection } from './data/chapter1.js?v=55';
import { markCleared as markSectionCleared, markFailed as markSectionFailed, isUnlocked, secState } from './data/chapterState.js?v=55';
import { gainMaterial } from './data/luoshu.js?v=55';
import { siteState, markSeen, markCleared, markFirst } from './data/lingshan.js?v=55';
import { deployCells } from './data/maps.js?v=55';
import { estTalk } from './view/estateTalk.js?v=55';
import { createUnit } from './engine/unit.js?v=55';
import { unlock as unlockAch, addWin } from './data/achievements.js?v=55';
import { PLAYER, ENEMY } from './config.js?v=55';
import { CH1_PACE, enemyLvFor, LEVEL, expNeedOf } from './data/balance.js?v=55';

const canvas = document.getElementById('board');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 先读调试界面保存的 data/db.json，再建局；读不到就用 src/data 里的默认值
const dbLoaded = await loadDb();

// 单实例：重开只重置状态，避免重复绑定事件
const game = new Game(MAPS[0]);
ensureStarterHero();
const renderer = new Renderer(canvas, game);
const hud = new Hud(game, {
  onCommand: (cmd) => ctrl.command(cmd),
  onRestart: () => restart(),
  onEndTurn: () => endTurn(),
  onSystem: () => sysWin.showTab('save'),
  onHome: () => showHome(),
});
const ctrl = new Controller(game, renderer, hud, canvas, {
  onEndTurn: () => endTurn(),
  onRestart: () => restart(),
  onRetreat: () => retreatToEstate(),
});

// ---------- 输入层 / 设置 ----------
keymap.start();
applySettings();

// 迷你地图：鼠标/触屏点在图上，光标跳到对应格子并把镜头移过去
(function bindMinimapJump() {
  const mini = document.getElementById('minimap');
  if (!mini) return;
  const jump = (e) => {
    if (document.body.classList.contains('estate-on')) return;
    if (document.getElementById('app').classList.contains('app-hidden')) return;
    if (!game.map || !game.mapDef) return;
    const r = mini.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const x = Math.max(0, Math.min(game.map.cols - 1, Math.floor(((e.clientX - r.left) / r.width) * game.map.cols)));
    const y = Math.max(0, Math.min(game.map.rows - 1, Math.floor(((e.clientY - r.top) / r.height) * game.map.rows)));
    ctrl.setCursor(x, y);
    play('click');
    e.preventDefault();
    e.stopPropagation();
  };
  mini.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    jump(e);
  });
})();

// ---------- 战斗准备 + 系统窗（全局唯一实例） ----------
const prep = new BattlePrep();
const sysWin = createSystemWindow({
  game,
  onHome: () => showHome(),
  onLoad: (slot, data) => {
    applyLoadedSave(slot, data);
  },
});

ctrl.hooks.onSystem = () => sysWin.showTab('save');
ctrl.hooks.objective = () => game.mapDef?.intro || '击破敌军主将。';

const estate = new Estate({
  game,
  hud,
  renderer,
  sysWin,
  onBattle: (key) => enterLingshan(key),
  onChapter: (id) => enterChapter(id),
  onExit: () => showHome(),
  saveExtra: estateSaveExtra,
  onLoad: (slot, data) => {
    applyLoadedSave(slot, data);
  },
});
sysWin.setEstate(estate);
// 小世界存档：只存「灵山 · 主角一人」，不把上一场的战局和蜀汉武将塞进去
sysWin.setEstateSave(estateSaveExtra);

function estateSaveExtra() {
  const tpl = LINGSHAN_MAP.sides.find((s) => s.faction === 'shu')?.units?.[0] || {};
  const party = loadParty();
  const rec = party.find((r) => r.id === tpl.id) || party[0] || {};
  const unit = {
    ...tpl,
    id: tpl.id || 'hero',
    faction: 'shu',
    name: readPlayerName() || rec.name || tpl.name || '主角',
    cls: rec.cls || tpl.cls,
    lv: rec.lv || tpl.lv || 1,
    stat: rec.stat ? { ...rec.stat } : { ...(tpl.stat || {}) },
    skills: (rec.skills || tpl.skills || []).slice(),
    items: (rec.items || tpl.items || []).map((x) => ({ ...x })),
    avatar: readAvatar() || rec.avatar || null,
    leader: true,
  };
  return {
    mapDef: { id: LINGSHAN_MAP.id, name: LINGSHAN_MAP.name, rows: LINGSHAN_MAP.rows, sides: [{ faction: 'shu', units: [unit] }] },
    mapName: LINGSHAN_MAP.name,
    units: [unit],
    turn: 1,
    phase: 'shu',
    over: null,
    logs: [],
  };
}

/** 读档：按存档里的场景回到战场或小世界 */
function applyLoadedSave(slot, data) {
  if (!applySaveData(game, data)) {
    hud.banner?.('这个存档读不出来', 1400);
    return false;
  }
  renderer.resize();
  if (data.scene === 'estate') {
    const es = data.estate || {};
    if (Number.isFinite(es.cx)) estate.cx = es.cx;
    if (Number.isFinite(es.cy)) estate.cy = es.cy;
    estate.cleared = !!es.cleared;
    inGame = true;
    document.body.classList.remove('intro-on');
    document.getElementById('intro')?.classList.add('hidden');
    document.getElementById('app').classList.remove('app-hidden');
    estate.show(`读取存档 ${slot} · 灵山四合院。`);
  } else {
    estate.hide();
    document.getElementById('app').classList.remove('app-hidden');
    ctrl.reset();
    hud.refresh();
    hud.banner(`读取存档 ${slot} · 第 ${game.turn} 回合`, 1500);
  }
  return true;
}

/** 数据库里不再放调试主将：主角以灵山的开局设定为准，单独补一个 leader */
function ensureStarterHero() {
  if (game.units.some((u) => u.leader)) return;
  const tpl = JSON.parse(JSON.stringify(LINGSHAN_MAP.sides.find((s) => s.faction === 'shu').units[0]));
  tpl.id = tpl.id || 'hero';
  tpl.name = readPlayerName() || tpl.name;
  tpl.avatar = readAvatar();
  tpl.leader = true;
  tpl.x = 3;
  tpl.y = 10;
  const side = game.mapDef.sides.find((s) => s.faction === 'shu');
  if (side) side.units = [...side.units, tpl];
  game.units.push(createUnit(tpl, 'shu'));
}

/** 第一次进游戏：队伍里只有主角（其余武将随剧情解锁，开局一个都不给） */
function seedStarterHero(name = '主角') {
  if (loadParty().length) return;
  saveParty([{
    id: 'hero',
    name: name || '主角',
    cls: 'infantry',
    clsName: '步兵',
    lv: 1,
    exp: 0,
    stat: { wu: 12, zhi: 10, ti: 12, min: 10, xing: 10, le: 12 },
    skills: ['jnl'],
    items: [],
    bio: '从书架底下被卷进小世界的人。',
    avatar: readAvatar() || null,
    affinity: 1,
    traits: ['天选之人'],
  }]);
}

/** 开新档：进度类的东西全清（玩家名、头像、设置留着） */
function wipeRunKeys() {
  const keys = [
    'nz_quests', 'nz_party_v3', 'nz_unlocked', 'nz_luo', 'nz_zhengqi',
    'nz_lingshan', 'nz_bag', 'nz_wins', 'nz_ach', 'nz_favor', 'nz_chapter',
  ];
  for (const k of keys) {
    try { localStorage.removeItem(k); } catch { /* 忽略 */ }
  }
}

/** 队伍记录 → 战场单位定义 */
function unitDefFromRecord(rec, pos, i) {
  return {
    id: rec.id,
    name: rec.name,
    cls: rec.cls,
    lv: rec.lv || 1,
    exp: rec.exp || 0,
    leader: i === 0,
    x: pos.x,
    y: pos.y,
    stat: { ...rec.stat },
    skills: (rec.skills || []).slice(),
    items: (rec.items || []).map((x) => ({ ...x })),
    bio: rec.bio || '',
  };
}

/** 进灵山某张战场前先开战斗准备 */
function enterLingshan(mapKey = 'lingshan_peak') {
  hud.hideOver?.();
  const mapDef = MAPS.find((m) => m.key === mapKey || m.id === mapKey) || MAPS[0];
  const hero = game.units.find((u) => u.leader);
  if (hero) {
    const nm = readPlayerName();
    if (nm) hero.name = nm;
    hero.avatar = readAvatar();
  }
  const all = ensureParty(hero, readAvatar());
  // 出战名单 = 主角 + 已解锁的武将（开局一个都没有）
  const allowed = new Set(['hero', ...unlockedIds()]);
  const party = all.filter((r) => allowed.has(r.id));
  const preset = (mapDef.sides.find((s) => s.faction === 'shu')?.units || []).map((u) => ({ x: u.x, y: u.y }));
  prep.show({
    mapDef,
    party: party.length ? party : all.slice(0, 1),
    capacity: 6,
    positions: preset,
    onSystem: () => sysWin.showTab('save'),
    onRetreat: () => estate.show('灵山还在门外。'),
    onStart: (picked, positions) => startLingshan(mapKey, picked, positions),
  });
}

const BEAST_STAT = { wu: 16, zhi: 8, ti: 15, min: 11, xing: 10, le: 9 };

function shuffled(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 妖兽：等级随队伍、数量 = 出战人数 × 倍数、名字从该战场的池子里随机 */
function makeBeasts(mapDef, picked) {
  const cfg = mapDef.beasts;
  if (!cfg) return [];
  const avg = picked.reduce((s, r) => s + (r.lv || 1), 0) / Math.max(1, picked.length);
  const lv = Math.max(1, Math.round(avg * (cfg.lvScale || 1)));
  const n = Math.max(1, Math.round(picked.length * (cfg.perParty || 2)));
  const cells = shuffled(deployCells(mapDef, 'wei') || []);
  const out = [];
  for (let i = 0; i < n; i++) {
    const pos = cells[i] || { x: 3, y: 3 };
    out.push({
      id: `yao${i + 1}`,
      name: cfg.pool[Math.floor(Math.random() * cfg.pool.length)],
      cls: cfg.cls || 'beast',
      lv,
      x: pos.x,
      y: pos.y,
      stat: { ...BEAST_STAT },
      skills: (cfg.skills || ['weibi']).slice(),
      items: [],
      bio: '灵山上的妖兽，靠吞吃小世界的强者气息长大。',
    });
  }
  return out;
}

function startLingshan(mapKey, picked, positions) {
  const mapDef = MAPS.find((m) => m.key === mapKey || m.id === mapKey) || MAPS[0];
  const units = picked.map((rec, i) => unitDefFromRecord(rec, positions[i] || { x: 2, y: 2 }, i));
  const enemies = mapDef.beasts
    ? makeBeasts(mapDef, picked)
    : (mapDef.sides.find((s) => s.faction === 'wei')?.units || []).map((u) => ({ ...u }));
  const def = {
    ...mapDef,
    // 灵山战场：妖兽清空也不结算，留在图上采材料、走山道；要离开走「退却」或山门通道
    holdOnClear: !!mapDef.beasts,
    sides: [
      { faction: 'shu', units },
      { faction: 'wei', units: enemies },
    ],
  };
  lingshanCleared = false;
  lastOver = null;
  lastChannelKey = '';
  game.loadMap(def);
  // 联调用：?weak=1 妖兽活力压到 1、我方拉成血牛，方便验证「妖兽清空后战局不结束」
  if (adminEntry && /[?&]weak=1/.test(location.search)) {
    game.units.forEach((u) => {
      if (u.faction === 'shu') { u.maxHp = 999; u.hp = 999; }
      else { u.maxHp = 1; u.hp = 1; }
    });
  }
  document.getElementById('app').classList.remove('app-hidden');
  document.body.classList.remove('estate-on');
  renderer.resize();
  renderer.centerOn(units[0]?.x ?? 2, units[0]?.y ?? 2);
  ctrl.reset();
  hud.refresh();
  inGame = true;
  unlockAch('ach001');
  markSeen(mapKey);
  hud.banner(`${def.name} · 战局开始`, 1200);
  // 第一次上灵山：神龟在场边当军师（不是武将，不参战）
  if (TurtleTutorial.needed()) {
    if (!tut) tut = new TurtleTutorial({ game });
    setTimeout(() => tut.start(), 900);
  } else {
    tut?.finish();
  }
  // 灵山脚第一次下来：神龟说清这里的凶险，然后直接把人拽回小世界
  if (mapKey === 'lingshan_foot' && !siteState('lingshan_foot').first) {
    markFirst('lingshan_foot');
    setTimeout(() => {
      const lines = [
        { who: 'sg', text: '到灵山脚了。离仙顶远，正气到这儿已经淡了——你感觉得到吧？' },
        { who: 'sg', text: '正气淡，压不住的东西就多。山脚的妖兽比仙顶还多一半，等级也更高。' },
        { who: 'sg', text: '第一次不打了，我把你拽回去。下次想下来，从大门直接走就是。' },
        { who: null, text: '（一阵天旋地转，神龟把主角卷回了小世界的庭院。）' },
      ];
      estTalk.show(lines, () => retreatToEstate());
    }, 1400);
  }
}
// ---------- 第一章 · 战国：六节主线战役 ----------
const FOE_STAT = (lv) => ({
  wu: 8 + Math.round(lv * 1.2), zhi: 8 + lv, ti: 6 + lv,
  min: 8 + lv, xing: 8 + lv, le: 8 + lv,
});
const ALLY_STAT = (lv) => ({
  wu: 9 + lv, zhi: 10 + lv * 2, ti: 10 + lv * 2,
  min: 9 + lv, xing: 9 + lv, le: 12 + lv,
});

/** 这一节是不是「戚继光已到手」的营救版（只对 1.1 有意义） */
function isRescueRun(sec) {
  return !!(sec?.rescue && unlockedIds().includes(sec.rescue.req));
}

/** 敌将：按节里的 forces 造人；boss 会高两级、属性更硬 */
function buildChapterFoes(sec, mapDef, rescue) {
  const avg = Math.max(1, partyAvgLv());
  // 等级只在 balance.js 的节奏表里定：节内基准 + 玩家刷过头时的追级（最多 +2）
  const baseLv = enemyLvFor(sec.id, avg);
  const cells = shuffled(deployCells(mapDef, 'wei') || []);
  const out = [];
  let n = 0;
  // 敌将构成以数据档案（战局记录 forces）为准，调试台可以改；JS 里的只是兜底
  const forces = mapDef.forces?.length ? mapDef.forces : (sec.forces || []);
  forces.forEach((f, fi) => {
    for (let i = 0; i < (f.count || 1); i++) {
      const leader = !!f.leader && i === 0;
      let spot = f.place?.[i];
      if (rescue && fi === 0 && i === 0 && sec.rescue?.near) spot = sec.rescue.near;
      if (!spot) spot = cells[n] || { x: 3 + (n % 4), y: 3 + Math.floor(n / 4) };
      n++;
      // 主将比列兵高 1~2 级（早期节压力小，1.3 之后主将 +2）
      const leaderBump = leader ? ((CH1_PACE[sec.id]?.enemyLv ?? 0) >= 4 ? 2 : 1) : 0;
      const lv = Math.max(1, baseLv + leaderBump);
      const stat = FOE_STAT(lv);
      if (leader) for (const k of Object.keys(stat)) stat[k] += 2;
      out.push({
        id: `dj_${sec.id}_${n}`,
        name: f.name,
        cls: f.cls,
        lv,
        leader,
        x: spot.x,
        y: spot.y,
        stat,
        skills: [],
        items: [],
        bio: leader ? `${sec.battle}的敌方主将。` : `${sec.battle}的敌军。`,
      });
    }
  });
  // 兜底：没有主将的话，敌军不会因「主将阵亡」判负，所以第一个顶上
  if (out.length && !out.some((u) => u.leader)) out[0].leader = true;
  return out;
}

/** 河图点某一节：先开战斗准备 */
function enterChapter(sectionId) {
  const sec = getSection(sectionId);
  if (!sec) return;
  if (!isUnlocked(SECTIONS, sec.id)) {
    hud.banner('河图上这一节还没亮。', 1500);
    return;
  }
  if (sec.req && !unlockedIds().includes(sec.req)) {
    const need = SHU_UNITS.find((u) => u.id === sec.req);
    estTalk.show([
      { who: 'lm', text: `这一节得带着${need?.name || '那个人'}同行，不然连门都进不去。` },
      { who: 'lm', text: '先把前头那一节走完。' },
    ]);
    return;
  }
  const mapDef = MAPS.find((m) => m.key === sec.mapKey || m.id === sec.mapKey);
  if (!mapDef) {
    estTalk.show([
      { who: 'lm', text: `${sec.battle}的战场还没有铺开，河图上只有一团雾。` },
      { who: 'lm', text: '先把手边这一节走完。雾散了，路自己会显出来。' },
    ]);
    return;
  }
  hud.hideOver?.();
  const hero = game.units.find((u) => u.leader);
  if (hero) {
    const nm = readPlayerName();
    if (nm) hero.name = nm;
    hero.avatar = readAvatar();
  }
  const all = ensureParty(hero, readAvatar());
  const allowed = new Set(['hero', ...unlockedIds()]);
  const party = all.filter((r) => allowed.has(r.id));
  const zone = deployCells(mapDef, 'shu') || [];
  chapterStoryLock = false;
  chapterAlly = null;
  prep.show({
    mapDef,
    party: party.length ? party : all.slice(0, 1),
    capacity: 6,
    positions: zone.slice(0, 6),
    onSystem: () => sysWin.showTab('save'),
    onRetreat: () => estate.show('河图上的光还亮着。'),
    onStart: (picked, positions) => startChapter(sec, mapDef, picked, positions),
  });
}

function startChapter(sec, mapDef, picked, positions) {
  const rescue = isRescueRun(sec);
  const units = picked.map((rec, i) => unitDefFromRecord(rec, positions[i] || { x: 2, y: 2 }, i));

  // 友军 NPC：算我方，但不能操控；死了这一节就失败
  let allyDef = null;
  if (sec.ally) {
    const a = sec.ally;
    const pos = rescue ? (sec.rescue.pos || a.pos) : a.pos;
    allyDef = {
      id: a.id, name: a.name, cls: a.cls, lv: a.lv,
      x: pos.x, y: pos.y,
      stat: ALLY_STAT(a.lv),
      skills: [], items: [],
      npc: true,
      bio: a.bio || '',
    };
    units.push(allyDef);
  }

  const enemies = buildChapterFoes(sec, mapDef, rescue);
  const def = {
    ...mapDef,
    chapter: sec.id,
    sides: [
      { faction: 'shu', units },
      { faction: 'wei', units: enemies },
    ],
  };
  lastOver = null;
  lastChannelKey = '';
  game.loadMap(def);

  // 友军血量按节里的设定压下来（「只剩一口气」的那种）
  if (allyDef) {
    const ally = game.units.find((u) => u.id === allyDef.id);
    const hp = rescue ? (sec.rescue.hp || 40) : (sec.ally.hp || 20);
    if (ally) ally.hp = Math.max(1, Math.min(ally.maxHp, hp));
    chapterAlly = { id: allyDef.id, name: allyDef.name };
  }

  document.getElementById('app').classList.remove('app-hidden');
  document.body.classList.remove('estate-on');
  renderer.resize();
  renderer.centerOn(units[0]?.x ?? 2, units[0]?.y ?? 2);
  ctrl.reset();
  hud.refresh();
  inGame = true;
  unlockAch('ach001');
  hud.banner(`${sec.no} ${sec.title} · ${sec.battle}`, 1400);
  // 联调：?admin=1&ch=ch1s2&win=1 / &lose=1 —— 真正开战后 1 秒直接判胜 / 判负，走一遍真实结算
  if (autoWinOnce || autoLoseOnce) {
    const result = autoWinOnce ? PLAYER : ENEMY;
    autoWinOnce = false;
    autoLoseOnce = false;
    setTimeout(() => {
      if (game.over) return;
      game.over = result;
      game.emit('over', result);
    }, 1000);
  }
  setTimeout(() => {
    if (game.over) return;
    estTalk.show([
      { who: null, text: `${sec.year}，${sec.battle}。` },
      { who: null, text: sec.brief },
      { who: null, text: `目标：${sec.aim}` },
      ...(rescue ? [{ who: null, text: sec.rescue.text }] : []),
    ]);
  }, 700);
}

/** 友军阵亡即判负（要在 cleanup 把它删掉之后靠引用判断） */
game.on('change', () => {
  if (!chapterAlly || game.over || !game.mapDef?.chapter) return;
  const alive = game.units.some((u) => u.id === chapterAlly.id && u.hp > 0);
  if (alive) return;
  const name = chapterAlly.name;
  chapterAlly = null;
  game.over = 'lose';
  game.pushLog(`${name}阵亡，这一节失败`, 'kill');
  game.emit('over', 'lose');
});

/** 经验结算：战斗经验在打的时候就加了，这里补「通关结算经验」（数值见 data/balance.js） */
function grantChapterExp(sec, won) {
  const mine = game.units.filter((u) => u.faction === PLAYER && !u.npc && u.hp > 0);
  const pace = CH1_PACE[sec.id];
  // 输了不给通关经验；但 1.1 这种剧情必败节给一份「剧情经验」（只给第一次，重刷失败不再给）
  const st = secState(sec.id);
  const clearExp = won
    ? (pace?.clearExp || 0)
    : ((st.failed || st.cleared) ? 0 : (pace?.failExp || 0));
  if (clearExp) for (const u of mine) game.addExp(u, clearExp);
  // 友军 NPC 只是客串，不写回队伍（即使它能被操控）
  syncPartyFromUnits(game.units.filter((u) => u.faction === PLAYER && !u.npc));
  const hero = mine.find((u) => u.leader) || mine[0];
  return hero ? { name: hero.name, lv: hero.lv, exp: clearExp } : null;
}

/** 战后招募：按节里的 reward.recruit 把武将拉进队伍并解锁 */
function recruitFromSection(sec) {
  const id = sec.reward?.recruit;
  if (!id) return null;
  const base = SHU_UNITS.find((u) => u.id === id);
  if (!base) return null;
  // 招募等级跟随队伍：取「队伍平均」和「这一节友军等级」里高的那个，封顶在 balance 的等级上限
  const lv = Math.min(LEVEL.hardCap, Math.max(1, Math.round(partyAvgLv()), sec.ally?.lv || 1));
  addPartyMember(base, lv, null);
  unlockHero(id);
  return base.name;
}

/** 章节战役打完：胜负各自的故事与推进 */
async function chapterReturn() {
  const sec = getSection(game.mapDef?.chapter);
  if (!sec || chapterStoryLock) return;
  chapterStoryLock = true;
  const won = game.over === PLAYER;
  await sleep(900);
  hud.hideOver?.();
  const heroInfo = grantChapterExp(sec, won);
  chapterAlly = null;

  if (won) {
    markSectionCleared(sec.id);
    const who = recruitFromSection(sec);
    const lines = [
      { who: null, text: '———' },
      ...sec.winText.map((t) => ({ who: null, text: t })),
    ];
    if (who) lines.push({ who: null, text: `${who} 加入队伍。（出战名单里已可选）` });
    lines.push({ who: null, text: `当前：${heroInfo?.name || '主角'} Lv.${heroInfo?.lv || 1}。` });
    if (sec.id === 'ch1s6') lines.push({ who: 'lm', text: '第一章 · 战国，走完了。天数值进了一格。' });
    estTalk.show(lines, () => {
      chapterStoryLock = false;
      estate.show(wonBanner(sec));
    });
    return;
  }

  // 1.1 的必死局：剧情失败也算「有结果」，1.2 照样开
  if (sec.id === 'ch1s1' && !secState(sec.id).cleared) {
    markSectionFailed(sec.id);
    estTalk.show([
      ...sec.loseText.map((t) => ({ who: null, text: t })),
      { who: 'lm', text: '这一格记成「未救」。路还要往前走——1.2 已经亮了。' },
      { who: 'lm', text: '等你结识戚继光，再回来点它一次，吴起才有救。' },
    ], () => {
      chapterStoryLock = false;
      estate.show('郢都一战失手 · 河图翻到了 1.2。');
    });
    return;
  }

  estTalk.show([
    ...sec.loseText.map((t) => ({ who: null, text: t })),
    { who: null, text: '（这一节可以再打一次。）', choices: [
      { label: '再打一次', then: [{ run: () => { chapterStoryLock = false; enterChapter(sec.id); } }, { close: true }] },
      { label: '回四合院', then: [{ run: () => { chapterStoryLock = false; estate.show(`${sec.no} 未过 · 河图还亮着。`); } }, { close: true }] },
    ] },
  ]);
}

function wonBanner(sec) {
  return `${sec.no} ${sec.title} 已过 · ${sec.battle}`;
}

/** 灵山打完了就回宅院 */
let lastOver = null;
let heroCls = null;
let tut = null;
let lastChannelKey = '';
let lingshanCleared = false;   // 本次灵山战斗是否已经结算过「妖兽清空」
let chapterAlly = null;      // 当前这一节的友军 NPC（死了就判负）
let chapterStoryLock = false;
let autoWinOnce = false;    // ?admin=1&ch=…&win=1：真正开战后直接判胜（联调用，不影响正常对局）
let autoLoseOnce = false;   // ?admin=1&ch=…&lose=1：同上，判负

/** 战场「撤退」：离开战场，回灵山四合院 */function retreatToEstate() {
  hud.hideOver?.();
  tut?.finish();
  ctrl?.clearSelection?.();
  ctrl?.setBusy?.(false);
  inGame = false;
  estate.show('撤回灵山 · 四合院。');
}
/** 灵山某图「清完」的进度与材料（不负责界面） */
function awardLingshanClear(key) {
  markCleared(key);
  if (key === 'lingshan_peak') {
    doneQuestStep('main_patrol', 'go');
    doneQuestStep('main_errors', 'peak');
    if (gainMaterial()) doneQuestStep('side_luoshu', 'material');
  } else if (key === 'lingshan_foot') {
    doneQuestStep('main_errors', 'foot');
  } else {
    // 旧的四兽战场（保留兼容）
    estate.cleared = true;
    doneQuestStep('main_patrol', 'go');
    doneQuestStep('main_errors', 'clue');
  }
}

/** 灵山诸战场打赢/打输后的处理 */
function checkReturn() {
  if (!game.over || lastOver === game.over) return;
  const key = game.mapDef.key || game.mapDef.id;
  // 第一章：章节战役有自己的结算（胜/败/必死局）
  if (game.mapDef?.chapter) {
    lastOver = game.over;
    void chapterReturn();
    return;
  }
  if (!['lingshan', 'lingshan_peak', 'lingshan_foot'].includes(key)) return;
  lastOver = game.over;
  tut?.finish();
  if (game.over !== PLAYER) return;
  awardLingshanClear(key);
  const text = key === 'lingshan_peak'
    ? '灵山仙顶已清 · 妖兽散去，山道安静下来。'
    : key === 'lingshan_foot'
      ? '灵山脚已清 · 山风里的腥气淡了。'
      : '灵山已清 · 四兽散去。';
  setTimeout(() => {
    if (!game.over) return;
    hud.hideOver();
    estate.show(text);
  }, 1600);
}

/** 踩到山门通道：能走的换图，走不了的就报一句 */
game.on('change', () => {
  const md = game.mapDef;
  const list = md?.channels;
  if (!Array.isArray(list) || !list.length || game.over) return;
  if (document.body.classList.contains('estate-on')) return;
  const leader = game.units.find((u) => u.faction === PLAYER && u.leader && u.hp > 0)
    || game.units.find((u) => u.faction === PLAYER && u.hp > 0);
  if (!leader) return;
  const ch = list.find((c) => c.x === leader.x && c.y === leader.y);
  if (!ch) { lastChannelKey = ''; return; }
  const k = `${md.key}:${ch.x},${ch.y}`;
  if (lastChannelKey === k) return;
  lastChannelKey = k;
  if (!ch.to) {
    hud.banner(`${ch.name} · ${ch.note || '云雾封着，过不去'}`, 1700);
    return;
  }
  hud.banner(`${ch.name} · 前往${ch.to === 'lingshan_foot' ? '灵山脚' : '灵山仙顶'}`, 900);
  setTimeout(() => {
    if (game.over) return;
    enterLingshan(ch.to);
  }, 700);
});

// 灵山：妖兽清空只报「清完」，不结束战局——还能在图上采材料、走山道
game.on('change', () => {
  const md = game.mapDef;
  if (!md?.holdOnClear || game.over || lingshanCleared) return;
  if (game.aliveUnits(ENEMY).length) return;
  lingshanCleared = true;
  const key = md.key || md.id;
  awardLingshanClear(key);
  tut?.finish();
  const text = key === 'lingshan_peak'
    ? '灵山仙顶的妖兽清空了 · 山道与散落的材料还能慢慢搜，走「退却」回院子。'
    : key === 'lingshan_foot'
      ? '灵山脚的妖兽清空了 · 山风里的腥气淡了，还能再搜一搜。'
      : '妖兽清空了 · 还能在图上再走走。';
  hud.banner(text, 2600);
});

// ---------- 回合流程 ----------
async function endTurn() {
  if (document.body.classList.contains('intro-on')) return;
  if (ctrl.busy || game.over || game.phase !== PLAYER) return;
  ctrl.clearSelection();
  ctrl.setBusy(true);

  game.endPhase(); // 玩家 → 敌方
  hud.banner(`第 ${game.turn} 回合 · 敌军行动`, 700);
  await sleep(320);

  await runEnemyPhase();

  if (!game.over) {
    game.endPhase(); // 敌方 → 玩家（回合数 +1）
    hud.banner(`第 ${game.turn} 回合 · 我军行动`, 700);
  }

  ctrl.setBusy(false);
  if (game.over) hud.showOver(game.over);
  checkReturn();
}

async function runEnemyPhase() {
  const ids = game.aliveUnits(ENEMY).map((u) => u.id);

  for (const id of ids) {
    if (game.over) return;
    const unit = game.units.find((u) => u.id === id && u.hp > 0 && u.faction === ENEMY);
    if (!unit) continue;

    const plan = computePlan(game, unit);

    if (plan.moveTo && (plan.moveTo.x !== unit.x || plan.moveTo.y !== unit.y)) {
      game.moveUnit(unit, plan.moveTo.x, plan.moveTo.y);
      await sleep(260);
    }

    if (plan.target && plan.target.hp > 0) {
      const res = game.attack(unit, plan.target);
      if (res) {
        playCombatEvents(renderer, res);
        await sleep(420);
      }
    }
    await sleep(80);
  }
}

function restart() {
  hud.hideOver();
  game.reset();
  // 重开仍然用队伍里的主角（名字/兵种来自开局测试）
  const hero = game.units.find((u) => u.leader);
  const rec = ensureParty(hero, readAvatar()).find((r) => r.id === hero?.id);
  if (hero && rec) {
    hero.name = rec.name || hero.name;
    hero.cls = rec.cls;
    hero.clsName = rec.clsName || CLASSES[rec.cls]?.name || hero.clsName;
    hero.stat = { ...hero.stat, ...rec.stat };
    hero.skills = (rec.skills || hero.skills).slice();
    recalc(hero, true);
  }
  ctrl.reset();
  hud.banner('再战一场', 700);
}

// ---------- 主循环 ----------
function loop(now) {
  renderer.draw(now);
  requestAnimationFrame(loop);
}

// ---------- 开局：黑屏对话 + 大五人测试 ----------
let initialResult = null;
let intro = null;
let inGame = false;
let starting = false;

function enterGame(result) {
  inGame = true;
  document.body.classList.remove('intro-on');
  document.getElementById('intro').classList.add('hidden');
  hud.refresh();
  hud.banner(`第 1 回合 · 我军行动`, 1100);
  unlockAch('ach001');
  if (result) {
    unlockAch('ach002');
    if (result.kind === 'hidden') unlockAch('ach003');
  }
}

function playStory(result, done) {
  document.body.classList.remove('intro-on');
  document.getElementById('intro').classList.add('hidden');
  document.getElementById('app').classList.add('app-hidden');
  const story = new Story({
    playerName: readPlayerName(),
    avatar: readAvatar(),
    onMenu: (st) => {
      sysWin.showTab('talk', { story: st });
    },
    onDone: () => {
      window.__zq_story = null;
      sysWin.story = null;
      const hero = game.units.find((u) => u.leader);
      if (hero) {
        hero.name = readPlayerName() || hero.name;
        ensureParty(hero, readAvatar());
      }
      done();
      estate.show('灵山 · 四合院。先四处看看，出大门便是灵山。');
    },
    // 剧情里摇头拒绝 → 坏结局，直接退回首页
    onBack: () => {
      window.__zq_story = null;
      sysWin.story = null;
      inGame = false;
      starting = false;
      document.getElementById('story').classList.add('hidden');
      estate.hide();
      document.getElementById('app').classList.remove('app-hidden');
      home.show({ onResume: null });
    },
  });
  window.__zq_story = story;
  story.start();
}

function startIntro() {
  if (starting) return;
  starting = true;
  if (intro) intro.kill(); // 上一次没走完的流程作废，避免两个流程抢同一个界面
  inGame = false;
  document.body.classList.add('intro-on');
  intro = new Intro(game, {
    onMenu: () => {
      sysWin.showTab('save', { story: null });
    },
    onBack: () => {
      // 「不是天选之人」：收掉开场，回首页（不带「回到当前对局」）
      inGame = false;
      document.body.classList.remove('intro-on');
      document.getElementById('intro').classList.add('hidden');
      estate.hide();
      document.getElementById('app').classList.remove('app-hidden');
      home.show({ onResume: null });
    },
    onDone: (result) => {
      initialResult = result;
      starting = false;
      playStory(result, () => enterGame(result));
    },
  });
  intro.start();
  window.__zq_intro = intro;
  setTimeout(() => {
    starting = false;
  }, 300);
}

function showHome() {
  inGame = false;
  estate.hide();
  hud.hideOver?.();
  document.getElementById('app').classList.remove('app-hidden');
  home.show({ onResume: () => enterGame() });
}

// ---------- 首页 ----------
const home = new Home({
  game,
  onNew: () => {
    initialResult = null;
    // 新档：进度、队伍、任务、解锁全清；主角从 Lv1、空背包开始
    wipeRunKeys();
    seedStarterHero(readPlayerName() || '主角');
    game.loadMap(MAPS[0]);
    ctrl.reset();
    document.body.classList.remove('intro-on');
    document.getElementById('intro').classList.remove('hidden');
    startIntro();
  },
  onLoaded: (slot, data) => {
    inGame = true;
    document.body.classList.remove('intro-on');
    document.getElementById('intro').classList.add('hidden');
    applyLoadedSave(slot, data);
  },
});

// 胜利埋点：累计胜场 + 10 回合内取胜
game.on('over', () => {
  if (game.over === PLAYER) {
    addWin();
    if (game.turn <= 10) unlockAch('ach005');
  }
  checkReturn();
});

// ---------- 管理通道：?admin=1 直接落到小世界（跳过开场） ----------
// 对话框开着的时候，键盘先归它（后注册的消费者先收到动作）
keymap.use((a) => (estTalk.open ? estTalk.onAction(a) : false));

const params = new URLSearchParams(location.search);
const adminEntry = params.get('admin') === '1' || params.get('skip') === 'intro';

/** 联调：把「跳过的那几节」按设计补上结算经验（只给现在队伍里的人） */
function applyPacingExp(sectionIds) {
  const total = sectionIds.reduce((s, id) => s + (CH1_PACE[id]?.clearExp || 0), 0);
  if (!total) return;
  const lvAfter = (from, exp0) => {
    let lv = from;
    let exp = exp0;
    while (lv < LEVEL.hardCap && exp >= expNeedOf(lv)) { exp -= expNeedOf(lv); lv++; }
    return { lv, exp };
  };
  const list = loadParty();
  for (const r of list) {
    const { lv, exp } = lvAfter(1, total);
    if (lv > (r.lv || 1)) { r.lv = lv; r.exp = exp; }
  }
  saveParty(list);
  // 场上的主角此时还没被写进队伍表（要等一次 ensureParty），单独补一次，不然联调等级会虚低
  const hero = game.units.find((u) => u.leader);
  if (hero) {
    const { lv, exp } = lvAfter(1, total);
    if (lv > hero.lv) { hero.lv = lv; hero.exp = exp; recalc(hero, true); }
  }
}

/** 管理员直接开局：清进度 → 一个步兵 Lv1 的主角 → 小世界庭院 */
function adminBoot(opts = {}) {
  wipeRunKeys();
  writePlayerName('主角');
  game.loadMap(LINGSHAN_MAP);
  const hero = game.units.find((u) => u.leader);
  if (hero) {
    hero.name = '主角';
    hero.lv = 1;
    hero.exp = 0;
    hero.items = [];
    hero.avatar = readAvatar();
    recalc(hero, true);
  }
  seedStarterHero('主角');
  renderer.resize();
  enterGame();
  if (opts.estate !== false) {
    estate.show('管理通道：直接落在四合院（步兵 Lv1 · 空背包 · 未解锁武将）。');
  }
}

if (adminEntry) {
  // ?admin=1 落在小世界；?admin=1&at=lingshan_peak|lingshan_foot 直接开某张战场
  // ?admin=1&ch=ch1s4 先把前几节记成已过（含招募），再直接开这一节
  const at = params.get('at');
  const ch = params.get('ch');
  adminBoot({ estate: !at && !ch });
  if (ch) {
    const idx = SECTIONS.findIndex((s) => s.id === ch);
    if (idx > 0) {
      const skipped = [];
      for (const s of SECTIONS.slice(0, idx)) {
        markSectionCleared(s.id);
        skipped.push(s.id);
        if (s.reward?.recruit) {
          const base = SHU_UNITS.find((u) => u.id === s.reward.recruit);
          if (base) { addPartyMember(base, 1, null); unlockHero(s.reward.recruit); }
        }
      }
      // 跳过的几节按理也拿到了结算经验，否则联调出来的等级会比真打低一大截
      applyPacingExp(skipped);
    }
    setTimeout(() => enterChapter(ch), 400);
    // 联调用：?admin=1&ch=ch1s2&win=1 开战后直接判胜（钩子挂在 startChapter 里，这里只置标记）
    if (params.get('win') === '1') autoWinOnce = true;
    if (params.get('lose') === '1') autoLoseOnce = true;
  }
  if (at) setTimeout(() => enterLingshan(at), 500);
} else {
  document.body.classList.add('intro-on');
  document.getElementById('intro').classList.add('hidden');
  home.show({ onResume: inGame ? () => enterGame() : null });
}

requestAnimationFrame(loop);

// 方便在控制台调数值
window.__zq = { game, renderer, hud, ctrl, db: dbLoaded };




















