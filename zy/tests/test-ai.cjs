/* AI 陪玩逻辑测试（node tests/test-ai.cjs） */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];
vm.runInThisContext(code + "\n;globalThis.Engine = Engine; globalThis.AI = AI;");
const E = globalThis.Engine;
const A = globalThis.AI;

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.log("  ✗ " + name + (extra ? "  → " + extra : "")); }
}
function eq(name, a, b) { ok(name, JSON.stringify(a) === JSON.stringify(b), JSON.stringify(a) + " ≠ " + JSON.stringify(b)); }

function blank() {
  const s = E.newState();
  s.b = s.b.map(r => r.map(() => null));
  s.b[0][9] = { t: "king", o: "wei" };
  s.b[9][4] = { t: "king", o: "han" };
  s.b[9][14] = { t: "king", o: "wu" };
  s.kings = { wei: { x: 9, y: 0 }, han: { x: 4, y: 9 }, wu: { x: 14, y: 9 } };
  s.seat = { wei: [8, 10, 0, 2], han: [3, 5, 7, 9], wu: [13, 15, 7, 9] };
  return s;
}

console.log("\n[AI-1] 开局能出着");
let S = E.newState();
for (const side of ["wei", "han", "wu"]) {
  const mv = A.pick(S, side, 2);
  const legal = mv && E.legalMoves(S, mv.fx, mv.fy).some(m => m.x === mv.tx && m.y === mv.ty);
  ok("AI(" + side + ") 给出合法着法", !!legal, JSON.stringify(mv));
}

console.log("\n[AI-2] 会吃白送的子");
S = blank();
S.b[5][5] = { t: "rook", o: "wei" };
S.b[8][5] = { t: "rook", o: "han" };     // 魏車正下方 3 格的白送車
let mv = A.pick(S, "wei", 2);
ok("AI 吃掉无保护的車", mv && mv.tx === 5 && mv.ty === 8, JSON.stringify(mv));

console.log("\n[AI-3] 不会留下送王的着法");
S = blank();
S.b[5][0] = { t: "rook", o: "wei" };     // 己方一車
S.b[5][5] = { t: "rook", o: "han" };     // 漢車正对魏王所在的中路 9 路？随即校正
S.b[5][5] = null;
S.b[9][5] = { t: "rook", o: "han" };     // 漢車压在中线，魏王在 (9,0) 被将
mv = A.pick(S, "wei", 2);
ok("AI 给出着法", !!mv, JSON.stringify(mv));
if (mv) {
  const c = A.allMoves(S, "wei");
  E.applyMove(S, mv.fx, mv.fy, mv.tx, mv.ty);
  ok("AI 走后自身不被将（未送王）", !E.inCheck(S, "wei"), "inCheck=" + E.inCheck(S, "wei"));
}

console.log("\n[AI-4] 能一击吃王");
S = blank();
S.b[5][4] = { t: "rook", o: "wei" };     // 魏車正对漢王
mv = A.pick(S, "wei", 2);
ok("AI 直取漢王", mv && mv.tx === 4 && mv.ty === 9, JSON.stringify(mv));

console.log("\n[AI-5] 三档难度都能连走");
S = E.newState();
let moves = 0, bad = 0, slow = 0;
for (let lv = 1; lv <= 3; lv++) {
  const t = E.newState();
  for (let i = 0; i < 12 && !t.over; i++) {
    const t0 = Date.now();
    const m = A.pick(t, t.turn, lv);
    const dt = Date.now() - t0;
    if (dt > 4000) slow++;
    if (!m) break;
    const legal = E.legalMoves(t, m.fx, m.fy).some(k => k.x === m.tx && k.y === m.ty);
    if (!legal) { bad++; break; }
    E.applyMove(t, m.fx, m.fy, m.tx, m.ty);
    moves++;
    if (t.alive[t.turn] && !E.hasLegalMove(t, t.turn)) { bad++; break; }
  }
  ok("难度 " + lv + " 连走 12 手无非法着法", bad === 0, "bad=" + bad);
}
ok("单步决策耗时正常（无一步超过 4s）", slow === 0, "slow=" + slow);

console.log("\n[AI-6] 与引擎对局 40 手不崩");
S = E.newState();
let err = null;
try {
  for (let i = 0; i < 40 && !S.over; i++) {
    const m = A.pick(S, S.turn, 2);
    if (!m) break;
    E.applyMove(S, m.fx, m.fy, m.tx, m.ty);
    for (const side of ["wei", "han", "wu"]) {
      if (!S.alive[side]) continue;
      const k = S.kings[side], kp = S.b[k.y] && S.b[k.y][k.x];
      if (!kp || kp.t !== "king") throw new Error(side + " 王记录不一致");
    }
  }
} catch (e) { err = e.message; }
ok("40 手自对弈无异常", !err, err);

console.log("\n----------------------------------");
console.log("通过 " + pass + " 项，失败 " + fail + " 项");
process.exit(fail ? 1 : 0);
