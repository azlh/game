/* 成三棋 · 规则回归（node tests/test-morris.cjs）
 * 用最小 DOM 桩跑真实 index.html 里的模块，靠点击 .gc + 读存档校验规则 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const blocks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (blocks.length < 2) { console.error("脚本块不足"); process.exit(1); }

/* ---------------- 最小 DOM 桩 ---------------- */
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
    focus() { }, click() { }, closest() { return this; },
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
global.requestAnimationFrame = function (fn) { return 0; };
global.document = {
  createElement: mkEl, createElementNS: (ns, t) => mkEl(t),
  getElementById: id => (byId[id] = byId[id] || mkEl("div")),
  querySelector: () => null,
  addEventListener: (t, f) => { (docH[t] = docH[t] || []).push(f); },
  body: mkEl("body"), documentElement: mkEl("html")
};
global.setTimeout = function (fn) { timers.push(fn); return timers.length; };
let timers = [];

vm.runInThisContext(blocks[0]);
try { vm.runInThisContext(blocks[1]); } catch (e) { /* 尾部三国棋界面块在桩环境下可能中断，不影响已注册棋种 */ }
const BG = global.BG;

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.log("  ✗ " + name + (extra != null ? "  → " + extra : "")); }
}
function eq(name, a, b) { ok(name, JSON.stringify(a) === JSON.stringify(b), JSON.stringify(a) + " ≠ " + JSON.stringify(b)); }

/* 启动大厅 */
(docH["DOMContentLoaded"] || []).forEach(f => f());
function show(id) { global.location.hash = "#" + id; (docH["hashchange"] || []).forEach(f => f()); }
function walk(n, out) { (n.children || []).forEach(c => { out.push(c); walk(c, out); }); return out; }
function nodes() { return walk(byId["ogBoard"], []); }
function cells() { return nodes().filter(n => n.dataset && n.dataset.i !== undefined); }
function surface() { return nodes().find(n => /gp-surface/.test(n.className || "")); }
function clickCell(i) {
  const c = cells()[i];
  if (!c) throw new Error("找不到第 " + i + " 个落点");
  surface()._h.click({ target: c });
}
function btns() { return walk(byId["ogOpts"], []).filter(n => n.tagName === "button" || n.onclick); }
function clickBtn(text) {
  const b = btns().find(n => (n.textContent || "").indexOf(text) >= 0);
  if (!b) throw new Error("找不到按钮 " + text + "，现有：" + btns().map(n => n.textContent).join("|"));
  if (b.onclick) b.onclick(); else b._h.click({ target: b });
  return b;
}
function state() { const v = localStorage.getItem("zy.morris.game"); return v ? JSON.parse(v) : null; }
function info() { return byId["ogInfo"].innerHTML; }
function count(s) { const st = state(); return st.b.filter(p => p === s).length; }

/* 以「继续上局」方式装载指定局面 */
const EMPTY = n => { const a = []; for (let i = 0; i < 24; i++) a[i] = null; return a; };
function loadPos(pos, turn) {
  const b = EMPTY();
  (pos.b || []).forEach(i => b[i] = "b");
  (pos.w || []).forEach(i => b[i] = "w");
  localStorage.setItem("zy.morris.game", JSON.stringify({ n: 30, b: b, t: turn || "b", u: { b: 0, w: 0 }, o: false, q: 0, l: null }));
  show("home"); show("morris");
  clickBtn("继续上局");
}

/* ---------------- 1. 棋盘与开局 ---------------- */
console.log("\n[1] 棋盘与开局");
show("morris");
eq("24 个落点", cells().length, 24);
const svgKids = surface().children[0].children;
eq("三层方框", svgKids.filter(n => n.tagName === "rect").length, 3);
eq("四条横贯线（八段）", svgKids.filter(n => n.tagName === "line").length, 8);
eq("落点小圆 24 个", svgKids.filter(n => n.tagName === "circle").length, 24);
eq("开局黑先、各 9 子待布", [state().t, state().u.b, state().u.w], ["b", 9, 9]);

