/* 六博棋 · 规则回归（node tests/test-liubo.cjs）
 * 最小 DOM 桩跑真实 index.html 的模块，点击 .gc / 鱼 / 营位，读存档校验规则 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const blocks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (blocks.length < 2) { console.error("脚本块不足"); process.exit(1); }

function mkEl(tag) {
  const n = {
    tagName: tag, className: "", textContent: "", children: [], hidden: false,
    disabled: false, style: { cssText: "" }, dataset: {}, _h: {},
    appendChild(c) { this.children.push(c); return c; },
    insertBefore(c) { this.children.unshift(c); return c; },
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); return c; },
    setAttribute(k, v) { this[k] = v; }, getAttribute(k) { return this[k]; },
    addEventListener(t, f) { this._h[t] = f; }, removeEventListener() { },
    querySelector() { return null; }, querySelectorAll() { return []; },
    classList: { add() { }, remove() { }, toggle() { }, contains() { return false; } },
    focus() { }, click() { },
    closest(sel) {
      const cls = String(sel).replace(/^\./, "");
      return (this.className || "").split(/\s+/).indexOf(cls) >= 0 ? this : null;
    },
    get firstChild() { return this.children[0] || null; },
    get innerHTML() { return this._html || ""; },
    set innerHTML(v) { this._html = v; if (v === "") this.children.length = 0; },
    get offsetWidth() { return 420; }, get clientWidth() { return 1000; }
  };
  return n;
}
const byId = {}, docH = {};
global.localStorage = {
  _m: {}, setItem(k, v) { this._m[k] = String(v); },
  getItem(k) { return k in this._m ? this._m[k] : null; }, removeItem(k) { delete this._m[k]; }
};
global.window = global;
global.location = { hash: "" };
global.scrollTo = function () { };
global.addEventListener = (t, f) => { (docH[t] = docH[t] || []).push(f); };
global.requestAnimationFrame = function () { return 0; };
global.document = {
  createElement: mkEl, createElementNS: (ns, t) => mkEl(t),
  getElementById: id => (byId[id] = byId[id] || mkEl("div")),
  querySelector: () => null,
  addEventListener: (t, f) => { (docH[t] = docH[t] || []).push(f); },
  body: mkEl("body"), documentElement: mkEl("html")
};
let timers = [];
global.setTimeout = function (fn) { timers.push(fn); return timers.length; };

vm.runInThisContext(blocks[0]);
try { vm.runInThisContext(blocks[1]); } catch (e) { }
const BG = global.BG;

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.log("  ✗ " + name + (extra != null ? "  → " + extra : "")); }
}
function eq(name, a, b) { ok(name, JSON.stringify(a) === JSON.stringify(b), JSON.stringify(a) + " ≠ " + JSON.stringify(b)); }

(docH["DOMContentLoaded"] || []).forEach(f => f());
function show(id) { global.location.hash = "#" + id; (docH["hashchange"] || []).forEach(f => f()); }
function walk(n, out) { (n.children || []).forEach(c => { out.push(c); walk(c, out); }); return out; }
function nodes() { return walk(byId["ogBoard"], []); }
function cells() { return nodes().filter(n => n.dataset && n.dataset.i !== undefined); }
function slots() { return nodes().filter(n => n.dataset && n.dataset.c !== undefined); }
function surface() { return nodes().find(n => /gp-surface/.test(n.className || "")); }
function clickCell(i) {
  const c = cells()[i];
  if (!c) throw new Error("找不到第 " + i + " 个棋位");
  surface()._h.click({ target: c });
}
function fish() {
  const f = nodes().find(n => /lbFish/.test(n.className || ""));
  if (!f) throw new Error("找不到鱼");
  surface()._h.click({ target: f });
  return f;
}
function clickSlot(s) {
  const tray = nodes().find(n => new RegExp("lbT" + (s === 0 ? "B" : "W")).test(n.className || ""));
  if (!tray) throw new Error("找不到第 " + s + " 方营盘");
  const slot = tray.children.find(c => /lbSlot/.test(c.className || ""));
  if (!slot) throw new Error("找不到营位");
  tray._h.click({ target: slot });
}
function btns() { return walk(byId["ogOpts"], []).filter(n => n.tagName === "button" || n.onclick); }
function clickBtn(text) {
  const b = btns().find(n => (n.textContent || "").indexOf(text) >= 0);
  if (!b) throw new Error("找不到按钮 " + text + "，现有：" + btns().map(n => n.textContent).join("|"));
  if (b.onclick) b.onclick(); else b._h.click({ target: b });
  return b;
}
function barBtns() { return walk(byId["ogBoard"], []).filter(n => /lbRoll|lbPass/.test(n.className || "")); }
function clickBar(text) {
  const b = barBtns().find(n => (n.textContent || "").indexOf(text) >= 0);
  if (!b) throw new Error("找不到骰栏按钮 " + text + "，现有：" + barBtns().map(n => n.textContent).join("|"));
  b.onclick();
  return b;
}
function state() { const v = localStorage.getItem("zy.liubo.game"); return v ? JSON.parse(v) : null; }
function info() { return byId["ogInfo"].innerHTML; }
function barText() { return nodes().map(n => (n.textContent || "") + " " +
  (n.children || []).map(c => c.textContent || "").join(" ")).join(" "); }
function mvs() { return cells().map((c, i) => /mv/.test(c.className) ? i : -1).filter(i => i >= 0); }
function flush(limit) {
  let steps = 0;
  while (timers.length && steps < (limit || 4000)) { const f = timers.shift(); f(); steps++; }
}
const realRandom = Math.random;
function forceRoll(n) {
  let i = 0;
  Math.random = () => (i++ < n ? 0.1 : 0.9);
}
function freeRandom() { Math.random = realRandom; }

const EMPTYB = () => { const a = []; for (let i = 0; i < 25; i++) a[i] = null; return a; };
const EMPTYX = () => { const a = []; for (let i = 0; i < 25; i++) a[i] = false; return a; };
function loadPos(pos, turn, extra) {
  const b = EMPTYB(), x = EMPTYX();
  (pos.b || []).forEach(i => b[i] = "b");
  (pos.w || []).forEach(i => b[i] = "w");
  (pos.x || []).forEach(i => x[i] = true);
  const d = Object.assign({ n: 30, b: b, x: x, c: [pos.cb == null ? 6 : pos.cb, pos.cw == null ? 6 : pos.cw],
    sc: [pos.sb || 0, pos.sw || 0], fl: pos.fl == null ? 2 : pos.fl,
    t: turn || 0, o: false, w: -1, la: null }, extra || {});
  localStorage.setItem("zy.liubo.game", JSON.stringify(d));
  show("home"); show("liubo");
  clickBtn("继续上局");
}

/* ---------------- 1. 棋盘 ---------------- */
console.log("\n[1] 博局与营");
show("liubo");
clickBtn("白方：");                   /* 先改成两方都由人点，便于逐手校验 */
clickBtn("开始游戏");
eq("25 个棋位（12 道 + 12 辐条 + 方）", cells().length, 25);
eq("开局两营各 6 子", [state().c[0], state().c[1], state().b.filter(Boolean).length], [6, 6, 0]);
eq("开局黑先、两鱼在座", [state().t, state().fl], [0, 2]);
ok("营位可点出营（骰栏先要掷箸）", barBtns().some(b => /掷/.test(b.textContent)));

