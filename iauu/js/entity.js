/* entity.js —— 主角与 NPC */
(function (G) {
  'use strict';

  var TS = 16;

  function dirTo(dx, dy) {
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
    return dy > 0 ? 'down' : 'up';
  }

  // ---------------- 主角 ----------------
  function Player(look) {
    this.look = look;
    this.x = 0; this.y = 0;
    this.dir = 'down';
    this.animT = 0;
    this.frame = 0;
    this.moving = false;
    this.speed = 64;
    this.runSpeed = 104;
    this.warpLock = 0;
    this.lastTile = '';
  }
  G.Player = Player;

  Player.prototype.place = function (tx, ty, dir) {
    this.x = tx * TS + 8;
    this.y = ty * TS + 15;
    this.dir = dir || 'down';
    this.frame = 0;
    this.animT = 0;
    this.warpLock = 0.35;
    this.lastTile = this.tileKey();
  };

  Player.prototype.tileKey = function () {
    return Math.floor(this.x / TS) + ',' + Math.floor((this.y - 2) / TS);
  };

  Player.prototype.update = function (dt, map, blockedByUi, npcs) {
    if (this.warpLock > 0) this.warpLock -= dt;
    var ax = 0, ay = 0;
    if (!blockedByUi) {
      var a = G.Input.axis();
      ax = a.x; ay = a.y;
    }
    if (ax && ay) { ax *= 0.7071; ay *= 0.7071; }

    var ox = this.x, oy = this.y;
    this.moving = !!(ax || ay);
    if (this.moving) {
      var sp = (G.Input.down.run ? this.runSpeed : this.speed) * dt;
      var HW = 5, HH = 6;
      // 拐角修正：贴着墙边走时往空位挪几像素，才能顺滑走进一格宽的门
      if (ax) {
        var nx = this.x + ax * sp;
        if (!map.solidBox(nx, this.y, HW, HH)) {
          this.x = nx;
        } else {
          for (var d1 = 1; d1 <= 5; d1++) {
            for (var s1 = -1; s1 <= 1; s1 += 2) {
              if (!map.solidBox(nx, this.y + s1 * d1, HW, HH)) {
                this.x = nx; this.y += s1 * d1; d1 = 99; break;
              }
            }
          }
        }
      }
      if (ay) {
        var ny = this.y + ay * sp;
        if (!map.solidBox(this.x, ny, HW, HH)) {
          this.y = ny;
        } else {
          for (var d2 = 1; d2 <= 5; d2++) {
            for (var s2 = -1; s2 <= 1; s2 += 2) {
              if (!map.solidBox(this.x + s2 * d2, ny, HW, HH)) {
                this.y = ny; this.x += s2 * d2; d2 = 99; break;
              }
            }
          }
        }
      }
      // 朝向：以主轴为准
      if (Math.abs(ax) > Math.abs(ay)) this.dir = ax > 0 ? 'right' : 'left';
      else this.dir = ay > 0 ? 'down' : 'up';
      this.animT += dt * (G.Input.down.run ? 1.5 : 1);
      this.frame = G.walkFrame(this.animT);
    } else {
      this.animT = 0;
      this.frame = 0;
    }

    // NPC 也挡路
    if (npcs && npcs.length) {
      for (var i = 0; i < npcs.length; i++) {
        var n = npcs[i];
        if (Math.abs(n.x - this.x) < 9 && Math.abs(n.y - this.y) < 8) {
          this.x = ox; this.y = oy;
          break;
        }
      }
    }

    // 踩到门格 → 换图
    if (this.warpLock <= 0) {
      var key = this.tileKey();
      if (key !== this.lastTile) {
        this.lastTile = key;
        var tx = Math.floor(this.x / TS), ty = Math.floor((this.y - 2) / TS);
        var door = map.doorAt(tx, ty);
        if (door) {
          this.warpLock = 0.5;
          return door;
        }
      }
    }
    return null;
  };

  Player.prototype.baseY = function () { return this.y; };

  // ---------------- NPC ----------------
  function Npc(def) {
    this.id = def.id;
    this.name = def.name || '村民';
    this.look = def.look;
    this.lines = def.lines || ['……'];
    this.x = def.tx * TS + 8;
    this.y = def.ty * TS + 15;
    this.homeX = this.x;
    this.homeY = this.y;
    this.dir = def.dir || 'down';
    this.frame = 0;
    this.animT = 0;
    this.state = 'idle';
    this.timer = 0.6 + Math.random() * 2.2;
    this.walkT = 0;
    this.wdx = 0; this.wdy = 0;
    this.lineIdx = 0;
  }
  G.Npc = Npc;

  Npc.prototype.update = function (dt, map, player) {
    var dx = player ? player.x - this.x : 999;
    var dy = player ? player.y - this.y : 999;
    var near = Math.abs(dx) < 44 && Math.abs(dy) < 44;

    if (near) {
      // 看着玩家
      this.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      if (this.state === 'walk') { this.state = 'idle'; this.timer = 1.2; }
      this.frame = 0;
      return;
    }

    if (this.state === 'idle') {
      this.timer -= dt;
      if (this.timer <= 0) {
        if (Math.random() < 0.55) {
          var d = Math.floor(Math.random() * 4);
          this.wdx = d === 0 ? 1 : d === 1 ? -1 : 0;
          this.wdy = d === 2 ? 1 : d === 3 ? -1 : 0;
          this.walkT = 0.55 + Math.random() * 0.9;
          this.state = 'walk';
          if (this.wdx) this.dir = this.wdx > 0 ? 'right' : 'left';
          else this.dir = this.wdy > 0 ? 'down' : 'up';
        } else {
          this.timer = 1.6 + Math.random() * 2.4;
        }
      }
    } else {
      this.walkT -= dt;
      var sp = 26 * dt;
      var nx = this.x + this.wdx * sp;
      var ny = this.y + this.wdy * sp;
      if (Math.abs(nx - this.homeX) > 30 || map.solidBox(nx, ny, 6, 6)) {
        this.walkT = 0;
      } else {
        this.x = nx; this.y = ny;
      }
      this.animT += dt;
      this.frame = G.walkFrame(this.animT);
      if (this.walkT <= 0) {
        this.state = 'idle';
        this.timer = 1.2 + Math.random() * 2.6;
        this.frame = 0;
        this.dir = this.dir;
      }
    }
  };

  Npc.prototype.nextLine = function () {
    var l = this.lines[this.lineIdx % this.lines.length];
    this.lineIdx++;
    return l;
  };
})(window.G);
