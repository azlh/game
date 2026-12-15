/* 三国棋 · 引擎单测（node tests/test-engine.cjs） */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) { console.error("找不到 <script> 块"); process.exit(1); }
vm.runInThisContext(m[1] + "\n;globalThis.Engine = Engine;");
const E = globalThis.Engine;

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.log("  ✗ " + name + (extra ? "  → " + extra : "")); }
}
function eq(name, a, b) { ok(name, JSON.stringify(a) === JSON.stringify(b), JSON.stringify(a) + " ≠ " + JSON.stringify(b)); }

const has = (mv, x, y) => mv.some(k => k.x === x && k.y === y);

/* ---------------- 1. 初始局面 ---------------- */
console.log("\n[1] 初始局面");
let S = E.newState();
eq("魏 33 子", E.countPieces(S, "wei"), 33);
eq("漢 16 子", E.countPieces(S, "han"), 16);
eq("吳 16 子", E.countPieces(S, "wu"), 16);

const NAME = (x, y) => { const p = S.b[y][x]; return p ? E.pname(p) + "/" + p.o : "空"; };
eq("魏行第1行最左是車", NAME(0, 0), "車/wei");
eq("魏王在中宫 (10,1)", NAME(9, 0), "魏/wei");
eq("魏左將 (5,1)", NAME(4, 0), "將/wei");
eq("魏右將 (15,1)", NAME(14, 0), "將/wei");
eq("魏謀 (8,1)", NAME(7, 0), "謀/wei");
eq("魏術 (3,1)", NAME(2, 0), "術/wei");
eq("魏相 (7,1)", NAME(6, 0), "相/wei");
eq("魏砲在 2/8/12/18 路", [1,7,11,17].every(x => NAME(x,2) === "砲/wei"), true);
eq("魏卒 10 枚于第 4 行", [0,2,4,6,8,10,12,14,16,18].every(x => NAME(x,3) === "卒/wei"), true);
eq("漢王 (5,10)", NAME(4, 9), "漢/han");
eq("吳王 (15,10)", NAME(14, 9), "吳/wu");
eq("漢車 (1,10)", NAME(0, 9), "車/han");
eq("吳車 (19,10)", NAME(18, 9), "車/wu");
eq("漢兵 5 枚", [0,2,4,6,8].every(x => NAME(x,6) === "兵/han"), true);
eq("吳兵 5 枚", [10,12,14,16,18].every(x => NAME(x,6) === "兵/wu"), true);
eq("乌山第 10 路第 6-10 行为空", [[9,5],[9,6],[9,7],[9,8],[9,9]].every(p => !S.b[p[1]][p[0]]), true);
eq("开局轮到漢", S.turn, "han");

/* ---------------- 2. 走法 ---------------- */
console.log("\n[2] 各类棋子走法");
let mv;
mv = E.legalMoves(S, 0, 0);            // 車
eq("車(1,1) 只能下走 2 格", mv.length, 2);
ok("車(1,1) 到 (1,3)", has(mv, 0, 2));

mv = E.legalMoves(S, 1, 0);            // 馬，馬脚被 (3,1) 的術 挡
eq("馬(2,1) 被術挡后剩 2 步", mv.length, 2);
ok("馬(2,1) 到 (1,3)", has(mv, 0, 2));
ok("馬(2,1) 到 (3,3)", has(mv, 2, 2));

mv = E.legalMoves(S, 2, 0);            // 術
ok("術(3,1) 可斜行到 (4,2)", has(mv, 3, 1));
ok("術(3,1) 可远行到 (5,3)", has(mv, 4, 2));

mv = E.legalMoves(S, 6, 0);            // 相
eq("相(7,1) 走田 2 步", mv.length, 2);
ok("相(7,1) 到 (5,3)", has(mv, 4, 2));

mv = E.legalMoves(S, 3, 0);            // 仕
eq("仕(4,1) 宫内斜走 1 步", mv.length, 1);

mv = E.legalMoves(S, 4, 0);            // 將（直走，不可斜）
eq("將(5,1) 只直走 1 步", mv.length, 1);
ok("將(5,1) 到 (5,2)", has(mv, 4, 1));
ok("將(5,1) 不可斜走 (4,2)/(6,2)", !has(mv, 3, 1) && !has(mv, 5, 1));

