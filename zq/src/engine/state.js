import { parseMap } from './map.js?v=52';
import { createUnit, recalc } from './unit.js?v=52';
import {
  calcDamage, stratDamage, effectiveness, hitChance, critChance,
  riposteChance, comboChance, stratChance,
} from './combat.js?v=52';
import { tileCanHit } from './grid.js?v=52';
import { SKILLS, inRangeOf } from '../data/skills.js?v=52';
import { CLASSES } from '../data/classes.js?v=52';
import {
  addStatus, removeStatus, clearAllStatus, hasStatus, tickStatuses, turnBlocked, statusList, STATUS,
} from './status.js?v=52';
import {
  FACTIONS, MUL, COMBAT, PLAYER, ENEMY, MAX_TURNS, LEADER_DEFEAT_ENDS,
  WEATHERS, WEATHER_CHANGE, EXP, PROMOTE_LV,
} from '../config.js?v=52';
import {
  envMod, WEATHER_HAZARD, nearMountain, isNightTurn, dayInCycle,
  NIGHT_VISION, DAY_TURNS, NIGHT_TURNS, terrainRule,
} from './terrain.js?v=52';
import { expNeedOf } from '../data/balance.js?v=52';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** 升到下一级所需经验（曲线在 data/balance.js） */
export const expNeed = expNeedOf;

/**
 * 战斗状态机（不碰 DOM，可被 node 直接跑测试）
 * 事件：log / change / combat / phase / over / reset
 */
export class Game {
  constructor(mapDef, opts = {}) {
    this.mapDef = mapDef;
    this.rng = opts.rng || Math.random;   // 可注入固定随机数，方便自测
    this.listeners = { log: [], change: [], combat: [], phase: [], over: [], reset: [] };
    this.reset();
  }

  /** 切战场：换地图定义后重建（保留事件监听） */
  loadMap(mapDef) {
    this.mapDef = mapDef;
    this.reset();
  }

  /** 重开：清空状态但保留事件监听 */
  reset() {
    this.map = parseMap(this.mapDef);
    this.units = [];
    this.turn = 1;
    this.phase = PLAYER;
    this.over = null; // null | 'win' | 'lose' | 'draw'
    this.logs = [];
    this.weather = WEATHERS[0];
    this.syncCtx();

    for (const side of this.mapDef.sides) {
      for (const def of side.units) {
        this.units.push(createUnit(def, side.faction));
      }
    }

    this.beginTurn(this.phase);
    this.pushLog(`第 1 回合 · ${FACTIONS[PLAYER].name}军行动 · ${this.weather.name}（${this.weather.desc}）`, 'turn');
    this.emit('reset');
    this.changed();
  }

  // ---------- 日夜 / 天气 ----------
  get isNight() {
    return isNightTurn(this.turn);
  }

  /** 把天气与昼夜写进地图上下文，网格/地形规则从这里读 */
  syncCtx() {
    this.map.ctx = { weather: this.weather?.key || 'clear', night: !!this.isNight };
  }

  /** 每回合按概率换天气（晴天是常态） */
  rollWeather() {
    const r = this.rng();
    const c = WEATHER_CHANGE;
    if (r < c.rain) return WEATHERS.find((w) => w.key === 'rain');
    if (r < c.rain + c.heat) return WEATHERS.find((w) => w.key === 'heat');
    if (r < c.rain + c.heat + c.wind) return WEATHERS.find((w) => w.key === 'wind');
    return WEATHERS.find((w) => w.key === 'clear');
  }

  /** 夜战迷雾：一格是否在 faction 的视野内（己方单位周围 NIGHT_VISION 格） */
  isVisible(x, y, faction) {
    if (!this.isNight) return true;
    return this.aliveUnits(faction).some(
      (u) => Math.max(Math.abs(u.x - x), Math.abs(u.y - y)) <= NIGHT_VISION
    );
  }

  // ---------- 事件 ----------
  on(type, fn) {
    (this.listeners[type] ||= []).push(fn);
    return this;
  }
  emit(type, payload) {
    for (const fn of this.listeners[type] || []) fn(payload);
  }
  changed() {
    this.emit('change');
  }

