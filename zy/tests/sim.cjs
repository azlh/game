/* AI 自对弈统计（node tests/sim.cjs [局数] [难度] [最大手数]） */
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

const st = {
  games: 0, wei: 0, han: 0, wu: 0, draw: 0, unfinished: 0,
  phase2: 0, temple: 0, mate: 0, weiSurvive: 0, plies: [], phase2Ply: [], firstGen: []
};

const t0 = Date.now();
for (let g = 0; g < GAMES; g++) {
  const S = E.newState();
  let ply = 0, p2ply = 0, fg = 0;
  while (ply < MAXPLY && !S.over) {
    const m = A.pick(S, S.turn, LV);
    if (!m) break;
    const res = E.applyMove(S, m.fx, m.fy, m.tx, m.ty);
    ply++;
    for (const e of res.ev) {
      if (e.k === "phase" && !p2ply) p2ply = ply;
      if (e.t.indexOf("破魏") >= 0 && !fg) fg = ply;
      if (e.t.indexOf("魏二殿俱破") >= 0) st.temple++;
      if (e.t.indexOf("魏帝被") >= 0) st.mate++;
    }
  }
  st.games++;
  st.plies.push(ply);
  if (fg) st.firstGen.push(fg);
  if (p2ply) { st.phase2++; st.phase2Ply.push(p2ply); }
  else st.weiSurvive++;
  if (S.over) { if (S.winner) st[S.winner]++; else st.draw++; }
  else st.unfinished++;
}
const ms = Date.now() - t0;
const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0;
const pct = n => (100 * n / st.games).toFixed(1) + "%";

console.log(`难度 ${LV}｜${st.games} 局｜上限 ${MAXPLY} 手｜用时 ${ms}ms｜平均 ${avg(st.plies)} 手`);
console.log(`胜：魏 ${st.wei} (${pct(st.wei)})｜漢 ${st.han} (${pct(st.han)})｜吳 ${st.wu} (${pct(st.wu)})｜和 ${st.draw}｜未终局 ${st.unfinished} (${pct(st.unfinished)})`);
console.log(`进入后局 ${st.phase2} 局 (${pct(st.phase2)})，平均第 ${avg(st.phase2Ply)} 手；魏撑到底 ${st.weiSurvive} 局 (${pct(st.weiSurvive)})`);
console.log(`魏亡原因：二殿俱破 ${st.temple}｜魏帝被吃 ${st.mate}｜首个將被破平均第 ${avg(st.firstGen)} 手`);
