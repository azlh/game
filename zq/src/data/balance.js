// 全局数值基准：等级 / 经验 / 每节战力预期
// 成长曲线只在这里维护，engine 与章节配置都从这里取；
// `node tools/balance-sim.mjs` 会用同一份数据把「打到第几节大概几级」算出来。
//
// 设计目标（一周目 = 第一章 · 战国 六节）：
//   主角 Lv1 起步 → 走完 1.6 大约 Lv10，其余队员跟到 8~10 级；
//   单靠每节结算经验能到 Lv8~9，打完战斗的额外经验补到 Lv10。
export const LEVEL = {
  base: 24,        // expNeed(lv) = base + per × lv
  per: 12,
  growth: 0.04,    // 每级 +4% 属性（体质→活力、武力→物攻都吃这一档）
  start: 1,        // 主角初始等级
  goal: 10,        // 一周目收尾目标等级
  hardCap: 40,     // 防御性上限，别让数值算飞
};

// 战斗经验：伤害 / 击杀 / 挨打
export const EXP_GAIN = { perDamage: 0.25, perKill: 5, perHurt: 0.2 };

// 第一章六节的节奏表
//   expectLv : 进入这一节时的期望队伍等级（敌人等级以此为基准，不再叠「队伍平均」）
//   enemyLv  : 这一节敌方基准等级（主将会再 +1~+2）
//   clearExp : 通关后每个存活出战的队员拿到的结算经验
//   failExp  : 剧情必败节的「剧情经验」（1.1 那种输了也要往前走的一节），其余节不给
export const CH1_PACE = {
  ch1s1: { expectLv: 1, enemyLv: 3, clearExp: 70, failExp: 45 },
  ch1s2: { expectLv: 3, enemyLv: 2, clearExp: 95 },
  ch1s3: { expectLv: 4, enemyLv: 4, clearExp: 110 },
  ch1s4: { expectLv: 5, enemyLv: 5, clearExp: 135 },
  ch1s5: { expectLv: 6, enemyLv: 6, clearExp: 160 },
  ch1s6: { expectLv: 7, enemyLv: 7, clearExp: 210 },
};

/** 升到下一级需要的经验 */
export const expNeedOf = (lv) => LEVEL.base + LEVEL.per * lv;

/** 从 lvFrom 一路升到 lvTo 需要的总经验 */
export function expToLevel(lvFrom, lvTo) {
  let sum = 0;
  for (let lv = lvFrom; lv < lvTo; lv++) sum += expNeedOf(lv);
  return sum;
}

/** 敌方等级：以节内基准为准，玩家在灵山刷过头才慢慢追上来（每高 2 级追 1 级，最多 +2） */
export function enemyLvFor(sectionId, partyAvgLv) {
  const pace = CH1_PACE[sectionId];
  if (!pace) return Math.max(1, Math.round(partyAvgLv));
  const over = Math.max(0, Math.round(partyAvgLv) - pace.expectLv);
  return Math.max(1, pace.enemyLv + Math.min(2, Math.floor(over / 2)));
}