  // ---------- 查询 ----------
  unitAt(x, y) {
    return this.units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
  }
  aliveUnits(faction) {
    return this.units.filter((u) => u.hp > 0 && (!faction || u.faction === faction));
  }
  enemiesOf(unit) {
    return this.aliveUnits().filter((u) => u.faction !== unit.faction);
  }
  alliesOf(unit) {
    return this.aliveUnits().filter((u) => u.faction === unit.faction);
  }
  leaderOf(faction) {
    return this.units.find((u) => u.faction === faction && u.leader) || null;
  }
  canAct(unit) {
    return !this.over && this.phase === unit.faction && unit.hp > 0 && !unit.done;
  }

  pushLog(text, kind = 'info') {
    const entry = { text, kind, turn: this.turn };
    this.logs.push(entry);
    if (this.logs.length > 80) this.logs.shift();
    this.emit('log', entry);
  }

  // ---------- 信心 / 经验 ----------
  changeMorale(unit, delta) {
    if (!unit) return;
    unit.morale = clamp(unit.morale + delta, 0, unit.maxMorale);
  }

  addExp(unit, amount) {
    if (!unit || unit.hp <= 0 || amount <= 0) return;
    // 经验只算玩家侧：敌人 / 妖兽挨打不该跟着升级变强（否则长局会越打越难）
    if (unit.faction !== PLAYER) return;
    unit.exp += amount;
    while (unit.exp >= expNeed(unit.lv)) {
      unit.exp -= expNeed(unit.lv);
      unit.lv++;
      const hpRatio = unit.hp / unit.maxHp;
      recalc(unit, false);
      unit.hp = Math.max(1, Math.round(unit.maxHp * hpRatio));
      this.pushLog(`${unit.name} 升到 ${unit.lv} 级`, 'level');
      if (this.canPromote(unit).length) {
        this.pushLog(`${unit.name} 可以转职了（${this.canPromote(unit).map((k) => CLASSES[k].name).join(' / ')}）`, 'level');
      }
    }
  }

  /** 可转职的兵种 key 列表（等级到了才有） */
  canPromote(unit) {
    if (!unit) return [];
    const need = PROMOTE_LV[unit.tier];
    if (!need || unit.lv < need) return [];
    return (CLASSES[unit.cls]?.promote || []).slice();
  }

  /** 转职：只改兵种，属性重算，兵力按比例保留 */
  promote(unit, clsKey) {
    const list = this.canPromote(unit);
    if (!list.includes(clsKey)) return false;
    const ratio = unit.hp / unit.maxHp;
    // 有转职道具就消耗一件（没有也允许转，方便测试）
    const itemKey = unit.tier === 1 ? 'zhuanzhi' : 'jingtong';
    const slot = (unit.items || []).find((i) => i.key === itemKey && i.count > 0);
    if (slot) {
      slot.count -= 1;
      this.pushLog(`${unit.name} 使用「${slot.name}」`, 'info');
    }
    unit.cls = clsKey;
    if (!CLASSES[clsKey].weapons) unit.weapon = CLASSES[clsKey].weapon;
    recalc(unit, false);
    unit.hp = Math.max(1, Math.round(unit.maxHp * ratio));
    this.pushLog(`${unit.name} 转职为 ${CLASSES[clsKey].name}`, 'level');
    this.changed();
    return true;
  }

  // ---------- 回合 ----------
  /** 只在回合 1（开局）必定晴天，之后每回合按概率变化 */
  weatherForTurn(turn) {
    if (turn <= 1) return WEATHERS.find((w) => w.key === 'clear');
    return this.rollWeather();
  }

