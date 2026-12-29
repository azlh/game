/* rpg.js —— 妖物数据与规则层：队伍、符匣、背包、图鉴、成长、存档字段。
   规则数值沿用 v0.6（种族基数 / 等级曲线 / 属性克制表），数据来自 data/rpg.js。 */
(function (G) {
  'use strict';

  var R = window.RPG;
  var DEXBY = {};
  R.DEX.forEach(function (d) { DEXBY[d.name] = d; });
  var BASE = R.BASE, BASEFIX = R.BASEFIX, EVO = R.EVO, MV = R.MV, ITEM = R.ITEM;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  var RPG = G.RPG = {
    DEX: R.DEX, DEXBY: DEXBY, MV: MV, ITEM: ITEM, EVO: EVO, CHART: R.CHART,
    TYPEINFO: R.TYPEINFO, ENC: R.ENC, STARTERS: R.STARTERS,
    party: [], box: [], bag: {}, money: 300, dex: {}, flags: {},
    /* ---------- 生成一只妖物 ---------- */
    mkMon: function (name, lv) {
      var d = DEXBY[name];
      if (!d) return null;
      var b = this.baseOf(name), L = lv;
      var m = {
        no: d.no, name: d.name, type: d.type, level: L, exp: 0,
        maxhp: Math.floor(b.hp * 2 * L / 100) + L + 10,
        atk: Math.floor(b.atk * 2 * L / 100) + 5,
        def: Math.floor(b.def * 2 * L / 100) + 5,
        spa: Math.floor(b.spa * 2 * L / 100) + 5,
        spd2: Math.floor(b.spd2 * 2 * L / 100) + 5,
        spe: Math.floor(b.spe * 2 * L / 100) + 5,
        moves: d.mv.map(function (x) {
          var mv = MV[x] || { pp: 20 };
          return { n: x, pp: mv.pp, max: mv.pp };
        }),
        status: null, sleep: 0, tame: 70, catchRate: d.c
      };
      m.hp = m.maxhp;
      return m;
    },
    baseOf: function (n) {
      var d = DEXBY[n];
      return BASEFIX[n] || BASE[(d ? d.stage : 1)];
    },
    needExp: function (lv) { return lv * lv * 5; },
    recalc: function (m) {
      var b = this.baseOf(m.name), L = m.level, oldMax = m.maxhp;
      m.maxhp = Math.floor(b.hp * 2 * L / 100) + L + 10;
      m.atk = Math.floor(b.atk * 2 * L / 100) + 5;
      m.def = Math.floor(b.def * 2 * L / 100) + 5;
      m.spa = Math.floor(b.spa * 2 * L / 100) + 5;
      m.spd2 = Math.floor(b.spd2 * 2 * L / 100) + 5;
      m.spe = Math.floor(b.spe * 2 * L / 100) + 5;
      m.hp = Math.min(m.maxhp, m.hp + (m.maxhp - oldMax));
    },
    eff: function (atkType, defType) {
      var row = R.CHART[atkType];
      if (!row) return 1;
      var v = row[defType];
      return (v === undefined) ? 1 : v;
    },
    /* ---------- 队伍 ---------- */
    healthy: function () { return this.party.filter(function (m) { return m.hp > 0; }); },
    hasHealthy: function () { return this.healthy().length > 0; },
    lead: function () { return this.healthy()[0] || null; },
    healAll: function () {
      this.party.forEach(function (m) { m.hp = m.maxhp; m.status = null; m.sleep = 0; });
    },
    healOne: function (m) { m.hp = m.maxhp; m.status = null; m.sleep = 0; },
    /* ---------- 背包 ---------- */
    addItem: function (n, k) {
      this.bag[n] = (this.bag[n] || 0) + (k || 1);
    },
    count: function (n) { return this.bag[n] || 0; },
    itemCat: function (n) { return (ITEM[n] || {}).cat || '其他'; },
    bagList: function (cat) {
      var self = this;
      return Object.keys(this.bag).filter(function (n) {
        return self.bag[n] > 0 && (!cat || self.itemCat(n) === cat);
      });
    },
    talisman: function (n) {
      var it = ITEM[n];
      return it && it.kind === '符箓';
    },
    /* ---------- 图鉴 ---------- */
    seeMon: function (m) {
      if (!this.dex[m.no]) this.dex[m.no] = { seen: 0, caught: 0 };
      this.dex[m.no].seen = 1;
    },
    catchMon: function (m) {
      this.seeMon(m);
      this.dex[m.no].caught = (this.dex[m.no].caught || 0) + 1;
    },
    dexCount: function () {
      var s = 0, c = 0, d = this.dex;
      R.DEX.forEach(function (x) {
        if (d[x.no]) { s++; if (d[x.no].caught) c++; }
      });
      return { seen: s, caught: c, total: R.DEX.length };
    },
    /* ---------- 遇敌 ---------- */
    roll: function (zone) {
      var tb = [];
      if (typeof zone === 'string') tb = R.ENC[zone] || [];
      else if (zone) tb = zone.table || R.ENC[zone.name] || [];
      if (!tb.length) return null;
      var e = tb[Math.floor(Math.random() * tb.length)];
      var lv = e[1] + Math.floor(Math.random() * (e[2] - e[1] + 1));
      var mon = this.mkMon(e[0], lv);
      if (mon) mon.catchRate = DEXBY[e[0]].c;
      return mon;
    },
    /* ---------- 存档 ---------- */
    dump: function () {
      return {
        party: this.party, box: this.box, bag: this.bag,
        money: this.money, dex: this.dex, flags: this.flags
      };
    },
    restore: function (d) {
      if (!d) return;
      this.party = d.party || [];
      this.box = d.box || [];
      this.bag = d.bag || {};
      this.money = d.money || 0;
      this.dex = d.dex || {};
      this.flags = d.flags || {};
    },
    reset: function () {
      this.party = [];
      this.box = [];
      this.bag = { '素符': 5, '灵砂': 2 };
      this.money = 300;
      this.dex = {};
      this.flags = {};
    }
  };

  G.clamp = G.clamp || clamp;
})(window.G);
