/* 后局（漢 vs 吳，各 16 子）单独胜负统计：node tests/sim2.cjs [局数] [难度] [上限] */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const html = fs.readFileSync(process.env.SIM_HTML || path.join(__dirname, "..", "index.html"), "utf8");
const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];
vm.runInThisContext(code + "\n;globalThis.Engine = Engine; globalThis.AI = AI;");
const E = globalThis.Engine, A = globalThis.AI;

const GAMES = parseInt(process.argv[2] || "40", 10);
const LV = parseInt(process.argv[3] || "2", 10);
const MAXPLY = parseInt(process.argv[4] || "600", 10);
const FIRST = process.env.FIRST || "han";

let han = 0, wu = 0, draw = 0, unf = 0, plies = [];
const t0 = Date.now();
for (let g = 0; g < GAMES; g++) {
  const S = E.newState();
  /* 清掉魏方全部子，直接进入后局 */
  for (let y = 0; y < 10; y++) for (let x = 0; x < 19; x++) {
    const p = S.b[y][x];
    if (p && p.o === "wei") S.b[y][x] = null;
  }
  S.phase = 2; S.alive.wei = false; S.turn = FIRST; S.ti = 0; S.ply = 0;
  let ply = 0;
  while (ply < MAXPLY && !S.over) {
    const m = A.pick(S, S.turn, LV);
    if (!m) break;
    E.applyMove(S, m.fx, m.fy, m.tx, m.ty);
    ply++;
  }
  plies.push(ply);
  if (S.over) { if (S.winner === "han") han++; else if (S.winner === "wu") wu++; else draw++; }
  else unf++;
}
const avg = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
const pct = n => (100 * n / GAMES).toFixed(1) + "%";
console.log(`后局 ${GAMES} 局（先手 ${FIRST}，难度 ${LV}）｜平均 ${avg(plies)} 手｜${Date.now() - t0}ms`);
console.log(`漢 ${han} (${pct(han)})｜吳 ${wu} (${pct(wu)})｜和 ${draw}｜未终局 ${unf} (${pct(unf)})`);