  beginTurn(faction) {
    const prevWeather = this.weather;
    const prevNight = this.isNight;
    const w = this.weatherForTurn(this.turn);
    this.weather = w;
    this.syncCtx();

    if (prevWeather?.key !== w.key && this.turn > 1) {
      this.pushLog(`天气转为「${w.name}」：${w.desc}`, 'weather');
    }
    if (prevNight !== this.isNight) {
      this.pushLog(
        this.isNight
          ? `天黑了 · 夜战迷雾（只能看到己方周围 ${NIGHT_VISION} 格），行军受阻`
          : '天亮了 · 视野恢复',
        'weather'
      );
    }

    for (const u of this.aliveUnits(faction)) {
      u.done = false;

      // 状态结算：先判是否被麻痹/混乱夺走行动，再掉层数
      const blocked = this.tickUnitStatuses(u);
      if (u.hp <= 0) continue;
      if (blocked) {
        u.done = true;
        this.pushLog(`${u.name} 因${blocked}无法行动`, 'info');
        continue;
      }

      // 信心：自然回复 + 天气
      this.changeMorale(u, COMBAT.moraleRegen + w.morale);
      // 残兵会掉信心
      if (u.hp / u.maxHp < COMBAT.moraleLowHpAt) this.changeMorale(u, -COMBAT.moraleLowHpPenalty);
      // 精力回复
      u.mp = Math.min(u.maxMp, u.mp + Math.max(2, Math.round(u.maxMp * 0.12)));

      // 城镇 / 村落 / 营寨：恢复活力与精力
      const t = this.map.terrainAt(u.x, u.y);
      const tr = terrainRule(t?.key);
      if (tr.healHp || tr.healMp) {
        const hpGain = Math.min(
          u.maxHp - u.hp,
          Math.max(0, Math.round((u.maxHp * (tr.healHp || 0)) / 100))
        );
        const mpGain = Math.min(
          u.maxMp - u.mp,
          Math.max(0, Math.round((u.maxMp * (tr.healMp || 0)) / 100))
        );
        u.hp += hpGain;
        u.mp += mpGain;
        if (hpGain || mpGain) {
          this.pushLog(`${u.name} 于${t.name}休整，活力 +${hpGain}、精力 +${mpGain}`, 'heal');
        }
      }

      // 天气侵蚀：雨天挨着山体 / 酷热在沙漠 / 大风在树林
      const hz = WEATHER_HAZARD[w.key];
      if (hz) {
        const atRisk =
          hz.need === 'nearMountain' ? nearMountain(this.map, u.x, u.y)
            : hz.need === 'sand' ? t?.key === 'sand'
              : t?.key === 'forest';
        if (atRisk && this.rng() < hz.chance) {
          const dmg = Math.max(2, Math.round(u.maxHp * hz.ratio));
          u.hp = Math.max(0, u.hp - dmg);
          this.pushLog(`${u.name} 遭${hz.text}，活力 -${dmg}`, 'attack');
          if (u.hp <= 0) this.pushLog(`${u.name} 部队溃败`, 'kill');
        }
      }
    }

    this.changed();
  }

  /** 结束当前阵营阶段 */
  endPhase() {
    if (this.over) return;
    this.phase = this.phase === PLAYER ? ENEMY : PLAYER;
    if (this.phase === PLAYER) this.turn++;
    if (!this.mapDef?.holdOnClear && this.turn > (this.mapDef.maxTurns ?? MAX_TURNS)) {
      this.over = 'draw';
      this.pushLog('回合数耗尽，战平', 'turn');
      this.emit('over', this.over);
      this.changed();
      return;
    }
    this.beginTurn(this.phase);
    const phaseName = FACTIONS[this.phase].name;
    const dayNight = this.isNight ? '夜' : '日';
    this.pushLog(
      `第 ${this.turn} 回合 · ${phaseName}军行动 · ${this.weather.name} · ${dayNight}（本日第 ${dayInCycle(this.turn)}/${DAY_TURNS + NIGHT_TURNS} 回合）`,
      'turn'
    );
    this.emit('phase', this.phase);
    this.changed();
  }

  // ---------- 行动 ----------
  moveUnit(unit, x, y) {
    if (unit.hp <= 0) return false;
    if (this.unitAt(x, y)) return false;
    unit.x = x;
    unit.y = y;
    this.changed();
    return true;
  }

  /** 一次伤害落地（含信心变化） */
  hurt(target, damage, { crit = false, combo = false } = {}) {
    const before = target.hp;
    target.hp = Math.max(0, target.hp - damage);
    let loss = COMBAT.moraleHitLoss;
    if (crit) loss += COMBAT.moraleCritLoss;
    if (combo) loss += COMBAT.moraleComboLoss;
    this.changeMorale(target, -loss);
    return before - target.hp;
  }