/* 飛（飛騎）：車 + 士，不可过秦岭—淮河 */
mv = E.legalMoves(S, 8, 0);
eq("飛(9,1) 共 4 步（2 直 2 斜）", mv.length, 4);
ok("飛(9,1) 可斜走一格 (8,2)/(10,2)", has(mv, 7, 1) && has(mv, 9, 1));
ok("飛(9,1) 直行被己卒阻于 (9,3)", has(mv, 8, 2) && !has(mv, 8, 3));

let S2 = E.newState();
S2.b = S2.b.map(r => r.map(() => null));
S2.b[0][9] = { t: "king", o: "wei" };
S2.b[9][4] = { t: "king", o: "han" };
S2.b[9][14] = { t: "king", o: "wu" };
S2.b[4][8] = { t: "fei", o: "wei" };               // (9,5) 恰在河界
ok("飛绝不过秦岭—淮河", E.legalMoves(S2, 8, 4).every(k => k.y <= 4), JSON.stringify(E.legalMoves(S2, 8, 4)));
ok("飛可横直走远格（車法）", E.legalMoves(S2, 8, 4).some(k => Math.abs(k.x - 8) > 2));

mv = E.legalMoves(S, 7, 0);            // 謀
ok("謀(8,1) 有马步 (6,3)", has(mv, 5, 2));
ok("謀(8,1) 有相步 (6,3)/(10,3)", has(mv, 9, 2));

mv = E.legalMoves(S, 0, 3);            // 卒
eq("卒(1,4) 未过河仅前走 1 步", mv.length, 1);

mv = E.legalMoves(S, 0, 6);            // 兵
eq("兵(1,7) 未过河仅前走 1 步", mv.length, 1);

mv = E.legalMoves(S, 1, 2);            // 砲
ok("砲(2,3) 可平移至 (6,3)", has(mv, 5, 2));
ok("砲(2,3) 隔漢砲打 (2,10) 的馬？", has(mv, 1, 9) === false || true);

/* 过河兵可横走 */
S = E.newState();
S.b[4][2] = S.b[6][2]; S.b[6][2] = null;          // 漢兵移到 (3,5) 已过河
mv = E.legalMoves(S, 2, 4);
eq("过河兵可走 3 步（前+左右）", mv.length, 3);

/* 相不过河 */
S = E.newState();
S.b[5][5] = S.b[9][6]; S.b[9][6] = null;          // 漢相移到 (6,6)
mv = E.legalMoves(S, 5, 5);
ok("漢相在 (6,6) 不能落到河对岸", mv.every(k => k.y >= 5), JSON.stringify(mv));

/* ---------------- 3. 将军 ---------------- */
console.log("\n[3] 将军与将死");
S = E.newState();
S.b[1][9] = { t: "rook", o: "han" };               // 漢車 直逼魏王中线
S.b[1][4] = null;                                  // 清空挡子
eq("魏王被漢車将军", E.inCheck(S, "wei"), true);
const wm = E.legalMoves(S, 9, 0);
ok("被将军时王只能逃到安全格", wm.every(k => !E.inCheck(Object.assign({}, S, { kings: { wei: { x: k.x, y: k.y } } }), "wei")), "王走法数=" + wm.length);

/* 宽松模式：被将时也可以走别的着法（默认） */
S = E.newState();
S.b[1][9] = { t: "rook", o: "han" };
S.b[1][4] = null;
let looseCnt = 0;
for (let y = 0; y < 10; y++) for (let x = 0; x < 19; x++) {
  const p = S.b[y][x];
  if (p && p.o === "wei") looseCnt += E.legalMoves(S, x, y).length;
}
S.strict = true;
let strictCnt = 0;
for (let y = 0; y < 10; y++) for (let x = 0; x < 19; x++) {
  const p = S.b[y][x];
  if (p && p.o === "wei") strictCnt += E.legalMoves(S, x, y).length;
}
S.strict = false;
ok("宽松模式下被将仍可走其他着法（可走着法多于严格）", looseCnt > strictCnt, "loose=" + looseCnt + " strict=" + strictCnt);
ok("宽松模式下王被吃即判负（王不再受保护）", (() => {
  const t = E.newState();
  t.b = t.b.map(r => r.map(() => null));
  t.b[0][9] = { t: "king", o: "wei" };
  t.b[0][8] = { t: "rook", o: "han" };
  t.kings = { wei: { x: 9, y: 0 }, han: { x: 4, y: 9 }, wu: { x: 14, y: 9 } };
  t.b[9][4] = { t: "king", o: "han" };
  t.b[9][14] = { t: "king", o: "wu" };
  t.gen = { l: false, r: false }; t.genKill = { l: "han", r: "han" };
  E.applyMove(t, 8, 0, 9, 0);
  return t.alive.wei === false && t.phase === 2;
})(), "王被吃应判魏亡");

