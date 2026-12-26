import { TILE, FACTIONS, PLAYER } from '../config.js?v=52';
import { pathTo, key } from '../engine/grid.js?v=52';
import { statusList } from '../engine/status.js?v=52';
import { NIGHT_VISION } from '../engine/terrain.js?v=52';

const CN_FONT = '"Noto Serif SC", "Songti SC", "SimSun", serif';

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.game = game;
    this.ctrl = null;
    this.floaters = [];
    this.time = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cam = { x: 0, y: 0 };
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const mapW = this.game.map.cols * TILE;
    const mapH = this.game.map.rows * TILE;
    this.mapW = mapW;
    this.mapH = mapH;
    // 视口：地图比屏幕大时只画一块，靠镜头滚动
    this.vw = Math.min(mapW, 1008);
    this.vh = Math.min(mapH, 648);
    this.w = this.vw;
    this.h = this.vh;
    this.canvas.width = Math.round(this.vw * this.dpr);
    this.canvas.height = Math.round(this.vh * this.dpr);
    this.canvas.style.width = this.vw + 'px';
    this.canvas.style.height = this.vh + 'px';
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.clampCam();
  }

  clampCam() {
    this.cam.x = Math.max(0, Math.min(this.mapW - this.vw, this.cam.x));
    this.cam.y = Math.max(0, Math.min(this.mapH - this.vh, this.cam.y));
  }

  centerOn(x, y) {
    this.cam.x = x * TILE + TILE / 2 - this.vw / 2;
    this.cam.y = y * TILE + TILE / 2 - this.vh / 2;
    this.clampCam();
  }

  /** 让某格保持在视口内（离边缘 2 格就滚） */
  focusTile(x, y, pad = 2) {
    const left = this.cam.x / TILE;
    const top = this.cam.y / TILE;
    const right = left + this.vw / TILE;
    const bottom = top + this.vh / TILE;
    let dx = 0;
    let dy = 0;
    if (x < left + pad) dx = x - (left + pad);
    if (x > right - pad) dx = x - (right - pad);
    if (y < top + pad) dy = y - (top + pad);
    if (y > bottom - pad) dy = y - (bottom - pad);
    if (dx || dy) {
      this.cam.x += dx * TILE;
      this.cam.y += dy * TILE;
      this.clampCam();
    }
  }

  /** 屏幕坐标 → 格子坐标（考虑缩放与镜头） */
  toTile(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const x = Math.floor((((clientX - r.left) * (this.vw / r.width)) + this.cam.x) / TILE);
    const y = Math.floor((((clientY - r.top) * (this.vh / r.height)) + this.cam.y) / TILE);
    if (x < 0 || y < 0 || x >= this.game.map.cols || y >= this.game.map.rows) return null;
    return { x, y };
  }

  pushFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, born: performance.now() });
  }

  draw(now) {
    this.time = now;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.vw, this.vh);
    ctx.save();
    ctx.translate(-this.cam.x, -this.cam.y);
    this.drawTerrain();
    this.drawChannels();

    const c = this.ctrl;
    if (c && c.mode === 'move' && c.moveInfo) {
      this.fillKeys([...c.moveInfo.dist.keys()], 'rgba(104,158,240,0.34)');
    }
    if (c && c.mode === 'target' && c.attackKeys) {
      this.fillKeys(c.attackKeys, 'rgba(214,84,62,0.40)');
    }
    if (c && c.mode === 'skill' && c.skillKeys) {
      this.fillKeys([...c.skillKeys], 'rgba(180,132,214,0.22)');
      if (c.skillArea && c.skillArea.length) {
        this.fillKeys(c.skillArea.map((a) => `${a.x},${a.y}`), 'rgba(238,158,72,0.55)');
      }
    }
    if (c && c.mode === 'move' && c.hover && c.moveInfo) {
      const hk = key(c.hover.x, c.hover.y);
      if (c.moveInfo.dist.has(hk)) this.drawPath(pathTo(c.moveInfo.from, hk));
    }

    // 夜间战争迷雾：只画己方视野内的单位
    const g = this.game;
    for (const u of g.aliveUnits()) {
      if (u.faction !== PLAYER && !g.isVisible(u.x, u.y, PLAYER)) continue;
      this.drawUnit(u, now);
    }
    this.drawFloaters(now);

    if (g.isNight) this.drawNightFog();

    if (this.ctrl && this.ctrl.hover) {
      const h = this.ctrl.hover;
      if (g.isVisible(h.x, h.y, PLAYER)) {
        ctx.strokeStyle = 'rgba(240,224,180,0.85)';
        ctx.lineWidth = 2;
        ctx.strokeRect(h.x * TILE + 1, h.y * TILE + 1, TILE - 2, TILE - 2);
      }
    }
    ctx.restore();
    this.drawMinimapHud();
  }

  /** 夜幕 + 视野蒙版 */
  drawNightFog() {
    const ctx = this.ctx;
    const g = this.game;
    const map = g.map;
    this.nightCanvas ||= document.createElement('canvas');
    const nc = this.nightCanvas;
    if (nc.width !== this.mapW || nc.height !== this.mapH) {
      nc.width = this.mapW;
      nc.height = this.mapH;
    }
    const nctx = nc.getContext('2d');
    nctx.clearRect(0, 0, this.mapW, this.mapH);
    nctx.fillStyle = 'rgba(6,10,22,0.78)';
    nctx.fillRect(0, 0, this.mapW, this.mapH);

    // 己方单位周围挖出视野
    nctx.globalCompositeOperation = 'destination-out';
    for (const u of g.aliveUnits(PLAYER)) {
      const cx = u.x * TILE + TILE / 2;
      const cy = u.y * TILE + TILE / 2;
      const r = (NIGHT_VISION + 0.5) * TILE;
      const grad = nctx.createRadialGradient(cx, cy, r * 0.55, cx, cy, r);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(1, 'rgba(0,0,0,0.15)');
      nctx.fillStyle = grad;
      nctx.beginPath();
      nctx.arc(cx, cy, r, 0, Math.PI * 2);
      nctx.fill();
    }
    nctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(nc, 0, 0);
    void map;
  }

  // ---------- 地形 ----------
  drawTerrain() {
    const ctx = this.ctx;
    const map = this.game.map;
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        const t = map.terrainAt(x, y);
        const px = x * TILE;
        const py = y * TILE;
        ctx.fillStyle = t.color;
        ctx.fillRect(px, py, TILE, TILE);
        this.drawDeco(t.key, px, py);
      }
    }
    // 网格
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= map.cols; x++) {
      ctx.moveTo(x * TILE + 0.5, 0);
      ctx.lineTo(x * TILE + 0.5, this.h);
    }
    for (let y = 0; y <= map.rows; y++) {
      ctx.moveTo(0, y * TILE + 0.5);
      ctx.lineTo(this.w, y * TILE + 0.5);
    }
    ctx.stroke();
  }

  drawDeco(type, px, py) {
    const ctx = this.ctx;
    switch (type) {
      case 'trail':
        // 山道：碎石与凿痕
        ctx.fillStyle = 'rgba(232,224,204,0.22)';
        for (const [ox, oy, r] of [[10, 14, 2.4], [26, 20, 2], [34, 34, 2.6], [16, 32, 1.8]]) {
          ctx.beginPath();
          ctx.arc(px + ox, py + oy, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.16)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + 6, py + 26);
        ctx.lineTo(px + 42, py + 26);
        ctx.stroke();
        break;
      case 'forest':
        ctx.fillStyle = 'rgba(18,36,18,0.75)';
        for (const [ox, oy, s] of [[12, 30, 9], [26, 22, 11], [34, 34, 8]]) {
          ctx.beginPath();
          ctx.moveTo(px + ox, py + oy - s * 1.3);
          ctx.lineTo(px + ox - s * 0.7, py + oy);
          ctx.lineTo(px + ox + s * 0.7, py + oy);
          ctx.closePath();
          ctx.fill();
        }
        break;
      case 'hill':
        ctx.fillStyle = 'rgba(120,104,78,0.9)';
        ctx.beginPath();
        ctx.moveTo(px + 8, py + 38);
        ctx.lineTo(px + 24, py + 12);
        ctx.lineTo(px + 40, py + 38);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(190,172,138,0.55)';
        ctx.beginPath();
        ctx.moveTo(px + 24, py + 12);
        ctx.lineTo(px + 31, py + 24);
        ctx.lineTo(px + 24, py + 24);
        ctx.closePath();
        ctx.fill();
        break;
      case 'water':
        ctx.strokeStyle = 'rgba(255,255,255,0.13)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 2; i++) {
          ctx.beginPath();
          const yy = py + 16 + i * 16;
          ctx.moveTo(px + 6, yy);
          ctx.quadraticCurveTo(px + 16, yy - 5, px + 24, yy);
          ctx.quadraticCurveTo(px + 34, yy + 5, px + 42, yy);
          ctx.stroke();
        }
        break;
      case 'bridge':
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 2;
        for (let i = 1; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(px + i * 12, py + 4);
          ctx.lineTo(px + i * 12, py + TILE - 4);
          ctx.stroke();
        }
        break;
      case 'castle':
      case 'camp': {
        ctx.fillStyle = type === 'castle' ? 'rgba(224,204,168,0.85)' : 'rgba(196,172,132,0.85)';
        ctx.fillRect(px + 9, py + 18, 30, 22);
        ctx.fillStyle = type === 'castle' ? 'rgba(120,96,110,0.95)' : 'rgba(96,78,56,0.95)';
        for (let i = 0; i < 3; i++) ctx.fillRect(px + 9 + i * 11, py + 12, 7, 7);
        ctx.beginPath();
        ctx.moveTo(px + 9, py + 18);
        ctx.lineTo(px + 24, py + 9);
        ctx.lineTo(px + 39, py + 18);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'road':
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
        break;
      case 'village': {
        ctx.fillStyle = 'rgba(84,66,46,0.9)';
        ctx.fillRect(px + 12, py + 24, 24, 14);
        ctx.beginPath();
        ctx.moveTo(px + 8, py + 24);
        ctx.lineTo(px + 24, py + 12);
        ctx.lineTo(px + 40, py + 24);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'sand':
        ctx.fillStyle = 'rgba(120,96,52,0.35)';
        for (const [ox, oy] of [[12, 16], [30, 24], [18, 34], [36, 38]]) {
          ctx.beginPath();
          ctx.arc(px + ox, py + oy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(120,96,52,0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + 6, py + 28);
        ctx.quadraticCurveTo(px + 18, py + 22, px + 30, py + 28);
        ctx.quadraticCurveTo(px + 38, py + 32, px + 43, py + 27);
        ctx.stroke();
        break;
      case 'peak':
        ctx.fillStyle = 'rgba(120,120,128,0.95)';
        ctx.beginPath();
        ctx.moveTo(px + 5, py + 42);
        ctx.lineTo(px + 24, py + 6);
        ctx.lineTo(px + 43, py + 42);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(236,238,244,0.9)';
        ctx.beginPath();
        ctx.moveTo(px + 24, py + 6);
        ctx.lineTo(px + 32, py + 22);
        ctx.lineTo(px + 16, py + 22);
        ctx.closePath();
        ctx.fill();
        break;
      default:
        break;
    }
  }

  // ---------- 山门通道 ----------
  /** 灵山各战场上的「某某山通道」：直接标在那一格上，能走的用金色边框 */
  drawChannels() {
    const list = this.game.mapDef?.channels;
    if (!Array.isArray(list) || !list.length) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.font = `700 10px ${CN_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ch of list) {
      const px = ch.x * TILE + TILE / 2;
      const py = ch.y * TILE + TILE / 2;
      if (px < this.cam.x - TILE || px > this.cam.x + this.vw + TILE) continue;
      if (py < this.cam.y - TILE || py > this.cam.y + this.vh + TILE) continue;
      const w = ctx.measureText(ch.name).width + 8;
      ctx.fillStyle = ch.to ? 'rgba(26,42,32,0.86)' : 'rgba(16,18,24,0.72)';
      ctx.fillRect(px - w / 2, py - 7, w, 14);
      ctx.lineWidth = 1;
      ctx.strokeStyle = ch.to ? 'rgba(246,214,132,0.8)' : 'rgba(255,255,255,0.22)';
      ctx.strokeRect(px - w / 2 + 0.5, py - 6.5, w - 1, 13);
      ctx.fillStyle = ch.to ? '#f6d684' : '#cfd6dd';
      ctx.fillText(ch.name, px, py + 0.5);
    }
    ctx.restore();
  }

  // ---------- 高亮 ----------
  fillKeys(keys, color) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    for (const k of keys) {
      const [x, y] = k.split(',').map(Number);
      ctx.fillRect(x * TILE + 1, y * TILE + 1, TILE - 2, TILE - 2);
    }
  }

  drawPath(path) {
    if (!path || path.length < 2) return;
    const ctx = this.ctx;
    ctx.strokeStyle = 'rgba(255,236,170,0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    path.forEach(([x, y], i) => {
      const cx = x * TILE + TILE / 2;
      const cy = y * TILE + TILE / 2;
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    const [ex, ey] = path[path.length - 1];
    ctx.fillStyle = 'rgba(255,236,170,0.95)';
    ctx.beginPath();
    ctx.arc(ex * TILE + TILE / 2, ey * TILE + TILE / 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---------- 单位 ----------
  // 还没有立绘，棋子上直接用全名当「模型」：名字越长字号越小、牌子越宽
  drawUnit(u, now) {
    const ctx = this.ctx;
    const f = FACTIONS[u.faction];
    const px = u.x * TILE + TILE / 2;
    const py = u.y * TILE + TILE / 2;

    const label = u.name;
    const len = Array.from(label).length;
    const fs = TILE * (len >= 3 ? 0.235 : 0.36);
    const bw = Math.max(TILE * 0.68, len * fs + 12);
    const bh = TILE * 0.58;
    const bx = px - bw / 2;
    const by = py - bh / 2 - 4;
    const haloR = Math.max(bw, bh) / 2;

    // 选中光环
    if (this.ctrl && this.ctrl.selected === u) {
      const pulse = 0.5 + 0.5 * Math.sin(now / 220);
      ctx.strokeStyle = `rgba(246,214,132,${0.45 + pulse * 0.5})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, by + bh / 2, haloR + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 影子
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(px, by + bh + 8, bw * 0.45, TILE * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // 名牌（阵营色）
    roundRect(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = f.color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = f.dark;
    ctx.stroke();

    // 全名
    ctx.fillStyle = '#f8f4ea';
    ctx.font = `700 ${fs.toFixed(1)}px ${CN_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, px, by + bh / 2);

    // 主将标记
    if (u.leader) {
      ctx.fillStyle = '#f0cd78';
      ctx.beginPath();
      ctx.moveTo(bx + 2, by - 2);
      ctx.lineTo(bx + 7, by - 9);
      ctx.lineTo(bx + 12, by - 2);
      ctx.closePath();
      ctx.fill();
    }

    // 血条
    const barW = Math.max(TILE * 0.82, bw * 0.9);
    const barH = 5;
    const barX = px - barW / 2;
    const barY = by + bh + 3;
    ctx.fillStyle = 'rgba(8,10,14,0.75)';
    ctx.fillRect(barX, barY, barW, barH);
    const ratio = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = ratio > 0.6 ? '#5ec97a' : ratio > 0.3 ? '#e0b64a' : '#d6553f';
    ctx.fillRect(barX + 1, barY + 1, Math.max(0, (barW - 2) * ratio), barH - 2);

    // 状态小点（名牌左上角一排）
    const sts = statusList(u);
    if (sts.length) {
      sts.slice(0, 6).forEach((s, i) => {
        ctx.beginPath();
        ctx.arc(bx + 5 + i * 7, by - 6, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    }

    // 已行动
    if (u.done && u.faction === this.game.phase && !this.game.over) {
      roundRect(ctx, bx, by, bw, bh, 8);
      ctx.fillStyle = 'rgba(10,12,18,0.55)';
      ctx.fill();
    }
  }

  // ---------- 飘字 ----------
  drawFloaters(now) {
    const ctx = this.ctx;
    this.floaters = this.floaters.filter((f) => now - f.born < 950);
    for (const f of this.floaters) {
      const t = (now - f.born) / 950;
      const px = f.x * TILE + TILE / 2;
      const py = f.y * TILE + TILE * 0.2 - t * 26;
      ctx.globalAlpha = 1 - t * 0.9;
      ctx.font = `700 18px ${CN_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.strokeText(f.text, px, py);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, px, py);
    }
  }

  // ---------- 小地图 ----------
  /** 把全局地图缩成一张小图；兵是闪烁点，红=我军 蓝=敌军 */
  drawMini(ctx, w, h, opts = {}) {
    const g = this.game;
    const map = g.map;
    const cw = w / map.cols;
    const ch = h / map.rows;
    ctx.clearRect(0, 0, w, h);
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        ctx.fillStyle = map.terrainAt(x, y).color;
        ctx.fillRect(Math.floor(x * cw), Math.floor(y * ch), Math.ceil(cw), Math.ceil(ch));
      }
    }
    const blink = 0.55 + 0.45 * Math.sin(performance.now() / 260);
    for (const u of g.aliveUnits()) {
      if (u.faction !== PLAYER && !g.isVisible(u.x, u.y, PLAYER)) continue;
      ctx.globalAlpha = blink;
      ctx.fillStyle = u.faction === PLAYER ? '#ff5b46' : '#4b8fff';
      const px = u.x * cw + cw / 2;
      const py = u.y * ch + ch / 2;
      const r = Math.max(1.6, Math.min(cw, ch) * 0.34);
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (opts.camera) {
      ctx.strokeStyle = 'rgba(246,232,190,.9)';
      ctx.lineWidth = 1;
      ctx.strokeRect(
        (this.cam.x / TILE) * cw,
        (this.cam.y / TILE) * ch,
        (this.vw / TILE) * cw,
        (this.vh / TILE) * ch
      );
    }
  }

  drawMinimapHud() {
    const cv = document.getElementById('minimap');
    if (!cv || cv.offsetParent === null) return;
    const w = cv.width;
    const h = cv.height;
    if (cv.dataset.map !== `${this.game.mapDef.id}:${this.game.map.cols}x${this.game.map.rows}`) {
      cv.dataset.map = `${this.game.mapDef.id}:${this.game.map.cols}x${this.game.map.rows}`;
    }
    this.drawMini(cv.getContext('2d'), w, h, { camera: true });
  }
}