  /**
   * 攻击结算：命中判定 → 伤害/暴击 → 连击 → 回击
   * 返回 { attacker, defender, events, damage, killed, eff, retaliation }
   */
  attack(attacker, defender) {
    if (!attacker || !defender || attacker.hp <= 0 || defender.hp <= 0) return null;
    if (hasStatus(attacker, 'noPhys')) {
      this.pushLog(`${attacker.name} 被封武，无法出击`, 'info');
      return null;
    }

    const eff = effectiveness(attacker, defender);
    const effText = eff > 1 ? '（克制）' : eff < 1 ? '（被克）' : '';
    const events = [];
    let damage = 0;

    if (this.rng() >= hitChance(attacker, defender)) {
      events.push({ type: 'miss', from: attacker, to: defender, damage: 0 });
      this.pushLog(`${attacker.name} 的攻击被 ${defender.name} 闪开`, 'miss');
      this.changeMorale(defender, COMBAT.moraleMissGain);
    } else {
      const crit = this.rng() < critChance(attacker);
      let dmg = calcDamage(this.map, attacker, defender);
      if (crit) dmg = Math.max(1, Math.round(dmg * MUL.crit));
      this.hurt(defender, dmg, { crit });
      damage += dmg;
      events.push({ type: crit ? 'crit' : 'hit', from: attacker, to: defender, damage: dmg });
      this.pushLog(
        `${attacker.name} ${crit ? '暴击' : '攻击'} ${defender.name}，造成 ${dmg} 伤害${effText}`,
        'attack'
      );
      this.addExp(attacker, dmg * EXP.perDamage);
      this.addExp(defender, dmg * EXP.perHurt);

      // 连击：敏捷差够大，再补一刀
      const cc = comboChance(attacker, defender);
      if (defender.hp > 0 && cc > 0 && this.rng() < cc) {
        const d2 = Math.max(1, Math.round(calcDamage(this.map, attacker, defender) * MUL.combo));
        this.hurt(defender, d2, { combo: true });
        damage += d2;
        events.push({ type: 'combo', from: attacker, to: defender, damage: d2 });
        this.pushLog(`${attacker.name} 连击 ${defender.name}，追加 ${d2} 伤害`, 'attack');
      }

      // 回击（原反击）：按回击率触发，射程要够
      if (defender.hp > 0 && tileCanHit(defender, defender, attacker) && this.rng() < riposteChance(defender)) {
        const rd = Math.max(1, Math.round(calcDamage(this.map, defender, attacker) * MUL.riposte));
        this.hurt(attacker, rd);
        events.push({ type: 'riposte', from: defender, to: attacker, damage: rd });
        this.pushLog(`${defender.name} 回击，造成 ${rd} 伤害`, 'counter');
      }

      if (defender.hp <= 0) {
        this.addExp(attacker, EXP.perKill);
        this.pushLog(`${defender.name} 部队溃败`, 'kill');
        events.push({ type: 'kill', to: defender, damage: 0 });
      }
      if (attacker.hp <= 0) {
        this.pushLog(`${attacker.name} 部队溃败`, 'kill');
        events.push({ type: 'kill', to: attacker, damage: 0 });
      }
    }

    attacker.done = true;
    const result = {
      attacker,
      defender,
      events,
      damage,
      eff,
      killed: defender.hp <= 0,
      attackerTile: { x: attacker.x, y: attacker.y },
      defenderTile: { x: defender.x, y: defender.y },
      retaliation: events.find((e) => e.type === 'riposte') || null,
    };
    this.emit('combat', result);
    this.cleanup();
    this.checkOver();
    this.changed();
    return result;
  }

  /** 地形 / 天气对某系技能的修正系数（按八卦相性） */
  skillEnvMod(skill, x, y) {
    const t = this.map.terrainAt(x, y);
    return envMod(skill.element, t?.key, this.weather?.key);
  }

  /** 回合开始：状态层数 / 麻痹 / 持续伤害 */
  tickUnitStatuses(unit) {
    const block = turnBlocked(unit, this.rng);
    const { damage, expired } = tickStatuses(unit);
    if (damage > 0 && unit.hp > 0) {
      unit.hp = Math.max(0, unit.hp - damage);
      this.pushLog(`${unit.name} 受状态侵蚀，活力 -${damage}`, 'attack');
    }
    if (expired.length) {
      this.pushLog(`${unit.name} 的${expired.join('/')}解除`, 'info');
    }
    return block;
  }

