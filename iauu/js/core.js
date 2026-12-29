/* core.js —— 基础工具、资源加载、输入 */
window.G = window.G || {};
(function (G) {
  'use strict';

  G.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  G.lerp = function (a, b, t) { return a + (b - a) * t; };
  G.approach = function (cur, target, step) {
    if (cur < target) return Math.min(cur + step, target);
    return Math.max(cur - step, target);
  };
  G.$ = function (s) { return document.querySelector(s); };
  G.$$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  // 稳定哈希 → 0..1
  G.hash2 = function (x, y) {
    var h = (x | 0) * 374761393 + (y | 0) * 668265263;
    h = (h ^ (h >> 13)) * 1274126177;
    h = h ^ (h >> 16);
    return (h >>> 0) / 4294967295;
  };

  G.now = function () { return (window.performance && performance.now) ? performance.now() : Date.now(); };

  // ---------- 资源加载 ----------
  G.IMG = {};

  G.buildAssetList = function () {
    var A = window.ASSETS, L = [], k;
    for (k in A.materials) {
      A.materials[k].files.forEach(function (f, i) {
        L.push({ key: 'tile:' + k + ':' + i, url: 'assets/tiles/' + f });
      });
    }
    for (k in A.sprites) L.push({ key: 'prop:' + k, url: 'assets/props/' + A.sprites[k].file });
    for (k in A.buildings) L.push({ key: 'bld:' + k, url: 'assets/buildings/' + A.buildings[k].file });
    for (k in A.ui) L.push({ key: 'ui:' + k, url: 'assets/ui/' + A.ui[k].file });
    A.chars.skins.forEach(function (s, i) {
      L.push({ key: 'body:' + i, url: 'assets/chars/' + s.body });
      L.push({ key: 'arm:' + i, url: 'assets/chars/' + s.arm });
    });
    ['hair', 'hats', 'shirts', 'pants', 'sleeves'].forEach(function (grp) {
      A.chars[grp].forEach(function (it, i) {
        L.push({ key: grp + ':' + i, url: 'assets/chars/' + it.file });
      });
    });
    L.push({ key: 'cover', url: 'assets/cover.png' });
    // 妖物立绘：beast:<no>:<frame 0/1> 与 beast:<no>:icon
    var B = A.beasts || {};
    for (k in B) {
      var bd = B[k];
      (bd.frames || []).forEach(function (f, i) {
        L.push({ key: 'beast:' + k + ':' + i, url: 'assets/beasts/' + f });
      });
      if (bd.icon) L.push({ key: 'beast:' + k + ':icon', url: 'assets/beasts/' + bd.icon });
    }
    var BG = A.battle || {};
    for (k in BG) L.push({ key: 'bg:' + k, url: 'assets/battle/' + (BG[k].file || BG[k]) });
    return L;
  };

  G.loadImages = function (list, onProgress) {
    return new Promise(function (resolve) {
      var total = list.length, done = 0, out = G.IMG;
      if (!total) return resolve(out);
      function step() {
        done++;
        if (onProgress) onProgress(done / total);
        if (done >= total) resolve(out);
      }
      list.forEach(function (item) {
        var img = new Image();
        img.onload = function () { out[item.key] = img; step(); };
        img.onerror = function () { console.warn('素材缺失：' + item.url); step(); };
        img.src = item.url;
      });
    });
  };

  // ---------- 输入 ----------
  var KEYMAP = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    w: 'up', s: 'down', a: 'left', d: 'right',
    W: 'up', S: 'down', A: 'left', D: 'right',
    ' ': 'act', Enter: 'act', e: 'act', E: 'act',
    Escape: 'menu', Shift: 'run', x: 'bag', X: 'bag', y: 'bag', Y: 'bag', Tab: 'bag',
    '1': 'slot1', '2': 'slot2', '3': 'slot3', '4': 'slot4', '5': 'slot5', '6': 'slot6'
  };

  var Input = {
    down: {}, just: {},
    moving: false,
    init: function () {
      var self = this;
      window.addEventListener('keydown', function (e) {
        var t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
        var k = KEYMAP[e.key];
        if (!k) return;
        if (k === 'up' || k === 'down' || k === 'left' || k === 'right' ||
          k === 'act' || k === 'menu' || k === 'run') e.preventDefault();
        if (!self.down[k]) self.just[k] = true;
        self.down[k] = true;
      });
      window.addEventListener('keyup', function (e) {
        var t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
        var k = KEYMAP[e.key];
        if (!k) return;
        self.down[k] = false;
      });
      window.addEventListener('blur', function () { self.down = {}; });
    },
    // 取一次「刚按下」
    take: function (k) {
      if (this.just[k]) { this.just[k] = false; return true; }
      return false;
    },
    endFrame: function () { this.just = {}; },
    axis: function () {
      var x = (this.down.right ? 1 : 0) - (this.down.left ? 1 : 0);
      var y = (this.down.down ? 1 : 0) - (this.down.up ? 1 : 0);
      return { x: x, y: y };
    }
  };
  G.Input = Input;

  // ---------- 小工具 ----------
  G.makeCanvas = function (w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  };

  G.rectHit = function (ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  };

  G.saveJSON = function (key, obj) {
    try { localStorage.setItem(key, JSON.stringify(obj)); return true; }
    catch (e) { console.warn('存档失败', e); return false; }
  };
  G.loadJSON = function (key) {
    try {
      var s = localStorage.getItem(key);
      return s ? JSON.parse(s) : null;
    } catch (e) { return null; }
  };
})(window.G);
