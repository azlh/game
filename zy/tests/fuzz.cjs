/* 随机对局压力测试（node tests/fuzz.cjs [局数] [最长手数]） */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];
vm.runInThisContext(code + "\n;globalThis.Engine = Engine;");
const E = globalThis.Engine;

const GAMES = parseInt(process.argv[2] || "60", 10);
const MAXPLY = parseInt(process.argv[3] || "220", 10);

let seed = 20261214;
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }

let ends = { wei: 0, han: 0, wu: 0, draw: 0, unfinished: 0 };
let phase2 = 0, maxPly = 0;
const t0 = Date.now();

for (let g = 0; g < GAMES; g++) {
  const S = E.newState();
  let ply = 0;
  while (ply < MAXPLY && !S.over) {
    const all = [];
    for (let y = 0; y < 10; y++) for (let x = 0; x < 19; x++) {
      const p = S.b[y][x];
      if (!p || p.o !== S.turn) continue;
      for (const m of E.legalMoves(S, x, y)) all.push([x, y, m.x, m.y]);
    }
    if (!all.length) { break; }
    const mv = all[Math.floor(rnd() * all.length)];
    E.applyMove(S, mv[0], mv[1], mv[2], mv[3]);
    ply++;

    /* 不变量：王必在本宫；轮到的一方必有子可动（不卡死） */
    if (!S.over) {
      for (const side of ["wei", "han", "wu"]) {
        if (!S.alive[side]) continue;
        const k = S.kings[side], bx = S.seat[side];
        if (!bx || k.x < bx[0] || k.x > bx[1] || k.y < bx[2] || k.y > bx[3]) {
          console.error(`局 ${g} 第 ${ply} 手：${side} 王 (${k.x},${k.y}) 跑出行宫 ${bx}`);
          process.exit(1);
        }
      }
      if (S.alive[S.turn] && !E.hasLegalMove(S, S.turn)) {
        console.error(`局 ${g} 第 ${ply} 手：轮到 ${S.turn} 却无子可动（卡死）`);
        process.exit(1);
      }
    }
  }
  maxPly = Math.max(maxPly, ply);
  if (S.phase === 2) phase2++;
  if (S.over) {
    if (S.winner) ends[S.winner]++; else ends.draw++;
  } else ends.unfinished++;

  /* 一致性检查 */
  for (const side of ["wei", "han", "wu"]) {
    if (!S.alive[side]) continue;
    const k = S.kings[side], kp = S.b[k.y] && S.b[k.y][k.x];
    if (!kp || kp.t !== "king" || kp.o !== side) {
      console.error(`局 ${g}: ${side} 王的记录与实际棋子不一致 →`, k, kp);
      process.exit(1);
    }
  }
}

const ms = Date.now() - t0;
console.log(`完成 ${GAMES} 局，最长 ${maxPly} 手，用时 ${ms}ms`);
console.log(`进入后局 ${phase2} 局`);
console.log(`结局：魏胜 ${ends.wei} / 漢胜 ${ends.han} / 吳胜 ${ends.wu} / 判和 ${ends.draw} / 未终局 ${ends.unfinished}`);
