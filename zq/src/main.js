import { MAPS } from './data/maps.js?v=18';
import { loadDb } from './data/db.js?v=18';
import { Game } from './engine/state.js?v=18';
import { computePlan } from './engine/ai.js?v=18';
import { Renderer } from './view/renderer.js?v=18';
import { Hud } from './view/hud.js?v=18';
import { Controller } from './view/input.js?v=18';
import { playCombatEvents } from './view/floaters.js?v=18';
import { Intro } from './view/intro.js?v=18';
import { Story } from './view/story.js?v=18';
import { readAvatar } from './data/portraits.js?v=18';
import { readPlayerName } from './engine/save.js?v=18';
import { Home } from './view/home.js?v=18';
import { unlock as unlockAch, addWin } from './data/achievements.js?v=18';
import { PLAYER, ENEMY } from './config.js?v=18';

const canvas = document.getElementById('board');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 先读调试界面保存的 data/db.json，再建局；读不到就用 src/data 里的默认值
const dbLoaded = await loadDb();

// 单实例：重开只重置状态，避免重复绑定事件
const game = new Game(MAPS[0]);
const renderer = new Renderer(canvas, game);
const hud = new Hud(game, {
  onCommand: (cmd) => ctrl.command(cmd),
  onRestart: () => restart(),
  onEndTurn: () => endTurn(),
  onHome: () => showHome(),
});
const ctrl = new Controller(game, renderer, hud, canvas, {
  onEndTurn: () => endTurn(),
  onRestart: () => restart(),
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
  ctrl.reset();
  // 重开保留开局测出来的初始兵种
  if (initialResult) intro.applyToGame(initialResult);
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
  const story = new Story({
    playerName: readPlayerName(),
    avatar: readAvatar(),
    onDone: () => {
      window.__zq_story = null;
      done();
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
  hud.hideOver?.();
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
    ctrl.reset();
    hud.refresh();
    hud.banner(`读取存档 ${slot} · 第 ${game.turn} 回合`, 1500);
  },
});

// 胜利埋点：累计胜场 + 10 回合内取胜
game.on('over', () => {
  if (game.over === PLAYER) {
    addWin();
    if (game.turn <= 10) unlockAch('ach005');
  }
});

const skipIntro = new URLSearchParams(location.search).get('skip') === 'intro';
if (skipIntro) {
  enterGame();
} else {
  document.body.classList.add('intro-on');
  document.getElementById('intro').classList.add('hidden');
  home.show({ onResume: inGame ? () => enterGame() : null });
}

requestAnimationFrame(loop);

// 方便在控制台调数值
window.__zq = { game, renderer, hud, ctrl, db: dbLoaded };