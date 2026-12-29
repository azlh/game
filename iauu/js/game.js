/* game.js —— 主循环、相机、换图、交互、存档 */
(function (G) {
  'use strict';

  var TS = 16;
  var SAVE_KEY = 'iauu_v1';
  var UI = window.G.UI;

  var canvas, ctx, vig = null;
  var vw = 480, vh = 270, zoom = 4;
  var camX = 0, camY = 0;
  var last = 0;
  var mode = 'boot';           // boot | title | creator | play | menu | help | warp

  var state = {
    look: null,
    player: null,
    mapId: 'world',
    map: null,
    maps: {},
    minutes: 6 * 60,
    day: 1,
    gold: 120,
    time: 0,
    autosave: 0,
    helpFrom: 'title'
  };

  // ---------------- 道具/建筑的描述文本 ----------------
  var PROP_TEXT = {
    sign_board: '木牌上是镇公所的字：「灵汛之年，诸事太平。行客自重，勿扰山灵。」',
    sign: '木板钉成的指路牌，墨迹已经淡了：「← 家　云溪观 ↑　符店 →」',
    well: '井绳磨得发亮。探头看下去，水面像一面镜子，映出的天空比头顶的更亮一些。',
    lantern_post: '灯柱里的灯芯是灵草浸过的，天一黑就自己亮。',
    stone_lantern: '石灯上落着薄薄一层青苔，底座刻着「照」字。',
    hanging_lantern: '纸灯罩里透出暖黄的光，能听见灯芯轻轻噼啪作响。',
    scarecrow: '稻草人穿着一件旧短衫，袖口扎得很紧。它望着田垄，像是真在数日子。',
    haystack: '干草垛堆得齐整，凑近能闻到阳光晒过的味道。',
    crop_cabbage_0: '刚冒头的灵蔬幼苗，叶片上凝着露水。',
    crop_cabbage_1: '灵蔬长开了些，叶心开始卷起来。',
    crop_cabbage_2: '眼看就要包心了，再过些日子就能收。',
    crop_radish_1: '小萝卜的缨子绿油油的，土面已经鼓出一个小包。',
    crop_herb_2: '灵草的叶背泛着淡淡的青色微光，这就是它能入符的原因。',
    tree_a: '老树的皮裂成一块块，缝里塞着去年的枯叶。',
    tree_b: '风过时叶子沙沙响，树冠里有东西一闪，可能是鸟，也可能是别的。',
    tree_pine: '松针落了一地，踩上去软软的。',
    bamboo: '一根根竹子挤在一起，风一吹就整片晃，声音像有人在低语。',
    bush_a: '灌木丛里像是有什么小东西钻过去了。',
    rock_a: '石头缝里长出一簇青苔，摸上去凉。',
    stump: '树桩的年轮很密，看得出是棵有年纪的树。',
    log: '横倒的旧木头上长着三朵小蘑菇。',
    barrel: '木桶里是腌菜，压着两块青石。',
    crate: '一只旧木箱，钉子冒了头，箱盖上有符店的火漆印。',
    bench: '磨得光亮的板凳。坐一会儿，云溪镇的光阴就从身边流过去了。',
    fence_h: '竹子编的矮栅栏，一推就晃。',
    fence_v: '竹子编的矮栅栏。',
    gate: '田埂上的小木门，推一下就吱呀作响。',
    water_lily: '睡莲的叶子浮在水面，底下有鱼影一动。',
    mushroom: '白伞小菇，不能吃，但它旁边的土是肥的。',
    flower_y: '一朵黄花，蕊心有点点荧光。',
    flower_w: '白色的野花，风一吹就低头。',
    flower_r: '红色的野花，据说能压惊。',
    flower_p: '浅紫的小花，凑近有股清苦的香。',
    grass_tuft_a: '一簇青草，叶尖挂着露。',
    grass_tuft_b: '草丛里有虫子叫。',
    weed_a: '野草长得比别处高，藏着几只蚂蚱。',
    /* 室内 */
    table: '木桌上摊着半张没写完的信纸。',
    chair: '竹椅，坐上去会响。',
    counter: '柜台擦得干干净净，摆着黄纸、朱砂和一小碟糯米。',
    shelf: '架上的符纸按用途分了格：镇、引、避、封。',
    stove: '灶膛里还有余火，锅盖上扑扑地冒白气。',
    bed_double: '被子叠成了方块，枕头边压着书。',
    bed_single: '床铺得很软，枕头上有淡淡的皂角味。',
    nightstand: '床头柜上放着一盏小油灯和一把木梳。',
    altar: '神案上香烟直上，正中一尊泥塑的山君像。',
    screen: '屏风上画着云纹与一只看不见尾巴的白鹿。',
    cushion: '蒲团，压出了一个人坐过的凹痕。',
    rug: '地毯的边缘磨毛了。',
    stairs_up: '木楼梯往上，踩上去吱呀一声。',
    stairs_down: '楼梯口有点暗。',
    lectern: '讲台上的书夹着许多纸条，写着各家孩子的名字。',
    bookcase_wall: '一柜子的书，从《灵汛纪略》到《云溪镇志》。',
    window_int: '窗外能看见云溪镇的屋顶和一线远山。',
    pot_plant: '瓦盆里的绿植刚浇过水。',
    vase: '瓶里插着两枝干花。',
    scroll_painting: '卷轴上是行书，写的是「山静似太古」。',
    chest: '木箱上了锁，扣子上系着一缕红线。',
    teapot_table: '茶壶还温着。',
    pot: '一口铁锅挂在墙上。'
  };

  function propText(name) {
    if (PROP_TEXT[name]) return PROP_TEXT[name];
    var base = name.replace(/_\d+$/, '');
    if (PROP_TEXT[base]) return PROP_TEXT[base];
    return '看不出有什么特别。';
  }

  // ---------------- 工具 ----------------
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function resize() {
    var W = window.innerWidth, H = window.innerHeight;
    // 目标：可见范围约 30×17 格（480×270 px），随窗口取整数倍缩放
    var z = Math.round(Math.min(W / 480, H / 270));
    zoom = G.clamp(z, 2, 6);
    vw = Math.ceil(W / zoom);
    vh = Math.ceil(H / zoom);
    canvas.width = vw;
    canvas.height = vh;
    canvas.style.width = (vw * zoom) + 'px';
    canvas.style.height = (vh * zoom) + 'px';
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    // 暗角
    vig = G.makeCanvas(vw, vh);
    var vc = vig.getContext('2d');
    var gr = vc.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.34,
      vw / 2, vh / 2, Math.max(vw, vh) * 0.75);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(0.62, 'rgba(0,0,0,0.12)');
    gr.addColorStop(1, 'rgba(0,0,0,0.42)');
    vc.fillStyle = gr;
    vc.fillRect(0, 0, vw, vh);
  }

  function getMap(id) {
    if (state.maps[id]) return state.maps[id];
    var def = (id === 'world') ? window.WORLD.world : window.WORLD.interiors[id];
    var m = new G.MapView(id, def);
    state.maps[id] = m;
    return m;
  }

  function camTarget() {
    var m = state.map, p = state.player;
    if (!m || !p) return { x: 0, y: 0 };
    var mapW = m.w * TS, mapH = m.h * TS;
    var cx = (mapW <= vw) ? (mapW - vw) / 2 : G.clamp(p.x - vw / 2, 0, mapW - vw);
    var cy = (mapH <= vh) ? (mapH - vh) / 2 : G.clamp(p.y - vh / 2 - 10, 0, mapH - vh);
    return { x: cx, y: cy };
  }

  function snapCam() {
    var t = camTarget();
    camX = t.x; camY = t.y;
  }

  // ---------------- 昼夜 ----------------
  function tintAt(min) {
    var h = min / 60;
    if (h < 5) return { color: '#0b1030', a: 0.58, glow: 1 };
    if (h < 6.6) { var k1 = (6.6 - h) / 1.6; return { color: '#24305e', a: 0.10 + 0.42 * k1, glow: 0.9 }; }
    if (h < 8.2) { var k2 = (8.2 - h) / 1.6; return { color: '#ff9a5c', a: 0.15 * k2, glow: 0.15 }; }
    if (h < 16.6) return { color: '#ff9a5c', a: 0, glow: 0 };
    if (h < 18.8) { var k3 = (h - 16.6) / 2.2; return { color: '#ff8a3c', a: 0.25 * k3, glow: 0.35 * k3 }; }
    if (h < 20.6) { var k4 = (h - 18.8) / 1.8; return { color: '#3f3a74', a: 0.25 + 0.20 * k4, glow: 0.35 + 0.55 * k4 }; }
    return { color: '#141d40', a: 0.48, glow: 1 };
  }

  // ---------------- 交互 ----------------
  function facingTiles() {
    var p = state.player;
    var tx = Math.floor(p.x / TS), ty = Math.floor((p.y - 2) / TS);
    var fx = tx, fy = ty;
    if (p.dir === 'left') fx--; else if (p.dir === 'right') fx++;
    else if (p.dir === 'up') fy--; else fy++;
    return { tx: tx, ty: ty, fx: fx, fy: fy };
  }

  function findInteraction() {
    var p = state.player, m = state.map;
    if (!p || !m) return null;
    var i, n, dx, dy, best = null, bestD = 1e9;
    for (i = 0; i < m.npcs.length; i++) {
      n = m.npcs[i];
      dx = n.x - p.x; dy = n.y - p.y;
      if (Math.abs(dx) < 22 && Math.abs(dy) < 24) {
        var d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; best = { kind: 'npc', npc: n, label: '空格 交谈' }; }
      }
    }
    if (best) return best;

    var f = facingTiles();
    var door = m.doorAt(f.fx, f.fy) || m.doorAt(f.tx, f.ty);
    if (door) return { kind: 'door', door: door, label: '空格 进门' };

    var pname = m.propTiles[f.fx + ',' + f.fy] || m.propTiles[f.tx + ',' + (f.ty + 1)];
    if (pname) return { kind: 'prop', name: pname, label: '空格 查看' };
    return null;
  }

  function doInteract(it) {
    if (it.kind === 'npc') {
      var n = it.npc;
      if (n.id === 'liuqinghe') { talkLiu(); return; }
      if (n.id === 'mom') { momTalk(); return; }
      if (n.id === 'shopkeeper') { openShop(); return; }
      UI.openDialogue(n.name, [n.nextLine()]);
    } else if (it.kind === 'prop') {
      UI.openDialogue('', [propText(it.name)]);
    } else if (it.kind === 'door') {
      enterDoor(it.door);
    }
  }

  function enterDoor(door) {
    var toId = door.to;
    var spawn = door.spawn;
    if (!spawn) {
      var def = (toId === 'world') ? window.WORLD.world : window.WORLD.interiors[toId];
      spawn = def.spawn;
    }
    warp(toId, spawn);
  }

  function warp(toId, spawn) {
    mode = 'warp';
    UI.fade(true);
    UI.setHint('');
    setTimeout(function () {
      state.mapId = toId;
      state.map = getMap(toId);
      state.player.place(spawn[0], spawn[1], spawn[2]);
      snapCam();
      UI.setPlace(state.map.name);
      UI.fade(false);
      mode = 'play';
      saveGame(true);
    }, 300);
  }

  // ---------------- 存档 ----------------
  function saveGame(silent) {
    if (!state.player) return;
    var d = {
      v: 2,
      look: state.look,
      map: state.mapId,
      x: Math.round(state.player.x),
      y: Math.round(state.player.y),
      dir: state.player.dir,
      minutes: state.minutes,
      day: state.day,
      gold: state.gold,
      rpg: G.RPG.dump()
    };
    var ok = G.saveJSON(SAVE_KEY, d);
    if (!silent) UI.toast(ok ? '进度已保存' : '保存失败');
  }

  function hasSave() {
    return !!G.loadJSON(SAVE_KEY);
  }

  // ---------------- 开始游戏 ----------------
  function startGame(look, save) {
    state.look = look;
    state.player = new G.Player(look);
    state.maps = {};
    state.mapId = 'world';
    state.map = getMap('world');
    state.minutes = 6 * 60;
    state.day = 1;
    G.RPG.reset();
    state.gold = G.RPG.money;

    if (save) {
      state.mapId = save.map || 'world';
      state.map = getMap(state.mapId);
      state.minutes = save.minutes || 6 * 60;
      state.day = save.day || 1;
      if (save.rpg) G.RPG.restore(save.rpg);
      state.gold = (save.rpg && save.rpg.money) || save.gold || G.RPG.money;
      state.player.place(0, 0, save.dir || 'down');
      state.player.x = save.x;
      state.player.y = save.y;
      state.player.lastTile = state.player.tileKey();
    } else {
      var sp = window.WORLD.world.spawn;
      state.player.place(sp[0], sp[1], sp[2]);
    }
    mode = 'play';
    UI.setScreen(null);
    UI.hud(true);
    UI.setGold(state.gold);
    UI.setPlace(state.map.name);
    snapCam();
    updateHud(true);
    UI.toast(save ? '旅程继续' : '云溪镇 · 第 1 日', 1600);
  }

  // ---------------- HUD ----------------
  var hudAcc = 0;
  function updateHud(force) {
    var hh = Math.floor(state.minutes / 60);
    var mm = Math.floor(state.minutes % 60);
    var clock = pad(hh) + ':' + pad(Math.floor(mm / 10) * 10);
    UI.setClock(clock, '春 · 第 ' + state.day + ' 日');
    UI.setGold(state.gold);
  }

  // ---------------- 输入分发 ----------------
  function handleInput() {
    if (mode === 'battle') { G.Battle.input(); return; }
    if (mode === 'rpg') { G.Menu.input(); return; }
    if (mode === 'panel') {
      if (G.Input.take('menu') || G.Input.take('act')) hidePanel();
      return;
    }
    if (G.Input.take('bag')) {
      if (mode === 'play') { mode = 'rpg'; G.Menu.open('party'); }
      return;
    }
    if (G.Input.take('menu')) {
      if (mode === 'play') {
        if (UI.dialogOpen()) UI.closeDialogue();
        else openMenu();
      } else if (mode === 'menu') {
        closeMenu();
      } else if (mode === 'help') {
        closeHelp();
      }
      return;
    }
    if (mode !== 'play') return;
    if (G.Input.take('act')) {
      if (UI.dialogOpen()) {
        UI.advanceDialogue();
      } else {
        var it = findInteraction();
        if (it) doInteract(it);
      }
    }
  }

  function openMenu() { mode = 'menu'; UI.setScreen('menu'); UI.setHint(''); }
  function closeMenu() { mode = 'play'; UI.setScreen(null); }
  function openHelp(from) { state.helpFrom = from; mode = 'help'; UI.setScreen('help'); }
  function closeHelp() {
    if (state.helpFrom === 'menu') { mode = 'menu'; UI.setScreen('menu'); }
    else if (state.helpFrom === 'creator') { mode = 'creator'; UI.setScreen('creator'); }
    else { mode = 'title'; UI.setScreen('title'); }
  }

  function backToTitle() {
    mode = 'title';
    UI.setScreen('title');
    UI.hud(false);
    document.getElementById('btn-continue').disabled = !hasSave();
  }

  // ---------------- 更新 ----------------
  function update(dt) {
    state.time += dt;
    UI.updateDialogue(dt);

    if (mode !== 'play') {
      if (mode === 'warp') { /* 换图中 */ }
      return;
    }

    var blocked = UI.dialogOpen();
    var door = state.player.update(dt, state.map, blocked, state.map.npcs);
    if (door) { enterDoor(door); return; }

    if (state.player.tileKey() !== state.player._encKey) {
      state.player._encKey = state.player.tileKey();
      if (!blocked) checkEncounter();
    }

    for (var i = 0; i < state.map.npcs.length; i++) {
      state.map.npcs[i].update(dt, state.map, state.player);
    }

    // 时间流动：1 秒 = 2 分钟
    if (!blocked) {
      state.minutes += dt * 2;
      if (state.minutes >= 26 * 60) {
        state.minutes = 6 * 60;
        state.day++;
        UI.toast('第 ' + state.day + ' 日 · 灵汛未歇', 2200);
        saveGame(true);
      }
    }

    hudAcc += dt;
    if (hudAcc > 0.25) { hudAcc = 0; updateHud(); }

    // 交互提示
    if (!blocked) {
      var it = findInteraction();
      UI.setHint(it ? it.label : '');
    } else {
      UI.setHint('');
    }
    if (blocked) UI.setHint('空格 继续');

    // 自动存档
    state.autosave += dt;
    if (state.autosave > 20) { state.autosave = 0; saveGame(true); }
  }

  // ---------------- 渲染 ----------------
  function draw(dt) {
    if (mode === 'battle') {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      G.Battle.draw(ctx, vw, vh, state.time);
      return;
    }
    if (!state.map || !state.player) {
      ctx.clearRect(0, 0, vw, vh);
      return;
    }
    var m = state.map;

    var t = camTarget();
    var k = 1 - Math.exp(-dt * 12);
    camX += (t.x - camX) * k;
    camY += (t.y - camY) * k;
    if (Math.abs(t.x - camX) < 0.4) camX = t.x;
    if (Math.abs(t.y - camY) < 0.4) camY = t.y;

    var rcx = Math.round(camX), rcy = Math.round(camY);

    ctx.clearRect(0, 0, vw, vh);
    m.drawGround(ctx, rcx, rcy, vw, vh, state.time);

    var p = state.player;
    var chars = [{ look: p.look, dir: p.dir, frame: p.frame, x: p.x, y: p.y, baseY: p.y, alpha: 1 }];
    for (var i = 0; i < m.npcs.length; i++) {
      var n = m.npcs[i];
      if (n.x < rcx - 24 || n.x > rcx + vw + 24 || n.y < rcy - 40 || n.y > rcy + vh + 40) continue;
      chars.push({ look: n.look, dir: n.dir, frame: n.frame, x: n.x, y: n.y, baseY: n.y, alpha: 1 });
    }

    m.drawWorld(ctx, rcx, rcy, vw, vh, chars, state.time);
    if (m.drawOverlay) m.drawOverlay(ctx, rcx, rcy, vw, vh);

    // 室内不跟着天色变暗，改用暖光常亮的屋子氛围
    var indoor = state.mapId !== 'world';
    var tn = indoor ? { color: '#6b4a2c', a: 0.16, glow: 1 } : tintAt(state.minutes);
    if (tn.a > 0.002) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = tn.a;
      ctx.fillStyle = tn.color;
      ctx.fillRect(0, 0, vw, vh);
      ctx.restore();
    }
    m.drawLights(ctx, rcx, rcy, tn.glow);
    if (vig) ctx.drawImage(vig, 0, 0);
  }

  // ---------------- 妖物玩法：遇敌 / 战后 / 面板 ----------------
  function worldZoneAt(tx, ty) {
    var z = window.WORLD.world.zones || [];
    for (var i = 0; i < z.length; i++) {
      var q = z[i];
      if (tx >= q.x0 && tx <= q.x1 && ty >= q.y0 && ty <= q.y1) return q;
    }
    return null;
  }

  function checkEncounter() {
    if (state.mapId !== 'world' || mode !== 'play') return;
    var p = state.player;
    var tx = Math.floor(p.x / TS), ty = Math.floor((p.y - 2) / TS);
    if (state.map.matAt(tx, ty) !== 'grasstall') { p._steps = 0; return; }
    if (!G.RPG.hasHealthy()) {
      if (!p._warn) { p._warn = 1; UI.toast('还没有能上阵的妖物，先去云溪观找柳青禾', 2400); }
      return;
    }
    p._steps = (p._steps || 0) + 1;
    if (p._steps < 2 || Math.random() > 0.16) return;
    p._steps = 0;
    var mon = G.RPG.roll(worldZoneAt(tx, ty));
    if (!mon) return;
    mode = 'battle';
    UI.setHint('');
    G.Battle.enter(mon, { bg: 'meadow' });
  }

  function afterBattle(result) {
    mode = 'play';
    UI.hud(true);
    if (result === 'lose') {
      G.RPG.healAll();
      G.Game.addGold(-Math.floor(G.RPG.money * 0.1));
      state.mapId = 'house1';
      state.map = getMap('house1');
      var sp = (window.WORLD.interiors.house1.spawn) || { x: 6, y: 5 };
      state.player.place(sp.x, sp.y, 'down');
      camX = state.player.x - vw / 2; camY = state.player.y - vh / 2;
      UI.toast('醒来时，你躺在自家偏房里', 2600);
    }
    saveGame(true);
  }

  function panelEl() {
    var p = document.getElementById('panel');
    if (!p) {
      p = document.createElement('div');
      p.id = 'panel';
      p.className = 'screen hidden';
      p.innerHTML = '<div class="panel-box" id="panel-box"></div>';
      document.body.appendChild(p);
    }
    return p;
  }
  function showPanel(html) {
    panelEl().querySelector('#panel-box').innerHTML = html;
    panelEl().classList.remove('hidden');
    mode = 'panel';
    UI.setHint('');
    UI.hud(false);
  }
  function hidePanel() {
    var p = document.getElementById('panel');
    if (p) p.classList.add('hidden');
    mode = 'play';
    UI.hud(true);
  }

  function openStarter() {
    var cards = G.RPG.STARTERS.map(function (n, i) {
      var d = G.RPG.DEXBY[n] || {};
      return '<button class="pickcard" data-starter="' + n + '">' +
        '<img src="assets/beasts/' + d.no + '_icon.png" alt="">' +
        '<b>' + n + '</b><em>' + (d.species || '') + '</em>' +
        '<span>' + (d.type || '') + '系 · ' + (d.trait || '') + '</span></button>';
    }).join('');
    showPanel('<div class="pick-head">柳青禾摊开三枚玉牌<small>三只幼妖各自抬头，等你伸手</small></div>' +
      '<div class="pick-row">' + cards + '</div>' +
      '<div class="pick-foot">选一只带你上路　（Esc 稍后再选）</div>');
  }

  var SHOP = [['素符', 200], ['赤符', 700], ['灵砂', 300], ['灵膏', 800]];

  function openShop() {
    var rows = SHOP.map(function (s, i) {
      var have = G.RPG.count(s[0]);
      var it = G.RPG.ITEM[s[0]] || {};
      return '<button class="shoprow" data-buy="' + s[0] + '">' +
        '<b>' + s[0] + '</b><em>' + (it.effect || '') + '</em>' +
        '<span class="coin">' + s[1] + ' 灵铢</span><span class="own">存 ' + have + '</span></button>';
    }).join('');
    showPanel('<div class="pick-head">符店 · 老掌柜<small>灵铢 ' + G.RPG.money + '</small></div>' +
      '<div class="shop-list">' + rows + '</div>' +
      '<div class="pick-foot">点一件买下　（Esc 离开）</div>');
  }

  function talkLiu() {
    if (!G.RPG.flags.starter) { openStarter(); return; }
    if (!G.RPG.hasHealthy()) {
      showPanel('<div class="pick-head">柳青禾<small>观里的香还燃着</small></div>' +
        '<div class="pick-row one"><button class="pickcard" data-heal="1"><b>替我照看它们</b><em>把队伍交给观中弟子调养</em></button></div>' +
        '<div class="pick-foot">Esc 离开</div>');
      return;
    }
    UI.openDialogue('柳青禾', ['妖物认主，靠的不是力气，是它愿意回头看你一眼。',
      '往镇外的深草里走，那儿的野妖性子最烈，也最容易收。']);
  }

  function momTalk() {
    G.RPG.healAll();
    UI.openDialogue('母亲', ['回来啦？灶上还温着汤。',
      '妖物也累了，让它们在檐下歇一歇吧。（队伍已恢复）']);
    UI.toast('队伍全部恢复', 1800);
  }

  G.Game = {
    setMode: function (m) { mode = m; },
    save: function () { saveGame(false); },
    toTitle: backToTitle,
    addGold: function (n) {
      G.RPG.money = Math.max(0, G.RPG.money + n);
      state.gold = G.RPG.money;
      UI.setGold(state.gold);
    },
    clockText: function () {
      var h = Math.floor(state.minutes / 60), mi = Math.floor(state.minutes % 60);
      return '第 ' + state.day + ' 日 ' + (h < 10 ? '0' : '') + h + ':' + (mi < 10 ? '0' : '') + mi;
    },
    loadFromSave: function () {
      var s = G.loadJSON(SAVE_KEY);
      if (!s) { UI.toast('还没有存档'); return; }
      startGame(s.look || G.defaultLook(), s);
    },
    afterBattle: afterBattle,
    panel: function (kind) { if (kind === 'shop') openShop(); else openStarter(); },
    rt: function () {
      var tx = state.player ? Math.floor(state.player.x / TS) : -1;
      var ty = state.player ? Math.floor((state.player.y - 2) / TS) : -1;
      return {
        mode: mode,
        tx: tx, ty: ty,
        mat: state.map ? state.map.matAt(tx, ty) : '-',
        steps: state.player ? (state.player._steps || 0) : 0
      };
    },
    tp: function (tx, ty) {
      if (!state.player) return;
      state.player.place(tx, ty, state.player.dir);
      state.player._encKey = state.player.tileKey();
      camX = state.player.x - vw / 2; camY = state.player.y - vh / 2;
    }
  };

  document.addEventListener('click', function (e) {
    if (mode !== 'panel') return;
    var t = e.target;
    var b = t.closest ? t.closest('[data-starter],[data-buy],[data-heal],[data-leave]') : null;
    if (!b) return;
    if (b.dataset.starter) {
      var nm = b.dataset.starter;
      G.RPG.party.push(G.RPG.mkMon(nm, 5));
      G.RPG.flags.starter = 1;
      G.RPG.seeMon(nm);
      hidePanel();
      UI.openDialogue('柳青禾', [nm + ' 抬头嗅了嗅你的手，然后跟上了。',
        '去吧。草丛里按空格，符箓能封的，别硬打。']);
      saveGame(true);
      return;
    }
    if (b.dataset.buy) {
      var n = b.dataset.buy;
      var price = 0;
      for (var i = 0; i < SHOP.length; i++) if (SHOP[i][0] === n) price = SHOP[i][1];
      if (G.RPG.money < price) { UI.toast('灵铢不够'); return; }
      G.Game.addGold(-price);
      G.RPG.addItem(n, 1);
      UI.toast('买下 ' + n, 1200);
      openShop();
      return;
    }
    if (b.dataset.heal) { G.RPG.healAll(); hidePanel(); UI.toast('队伍全部恢复', 1600); return; }
    if (b.dataset.leave) hidePanel();
  });

  // ---------------- 主循环 ----------------
  function loop(now) {
    var dt = (now - last) / 1000;
    last = now;
    if (!isFinite(dt) || dt <= 0) dt = 1 / 60;
    dt = Math.min(dt, 0.05);

    handleInput();
    update(dt);
    if (mode !== 'boot' && mode !== 'title' && mode !== 'creator' && mode !== 'help') {
      draw(dt);
    }
    G.Input.endFrame();
    requestAnimationFrame(loop);
  }

  // ---------------- 启动 ----------------
  function bindUI() {
    // 封面
    document.getElementById('title').addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      b.blur();
      var act = b.getAttribute('data-act');
      if (act === 'new') {
        mode = 'creator';
        UI.setScreen('creator');
        UI.buildCreator(G.defaultLook(), function () { });
      } else if (act === 'continue') {
        var save = G.loadJSON(SAVE_KEY);
        if (!save) { UI.toast('还没有存档'); return; }
        startGame(save.look || G.defaultLook(), save);
      } else if (act === 'help') {
        openHelp('title');
      }
    });

    // 捏人
    document.getElementById('btn-start').addEventListener('click', function (e) {
      e.currentTarget.blur();
      var look = UI.look || G.defaultLook();
      look.name = (document.getElementById('name-input').value || '').trim().slice(0, 8) || '云溪客';
      UI.stopPreview();
      startGame(look, null);
    });
    document.getElementById('btn-back').addEventListener('click', function (e) {
      e.currentTarget.blur();
      UI.stopPreview();
      backToTitle();
    });

    document.getElementById('btn-help-close').addEventListener('click', function (e) {
      e.currentTarget.blur();
      closeHelp();
    });

    // 菜单
    document.getElementById('menu').addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      b.blur();
      var act = b.getAttribute('data-act');
      if (act === 'resume') closeMenu();
      else if (act === 'save') saveGame(false);
      else if (act === 'help') openHelp('menu');
      else if (act === 'quit') {
        saveGame(true);
        UI.stopPreview();
        backToTitle();
      }
    });

    window.addEventListener('resize', function () {
      resize();
      if (state.map) snapCam();
    });
  }

  function boot() {
    canvas = document.getElementById('stage');
    ctx = canvas.getContext('2d');
    UI.init();
    G.Input.init();
    bindUI();
    resize();

    var list = G.buildAssetList();
    var loaded = 0;
    G.loadImages(list, function (p) {
      UI.boot(p, p < 0.4 ? '正在铺地……' : (p < 0.75 ? '正在画人与屋……' : '正在点灯……'));
    }).then(function () {
      UI.boot(1, '准备就绪');
      document.getElementById('btn-continue').disabled = !hasSave();
      requestAnimationFrame(function (t) {
        last = t;
        requestAnimationFrame(loop);
        setTimeout(function () {
          UI.setScreen('title');
          mode = 'title';
        }, 260);
      });
    });
  }

  window.addEventListener('load', boot);
})(window.G);
