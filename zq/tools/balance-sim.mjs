// 成长曲线核算：用 src/data/balance.js 的同一份数据，算出「打一遍第一章」的等级
// 用法：node tools/balance-sim.mjs
// 两种跑法：
//   A 理想线 —— 六节全胜，每节把敌方血量打光（战斗经验上限）
//   B 真实线 —— 1.1 剧情必败（没有结算经验，只吃到零星战斗经验），其余按 85% 交战度
import {
  LEVEL, EXP_GAIN, CH1_PACE, expNeedOf, enemyLvFor,
} from '../src/data/balance.js';
import { SECTIONS, RECRUIT_NAMES } from '../src/data/chapter1.js';

const ORDER = SECTIONS.map((s) => s.id);
const RECRUIT = Object.fromEntries(
  SECTIONS.filter((s) => s.reward?.recruit).map((s) => [s.id, RECRUIT_NAMES[s.reward.recruit] || s.title]),
);
const ALLY_LV = Object.fromEntries(SECTIONS.map((s) => [s.id, s.ally?.lv || 1]));
const FOE_COUNT = Object.fromEntries(
  SECTIONS.map((s) => [s.id, (s.forces || []).reduce((n, f) => n + (f.count || 1), 0)]),
);

const g = (lv) => 1 + (lv - 1) * LEVEL.growth;
const foeHp = (lv, leader) => {
  const ti = 6 + lv + (leader ? 2 : 0);   // FOE_STAT 的体质（主将 +2）
  return Math.round(14 + ti * g(lv) * 1.4);
};

function run({ label, winFirst = true, engage = 1 }) {
  let party = [{ name: '主角', lv: LEVEL.start, exp: 0 }];
  const levelUp = (u, exp) => {
    u.exp += exp;
    while (u.exp >= expNeedOf(u.lv) && u.lv < LEVEL.hardCap) { u.exp -= expNeedOf(u.lv); u.lv++; }
  };
  const avgLv = () => party.reduce((s, u) => s + u.lv, 0) / party.length;
  const rows = [];

  for (const id of ORDER) {
    const pace = CH1_PACE[id];
    const eLv = enemyLvFor(id, avgLv());
    const N = FOE_COUNT[id];
    const hpTotal = foeHp(eLv, false) * (N - 1) + foeHp(eLv + 2, true);
    const P = party.length;
    const won = id === ORDER[0] ? winFirst : true;
    const rate = won ? engage : 0.15;              // 1.1 打不动多少人
    const combatEach = ((hpTotal * EXP_GAIN.perDamage + N * EXP_GAIN.perKill) / P) * rate;
    const clearExp = won ? pace.clearExp : (pace.failExp || 0);

    const before = party.map((u) => u.lv).join('/');
    for (const u of party) levelUp(u, combatEach);
    for (const u of party) levelUp(u, clearExp);
    const joinLv = Math.max(1, Math.min(LEVEL.hardCap, Math.round(avgLv())));
    party.push({ name: RECRUIT[id], lv: joinLv, exp: 0 });

    rows.push({
      id, expectLv: pace.expectLv, enemyLv: eLv, enemies: N, party: P,
      won, combatEach: Math.round(combatEach), clearExp,
      before, after: party.map((u) => u.lv).join('/'),
      join: `${RECRUIT[id]} Lv${joinLv}`, allyLv: ALLY_LV[id],
    });
  }

  console.log(`\n=== ${label} ===`);
  console.log('节      期望 敌方 敌数 队伍 战斗/人 结算 胜负 战前 → 战后            招募');
  for (const r of rows) {
    console.log(
      `${r.id}  ${String(r.expectLv).padStart(4)} ${String(r.enemyLv).padStart(4)} ${String(r.enemies).padStart(4)} `
      + `${String(r.party).padStart(4)} ${String(r.combatEach).padStart(6)} ${String(r.clearExp).padStart(4)} `
      + `${r.won ? ' 胜 ' : ' 败 '} ${r.before} → ${r.after}  ${r.join}`,
    );
  }
  console.log('收尾：', party.map((u) => `${u.name} Lv${u.lv}`).join(' · '));
  console.log('平均：', avgLv().toFixed(1), `/ 目标 ${LEVEL.goal}`);
  return party;
}

const A = run({ label: 'A 理想线（六节全胜）', winFirst: true, engage: 1 });
const B = run({ label: 'B 真实线（1.1 必败 + 85% 交战度）', winFirst: false, engage: 0.85 });

console.log('\nLv1 → Lv10 需要总经验：',
  (() => { let s = 0; for (let lv = 1; lv < LEVEL.goal; lv++) s += expNeedOf(lv); return s; })());
console.log('每级所需：', Array.from({ length: 12 }, (_, i) => `Lv${i + 1}:${expNeedOf(i + 1)}`).join(' '));
const low = (list) => list.filter((u) => u.lv < LEVEL.goal).map((u) => `${u.name} Lv${u.lv}`);
console.log('A 线未到 Lv10：', low(A).join('、') || '无');
console.log('B 线未到 Lv10：', low(B).join('、') || '无');