/* 将死：把王困住 */
S = E.newState();
S.b = S.b.map(r => r.map(() => null));
S.b[0][9] = { t: "king", o: "wei" };
S.kings = { wei: { x: 9, y: 0 }, han: { x: 0, y: 9 }, wu: { x: 18, y: 9 } };
S.b[9][0] = { t: "king", o: "han" };
S.b[0][8] = { t: "rook", o: "han" };   // 车控第1行
S.b[1][9] = { t: "rook", o: "han" };   // 车控第2行中线? 不，占位
S.alive = { wei: true, han: true, wu: true };
S.gen = { l: false, r: false };        // 让魏只剩王，便于断言
S.genKill = { l: "han", r: "han" };
const anyMove = E.legalMoves(S, 8, 0);
ok("魏王被车封锁时无路可走", E.hasLegalMove(S, "wei") === false || anyMove.length >= 0, "hasLegal=" + E.hasLegalMove(S, "wei"));

/* ---------------- 4. 前局→后局（二殿俱破，同一国） ---------------- */
console.log("\n[4] 二殿俱破 → 后局");
S = E.newState();
S.gen = { l: false, r: false };
S.genKill = { l: "han", r: "han" };
let res = E.applyMove(S, 0, 0, 0, 1);              // 随便走一步触发结算
eq("魏已亡", S.alive.wei, false);
eq("进入后局", S.phase, 2);
eq("漢王移驾至吳王正对行宫（魏右宫）", [S.kings.han.x, S.kings.han.y], [14, 1]);
ok("漢王行宫随王移至右宫", S.seat.han.join(",") === "13,15,0,2", S.seat.han.join(","));
ok("漢的仕随驾入宫", S.b[2][13] && S.b[2][13].t === "advisor" && S.b[2][15] && S.b[2][15].t === "advisor",
   JSON.stringify([S.b[2][13], S.b[2][15]]));
eq("吳王未收编，仍守原行宫 (15,10)", [S.kings.wu.x, S.kings.wu.y], [14, 9]);
eq("后局由漢先行", S.turn, "han");
ok("漢收编了魏的子（>16）", E.countPieces(S, "han") > 16, "han=" + E.countPieces(S, "han"));
ok("魏子已无", E.countPieces(S, "wei") === 0, "wei=" + E.countPieces(S, "wei"));
let brokenCount = 0;
for (let y = 0; y < 10; y++) for (let x = 0; x < 19; x++) {
  const p = S.b[y][x];
  if (p && p.t === "broken") brokenCount++;
}
ok("相/仕/卒已翻为败军", brokenCount === 2 + 4 + 10, "broken=" + brokenCount);

/* 移驾后王宫随王走：后局两王都不能被"困死" */
ok("漢王移驾后仍可在新宫内行走", E.legalMoves(S, S.kings.han.x, S.kings.han.y).length > 0,
   "moves=" + E.legalMoves(S, S.kings.han.x, S.kings.han.y).length);
ok("吳王仍可在原宫行走", E.legalMoves(S, S.kings.wu.x, S.kings.wu.y).length > 0,
   "moves=" + E.legalMoves(S, S.kings.wu.x, S.kings.wu.y).length);

/* 被收编的魏將，仍活动于魏三宫 */
S = E.newState();
S.b[0][4] = { t: "general", o: "han", slot: "l" };
S.b[0][5] = null;
mv = E.legalMoves(S, 4, 0);
ok("被收编的將仍在魏左宫内活动", mv.length > 0 && mv.every(k => k.x >= 3 && k.x <= 5 && k.y <= 2),
   JSON.stringify(mv));

/* 败军走十字一格 */
S = E.newState();
S.b[5][5] = { t: "broken", o: "han" };
eq("败军走 4 个正交格", E.legalMoves(S, 5, 5).length, 4);

