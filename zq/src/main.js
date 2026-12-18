import { MAPS, LINGSHAN_MAP } from './data/maps.js?v=35';
import { CLASSES } from './data/classes.js?v=35';
import { recalc } from './engine/unit.js?v=35';
import { loadDb } from './data/db.js?v=35';
import { Game } from './engine/state.js?v=35';
import { computePlan } from './engine/ai.js?v=35';
import { Renderer } from './view/renderer.js?v=35';
import { Hud } from './view/hud.js?v=35';
import { Controller } from './view/input.js?v=35';
import { playCombatEvents } from './view/floaters.js?v=35';
import { play } from './engine/audio.js?v=35';
import { Intro } from './view/intro.js?v=35';
import { Story } from './view/story.js?v=35';
import { readAvatar } from './data/portraits.js?v=35';
import { readPlayerName, applySaveData } from './engine/save.js?v=35';
import { Home } from './view/home.js?v=35';
import { Estate } from './view/estate.js?v=35';
import { keymap } from './view/keymap.js?v=35';
import { BattlePrep } from './view/prep.js?v=35';
import { createSystemWindow } from './view/systemWindow.js?v=35';
import { applySettings } from './view/settings.js?v=35';
import { ensureParty, heroRecord, saveParty } from './data/party.js?v=35';
import { loadParty } from './data/party.js?v=35';
import { SHU_UNITS } from './data/roster.js?v=35';
import { createUnit } from './engine/unit.js?v=35';
import { unlock as unlockAch, addWin } from './data/achievements.js?v=35';
import { PLAYER, ENEMY } from './config.js?v=35';

const canvas = document.getElementById('board');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 先读调试界面保存的 data/db.json，再建局；读不到就用 src/data 里的默认值
const dbLoaded = await loadDb();

// 单实例：重开只重置状态，避免重复绑定事件
const game = new Game(MAPS[0]);
ensureStarterHero();
seedPartyFromRoster();
const renderer = new Renderer(canvas, game);
const hud = new Hud(game, {
  onCommand: (cmd) => ctrl.command(cmd),
  onRestart: () => restart(),
  onEndTurn: () => endTurn(),
  onSystem: () => battleSys.showTab('save'),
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
  onBattle: () => enterLingshan(),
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

/** 第一次进游戏：把 db 里的武将名录写进队伍存档，整队/图鉴才看得见这批人 */
function seedPartyFromRoster() {
  if (loadParty().length) return;
  if (!SHU_UNITS.length) return;
  saveParty(SHU_UNITS.map((u) => {
    const rec = heroRecord({
      ...u,
      clsName: CLASSES[u.cls]?.name || u.cls,
      leader: false,
    }, null);
    rec.traits = []; // 名录里的武将不是天选之人
    return rec;
  }));
}

/** 队伍记录 → 战场单位定义 */
function unitDefFromRecord(rec, pos, i) {
  return {
    id: rec.id,
    name: rec.name,
    cls: rec.cls,
    lv: rec.lv || 1,
    leader: i === 0,
    x: pos.x,
    y: pos.y,
    stat: { ...rec.stat },
    skills: (rec.skills || []).slice(),
    items: (rec.items || []).map((x) => ({ ...x })),
    bio: rec.bio || '',
  };
}

/** 进灵山前先开战斗准备 */
function enterLingshan() {
  hud.hideOver?.();
  const hero = game.units.find((u) => u.leader);
  if (hero) {
    const nm = readPlayerName();
    if (nm) hero.name = nm;
    hero.avatar = readAvatar();
  }
  const party = ensureParty(hero, readAvatar());
  const preset = (LINGSHAN_MAP.sides.find((s) => s.faction === 'shu')?.units || []).map((u) => ({ x: u.x, y: u.y }));
  prep.show({
    mapDef: LINGSHAN_MAP,
    party,
    capacity: 1,
    positions: preset,
    onSystem: () => sysWin.showTab('save'),
    onRetreat: () => estate.show('灵山还在门外。'),
    onStart: (picked, positions) => startLingshan(picked, positions),
  });
}

function startLingshan(picked, positions) {
  const units = picked.map((rec, i) => unitDefFromRecord(rec, positions[i] || { x: 3, y: 13 }, i));
  const wei = LINGSHAN_MAP.sides.find((s) => s.faction === 'wei')?.units || [];
  const def = {
    ...LINGSHAN_MAP,
    sides: [
      { faction: 'shu', units },
      { faction: 'wei', units: wei.map((u) => ({ ...u })) },
    ],
  };
  lastOver = null;
  game.loadMap(def);
  document.getElementById('app').classList.remove('app-hidden');
  document.body.classList.remove('estate-on');
  renderer.resize();
  renderer.centerOn(units[0]?.x ?? 3, units[0]?.y ?? 13);
  ctrl.reset();
  hud.refresh();
  inGame = true;
  unlockAch('ach001');
  hud.banner(`${def.name} · 战局开始`, 1200);
}
/** 灵山打完了就回宅院 */
let lastOver = null;
let heroCls = null;

/** 战场「撤退」：离开战场，回灵山四合院 */
function retreatToEstate() {
  hud.hideOver?.();
  ctrl?.clearSelection?.();
  ctrl?.setBusy?.(false);
  inGame = false;
  estate.show('撤回灵山 · 四合院。');
}
function checkReturn() {
  if (game.over && game.mapDef.id === 'lingshan' && lastOver !== game.over) {
    lastOver = game.over;
    if (game.over === PLAYER) {
      estate.cleared = true;
      setTimeout(() => {
        if (!game.over) return;
        hud.hideOver();
        estate.show('灵山已清 · 四兽散去，山门的裂缝合上了。');
      }, 1600);
    }
  }
}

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
    game.reset();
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

const skipIntro = new URLSearchParams(location.search).get('skip') === 'intro';
if (skipIntro) {
  enterGame();
  estate.show('调试图：直接落在四合院。');
} else {
  document.body.classList.add('intro-on');
  document.getElementById('intro').classList.add('hidden');
  home.show({ onResume: inGame ? () => enterGame() : null });
}

requestAnimationFrame(loop);

// 方便在控制台调数值
window.__zq = { game, renderer, hud, ctrl, db: dbLoaded };




