/* ---------------- 2. 布子阶段 18 手 ---------------- */
console.log("\n[2] 布子阶段");
show("home"); show("morris");
const seq = [0, 8, 4, 10, 2, 12, 6, 14, 16, 20, 22, 18, 3, 13, 5, 21, 19, 23];
let capped = 0;
seq.forEach(function (i) {
  if (state().u.b === 0 && state().u.w === 0) return;
  clickCell(i);
  const st = state();
  /* 若成三待提子，随手提掉第一枚可提子，继续布子 */
  if (/成三！/.test(info())) {
    const cc = cells().findIndex(c => /canCap/.test(c.className));
    if (cc >= 0) { clickCell(cc); capped++; }
  }
});
eq("双方 9 子布完", [state().u.b, state().u.w], [0, 0]);
ok("盘上子数 = 18 − 提子数", count("b") + count("w") === 18 - capped, count("b") + count("w") + " / 提子 " + capped);
eq("布完轮到黑", state().t, "b");

/* ---------------- 3. 走子：走一格 ---------------- */
console.log("\n[3] 走子");
const s0 = state().b.slice();
const own = s0.map((p, i) => p === "b" ? i : -1).filter(i => i >= 0);
let moved = false;
for (const p of own) {
  clickCell(p);
  const mvs = cells().map((c, i) => /mv/.test(c.className) ? i : -1).filter(i => i >= 0);
  if (!mvs.length) continue;
  clickCell(mvs[0]);
  const b1 = state().b;
  ok("沿连线走到空点", b1[p] === null && b1[mvs[0]] === "b");
  eq("走子后轮到白", state().t, "w");
  moved = true;
  break;
}
ok("走子阶段有合法着法", moved);

/* ---------------- 4. 成三提子 + 三里子受保护 ---------------- */
console.log("\n[4] 成三提子与保护");
loadPos({ b: [0, 1, 3, 8, 10], w: [16, 17, 18, 20, 22] });
clickCell(3); clickCell(2);          /* 3 → 2 与 0、1 成三 */
ok("成三后进入待提子", /成三！/.test(info()));
const ccap = cells().map((c, i) => /canCap/.test(c.className) ? i : -1).filter(i => i >= 0);
eq("只有非三中的白子可提（20/22）", ccap.sort((a, b) => a - b), [20, 22]);
const before = state().b.slice();
clickCell(16);                        /* 三中的子：应被拒绝 */
eq("点三中的子无效", state().b, before);
ok("仍在待提子", /成三！/.test(info()));
clickCell(22);
eq("提子后白少一子", [count("w"), state().b[22], state().t], [4, null, "w"]);

/* ---------------- 5. 对方全在三中：可任提 ---------------- */
console.log("\n[5] 全在三中可任提");
loadPos({ b: [0, 1, 3, 8, 10], w: [16, 17, 18] });
clickCell(3); clickCell(2);
const cc2 = cells().map((c, i) => /canCap/.test(c.className) ? i : -1).filter(i => i >= 0);
eq("三条三线全可提", cc2.sort((a, b) => a - b), [16, 17, 18]);
clickCell(17);
ok("吃到只剩 2 子即胜", /胜/.test(info()) && count("w") === 2, info());

/* ---------------- 6. 飞子（只剩 3 子可飞） ---------------- */
console.log("\n[6] 飞子");
loadPos({ b: [0, 4, 16], w: [8, 10, 12, 20] });
clickCell(0); clickCell(23);
eq("三子可飞到任意空点", [state().b[23], state().b[0]], ["b", null]);
clickBtn("飞子：");                   /* 关掉飞子规则 */
clickCell(23); clickCell(7);
eq("关掉飞子后不能远跳", [state().b[23], state().b[7]], ["b", null]);

/* ---------------- 7. AI 双方对弈 ---------------- */
console.log("\n[7] AI 对弈");
show("home"); show("morris");
clickBtn("黑方："); clickBtn("白方：");
clickBtn("开始游戏");
let steps = 0;
while (timers.length && steps < 2000) { const f = timers.shift(); f(); steps++; }
const fin = state();
ok("AI 能下完整局（手数 ≥ 20）", fin.n >= 20, "手数 " + fin.n);
ok("终局或仍在推进", fin.o === true || fin.n >= 20);

/* ---------------- 8. 存档往返 ---------------- */
console.log("\n[8] 续局");
const snap = state();
show("home"); show("morris");
clickBtn("继续上局");
eq("续局后盘面一致", state().b, snap.b);
eq("续局后手数一致", state().n, snap.n);

console.log("\n通过 " + pass + " 项，失败 " + fail + " 项");
process.exit(fail ? 1 : 0);
