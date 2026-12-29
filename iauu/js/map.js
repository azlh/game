/* map.js —— 地图烘焙、深度排序、遮挡处理、门与碰撞 */
(function (G) {
  'use strict';

  var TS = 16;
  var FLAT = { plank: 1, tilefloor: 1, stonefloor: 1, wall_p: 1, wall_w: 1 };
  // 会发光的道具（夜里加点光晕）
  var LIGHT_PROPS = {
    lantern_post: { r: 34, color: 'rgba(255,196,110,0.30)' },
    stone_lantern: { r: 28, color: 'rgba(255,196,110,0.26)' },
    hanging_lantern: { r: 26, color: 'rgba(255,186,96,0.24)' }
  };

  function MapView(id, def) {
    this.id = id;
    this.def = def;
    this.name = def.name || id;
    this.w = def.w;
    this.h = def.h;
    this.legend = window.WORLD.world.legend;
    this.groundStr = def.ground;
    this.blockedStr = def.blocked;
    this.doors = def.doors || [];
    this.npcs = (def.npcs || []).map(function (n) { return new G.Npc(n); });
    this.objects = [];
    this.lights = [];
    this.waterTiles = [];
    this.matGrid = new Array(this.w * this.h);

    for (var y = 0; y < this.h; y++) {
      for (var x = 0; x < this.w; x++) {
        this.matGrid[y * this.w + x] = this.legend[this.groundStr[y][x]] || 'grass';
      }
    }
    this.bake();
    this.buildObjects();
  }
  G.MapView = MapView;

  MapView.prototype.matAt = function (x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    return this.matGrid[y * this.w + x];
  };

  MapView.prototype.solidTile = function (x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return true;
    return this.blockedStr[y][x] === '1';
  };

  // 像素级碰撞：脚下一小块矩形
  MapView.prototype.solidBox = function (px, py, hw, hh) {
    var x0 = Math.floor((px - hw) / TS), x1 = Math.floor((px + hw - 0.01) / TS);
    var y0 = Math.floor((py - hh) / TS), y1 = Math.floor((py - 0.01) / TS);
    for (var y = y0; y <= y1; y++) {
      for (var x = x0; x <= x1; x++) {
        if (this.solidTile(x, y)) return true;
      }
    }
    return false;
  };

  MapView.prototype.doorAt = function (x, y) {
    for (var i = 0; i < this.doors.length; i++) {
      var d = this.doors[i];
      if (d.x === x && d.y === y) return d;
    }
    return null;
  };

  // ---------- 地面烘焙 ----------
  // 先铺一层底色（草地/室内地板），再把各种地表逐层盖上：
  // 这样每种地表的镶嵌边只会露出「下面那层」，不会在地表交界处漏出黑缝。
  var PASS = ['sand', 'water', 'dirt', 'soil', 'cobble', 'stone', 'wood', 'marble',
    'plank', 'tilefloor', 'stonefloor', 'wall_p', 'wall_w', 'grasstall'];
  var NB = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8],
            [1, -1, 16], [1, 1, 32], [-1, 1, 64], [-1, -1, 128]];

  MapView.prototype.bake = function () {
    var w = this.w, h = this.h;
    var cv = G.makeCanvas(w * TS, h * TS);
    var ctx = cv.getContext('2d');
    var AS = window.ASSETS.materials;
    var self = this;

    // 底色：世界图用草地，室内用出现最多的那块地板
    var base = 'grass';
    if (this.id !== 'world') {
      var count = {}, bestN = -1;
      for (var i = 0; i < this.matGrid.length; i++) {
        var mn = this.matGrid[i];
        if (mn === 'wall_p' || mn === 'wall_w') continue;
        count[mn] = (count[mn] || 0) + 1;
        if (count[mn] > bestN) { bestN = count[mn]; base = mn; }
      }
    }
    this.baseMat = base;

    function maskOf(x, y, mat) {
      var mask = 0;
      for (var k = 0; k < 8; k++) {
        if (self.matAt(x + NB[k][0], y + NB[k][1]) === mat) mask |= NB[k][2];
      }
      return mask;
    }

    function drawTile(mat, x, y) {
      var m = AS[mat];
      if (!m) return;
      var idx = 0;
      if (!FLAT[mat]) {
        var mask = maskOf(x, y, mat);
        idx = (m.mask && m.mask[String(mask)]) || 0;
      }
      if (mat === 'water') self.waterTiles.push([x, y, idx]);
      var variant = (m.variants > 1) ? Math.floor(G.hash2(x * 7 + 3, y * 13 + 5) * m.variants) : 0;
      var atlas = G.IMG['tile:' + mat + ':' + variant];
      if (!atlas) return;
      var cols = m.cols || 16;
      ctx.drawImage(atlas,
        (idx % cols) * TS, Math.floor(idx / cols) * TS, TS, TS,
        x * TS, y * TS, TS, TS);
    }

    // 1. 底色铺满
    var fm = AS[base];
    for (var y0 = 0; y0 < h; y0++) {
      for (var x0 = 0; x0 < w; x0++) {
        var idx0 = (fm.mask && fm.mask['255']) || 0;
        var v0 = (fm.variants > 1) ? Math.floor(G.hash2(x0 * 7 + 3, y0 * 13 + 5) * fm.variants) : 0;
        var a0 = G.IMG['tile:' + base + ':' + v0];
        if (!a0) continue;
        var c0 = fm.cols || 16;
        ctx.drawImage(a0, (idx0 % c0) * TS, Math.floor(idx0 / c0) * TS, TS, TS,
          x0 * TS, y0 * TS, TS, TS);
      }
    }

    // 2. 各层依次覆盖
    var self2 = this;
    PASS.forEach(function (mat) {
      if (mat === base) return;
      for (var y = 0; y < h; y++) {
        for (var x = 0; x < w; x++) {
          if (self2.matGrid[y * w + x] === mat) drawTile(mat, x, y);
        }
      }
    });

    this.baked = cv;

    // 高草前景层：只留草梢，压在人物脚踝上，看起来像"人在草里"
    var tall = false;
    for (var q = 0; q < this.matGrid.length; q++) {
      if (this.matGrid[q] === 'grasstall') { tall = true; break; }
    }
    if (tall) {
      var ov = G.makeCanvas(w * TS, h * TS);
      var oc = ov.getContext('2d');
      var tm = AS['grasstall'] || {};
      var tcols = tm.cols || 16;
      oc.globalAlpha = 0.88;
      for (var y3 = 0; y3 < h; y3++) {
        for (var x3 = 0; x3 < w; x3++) {
          if (this.matGrid[y3 * w + x3] !== 'grasstall') continue;
          var v3 = (tm.variants > 1) ? Math.floor(G.hash2(x3 * 7 + 3, y3 * 13 + 5) * tm.variants) : 0;
          var oa = G.IMG['tile:grasstall:' + v3];
          if (!oa) continue;
          oc.drawImage(oa, 0, 9, TS, 7, x3 * TS, y3 * TS + 9, TS, 7);
        }
      }
      this.overlay = ov;
    }
  };

  // 高草前景（画在人物之后）
  MapView.prototype.drawOverlay = function (ctx, camX, camY, vw, vh) {
    var b = this.overlay;
    if (!b) return;
    var dx = 0, dy = 0, sw = vw, sh = vh;
    var sx0 = camX, sy0 = camY;
    if (sx0 < 0) { dx = -sx0; sw += sx0; sx0 = 0; }
    if (sy0 < 0) { dy = -sy0; sh += sy0; sy0 = 0; }
    sw = Math.min(sw, b.width - sx0);
    sh = Math.min(sh, b.height - sy0);
    if (sw > 0 && sh > 0) ctx.drawImage(b, sx0, sy0, sw, sh, dx, dy, sw, sh);
  };

  // ---------- 物件表 ----------
  MapView.prototype.buildObjects = function () {
    var list = [];
    var flats = [];
    var SP = window.ASSETS.sprites, BL = window.ASSETS.buildings;
    var def = this.def, i;

    (def.props || []).forEach(function (p) {
      var s = SP[p.s];
      if (!s) return;
      var img = G.IMG['prop:' + p.s];
      if (!img) return;
      var o = {
        kind: 'prop', name: p.s, img: img,
        x: p.tx * TS + 8 - s.ax,
        y: p.ty * TS + 16 - s.ay,
        w: s.w, h: s.h,
        baseY: p.ty * TS + 16 + (s.bias || 0),
        occl: !!s.occl
      };
      if (p.flat) flats.push(o); else list.push(o);
    });

    (def.buildings || []).forEach(function (b) {
      var s = BL[b.s];
      if (!s) return;
      var img = G.IMG['bld:' + b.s];
      if (!img) return;
      list.push({
        kind: 'bld', name: b.s, img: img, label: b.label,
        x: b.tx * TS + 8 - s.ax,
        y: b.ty * TS + 16 - s.ay,
        w: s.w, h: s.h,
        baseY: b.ty * TS + 16 + (s.bias || 0),
        occl: !!s.occl
      });
    });

    list.sort(function (a, b) { return a.baseY - b.baseY; });
    this.objects = list;
    this.flats = flats;

    // 道具按锚点格建索引，供交互查询
    this.propTiles = {};
    (def.props || []).forEach(function (p) {
      this.propTiles[p.tx + ',' + p.ty] = p.s;
    }, this);

    // 灯光点
    this.lights = [];
    (def.props || []).forEach(function (p) {
      var L = LIGHT_PROPS[p.s];
      if (L) this.lights.push({ x: p.tx * TS + 8, y: p.ty * TS + 6, r: L.r, color: L.color });
    }, this);
  };

  // ---------- 渲染 ----------
  MapView.prototype.drawGround = function (ctx, camX, camY, vw, vh, t) {
    var b = this.baked;
    var dx = 0, dy = 0, sw = vw, sh = vh;
    var sx0 = camX, sy0 = camY;
    if (sx0 < 0) { dx = -sx0; sw += sx0; sx0 = 0; }
    if (sy0 < 0) { dy = -sy0; sh += sy0; sy0 = 0; }
    sw = Math.min(sw, b.width - sx0);
    sh = Math.min(sh, b.height - sy0);
    if (sw > 0 && sh > 0) ctx.drawImage(b, sx0, sy0, sw, sh, dx, dy, sw, sh);

    // 水面动画
    if (this.waterTiles.length) {
      var AS = window.ASSETS.materials.water;
      var frame = Math.floor(t * 2.2) % 3;
      var atlas = G.IMG['tile:water:' + frame];
      var cols = AS.cols || 16;
      var x0 = Math.floor(camX / TS) - 1, x1 = Math.ceil((camX + vw) / TS);
      var y0 = Math.floor(camY / TS) - 1, y1 = Math.ceil((camY + vh) / TS);
      for (var i = 0; i < this.waterTiles.length; i++) {
        var wt = this.waterTiles[i];
        if (wt[0] < x0 || wt[0] > x1 || wt[1] < y0 || wt[1] > y1) continue;
        ctx.drawImage(atlas, (wt[2] % cols) * TS, Math.floor(wt[2] / cols) * TS, TS, TS,
          wt[0] * TS - camX, wt[1] * TS - camY, TS, TS);
      }
    }
  };

  /* chars: [{look,dir,frame,x,y,baseY,alpha}] */
  MapView.prototype.drawWorld = function (ctx, camX, camY, vw, vh, chars, t) {
    var list = this.objects;
    var cs = chars.slice().sort(function (a, b) { return a.baseY - b.baseY; });
    var ci = 0;
    var bottom = camY + vh;

    // 贴地层（门框之类）先画，永远在人物和家具后面
    if (this.flats && this.flats.length) {
      for (var f = 0; f < this.flats.length; f++) {
        var fo = this.flats[f];
        if (fo.x + fo.w < camX - 4 || fo.x > camX + vw + 4) continue;
        if (fo.y + fo.h < camY - 4 || fo.y > camY + vh + 4) continue;
        ctx.drawImage(fo.img, fo.x - camX, fo.y - camY);
      }
    }

    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      if (o.baseY > bottom + 40) break;
      if (o.x + o.w < camX - 4 || o.x > camX + vw + 4) continue;
      if (o.y + o.h < camY - 4) continue;

      while (ci < cs.length && cs[ci].baseY <= o.baseY) {
        var c0 = cs[ci++];
        G.drawChar(ctx, c0.look, c0.dir, c0.frame, c0.x - camX, c0.y - camY, { alpha: c0.alpha });
      }

      var alpha = 1;
      if (o.occl) {
        for (var k = 0; k < cs.length; k++) {
          var c = cs[k];
          if (c.baseY > o.baseY) continue;
          if (G.rectHit(c.x - 6, c.y - 26, 12, 26, o.x, o.y, o.w, o.h)) { alpha = 0.4; break; }
        }
      }
      if (alpha !== 1) ctx.globalAlpha = alpha;
      if (o.h >= 36) {
        // 落在脚下的软阴影，避免建筑/树木像贴纸
        ctx.save();
        ctx.globalAlpha = (alpha === 1 ? 1 : alpha) * 0.16;
        ctx.fillStyle = '#101a0c';
        ctx.beginPath();
        ctx.ellipse(Math.round(o.x + o.w / 2 + 2 - camX), Math.round(o.y + o.h - 3 - camY),
          o.w * 0.44, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.drawImage(o.img, Math.round(o.x - camX), Math.round(o.y - camY));
      if (alpha !== 1) ctx.globalAlpha = 1;
    }
    while (ci < cs.length) {
      var c2 = cs[ci++];
      G.drawChar(ctx, c2.look, c2.dir, c2.frame, c2.x - camX, c2.y - camY, { alpha: c2.alpha });
    }
  };

  MapView.prototype.drawLights = function (ctx, camX, camY, strength) {
    if (strength <= 0.01 || !this.lights.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < this.lights.length; i++) {
      var L = this.lights[i];
      var px = L.x - camX, py = L.y - camY;
      var g = ctx.createRadialGradient(px, py, 1, px, py, L.r);
      g.addColorStop(0, L.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = strength;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, L.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };
})(window.G);
