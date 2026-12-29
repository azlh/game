/* battle.js —— 妖物对战（野生遇敌 / 封印 / 换兽 / 逃走 / 经验与进化）
   规则与文案沿用 v0.6：先出手判定、命中/闪避等级、属性克制、异常状态、能力等级、
   封印率公式、经验曲线与 16 级进化。画面换成 16×32 角色那套像素美术。 */
(function (G) {
  'use strict';

  var RPG = G.RPG;
  var B = null;
  var el = {};

  function $(id) { return document.getElementById(id); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function refs() {
    if (el.root) return el;
    el.root = $('battle');
    el.foeName = $('b-foe-name'); el.foeLv = $('b-foe-lv'); el.foeHp = $('b-foe-hp'); el.foeTag = $('b-foe-tag');
    el.ownName = $('b-own-name'); el.ownLv = $('b-own-lv'); el.ownHp = $('b-own-hp');
    el.ownNum = $('b-own-num'); el.ownTag = $('b-own-tag');
    el.msg = $('b-msg'); el.acts = $('b-acts'); el.moves = $('b-moves'); el.list = $('b-list');
    return el;
  }

  // ---------------- 状态 ----------------
  function newSideSt() { return { atk: 0, def: 0, spa: 0, spd2: 0, spe: 0, acc: 0, eva: 0 }; }
  function stageMul(s) { return s >= 0 ? (2 + s) / 2 : 2 / (2 - s); }
  function bStat(mon, side, key) {
    var s = B.st[side][key] || 0;
    var v = mon[key] * stageMul(s);
    if (key === 'spe' && mon.status === 'par') v *= 0.5;
    return Math.max(1, Math.floor(v));
  }
  function push(t) { B.msgs.push(t); if (B.msgs.length > 6) B.msgs.splice(1, B.msgs.length - 6); }

  // ---------------- 开场 ----------------
  G.Battle = {
    active: function () { return !!B; },
    enter: function (enemy, opt) {
      if (!enemy) return false;
      opt = opt || {};
      refs();
      B = {
        enemy: enemy, msgs: [], after: null, phase: 'menu', sel: 0, idx: 0,
        st: { p: newSideSt(), e: newSideSt() },
        pActive: RPG.lead(), bg: opt.bg || 'meadow',
        isTrainer: false, anim: { shakeP: 0, shakeE: 0, flash: 0, alpha: 1 },
        tries: 0, flinch: null, intro: 0
      };
      RPG.seeMon(enemy);
      el.root.classList.remove('hidden');
      if (window.G.UI) { window.G.UI.hud(false); window.G.UI.setHint(''); }
      push((opt.trainer ? opt.trainer.name + ' 派出了' : '野生的 ') + enemy.name + ' 出现了！');
      if (B.pActive) push('去吧，' + B.pActive.name + '！');
      sync();
      return true;
    },
    close: function () {
      B = null;
      if (el.root) el.root.classList.add('hidden');
      if (window.G.UI) window.G.UI.hud(true);
    }
  };

  // ---------------- 计算 ----------------
  function calcDamage(att, def, mv, aSide, dSide) {
    var e = RPG.eff(mv.t, def.type);
    var phys = mv.e === '物理';
    var A = bStat(att, aSide, phys ? 'atk' : 'spa');
    var D = bStat(def, dSide, phys ? 'def' : 'spd2');
    if (att.status === 'brn' && phys) A = Math.floor(A * 0.5);
    var crit = Math.random() < 1 / 16;
    var stab = (mv.t === att.type) ? 1.5 : 1;
    var dmg = Math.floor(((2 * att.level / 5 + 2) * mv.p * A / D) / 50) + 2;
    dmg = dmg * e * stab * (crit ? 1.5 : 1) * (0.85 + Math.random() * 0.15);
    return { dmg: e === 0 ? 0 : Math.max(1, Math.floor(dmg)), e: e, crit: crit };
  }

  function applyStatus(mon, st) {
    if (mon.status) return;
    mon.status = st;
    if (st === 'brn') push(mon.name + ' 被灼伤了！');
    if (st === 'par') push(mon.name + ' 麻痹了，动作变慢！');
    if (st === 'slp') { mon.sleep = 1 + rnd(3); push(mon.name + ' 睡着了！'); }
  }

  function applyChange(user, target, mv, uSide, tSide) {
    var s = mv.s || '';
    function up(side, key, n) { B.st[side][key] = clamp((B.st[side][key] || 0) + n, -4, 4); }
    if (s === 'def+2') { up(uSide, 'def', 2); push(user.name + ' 的防御大幅提升了！'); }
    else if (s === 'spe+2') { up(uSide, 'spe', 2); push(user.name + ' 的速度大幅提升了！'); }
    else if (s === 'spd-2') { up(tSide, 'spe', -2); push(target.name + ' 的速度大幅下降了！'); }
    else if (s === 'acc-1') { up(tSide, 'acc', -1); push(target.name + ' 的命中下降了！'); }
    else if (s === 'def-1') { up(tSide, 'def', -1); push(target.name + ' 的防御下降了！'); }
    else if (s === 'selfdef-1') { up(uSide, 'def', -1); push(user.name + ' 的防御下降了！'); }
    else if (s === 'selfspd-1') { up(uSide, 'spe', -1); push(user.name + ' 的速度下降了！'); }
    else if (s === 'par') { applyStatus(target, 'par'); }
    else if (s === 'parspd') { applyStatus(target, 'par'); up(tSide, 'spe', -1); push(target.name + ' 的速度下降了！'); }
    else if (s === 'cure') { user.status = null; user.sleep = 0; push(user.name + ' 的异常状态被清除了！'); }
    else if (s === 'heal30cure') {
      var h0 = Math.floor(user.maxhp * 0.3);
      user.hp = Math.min(user.maxhp, user.hp + h0); user.status = null;
      push(user.name + ' 回复了 ' + h0 + ' 点体力，异常状态也清掉了。');
    }
    else if (s === 'heal50' || s === 'heal25' || s === 'heal25tame') {
      var rate = s === 'heal50' ? 0.5 : 0.25;
      var h = Math.floor(user.maxhp * rate);
      user.hp = Math.min(user.maxhp, user.hp + h);
      push(user.name + ' 回复了 ' + h + ' 点体力。');
      if (s === 'heal25tame') { user.tame = Math.min(100, (user.tame || 0) + 5); }
    }
    else if (s === 'clear') {
      B.st[tSide] = newSideSt();
      push(target.name + ' 身上的增益被打散了。');
    }
    else if (s === 'flinch') { B.flinch = target; }
    else if (s === 'first') { push('身形一晃，抢在了前头！'); }
  }

  function doMove(user, target, mvName, uSide, tSide) {
    var mv = RPG.MV[mvName];
    if (!mv) return;
    push(user.name + ' 使用了「' + mvName + '」！');
    var hitRate = mv.a * stageMul(B.st[uSide].acc || 0) / stageMul(B.st[tSide].eva || 0);
    if (Math.random() * 100 > hitRate) { push('但是没有命中。'); return; }
    if (mv.e === '变化') { applyChange(user, target, mv, uSide, tSide); return; }
    var r = calcDamage(user, target, mv, uSide, tSide);
    if (r.e === 0) { push('对 ' + target.name + ' 完全没有效果……'); return; }
    target.hp = Math.max(0, target.hp - r.dmg);
    if (tSide === 'p') B.anim.shakeP = 8; else B.anim.shakeE = 8;
    if (r.e === 2) B.anim.flash = 10;
    var line = '';
    if (r.crit) line += '会心一击！';
    if (r.e === 2) line += '效果拔群！';
    if (r.e === 0.5) line += '效果不太好……';
    push(line + target.name + ' 受到 ' + r.dmg + ' 点伤害。');
    if (mv.s === 'drain') {
      var dh = Math.max(1, Math.floor(r.dmg / 2));
      user.hp = Math.min(user.maxhp, user.hp + dh);
      push(user.name + ' 吸取了 ' + dh + ' 点体力。');
    }
    if (mv.s === 'recoil') {
      var rh = Math.max(1, Math.floor(r.dmg / 4));
      user.hp = Math.max(0, user.hp - rh);
      push(user.name + ' 受到反噬，损失 ' + rh + ' 点体力。');
    }
    if (mv.st && target.hp > 0 && !target.status && Math.random() * 100 < (mv.ch || 0)) {
      applyStatus(target, mv.st);
    }
    if (mv.s === 'flinch') B.flinch = target;
  }

  function enemyMove() {
    var en = B.enemy, me = B.pActive;
    if (!en || en.hp <= 0 || !me || me.hp <= 0) return;
    if (B.flinch === en) { push(en.name + ' 因为畏缩无法行动！'); return; }
    if (en.status === 'par' && Math.random() < 0.25) { push(en.name + ' 因麻痹无法行动！'); return; }
    if (en.status === 'slp') {
      if (en.sleep > 0) { en.sleep--; push(en.name + ' 还在睡。'); return; }
      en.status = null; push(en.name + ' 醒了！');
    }
    var pool = en.moves.filter(function (m) { return RPG.MV[m.n] && RPG.MV[m.n].e !== '变化'; });
    var use = (Math.random() < 0.75 && pool.length) ? pick(pool) : pick(en.moves);
    doMove(en, me, use.n, 'e', 'p');
  }

  function playerMove(idx) {
    var me = B.pActive;
    if (!me) return;
    if (me.status === 'par' && Math.random() < 0.25) { push(me.name + ' 因麻痹无法行动！'); return; }
    if (me.status === 'slp') {
      if (me.sleep > 0) { me.sleep--; push(me.name + ' 还在睡。'); return; }
      me.status = null; push(me.name + ' 醒了！');
    }
    var slot = me.moves[idx];
    slot.pp = Math.max(0, slot.pp - 1);
    doMove(me, B.enemy, slot.n, 'p', 'e');
  }

  function burnTick() {
    [[B.pActive, 'p'], [B.enemy, 'e']].forEach(function (pr) {
      var mon = pr[0];
      if (mon && mon.hp > 0 && mon.status === 'brn') {
        var d = Math.max(1, Math.floor(mon.maxhp / 16));
        mon.hp = Math.max(0, mon.hp - d);
        push(mon.name + ' 受到灼伤伤害 ' + d + ' 点。');
      }
    });
  }

  function turnResolve(action) {
    var me = B.pActive, en = B.enemy;
    B.flinch = null;
    var playerFirst = true;
    if (action.type === 'move') {
      var pm = RPG.MV[me.moves[action.idx].n];
      if (pm && pm.s === 'first') playerFirst = true;
      else {
        var ps = bStat(me, 'p', 'spe'), es = bStat(en, 'e', 'spe');
        playerFirst = (ps > es) || (ps === es && Math.random() < 0.5);
      }
    }
    B.phase = 'wait';
    if (action.type === 'move') {
      if (playerFirst) {
        playerMove(action.idx);
        if (en.hp > 0) enemyMove();
      } else {
        if (en.hp > 0) enemyMove();
        if (me.hp > 0) playerMove(action.idx);
      }
    } else {
      enemyMove();
    }
    burnTick();
    B.after = function () { postTurn(me, en); };
    sync();
  }

  function postTurn(me, en) {
    if (en.hp <= 0) { enemyFainted(); return; }
    if (!me || me.hp <= 0) { playerFainted(); return; }
    B.phase = 'menu'; B.sel = 0; B.idx = 0;
    sync();
  }

  function enemyFainted() {
    var en = B.enemy;
    push(en.name + ' 倒下了！');
    var me = B.pActive;
    if (me) gainExp(me, en.level * 18);
    B.after = function () { endBattle(true); };
    sync();
  }

  function playerFainted() {
    var me = B.pActive;
    push(me.name + ' 倒下了！');
    B.st.p = newSideSt();
    if (!RPG.hasHealthy()) {
      B.after = function () {
        push('你的符箓一张张暗了下去……');
        push('再睁眼时，你躺在家里，符纸替你挡了一下。');
        B.after = function () { endBattle('lose'); };
        sync();
      };
      sync();
      return;
    }
    B.phase = 'faint'; B.idx = 0;
    sync();
  }

  function endBattle(result) {
    G.Battle.close();
    if (G.Game && G.Game.afterBattle) G.Game.afterBattle(result);
  }

  function gainExp(mon, amount) {
    push(mon.name + ' 获得了 ' + amount + ' 点经验。');
    mon.exp += amount;
    var leveled = false;
    while (mon.level < 40 && mon.exp >= RPG.needExp(mon.level)) {
      mon.exp -= RPG.needExp(mon.level);
      mon.level++; RPG.recalc(mon); leveled = true;
      push(mon.name + ' 升到了 ' + mon.level + ' 级！');
    }
    if (leveled && mon.level >= 16 && RPG.EVO[mon.name]) {
      var to = RPG.EVO[mon.name];
      push('咦……？' + mon.name + ' 的样子有点不对。');
      push(mon.name + ' 进化成了 ' + to + '！');
      var keep = { exp: mon.exp, tame: mon.tame, hp: mon.hp, maxhp: mon.maxhp };
      var nm = RPG.mkMon(to, mon.level);
      nm.exp = keep.exp; nm.tame = keep.tame;
      nm.hp = Math.min(nm.maxhp, Math.max(1, keep.hp + nm.maxhp - keep.maxhp));
      for (var k in nm) mon[k] = nm[k];
      RPG.catchMon(mon);
    }
  }

  var TALIS = { '素符': 1.0, '赤符': 1.5, '玄符（液晶卡）': 2.0, '天篆符': 4.0, '残符': 0.5 };

  function tryCatch(itemName) {
    var en = B.enemy;
    RPG.bag[itemName] = (RPG.bag[itemName] || 0) - 1;
    var mult = TALIS[itemName] || 1.0;
    var cond = (3 * en.maxhp - 2 * en.hp) / (3 * en.maxhp);
    var stB = en.status ? (en.status === 'slp' ? 1.3 : (en.status === 'par' ? 1.15 : 1)) : 1;
    var a = Math.max(3, Math.min(255, Math.floor(cond * (en.catchRate || 2) * 62 * mult * stB)));
    push('你甩出「' + itemName + '」。符纸在空中展开，纹路一圈圈亮起来。');
    if (Math.random() * 256 < a) {
      push('……妖物的身影被压进符面。符纹闭合。');
      var mon = RPG.mkMon(en.name, en.level);
      mon.hp = Math.max(1, en.hp);
      mon.tame = 50;
      RPG.catchMon(mon);
      push('（' + en.name + ' 已收入符匣）');
      if (RPG.party.length < 6) RPG.party.push(mon);
      else { RPG.box.push(mon); push('符匣满了，它被登记在名录里。'); }
      B.after = function () { endBattle('catch'); };
    } else {
      push('符箓弹开了。妖物挣了出来。');
      B.after = function () { enemyMove(); B.after = function () { postTurn(B.pActive, en); }; };
    }
    sync();
  }

  function runAway() {
    var me = B.pActive, en = B.enemy;
    var a = Math.floor(me.spe * 128 / Math.max(1, en.spe)) + 30 * B.tries;
    B.tries++;
    if (a > 255 || Math.random() * 256 < a) {
      push('你退回到了安全的地方。');
      B.after = function () { endBattle('flee'); };
    } else {
      push('没能逃掉！');
      B.after = function () { enemyMove(); B.after = function () { postTurn(B.pActive, en); }; };
    }
    sync();
  }

  function switchTo(i) {
    var mon = RPG.party[i];
    if (!mon || mon.hp <= 0) return;
    B.pActive = mon;
    B.st.p = newSideSt();
    push('「' + mon.name + '」，上场！');
    B.after = function () { enemyMove(); B.after = function () { postTurn(B.pActive, B.enemy); }; };
    B.phase = 'wait';
    sync();
  }

  // ---------------- DOM 同步 ----------------
  function hpPct(m) { return Math.max(0, Math.min(1, m.hp / m.maxhp)); }
  function typeColor(t) { return (RPG.TYPEINFO[t] || {}).color || '#8a8570'; }
  function statusName(s) { return s === 'brn' ? '灼伤' : (s === 'par' ? '麻痹' : (s === 'slp' ? '睡眠' : '')); }

  function sync() {
    refs();
    var en = B.enemy, me = B.pActive;
    el.foeName.textContent = en.name;
    el.foeName.style.color = typeColor(en.type);
    el.foeLv.textContent = 'Lv' + en.level;
    el.foeHp.style.width = (hpPct(en) * 100) + '%';
    el.foeHp.style.background = hpPct(en) > 0.5 ? '#5aa860' : (hpPct(en) > 0.2 ? '#d9b83c' : '#b8473a');
    el.foeTag.textContent = (en.status ? statusName(en.status) : '') + ' ' + en.type + '系';
    if (me) {
      el.ownName.textContent = me.name;
      el.ownName.style.color = typeColor(me.type);
      el.ownLv.textContent = 'Lv' + me.level;
      el.ownHp.style.width = (hpPct(me) * 100) + '%';
      el.ownHp.style.background = hpPct(me) > 0.5 ? '#5aa860' : (hpPct(me) > 0.2 ? '#d9b83c' : '#b8473a');
      el.ownNum.textContent = Math.max(0, me.hp) + ' / ' + me.maxhp;
      el.ownTag.textContent = (me.status ? statusName(me.status) : '') + ' ' + me.type + '系';
    }
    // 消息
    if (B.msgs.length) {
      el.msg.textContent = B.msgs[0];
    } else if (B.phase === 'menu') {
      el.msg.textContent = '要怎么做？';
    } else if (B.phase === 'move') {
      el.msg.textContent = (me ? me.name : '') + ' 要用哪一招？';
    } else if (B.phase === 'talis') {
      el.msg.textContent = '取哪一张符箓？';
    } else if (B.phase === 'team') {
      el.msg.textContent = '换谁上场？';
    } else if (B.phase === 'faint') {
      el.msg.textContent = '另一只已经站不住了，换谁？';
    }
    if (el.msg.textContent) el.msg.classList.add('show');
    // 面板显隐
    var showActs = B.phase === 'menu' && !B.msgs.length && !B.after;
    el.acts.classList.toggle('hidden', !showActs);
    if (showActs) {
      Array.prototype.forEach.call(el.acts.children, function (b, i) {
        b.classList.toggle('on', i === B.sel);
      });
    }
    if (B.phase === 'move') {
      el.moves.classList.remove('hidden');
      el.moves.innerHTML = me.moves.map(function (s, i) {
        var mv = RPG.MV[s.n] || { t: '无', pp: 0, e: '物理' };
        return '<button class="mv' + (i === B.idx ? ' on' : '') + '" data-i="' + i + '">' +
          '<b>' + s.n + '</b><i>' + mv.t + '·' + mv.e + '</i><span>PP ' + s.pp + '/' + s.max + '</span></button>';
      }).join('');
    } else el.moves.classList.add('hidden');
    if (B.phase === 'talis' || B.phase === 'team' || B.phase === 'faint') {
      el.list.classList.remove('hidden');
      var arr = (B.phase === 'talis') ? RPG.bagList('符箓') : RPG.party;
      el.list.innerHTML = arr.map(function (x, i) {
        if (B.phase === 'talis') {
          return '<button class="row' + (i === B.idx ? ' on' : '') + '" data-i="' + i + '">' +
            '<b>' + x + '</b><span>×' + RPG.count(x) + '</span></button>';
        }
        var ok = x.hp > 0;
        return '<button class="row' + (i === B.idx ? ' on' : '') + (ok ? '' : ' dead') + '" data-i="' + i + '">' +
          '<b>' + x.name + '</b><span>Lv' + x.level + '　' + Math.max(0, x.hp) + '/' + x.maxhp + '</span></button>';
      }).join('') || '<div class="row empty">空空如也</div>';
    } else el.list.classList.add('hidden');
  }

  // ---------------- 输入 ----------------
  G.Battle.input = function () {
    if (!B) return;
    refs();
    var I = G.Input;
    var act = I.take('act') || I.take('menuAct') || false;
    if (B.clickAct) { B.clickAct = false; act = true; }
    if (B.msgs.length) {
      if (act || I.take('menu')) {
        B.msgs.shift();
        if (!B.msgs.length && B.after) { var f = B.after; B.after = null; f(); }
        sync();
      }
      return;
    }
    if (B.after) { var f2 = B.after; B.after = null; f2(); sync(); return; }
    if (B.phase === 'wait') { B.phase = 'menu'; B.sel = 0; sync(); return; }
    if (B.phase === 'menu') {
      if (I.take('left')) B.sel = (B.sel + 3) % 4;
      if (I.take('right')) B.sel = (B.sel + 1) % 4;
      if (I.take('up')) B.sel = (B.sel + 2) % 4;
      if (I.take('down')) B.sel = (B.sel + 2) % 4;
      for (var n = 1; n <= 4; n++) if (I.take('slot' + n)) B.sel = n - 1;
      if (act) {
        if (B.sel === 0) { B.phase = 'move'; B.idx = 0; }
        else if (B.sel === 1) {
          if (!RPG.bagList('符箓').length) { push('符匣里没有符箓了。'); B.phase = 'wait'; }
          else { B.phase = 'talis'; B.idx = 0; }
        }
        else if (B.sel === 2) {
          if (RPG.healthy().length <= 1) { push('没有别的妖物能上场。'); B.phase = 'wait'; }
          else { B.phase = 'team'; B.idx = 0; }
        }
        else { B.phase = 'wait'; runAway(); }
        sync();
      }
    } else if (B.phase === 'move') {
      if (I.take('up') || I.take('left')) B.idx = (B.idx + 3) % 4;
      if (I.take('down') || I.take('right')) B.idx = (B.idx + 1) % 4;
      if (I.take('menu')) { B.phase = 'menu'; }
      if (act) {
        if (B.pActive.moves[B.idx].pp <= 0) { push('这个招式的灵力用完了。'); B.phase = 'wait'; }
        else turnResolve({ type: 'move', idx: B.idx });
      }
      sync();
    } else if (B.phase === 'talis') {
      var tl = RPG.bagList('符箓');
      if (I.take('up')) B.idx = (B.idx + tl.length - 1) % Math.max(1, tl.length);
      if (I.take('down')) B.idx = (B.idx + 1) % Math.max(1, tl.length);
      if (I.take('menu')) B.phase = 'menu';
      if (act && tl.length) { B.phase = 'wait'; tryCatch(tl[Math.min(B.idx, tl.length - 1)]); }
      sync();
    } else if (B.phase === 'team' || B.phase === 'faint') {
      var tm = RPG.party;
      if (I.take('up')) B.idx = (B.idx + tm.length - 1) % Math.max(1, tm.length);
      if (I.take('down')) B.idx = (B.idx + 1) % Math.max(1, tm.length);
      if (I.take('menu') && B.phase === 'team') B.phase = 'menu';
      if (act) {
        var m = tm[B.idx];
        if (!m || m.hp <= 0) { push('它已经没有力气了。'); B.phase = 'wait'; }
        else if (m === B.pActive && B.phase === 'team') { B.phase = 'menu'; }
        else switchTo(B.idx);
      }
      sync();
    }
  };

  // 鼠标
  document.addEventListener('click', function (e) {
    if (!B) return;
    var t = e.target;
    if (t && t.id === 'b-msg' && B.msgs.length) {
      B.msgs.shift();
      if (!B.msgs.length && B.after) { var f = B.after; B.after = null; f(); }
      sync();
      return;
    }
    var btn = t.closest ? t.closest('[data-a],[data-i]') : null;
    if (!btn || !el.root.contains(btn)) return;
    if (btn.dataset.a) {
      var idx = ['move', 'talis', 'team', 'run'].indexOf(btn.dataset.a);
      if (B.phase === 'menu') { B.sel = idx; B.clickAct = true; G.Battle.input(); }
      return;
    }
    var i = parseInt(btn.dataset.i, 10);
    if (isNaN(i)) return;
    if (B.phase === 'move') { B.idx = i; B.clickAct = true; G.Battle.input(); }
    else if (B.phase === 'talis' || B.phase === 'team') { B.idx = i; B.clickAct = true; G.Battle.input(); }
  });

  // ---------------- 渲染 ----------------
  G.Battle.draw = function (ctx, vw, vh, t) {
    if (!B) return;
    var bg = G.IMG['bg:' + (B.bg || 'meadow')] || G.IMG['bg:meadow'];
    if (bg) {
      var s = Math.max(vw / 480, vh / 270);
      ctx.drawImage(bg, (vw - 480 * s) / 2, (vh - 270 * s) / 2, 480 * s, 270 * s);
    } else {
      ctx.fillStyle = '#5f9040'; ctx.fillRect(0, 0, vw, vh);
    }
    var T = t || 0;
    var bobE = Math.round(Math.sin(T * 3) * 1);
    var bobP = Math.round(Math.sin(T * 3 + 1.2) * 1);
    if (B.anim.shakeE > 0) { B.anim.shakeE *= 0.86; if (B.anim.shakeE < 0.4) B.anim.shakeE = 0; }
    if (B.anim.shakeP > 0) { B.anim.shakeP *= 0.86; if (B.anim.shakeP < 0.4) B.anim.shakeP = 0; }

    function beast(mon, x, y, sc, flip, shake, bob, frame) {
      var img = G.IMG['beast:' + mon.no + ':' + (frame % 2)];
      if (!img) return;
      var w = img.width * sc, h = img.height * sc;
      var ox = shake ? (Math.random() - 0.5) * shake : 0;
      ctx.save();
      ctx.translate(x + ox, y + bob);
      if (flip) ctx.scale(-1, 1);
      if (B.anim.flash > 0 && shake) ctx.globalAlpha = 0.55;
      ctx.drawImage(img, -w / 2, -h, w, h);
      ctx.restore();
    }

    // 敌：右后方，镜像成面向玩家
    beast(B.enemy, vw * 0.70, vh * 0.44, 2, true, B.anim.shakeE, bobE, Math.floor(T * 2) % 2);
    // 己：左前方
    if (B.pActive) beast(B.pActive, vw * 0.42, vh * 0.80, 2, false, B.anim.shakeP, bobP, Math.floor(T * 2 + 1) % 2);
    if (B.anim.flash > 0) B.anim.flash *= 0.9;

    // 地面阴影
    ctx.save();
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = '#12200e';
    ctx.beginPath();
    ctx.ellipse(vw * 0.70, vh * 0.45, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    if (B.pActive) { ctx.beginPath(); ctx.ellipse(vw * 0.42, vh * 0.81, 40, 10, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  };
})(window.G);