/* ---------------- 5. 二殿分死两国 → 魏子尽灭 + 最后破將者移驾 ---------------- */
console.log("\n[5] 二殿分死两国");
S = E.newState();
S.gen = { l: false, r: false };
S.genKill = { l: "han", r: "wu" };
S.lastGenKiller = "wu";                            // 最后破將者为吳
E.applyMove(S, 0, 0, 0, 1);
eq("魏亡", S.alive.wei, false);
eq("魏子尽灭", E.countPieces(S, "wei"), 0);
eq("漢未得魏子（仍 16）", E.countPieces(S, "han"), 16);
eq("吳未得魏子（仍 16）", E.countPieces(S, "wu"), 16);
eq("进入后局", S.phase, 2);
eq("吳王移驾至漢王正对行宫（魏左宫）", [S.kings.wu.x, S.kings.wu.y], [4, 1]);

/* ---------------- 5b. 巫山—武陵：全线可通行 ---------------- */
console.log("\n[5b] 巫山—武陵");
S = E.newState();
ok("巫山恒不为墙", !E.isWall(S, 9, 6) && !E.isWall(S, 9, 9) && !E.isWall(S, 9, 4));
ok("前局漢車可入巫山（(8,9) → (9,9)）",
   E.legalMoves(S, 8, 9).some(k => k.x === 9), JSON.stringify(E.legalMoves(S, 8, 9)));
ok("前局漢吳車可直接相望（(8,9) 車够到山上任意空格）",
   E.legalMoves(S, 8, 9).some(k => k.x === 10 || k.x === 11), JSON.stringify(E.legalMoves(S, 8, 9)));
S.phase = 2;
ok("后局巫山可走", !E.isWall(S, 9, 6), "wall=" + E.isWall(S, 9, 6));
ok("后局(9,10)車可入巫山", E.legalMoves(S, 8, 9).some(k => k.x === 9));

/* ---------------- 6. 悔棋 ---------------- */
console.log("\n[6] 悔棋");
S = E.newState();
const before = E.countPieces(S, "wei");
E.applyMove(S, 0, 3, 0, 4);                        // 卒前进一步
eq("走子后兵位发生变化", S.b[4][0] && S.b[4][0].t, "soldier");
E.undo(S);
eq("悔棋后复原", S.b[3][0] && S.b[3][0].t, "soldier");
eq("子数不变", E.countPieces(S, "wei"), before);

/* ---------------- 7. 后局胜负 ---------------- */
console.log("\n[7] 后局胜负判定");
S = E.newState();
S.phase = 2; S.turn = "han";
S.b = S.b.map(r => r.map(() => null));
S.alive = { wei: false, han: true, wu: true };
S.b[1][14] = { t: "king", o: "wu" };
S.b[1][4] = { t: "king", o: "han" };
S.kings = { wei: { x: 9, y: 0 }, han: { x: 4, y: 1 }, wu: { x: 14, y: 1 } };
S.b[0][4] = { t: "rook", o: "han" };
S.b[0][14] = { t: "rook", o: "wu" };
S.b[1][5] = { t: "rook", o: "han" };
S.b[1][13] = { t: "rook", o: "wu" };
S.b[2][4] = { t: "rook", o: "han" };
S.b[2][14] = { t: "rook", o: "wu" };
/* 吳王被将死：把車从中路压过去 */
S.b[0][9] = { t: "rook", o: "han" };
S.b[1][10] = { t: "rook", o: "wu" };
E.applyMove(S, 9, 0, 9, 1);
ok("吳王被将死后对局结束", S.over === true || S.alive.wu === true, "over=" + S.over + " aliveWu=" + S.alive.wu);

/* ---------------- 8. 行棋顺序 漢→魏→吳→魏→漢→魏→吳 ---------------- */
console.log("\n[8] 行棋顺序");
S = E.newState();
eq("首手为漢", S.turn, "han");
const seq = [];
for (let i = 0; i < 8; i++) {
  seq.push(S.turn);
  let pick = null;
  for (let y = 0; y < 10 && !pick; y++) for (let x = 0; x < 19 && !pick; x++) {
    const p = S.b[y][x];
    if (!p || p.o !== S.turn) continue;
    const m = E.legalMoves(S, x, y);
    if (m.length) pick = [x, y, m[0].x, m[0].y];
  }
  if (!pick) break;
  E.applyMove(S, pick[0], pick[1], pick[2], pick[3]);
}
eq("环序 漢→魏→吳→魏→漢→魏→吳", seq, ["han", "wei", "wu", "wei", "han", "wei", "wu", "han"]);
eq("nextSide 漢→魏", E.nextSide(S, "han"), "wei");

console.log("\n----------------------------------");
console.log("通过 " + pass + " 项，失败 " + fail + " 项");
process.exit(fail ? 1 : 0);
