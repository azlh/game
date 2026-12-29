/* sprites.js —— 图层着色缓存 + 角色合成绘制 */
(function (G) {
  'use strict';

  var C = window.ASSETS.chars;
  var TINT = new Map();

  // 用 multiply 给灰阶图层上色（保留明暗），并按底色明度反算，让基色落回原色
  var BASE_LUMA = 0.9;

  function boost(hex, k) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, Math.round(((n >> 16) & 255) * k));
    var g = Math.min(255, Math.round(((n >> 8) & 255) * k));
    var b = Math.min(255, Math.round((n & 255) * k));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  G.tint = function (img, color) {
    if (!img) return null;
    if (!color) return img;
    var key = (img.src || '') + '|' + color;
    var hit = TINT.get(key);
    if (hit) return hit;
    var c = G.makeCanvas(img.width, img.height);
    var x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = boost(color, 1 / BASE_LUMA);
    x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'source-over';
    TINT.set(key, c);
    return c;
  };

  var LAYER_CACHE = new Map();

  function sig(look) {
    return [look.skin, look.pants, look.pantsColor, look.shirt, look.shirtColor,
      look.sleeve, look.hair, look.hairColor, look.hat, look.hatColor].join('|');
  }

  // 七层：身体 → 裤 → 衣 → 手臂 → 袖 → 头发 → 帽
  // 灰阶图层才上色（帽子/皮肤是成品色，直接叠）
  G.layersOf = function (look) {
    var key = sig(look);
    var cached = LAYER_CACHE.get(key);
    if (cached) return cached;
    function pick(arr, i) {
      return arr[G.clamp(i | 0, 0, arr.length - 1)] || {};
    }
    var sk = pick(C.skins, look.skin);
    var pan = pick(C.pants, look.pants);
    var sh = pick(C.shirts, look.shirt);
    var sl = pick(C.sleeves, look.sleeve);
    var ha = pick(C.hair, look.hair);
    var ht = pick(C.hats, look.hat);
    var layers = [
      { img: G.IMG['body:' + (look.skin | 0)], color: sk.gray_body ? (look.skinColor || null) : null },
      { img: G.IMG['pants:' + (look.pants | 0)], color: pan.gray ? look.pantsColor : null },
      { img: G.IMG['shirts:' + (look.shirt | 0)], color: sh.gray ? look.shirtColor : null },
      { img: G.IMG['arm:' + (look.skin | 0)], color: sk.gray_arm ? (look.skinColor || null) : null },
      { img: G.IMG['sleeves:' + (look.sleeve | 0)], color: sl.gray ? look.shirtColor : null },
      { img: G.IMG['hair:' + (look.hair | 0)], color: ha.gray ? look.hairColor : null },
      { img: G.IMG['hats:' + (look.hat | 0)], color: ht.gray ? look.hatColor : null }
    ];
    LAYER_CACHE.set(key, layers);
    return layers;
  };
  G.invalidateLook = function () { /* 以签名为键，无需手动清理 */ };

  var FW = 16, FH = 32;

  G.dirRow = function (dir) {
    return dir === 'up' ? 1 : (dir === 'left' || dir === 'right') ? 2 : 0;
  };

  /* x: 中心像素, y: 脚底像素 */
  G.drawChar = function (ctx, look, dir, frame, x, y, opt) {
    opt = opt || {};
    var row = G.dirRow(dir);
    var flip = (dir === 'left');
    var layers = G.layersOf(look);
    var sx = frame * FW, sy = row * FH;
    var px = Math.round(x) - 8, py = Math.round(y) - FH;

    if (opt.shadow !== false) {
      ctx.save();
      ctx.globalAlpha = (opt.alpha === undefined ? 1 : opt.alpha) * 0.16;
      ctx.fillStyle = '#1a1206';
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y) - 1, 6.5, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (opt.alpha !== undefined && opt.alpha < 1) {
      ctx.save();
      ctx.globalAlpha = opt.alpha;
    }
    for (var i = 0; i < layers.length; i++) {
      var L = layers[i];
      if (!L.img) continue;
      var src = L.color ? G.tint(L.img, L.color) : L.img;
      if (flip) {
        ctx.save();
        ctx.translate(px + FW, py);
        ctx.scale(-1, 1);
        ctx.drawImage(src, sx, sy, FW, FH, 0, 0, FW, FH);
        ctx.restore();
      } else {
        ctx.drawImage(src, sx, sy, FW, FH, px, py, FW, FH);
      }
    }
    if (opt.alpha !== undefined && opt.alpha < 1) ctx.restore();
  };

  // 行走相位：9 帧（0 站立，1-8 循环）
  G.walkFrame = function (t) {
    var i = Math.floor(t * 8) % 8;
    return i + 1;
  };

  // ---------- 调色板（捏人界面用）----------
  G.PALETTE = {
    hairColor: ['#1c1714', '#4a3226', '#8a5a34', '#c98b45', '#e0cba0', '#9c3f3a', '#3f5d7a', '#7b5aa0'],
    shirtColor: ['#c0563f', '#d8a13c', '#7f9a52', '#4f8fa0', '#3f5d7a', '#8a5a86', '#e8e2d0', '#3b3a3f'],
    pantsColor: ['#3f3a34', '#6b4a2e', '#2f4a63', '#7a7a6a', '#5a3a4a', '#b0a58c', '#37414d', '#8a6a45'],
    hatColor: ['#d8b45c', '#b98f5a', '#c0483c', '#5c7d9c', '#6a7d5a', '#e8e2d0']
  };

  G.defaultLook = function () {
    return {
      name: '云溪客',
      skin: 1, hair: 1, hairColor: '#3a2a24', hat: 0, hatColor: '#d8b45c',
      shirt: 1, shirtColor: '#4f8fa0', pants: 0, pantsColor: '#3f3a34', sleeve: 0
    };
  };
})(window.G);