/* ---------------- 2. 掷箸与出营 ---------------- */
console.log("\n[2] 掷箸 · 出营");
forceRoll(4); clickBar("掷"); freeRandom();
ok("掷出白面 4", /白面 4/.test(barText()), barText());
clickSlot(0);
eq("黑子落北张、营中剩 5", [state().b[0], state().c[0]], ["b", 5]);
eq("北张画出来的是黑子", cells()[0].children.map(c => c.className).join("|"), "pc b");
ok("出营花 1 步，余 3 步", /余 3 步/.test(barText()), barText());

/* ---------------- 3. 行散：只能顺时针 ---------------- */
console.log("\n[3] 散只顺时针走");
clickCell(0);
eq("可落点 = 前方 1/2/3 道", mvs().sort((a, b) => a - b), [1, 2, 3]);
clickCell(3);
eq("走到东张", [state().b[3], state().b[0], state().t], ["b", null, 1]);

/* ---------------- 4. 成枭：散走到对方张 ---------------- */
console.log("\n[4] 成枭");
loadPos({ b: [5] });
forceRoll(1); clickBar("掷"); freeRandom();
clickCell(5); clickCell(6);
eq("5 → 6（南张＝黑方对方的张）", state().b[6], "b");
eq("该子竖为枭", state().x[6], true);
eq("枭不算吃子，筹仍为 0", state().sc[0], 0);