  /** 施放技能（通用结算器）
   * - damage：策略命中判定 → 伤害 → 按概率附加状态；技能 range 决定可选格，实际只打目标一格
   * - debuff：命中后附加状态（可带少量伤害 / 半径范围）
   * - heal / mp / cleanse / utility：只对友军或自己生效
   * - buff：给自己加状态
   * 消耗精力，直接结束该武将本回合行动
   */
  useSkill(caster, skillKey, target) {
    const skill = SKILLS[skillKey];
    if (!skill || !caster || caster.hp <= 0) return null;

    if (skill.kind === 'damage' && hasStatus(caster, 'noStrat')) {
      this.pushLog(`${caster.name} 被封策，无法使用${skill.name}`, 'info');
      return null;
    }

    const cost = skill.mp || 0;
    if (caster.mp < cost) {
      this.pushLog(`${caster.name} 精力不足，无法施放${skill.name}`, 'info');
      return null;
    }

    const selfOnly = skill.target === 'self';
    const tgt = selfOnly ? { x: caster.x, y: caster.y } : target;
    if (!tgt) return null;

    const dx = tgt.x - caster.x;
    const dy = tgt.y - caster.y;
    const selfTile = dx === 0 && dy === 0;
    if (!selfOnly && !selfTile && !inRangeOf(skill, dx, dy)) return null;

    const targetUnit = this.unitAt(tgt.x, tgt.y);
    if (!selfOnly && !targetUnit) return null;
    if (skill.target === 'ally' && targetUnit.faction !== caster.faction) {
      this.pushLog(`${skill.name} 只能对友军使用`, 'info');
      return null;
    }
    if (skill.target === 'enemy' && targetUnit.faction === caster.faction) {
      this.pushLog(`${skill.name} 不能对友军使用`, 'info');
      return null;
    }

    caster.mp = Math.max(0, caster.mp - cost);
    const hits = [];

    // ---------- 伤害 / 减益：单格或半径范围 ----------
    if (skill.kind === 'damage' || skill.kind === 'debuff') {
      const victims = [];
      if (skill.radius > 0) {
        for (const u of this.units) {
          if (u.faction === caster.faction) continue;
          if (Math.max(Math.abs(u.x - tgt.x), Math.abs(u.y - tgt.y)) <= skill.radius) victims.push(u);
        }
        if (!victims.length) victims.push(targetUnit);
      } else {
        victims.push(targetUnit);
      }

      for (const u of victims) {
        const envMod = this.skillEnvMod(skill, u.x, u.y);
        const chance = Math.max(
          0.25,
          Math.min(0.98, stratChance(caster, u, this.weather?.strat || 0) + (envMod - 1) * 0.6)
        );

        if (this.rng() >= chance) {
          hits.push({ unit: u, damage: 0, missed: true, x: u.x, y: u.y });
          this.pushLog(`${u.name} 避开了${skill.name}`, 'miss');
          this.changeMorale(u, COMBAT.moraleMissGain);
          continue;
        }

        let dmg = 0;
        if (skill.power > 0) {
          const base = stratDamage(this.map, caster, u, 1);
          dmg = Math.max(1, Math.round(base * skill.power * envMod));
          this.hurt(u, dmg);
          this.addExp(caster, dmg * EXP.perDamage * 0.6);
        }

        const applied = [];
        const list = skill.statuses || (skill.status ? [{ id: skill.status, chance: skill.chance }] : []);
        for (const s of list) {
          const c = s.chance ?? (skill.kind === 'debuff' ? skill.chance || 0.9 : skill.chance || 0);
          if (c > 0 && this.rng() < c) {
            if (addStatus(u, s.id, skill.turns || 2, s.mag)) applied.push(s.id);
          }
        }

        // 吸血（招降）
        if (skill.drain > 0 && dmg > 0) {
          const heal = Math.max(1, Math.round(dmg * skill.drain));
          caster.hp = Math.min(caster.maxHp, caster.hp + heal);
          this.pushLog(`${caster.name} 招降得利，活力 +${heal}`, 'heal');
        }

        hits.push({
          unit: u, damage: dmg, statuses: applied,
          killed: u.hp <= 0, x: u.x, y: u.y, mod: envMod,
        });
        const envText = envMod > 1 ? '（地形助势）' : envMod < 1 ? '（地形不利）' : '';
        const stText = applied.length ? `，附加${applied.map((id) => STATUS[id].name).join('/')}` : '';
        this.pushLog(
          dmg > 0
            ? `${caster.name} 施放${skill.name}，${u.name} 受到 ${dmg} 伤害${stText}${envText}`
            : `${caster.name} 施放${skill.name}，${u.name} ${stText.replace('，附加', '被附加')}${envText}`,
          dmg > 0 ? 'attack' : 'info'
        );
        if (u.hp <= 0) {
          this.addExp(caster, EXP.perKill * 0.6);
          this.pushLog(`${u.name} 部队溃败`, 'kill');
        }
      }
    } else {
      // ---------- 辅助类 ----------
      const u = selfOnly ? caster : targetUnit;
      const mod = this.skillEnvMod(skill, u.x, u.y);

      if (skill.kind === 'heal') {
        const heal = Math.max(1, Math.round((u.maxHp * 0.04 + caster.atkS * 0.35) * skill.power * mod));
        const real = Math.min(heal, u.maxHp - u.hp);
        u.hp += real;
        hits.push({ unit: u, heal: real, x: u.x, y: u.y });
        this.pushLog(`${caster.name} 施放${skill.name}，${u.name} 活力 +${real}`, 'heal');
      } else if (skill.kind === 'mp') {
        const real = Math.min(skill.restore, u.maxMp - u.mp);
        u.mp += real;
        hits.push({ unit: u, mp: real, x: u.x, y: u.y });
        this.pushLog(`${caster.name} 施放${skill.name}，${u.name} 精力 +${real}`, 'heal');
      } else if (skill.kind === 'cleanse') {
        const removed = removeStatus(u, skill.cleanse);
        hits.push({ unit: u, removed, x: u.x, y: u.y });
        this.pushLog(
          removed.length
            ? `${caster.name} 施放${skill.name}，${u.name} 解除${removed.map((id) => STATUS[id].name).join('/')}`
            : `${caster.name} 施放${skill.name}，${u.name} 没有可解除的状态`,
          'heal'
        );
      } else if (skill.kind === 'buff') {
        const applied = [];
        for (const s of skill.statuses) {
          if (addStatus(u, s.id, skill.turns || 5, s.mag)) applied.push(s.id);
        }
        hits.push({ unit: u, statuses: applied, x: u.x, y: u.y });
        this.pushLog(
          `${caster.name} 施放${skill.name}，${u.name} 获得${applied.map((id) => STATUS[id].name).join('/')}`,
          'heal'
        );
      } else if (skill.kind === 'utility') {
        if (skill.effect === 'ready') {
          u.done = false;
          this.pushLog(`${caster.name} 施放${skill.name}，${u.name} 重新获得行动`, 'heal');
        } else {
          clearAllStatus(u);
          this.pushLog(`${caster.name} 施放${skill.name}，${u.name} 状态尽除`, 'heal');
        }
        hits.push({ unit: u, x: u.x, y: u.y });
      }
      void mod;
    }

    caster.done = true;
    this.cleanup();
    this.checkOver();
    this.changed();
    return { skill, hits, cost, target: tgt };
  }

