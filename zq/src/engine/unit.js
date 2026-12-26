// 单位工厂与派生属性
// 六大属性 → 活力(HP) / 精力(MP) / 信心 / 物攻 / 策攻 / 防御 / 闪避 / 回击 / 暴击 / 策攻闪避
import { CLASSES, patternOf, WEAPONS } from '../data/classes.js?v=52';
import { SKILLS } from '../data/skills.js?v=52';
import { STAT, COMBAT } from '../config.js?v=52';
import { atkMul, stratMul, defMul, effMov } from './status.js?v=52';

const r1 = (n) => Math.round(n * 10) / 10;

export function createUnit(def, faction) {
  const cls = CLASSES[def.cls];
  if (!cls) throw new Error(`未知兵种 ${def.cls}（${def.name}）`);
  const u = {
    id: def.id,
    name: def.name,
    faction,
    cls: def.cls,
    clsName: cls.name,
    tier: cls.tier,
    lv: def.lv || 1,
    exp: def.exp || 0,        // 队伍记录里带着的零头经验，不能在这里丢掉
    stat: { ...def.stat },
    weapon: def.weapon || cls.weapon,
    skills: def.skills === 'ALL' ? Object.keys(SKILLS) : (def.skills || []).slice(),
    bio: def.bio || '',
    items: (def.items || []).map((i) => ({ ...i })),
    status: {},
    leader: !!def.leader,
    // 友军 NPC：算我方阵营（会被敌方打、也算「我方还有人」），但玩家不能选中/操控
    npc: !!def.npc,
    x: def.x,
    y: def.y,
    done: false,
    // 下面这些由 recalc 填
    maxHp: 1, hp: 1,
    maxMp: 0, mp: 0,
    maxMorale: 1, morale: 1,
    atkP: 0, atkS: 0, def: 0,
    dodge: 0, riposte: 0, crit: 0, stratDodge: 0,
    mov: 3, block: [], pattern: 'cross', range: [1, 1], weaponName: '',
  };
  recalc(u, true);
  return u;
}

/**
 * 重算派生值。fill=true 时把三条槽拉满（新建/转职用），否则只做上限裁剪。
 * 等级成长：每级 +STAT.lvGrowth（当前 4%，见 data/balance.js 的 LEVEL.growth）
 */
export function recalc(u, fill = false) {
  const c = CLASSES[u.cls];
  const s = u.stat;
  const g = 1 + (u.lv - 1) * STAT.lvGrowth;

  u.maxHp = Math.round(STAT.hpBase + s.ti * g * STAT.hpPerTi);
  u.maxMp = Math.round(STAT.mpBase + s.zhi * g * STAT.mpPerZhi);
  u.maxMorale = Math.round(STAT.moraleBase + s.le * STAT.moralePerLe);

  u.atkP = r1(s.wu * g * STAT.atkPerWu * c.atkMod);
  u.atkS = r1(s.zhi * g * STAT.stratPerZhi * (c.strat || 1));
  u.def = r1(s.ti * g * STAT.defPerTi * c.defMod);

  u.dodge = s.min * g * COMBAT.dodgePerMin;
  u.riposte = s.min * g * COMBAT.ripostePerMin;
  u.crit = s.xing * g * COMBAT.critPerXing;
  u.stratDodge = s.xing * g * COMBAT.stratDodgePerXing;

  u.mov = c.mov;
  u.block = (c.block || []).slice();
  u.pattern = patternOf(u.cls, u.weapon);
  u.range = [1, 1];
  u.weaponName = WEAPONS[u.weapon]?.name || '—';
  u.clsName = c.name;
  u.tier = c.tier;

  if (fill) {
    u.hp = u.maxHp;
    u.mp = u.maxMp;
    u.morale = u.maxMorale;
  } else {
    u.hp = Math.min(u.hp, u.maxHp);
    u.mp = Math.min(u.mp, u.maxMp);
    u.morale = Math.min(u.morale, u.maxMorale);
  }
  return u;
}

// 基础派生值 × 状态修正（攻强/攻弱/魅惑/减策/防固/防脆…）
export const attackPower = (u) => u.atkP * atkMul(u);
export const stratPower = (u) => u.atkS * stratMul(u);
export const defendPower = (u) => u.def * defMul(u);
export const movePower = (u) => effMov(u);
export const hpRatio = (u) => Math.max(0, u.hp / u.maxHp);
export const mpRatio = (u) => (u.maxMp ? Math.max(0, u.mp / u.maxMp) : 0);
export const moraleRatio = (u) => Math.max(0, Math.min(1, u.morale / u.maxMorale));