/* ---------------- 5. 吃子回营 + 得 1 筹 ---------------- */
console.log("\n[5] 吃子");
loadPos({ b: [3], w: [4] });
forceRoll(1); clickBar("掷"); freeRandom();
clickCell(3); clickCell(4);
eq("白子被打回本营", [state().b[4], state().c[1]], ["b", 7]);
eq("吃子得 1 筹", state().sc[0], 1);

/* ---------------- 6. 散不能入辐条，枭可以 ---------------- */
console.log("\n[6] 辐条只有枭能进");
loadPos({ b: [0] });
forceRoll(2); clickBar("掷"); freeRandom();
clickCell(0);
eq("散的两步落点只有顺时针 1/2 道", mvs().sort((a, b) => a - b), [1, 2]);
clickBar("换手");
loadPos({ b: [0], x: [0], cb: 5 });
forceRoll(2); clickBar("掷"); freeRandom();
clickCell(0);
eq("枭可顺逆 + 入辐条：1/2/10/11/道12/揭13", mvs().sort((a, b) => a - b), [1, 2, 10, 11, 12, 13]);

/* ---------------- 7. 牵鱼计筹 ---------------- */
console.log("\n[7] 牵鱼");
loadPos({ b: [24], x: [24], cb: 5 });
forceRoll(3); clickBar("掷"); freeRandom();
ok("枭在方时鱼可点（金圈）", /eat/.test(nodes().filter(n => /lbFish/.test(n.className || ""))[0].className));
fish();
eq("牵第一尾鱼得 2 筹、水余 1 尾", [state().sc[0], state().fl], [2, 1]);
eq("牵鱼后换手", state().t, 1);

/* ---------------- 8. 满 6 筹获胜 ---------------- */
console.log("\n[8] 六筹胜");
loadPos({ b: [3], w: [4], sb: 5 });
forceRoll(1); clickBar("掷"); freeRandom();
clickCell(3); clickCell(4);
eq("第 6 筹到手即终局", state().o, true);
eq("胜者为黑", state().w, 0);
ok("提示写胜方", /胜/.test(info()), info());

/* ---------------- 9. 上一手轨迹 ---------------- */
console.log("\n[9] 上一手轨迹");
loadPos({ b: [2] });
forceRoll(3); clickBar("掷"); freeRandom();
clickCell(2); clickCell(5);
const la = state().la;
ok("轨迹点从 2 连到 5", la && la.path[0] === 2 && la.path[la.path.length - 1] === 5, JSON.stringify(la));
const lines = nodes().filter(n => n.tagName === "polyline");
ok("棋盘上画出了绿色航线", lines.length >= 1);

/* ---------------- 10. 续局往返 ---------------- */
console.log("\n[10] 续局");
const snap = state();
show("home"); show("liubo");
clickBtn("继续上局");
eq("续局盘面一致", state().b, snap.b);
eq("续局枭位一致", state().x, snap.x);
eq("续局手数一致", state().n, snap.n);

/* ---------------- 11. AI 对弈 ---------------- */
console.log("\n[11] 电脑陪玩");
show("home"); show("liubo");
clickBtn("黑方：");
clickBtn("白方：");
clickBtn("开始游戏");
flush(4000);
const fin = state();
ok("电脑能自行走棋（手数增长）", fin.n >= 6, "手数 " + fin.n);
ok("盘上有子或已终局", fin.b.filter(Boolean).length > 0 || fin.o, JSON.stringify(fin.c));

console.log("\n通过 " + pass + " 项，失败 " + fail + " 项");
process.exit(fail ? 1 : 0);