  cleanup() {
    this.units = this.units.filter((u) => u.hp > 0);
  }

  // ---------- 胜负 ----------
  checkOver() {
    if (this.over) return;
    const playerAlive = this.aliveUnits(PLAYER);
    const enemyAlive = this.aliveUnits(ENEMY);
    // 灵山这种「清完也不结束」的图：妖兽死光了还留在场上，采材料、走山道
    const hold = !!this.mapDef?.holdOnClear;
    let result = null;

    if (playerAlive.length === 0) result = 'lose';
    else if (!hold) {
      if (enemyAlive.length === 0) result = 'win';
      else if (LEADER_DEFEAT_ENDS) {
        // 只有敌方真的排了主将，才认「主将阵亡即胜」；妖兽没有主将
        const hasEnemyLeader = this.units.some((u) => u.faction === ENEMY && u.leader);
        if (!this.leaderOf(PLAYER)) result = 'lose';
        else if (hasEnemyLeader && !this.leaderOf(ENEMY)) result = 'win';
      }
    }

    if (result) {
      this.over = result;
      this.pushLog(
        result === 'win' ? '敌军全灭，我军胜利！' : '我军主将阵亡，战斗失败',
        'turn'
      );
      this.emit('over', result);
    }
  }

  /** 剩余的可用单位数，给 HUD 用 */
  forceSummary(faction) {
    const alive = this.aliveUnits(faction);
    const total = this.units.filter((u) => u.faction === faction).length;
    const hp = alive.reduce((s, u) => s + u.hp, 0);
    const maxHp = alive.reduce((s, u) => s + u.maxHp, 0) || 1;
    return { count: alive.length, total, hp, maxHp, ratio: hp / maxHp };
  }
}






