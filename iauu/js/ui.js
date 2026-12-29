/* ui.js —— 封面 / 捏人 / HUD / 对话框 / 提示 */
(function (G) {
  'use strict';

  var UI = {};
  G.UI = UI;

  var SCREENS = ['boot', 'title', 'creator', 'menu', 'help'];
  var el = {};
  UI.current = 'boot';

  UI.init = function () {
    el = {
      boot: document.getElementById('boot'),
      bootBar: document.getElementById('boot-bar'),
      bootHint: document.getElementById('boot-hint'),
      title: document.getElementById('title'),
      cover: document.getElementById('cover'),
      fireflies: document.getElementById('fireflies'),
      creator: document.getElementById('creator'),
      opts: document.getElementById('creator-opts'),
      preview: document.getElementById('preview'),
      nameInput: document.getElementById('name-input'),
      hud: document.getElementById('hud'),
      hudTime: document.getElementById('hud-time'),
      hudDate: document.getElementById('hud-date'),
      hudGold: document.getElementById('hud-gold-num'),
      hudPlace: document.getElementById('hud-place'),
      hudHint: document.getElementById('hud-hint'),
      icoClock: document.getElementById('ico-clock'),
      icoCoin: document.getElementById('ico-coin'),
      dlg: document.getElementById('dialogue'),
      dlgName: document.getElementById('dlg-name'),
      dlgText: document.getElementById('dlg-text'),
      dlgMore: document.getElementById('dlg-more'),
      menu: document.getElementById('menu'),
      help: document.getElementById('help'),
      toast: document.getElementById('toast'),
      fade: document.getElementById('fade'),
      btnContinue: document.getElementById('btn-continue')
    };
    el.icoClock.src = 'assets/ui/icon_clock.png';
    el.icoCoin.src = 'assets/ui/icon_coin.png';
    el.cover.style.backgroundImage = 'url(assets/cover.png)';

    // 萤火
    var frag = document.createDocumentFragment();
    for (var i = 0; i < 26; i++) {
      var s = document.createElement('span');
      var x = Math.random() * 100, y = 40 + Math.random() * 60;
      s.style.left = x + '%';
      s.style.top = y + '%';
      s.style.animationDuration = (7 + Math.random() * 9).toFixed(1) + 's';
      s.style.animationDelay = (Math.random() * 12).toFixed(1) + 's';
      s.style.width = s.style.height = (2 + Math.random() * 3).toFixed(0) + 'px';
      frag.appendChild(s);
    }
    el.fireflies.appendChild(frag);
  };

  UI.setScreen = function (id) {
    UI.current = id;
    SCREENS.forEach(function (s) {
      var node = document.getElementById(s);
      if (node) node.classList.toggle('show', s === id);
    });
    el.hud.classList.toggle('hidden', id !== null && id !== 'menu' && id !== 'help');
  };

  UI.boot = function (ratio, text) {
    el.bootBar.style.width = Math.round(ratio * 100) + '%';
    if (text) el.bootHint.textContent = text;
  };

  UI.hud = function (on) { el.hud.classList.toggle('hidden', !on); };

  UI.setClock = function (hhmm, dateText) {
    el.hudTime.textContent = hhmm;
    el.hudDate.textContent = dateText;
  };
  UI.setGold = function (n) { el.hudGold.textContent = n; };

  var placeTimer = 0;
  UI.setPlace = function (name) {
    el.hudPlace.textContent = name;
    el.hudPlace.classList.add('on');
    clearTimeout(placeTimer);
    placeTimer = setTimeout(function () { el.hudPlace.classList.remove('on'); }, 2200);
  };

  UI.setHint = function (text) {
    if (!text) {
      if (el.hudHint.classList.contains('on')) el.hudHint.classList.remove('on');
      return;
    }
    if (el.hudHint.textContent !== text) el.hudHint.textContent = text;
    if (!el.hudHint.classList.contains('on')) el.hudHint.classList.add('on');
  };

  var toastTimer = 0;
  UI.toast = function (text, ms) {
    el.toast.textContent = text;
    el.toast.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.classList.remove('on'); }, ms || 1800);
  };

  UI.fade = function (on) { el.fade.classList.toggle('on', !!on); };

  // ---------------- 对话框 ----------------
  var dlg = { open: false, idx: 0, lines: [], full: '', shown: 0, speed: 38, hold: 0 };

  UI.dialogOpen = function () { return dlg.open; };

  UI.openDialogue = function (name, lines) {
    if (typeof lines === 'string') lines = [lines];
    dlg.lines = lines.slice();
    dlg.idx = -1;
    dlg.open = true;
    el.dlg.classList.remove('hidden');
    el.dlgName.textContent = name || '';
    el.dlgName.style.display = name ? '' : 'none';
    ui_nextLine();
    function ui_nextLine() {
      dlg.idx++;
      if (dlg.idx >= dlg.lines.length) { UI.closeDialogue(); return; }
      dlg.full = dlg.lines[dlg.idx];
      dlg.shown = 0;
      dlg.hold = 0;
      el.dlgText.textContent = '';
      el.dlgMore.style.visibility = 'hidden';
    }
    UI._nextLine = ui_nextLine;
  };

  UI.closeDialogue = function () {
    dlg.open = false;
    el.dlg.classList.add('hidden');
  };

  // 空格：先补全，再下一句
  UI.advanceDialogue = function () {
    if (!dlg.open) return false;
    if (dlg.shown < dlg.full.length) {
      dlg.shown = dlg.full.length;
      el.dlgText.textContent = dlg.full;
      el.dlgMore.style.visibility = 'visible';
      return true;
    }
    UI._nextLine();
    return true;
  };

  UI.updateDialogue = function (dt) {
    if (!dlg.open) return;
    if (dlg.shown < dlg.full.length) {
      dlg.shown = Math.min(dlg.full.length, dlg.shown + dt * dlg.speed);
      el.dlgText.textContent = dlg.full.slice(0, Math.floor(dlg.shown));
      if (dlg.shown >= dlg.full.length) el.dlgMore.style.visibility = 'visible';
    }
  };

  // ---------------- 捏人 ----------------
  var look = null;
  var chips = [];
  var previewAnim = null;

  UI.buildCreator = function (initial, onChange) {
    look = initial;
    UI.look = look;
    chips = [];
    el.opts.innerHTML = '';
    el.nameInput.value = look.name || '';

    var C = window.ASSETS.chars;

    function row(label, builder) {
      var r = document.createElement('div');
      r.className = 'opt-row';
      var l = document.createElement('div');
      l.className = 'opt-label';
      l.textContent = label;
      var items = document.createElement('div');
      items.className = 'opt-items';
      r.appendChild(l); r.appendChild(items);
      el.opts.appendChild(r);
      builder(items);
      return r;
    }

    function textChip(parent, label, get, set, value) {
      var b = document.createElement('button');
      b.className = 'chip';
      b.type = 'button';
      b.textContent = label;
      b.addEventListener('click', function () { set(); onChange(look); sync(); });
      parent.appendChild(b);
      chips.push({ el: b, get: get, val: value });
      return b;
    }

    function colorSwatch(parent, hex, get, set) {
      var b = document.createElement('button');
      b.className = 'swatch';
      b.type = 'button';
      b.style.background = hex;
      b.title = hex;
      b.addEventListener('click', function () { set(hex); onChange(look); sync(); });
      parent.appendChild(b);
      chips.push({ el: b, get: get, val: hex });
      return b;
    }

    // 肤色
    row('肤色', function (p) {
      C.skins.forEach(function (s, i) {
        colorSwatch(p, s.color, function () { return look.skin; },
          function () { look.skin = i; });
      });
    });
    // 发型
    row('发型', function (p) {
      C.hair.forEach(function (h, i) {
        textChip(p, h.name, function () { return look.hair; }, function () { look.hair = i; }, i);
      });
    });
    // 发色
    row('发色', function (p) {
      G.PALETTE.hairColor.forEach(function (hex) {
        colorSwatch(p, hex, function () { return look.hairColor; },
          function () { look.hairColor = hex; });
      });
    });
    // 上衣
    row('上衣', function (p) {
      C.shirts.forEach(function (h, i) {
        textChip(p, h.name, function () { return look.shirt; }, function () { look.shirt = i; }, i);
      });
    });
    // 衣色
    row('衣色', function (p) {
      G.PALETTE.shirtColor.forEach(function (hex) {
        colorSwatch(p, hex, function () { return look.shirtColor; },
          function () { look.shirtColor = hex; });
      });
    });
    // 袖子
    row('袖子', function (p) {
      C.sleeves.forEach(function (h, i) {
        textChip(p, h.name, function () { return look.sleeve; }, function () { look.sleeve = i; }, i);
      });
    });
    // 裤子
    row('下装', function (p) {
      C.pants.forEach(function (h, i) {
        textChip(p, h.name, function () { return look.pants; }, function () { look.pants = i; }, i);
      });
    });
    // 裤色
    row('裤色', function (p) {
      G.PALETTE.pantsColor.forEach(function (hex) {
        colorSwatch(p, hex, function () { return look.pantsColor; },
          function () { look.pantsColor = hex; });
      });
    });
    // 帽子
    row('头饰', function (p) {
      C.hats.forEach(function (h, i) {
        textChip(p, h.name, function () { return look.hat; }, function () { look.hat = i; }, i);
      });
    });

    el.nameInput.oninput = function () {
      look.name = el.nameInput.value.trim().slice(0, 8) || '云溪客';
    };

    function sync() {
      chips.forEach(function (c) {
        c.el.classList.toggle('on', c.get() === c.val);
      });
    }
    UI.syncChips = sync;
    sync();
    startPreview();
  };

  UI.setName = function (n) { look.name = n; };

  // 预览：草地 + 小景 + 走动的角色
  function startPreview() {
    if (previewAnim) return;
    var cv = el.preview, ctx = cv.getContext('2d');
    var W = cv.width, H = cv.height;
    var dirs = ['down', 'left', 'up', 'right'];
    var t0 = G.now();
    var last = t0;

    function grassTile() {
      var m = window.ASSETS.materials.grass;
      var idx = m.mask['255'] || 0;
      var img = G.IMG['tile:grass:' + (idx % 3)];
      var cols = m.cols;
      return { img: img, sx: (idx % cols) * 16, sy: Math.floor(idx / cols) * 16 };
    }

    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var T = (now - t0) / 1000;
      var dir = dirs[Math.floor(T / 2.2) % 4];
      var frameIdx = G.walkFrame(T * 0.9);

      ctx.clearRect(0, 0, W, H);
      var g = grassTile();
      for (var y = 0; y < H; y += 16) {
        for (var x = 0; x < W; x += 16) {
          if (g.img) ctx.drawImage(g.img, g.sx, g.sy, 16, 16, x, y, 16, 16);
        }
      }
      // 小景：土路 + 灌木
      var bush = G.IMG['prop:bush_a'];
      if (bush) ctx.drawImage(bush, 2, H - 46);
      var flower = G.IMG['prop:flower_y'];
      if (flower) ctx.drawImage(flower, W - 20, H - 40);
      var tuft = G.IMG['prop:grass_tuft_a'];
      if (tuft) ctx.drawImage(tuft, 8, H - 30);
      if (tuft) ctx.drawImage(tuft, W - 12, H - 22);

      if (look) {
        G.drawChar(ctx, look, dir, frameIdx, W / 2, H - 14, { shadow: false });
      }
      previewAnim = requestAnimationFrame(frame);
    }
    previewAnim = requestAnimationFrame(frame);
  }

  UI.stopPreview = function () {
    if (previewAnim) cancelAnimationFrame(previewAnim);
    previewAnim = null;
  };
})(window.G);
