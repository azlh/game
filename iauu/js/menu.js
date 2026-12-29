/* menu.js —— 符机：妖物 / 背包 / 图鉴 / 存档（DOM 面板，和世界里的 HUD 同一套纸木质感） */
(function (G) {
  'use strict';

  var RPG = G.RPG;
  var root = null, tab = 'party', cur = 0, curBagCat = '符箓', open = false;

  var TABS = [['party', '妖物'], ['bag', '背包'], ['dex', '图鉴'], ['save', '存档']];
  var BAGCAT = ['符箓', '丹药', '其他'];

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }

  function typeColor(t) { return (RPG.TYPEINFO[t] || {}).color || '#8a8570'; }
  function pct(a, b) { return Math.max(0, Math.min(100, (a / Math.max(1, b)) * 100)); }

  function partyHtml() {
    var p = RPG.party;
    var slots = '';
    for (var i = 0; i < 6; i++) {
      var m = p[i];
      if (!m) { slots += '<div class="slot empty">空位</div>'; continue; }
      slots += '<button class="slot' + (i === cur ? ' on' : '') + (m.hp <= 0 ? ' dead' : '') + '" data-p="' + i + '">' +
        '<span class="sn">' + esc(m.name) + '</span>' +
        '<span class="sl">Lv' + m.level + ' <i style="color:' + typeColor(m.type) + '">' + m.type + '</i></span>' +
        '<span class="slotbar"><i style="width:' + pct(m.hp, m.maxhp) + '%;background:' +
        (m.hp / m.maxhp > 0.5 ? '#5aa860' : (m.hp / m.maxhp > 0.2 ? '#d9b83c' : '#b8473a')) + '"></i></span>' +
        '<span class="sm">' + Math.max(0, m.hp) + '/' + m.maxhp + '</span></button>';
    }
    var m = p[cur];
    var detail = '';
    if (m) {
      var d = RPG.DEXBY[m.name] || {};
      var mv = m.moves.map(function (s) {
        return '<li>' + esc(s.n) + '<em>' + s.pp + '/' + s.max + '</em></li>';
      }).join('');
      detail = '<div class="detail">' +
        '<h3 style="color:' + typeColor(m.type) + '">' + esc(m.name) + ' <small>No.' + m.no + '</small></h3>' +
        '<p class="sub">' + esc(d.species || '') + '　' + m.type + '系　' + esc(d.habitat || '') + '</p>' +
        '<div class="stats">' +
        '<span>体力 <b>' + Math.max(0, m.hp) + '/' + m.maxhp + '</b></span>' +
        '<span>攻击 <b>' + m.atk + '</b></span><span>防御 <b>' + m.def + '</b></span>' +
        '<span>术攻 <b>' + m.spa + '</b></span><span>术防 <b>' + m.spd2 + '</b></span>' +
        '<span>速度 <b>' + m.spe + '</b></span>' +
        '<span>经验 <b>' + m.exp + '/' + RPG.needExp(m.level) + '</b></span>' +
        '<span>驯服 <b>' + (m.tame || 0) + '</b></span>' +
        '</div>' +
        '<p class="trait"><b>特性</b> ' + esc(d.trait || '—') + '</p>' +
        '<ul class="moves">' + mv + '</ul>' +
        '<p class="dex">' + esc(d.d || '') + '</p>' +
        '<p class="tip">按 ↑↓ 换妖物　按 Enter 让它上阵</p>' +
        '</div>';
    } else {
      detail = '<div class="detail empty-detail">还没有妖物。<br>去云溪观找柳青禾，观里三只幼妖等着认主。</div>';
    }
    return '<div class="party-wrap"><div class="slots">' + slots + '</div>' + detail + '</div>';
  }

  function bagHtml() {
    var cats = BAGCAT.map(function (c) {
      return '<button class="chip' + (c === curBagCat ? ' on' : '') + '" data-c="' + c + '">' + c + '</button>';
    }).join('');
    var list = RPG.bagList(curBagCat);
    var rows = list.map(function (n, i) {
      var it = RPG.ITEM[n] || {};
      return '<button class="irow' + (i === cur ? ' on' : '') + '" data-i="' + i + '">' +
        '<b>' + esc(n) + '</b><span class="cnt">×' + RPG.count(n) + '</span>' +
        '<em>' + esc(it.effect || '') + '</em></button>';
    }).join('') || '<div class="irow empty">这一类里什么都没有。</div>';
    var sel = list[cur];
    var info = sel ? ('<div class="detail"><h3>' + esc(sel) + '</h3><p class="sub">' + esc((RPG.ITEM[sel] || {}).kind || '') +
      '　售价 ' + esc((RPG.ITEM[sel] || {}).price || 0) + ' 灵铢</p><p class="dex">' + esc((RPG.ITEM[sel] || {}).effect || '') +
      '</p><p class="tip">' + (RPG.itemCat(sel) === '丹药' ? '按 Enter 给队首妖物使用' : '战斗中用「符箓」页封印妖物') + '</p></div>') :
      '<div class="detail empty-detail">背包空空。</div>';
    return '<div class="party-wrap"><div class="bagcol"><div class="chips">' + cats + '</div><div class="ilist">' + rows + '</div></div>' + info + '</div>';
  }

  function dexHtml() {
    var cnt = RPG.dexCount();
    var cells = RPG.DEX.map(function (d, i) {
      var st = RPG.dex[d.no] || {};
      var cls = st.caught ? 'caught' : (st.seen ? 'seen' : 'unknown');
      return '<button class="dcell ' + cls + (i === cur ? ' on' : '') + '" data-i="' + i + '">' +
        '<img src="assets/beasts/' + d.no + '_icon.png" alt="">' +
        '<span>' + (st.seen ? esc(d.name) : '？？？') + '</span></button>';
    }).join('');
    var d = RPG.DEX[Math.min(cur, RPG.DEX.length - 1)];
    var st2 = d ? (RPG.dex[d.no] || {}) : {};
    var info = d ? ('<div class="detail"><h3 style="color:' + typeColor(d.type) + '">' + (st2.seen ? esc(d.name) : '？？？') +
      ' <small>No.' + d.no + '</small></h3><p class="sub">' + (st2.seen ? esc(d.species) + '　' + d.type + '系' : '尚未见过') +
      '</p><p class="trait"><b>特性</b> ' + (st2.seen ? esc(d.trait) : '—') + '</p><p class="dex">' +
      (st2.caught ? esc(d.d) : (st2.seen ? '见过，但还没封印成功。' : '')) + '</p>' +
      '<p class="tip">已见 ' + cnt.seen + ' / ' + cnt.total + '　已封印 ' + cnt.caught + '</p></div>') : '';
    return '<div class="party-wrap"><div class="dexgrid">' + cells + '</div>' + info + '</div>';
  }

  function saveHtml() {
    var cnt = RPG.dexCount();
    return '<div class="party-wrap"><div class="detail wide">' +
      '<h3>存档与设置</h3>' +
      '<p class="sub">已见 ' + cnt.seen + ' 种　已封印 ' + cnt.caught + ' 种　队中 ' + RPG.party.length + ' 只　灵铢 ' + RPG.money +
      '<br>时间 &nbsp;' + esc((G.Game && G.Game.clockText) ? G.Game.clockText() : '—') + '</p>' +
      '<div class="savebtns"><button class="btn primary" data-act="save">保存进度</button>' +
      '<button class="btn" data-act="load">读取存档</button>' +
      '<button class="btn ghost" data-act="quit">回到封面</button></div>' +
      '<p class="dex">进度会自动存进浏览器。走到草丛里遇到妖物、按空格封印，都是老规矩。</p>' +
      '</div></div>';
  }

  function render() {
    if (!root) return;
    var body = tab === 'party' ? partyHtml() : (tab === 'bag' ? bagHtml() : (tab === 'dex' ? dexHtml() : saveHtml()));
    root.innerHTML =
      '<div class="rpg-box">' +
      '<div class="rpg-head">' +
      '<span class="rpg-title">符机</span>' +
      '<div class="rpg-tabs">' + TABS.map(function (t) {
        return '<button class="rtab' + (t[0] === tab ? ' on' : '') + '" data-t="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</div>' +
      '<button class="rpg-close" data-act="close">✕</button>' +
      '</div>' +
      '<div class="rpg-body">' + body + '</div>' +
      '<div class="rpg-foot">← → 换页　↑↓ 选　Enter 确认　Esc 关闭</div>' +
      '</div>';
  }

  function setTab(t) { tab = t; cur = 0; render(); }

  function act(a) {
    if (a === 'close') { G.Menu.close(); return; }
    if (a === 'save') { if (G.Game) G.Game.save(); render(); }
    if (a === 'load') { G.Menu.close(); if (G.Game) G.Game.loadFromSave(); }
    if (a === 'quit') { G.Menu.close(); if (G.Game) G.Game.toTitle(); }
  }

  G.Menu = {
    isOpen: function () { return open; },
    open: function (t) {
      root = $('rpg');
      open = true;
      tab = t || 'party'; cur = 0;
      root.classList.remove('hidden');
      render();
      if (G.UI) { G.UI.setHint(''); G.UI.hud(false); }
    },
    close: function () {
      open = false;
      if (root) root.classList.add('hidden');
      if (G.UI) G.UI.hud(true);
      if (G.Game) G.Game.setMode('play');
    },
    refresh: function () { if (open) render(); },
    input: function () {
      var I = G.Input;
      if (I.take('menu')) { G.Menu.close(); return; }
      for (var i = 1; i <= 4; i++) if (I.take('slot' + i)) { setTab(TABS[i - 1][0]); return; }
      var n = 0;
      if (tab === 'party') n = Math.max(1, RPG.party.length);
      else if (tab === 'bag') {
        if (I.take('left')) { curBagCat = BAGCAT[(BAGCAT.indexOf(curBagCat) + 2) % 3]; cur = 0; render(); return; }
        if (I.take('right')) { curBagCat = BAGCAT[(BAGCAT.indexOf(curBagCat) + 1) % 3]; cur = 0; render(); return; }
        n = RPG.bagList(curBagCat).length;
      }
      else if (tab === 'dex') n = RPG.DEX.length;
      if (I.take('up') && n) { cur = (cur + n - 1) % n; render(); }
      if (I.take('down') && n) { cur = (cur + 1) % n; render(); }
      if (I.take('left')) { setTab(TABS[(TABS.map(function (t) { return t[0]; }).indexOf(tab) + 3) % 4][0]); }
      if (I.take('right')) { setTab(TABS[(TABS.map(function (t) { return t[0]; }).indexOf(tab) + 1) % 4][0]); }
      if (I.take('act')) {
        if (tab === 'party') {
          var m = RPG.party[cur];
          if (m) { RPG.party.splice(cur, 1); RPG.party.unshift(m); cur = 0; render(); }
        } else if (tab === 'bag') {
          var list = RPG.bagList(curBagCat), it = list[cur];
          if (it && RPG.itemCat(it) === '丹药') { G.Menu.useItem(it); render(); }
        }
      }
    },
    useItem: function (name) {
      var m = RPG.lead();
      if (!m) { if (G.UI) G.UI.toast('队里还没有妖物'); return; }
      if (name === '归元丹') {
        var dead = RPG.party.filter(function (x) { return x.hp <= 0; })[0];
        if (!dead) { if (G.UI) G.UI.toast('没有需要复活的妖物'); return; }
        dead.hp = Math.floor(dead.maxhp / 2);
        RPG.bag[name]--; if (G.UI) G.UI.toast(dead.name + ' 站起来了');
        return;
      }
      if (m.hp >= m.maxhp) { if (G.UI) G.UI.toast('体力是满的'); return; }
      var amount = name === '灵砂' ? 20 : (name === '灵膏' ? 60 : 0);
      if (!amount) { if (G.UI) G.UI.toast('这个用不上'); return; }
      m.hp = Math.min(m.maxhp, m.hp + amount);
      RPG.bag[name]--;
      if (G.UI) G.UI.toast(m.name + ' 回复了 ' + amount + ' 点体力');
    }
  };

  document.addEventListener('click', function (e) {
    if (!open) return;
    var t = e.target;
    var b = t.closest ? t.closest('[data-t],[data-p],[data-i],[data-c],[data-d],[data-act]') : null;
    if (!b) return;
    if (b.dataset.t) { setTab(b.dataset.t); return; }
    if (b.dataset.c) { curBagCat = b.dataset.c; cur = 0; render(); return; }
    if (b.dataset.p) { cur = parseInt(b.dataset.p, 10); render(); return; }
    if (b.dataset.i) { cur = parseInt(b.dataset.i, 10); render(); return; }
    if (b.dataset.act) act(b.dataset.act);
  });
})(window.G);
