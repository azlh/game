// 首页：闪动的「按下任意处进入游戏」→ 居中的四入口（重回故事 / 翻开新篇 / 收藏成就 / 关于游戏）
import { openSlots } from './slotPicker.js?v=55';
import { list as achievementList, count as achievementCount } from '../data/achievements.js?v=55';
import { play } from '../engine/audio.js?v=55';
import { keymap } from './keymap.js?v=55';

export class Home {
  constructor(opts = {}) {
    this.game = opts.game;
    this.onNew = opts.onNew;
    this.onLoaded = opts.onLoaded;
    this.root = document.getElementById('home');
    this.resumeCb = null;
    this.focusIdx = 0;
    this.entered = false;      // false = 标题闪动页；true = 选项栏
    this.build();
    this.offKey = keymap.use((a) => this.onAction(a));
    // 闪动页要「按下任意键/点任意处」都能进，不受键位表限制
    this.onAnyKey = (e) => {
      if (this.entered) return;
      if (this.root.classList.contains('hidden')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      this.enter();
    };
    this.onAnyTap = () => {
      if (this.entered || this.root.classList.contains('hidden')) return;
      this.enter();
    };
    window.addEventListener('keydown', this.onAnyKey);
    this.root.addEventListener('pointerdown', this.onAnyTap);
  }

  build() {
    this.root.innerHTML =
      '<img class="home-bg" src="assets/home.jpg" alt="" />' +
      '<div class="home-veil"></div>' +
      '<div class="home-splash" id="homeSplash">' +
      '  <h1 class="home-title">逆转英杰传</h1>' +
      '  <p class="home-press" id="homePress">按下任意处进入游戏</p>' +
      '</div>' +
      '<div class="home-content hidden" id="homeContent">' +
      '  <nav class="home-menu" id="homeMenu">' +
      '    <button data-act="continue">重回故事</button>' +
      '    <button data-act="new">翻开新篇</button>' +
      '    <button data-act="ach">收藏成就<span class="hm-count" id="achCount"></span></button>' +
      '    <button data-act="about">关于游戏</button>' +
      '  </nav>' +
      '</div>' +
      '<div class="home-tip" id="homeTip"></div>' +
      '<div class="home-panel hidden" id="homePanel">' +
      '  <div class="hp-head"><span id="hpTitle"></span><button class="hp-close">×</button></div>' +
      '  <div class="hp-body" id="hpBody"></div>' +
      '</div>';

    this.el = {
      splash: this.root.querySelector('#homeSplash'),
      content: this.root.querySelector('#homeContent'),
      menu: this.root.querySelector('#homeMenu'),
      panel: this.root.querySelector('#homePanel'),
      title: this.root.querySelector('#hpTitle'),
      body: this.root.querySelector('#hpBody'),
      tip: this.root.querySelector('#homeTip'),
      achCount: this.root.querySelector('#achCount'),
    };

    this.el.menu.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      play('click');
      this.act(b.dataset.act);
    });
    this.root.querySelector('.hp-close').addEventListener('click', () => this.closePanel());

    this.refreshCount();
  }

  /** 闪动页 → 选项栏 */
  enter() {
    if (this.entered) return;
    this.entered = true;
    play('click');
    this.el.splash.classList.add('hidden');
    this.el.content.classList.remove('hidden');
    this.focusIdx = 0;
    this.mark();
  }

  /** 退回闪动页（每次从游戏里回到首页都会重新闪一次） */
  splash() {
    this.entered = false;
    this.el.content.classList.add('hidden');
    this.el.splash.classList.remove('hidden');
    this.buttons().forEach((b) => b.classList.remove('kb-on'));
  }

  refreshCount() {
    const n = achievementCount();
    this.el.achCount.textContent = n ? ` ${n}/${achievementList().length}` : '';
  }

  show(opts = {}) {
    this.resumeCb = opts.onResume || null;
    this.root.classList.remove('hidden');
    this.closePanel();
    this.refreshCount();
    this.el.tip.textContent = '';
    this.splash();
  }

  // ---------- 键盘 / 手柄 ----------
  buttons() {
    return [...this.el.menu.querySelectorAll('button[data-act]')].filter((b) => !b.classList.contains('hidden'));
  }

  mark() {
    this.buttons().forEach((b, i) => b.classList.toggle('kb-on', i === this.focusIdx));
  }

  onAction(a) {
    if (this.root.classList.contains('hidden')) return false;
    if (!this.entered) {
      // 闪动页：任意键都进选项栏
      this.enter();
      return true;
    }
    if (!this.el.panel.classList.contains('hidden')) {
      if (a === 'cancel' || a === 'confirm' || a === 'menu') {
        this.closePanel();
        this.mark();
        return true;
      }
      return true;
    }
    const list = this.buttons();
    if (a === 'up' || a === 'down') {
      if (!list.length) return true;
      const d = a === 'down' ? 1 : -1;
      this.focusIdx = (this.focusIdx + d + list.length) % list.length;
      this.mark();
      play('click');
      return true;
    }
    if (a === 'confirm') {
      const b = list[this.focusIdx] || list[0];
      if (b) b.click();
      return true;
    }
    if (a === 'cancel' || a === 'menu') return true;
    return false;
  }

  hide() {
    this.root.classList.add('hidden');
    this.closePanel();
  }

  act(what) {
    if (what === 'new') {
      this.hide();
      this.onNew?.();
      return;
    }
    if (what === 'continue') {
      // 有正在进行的对局时，重回故事＝直接回到那一局；否则打开存档格
      if (this.resumeCb) {
        this.hide();
        this.resumeCb();
        return;
      }
      openSlots({
        mode: 'load',
        game: this.game,
        onLoaded: (slot, data) => {
          this.hide();
          this.onLoaded?.(slot, data);
        },
        onClose: () => this.root.classList.contains('hidden') || this.el.tip.focus(),
      });
      return;
    }
    if (what === 'ach') return this.showAchievements();
    if (what === 'about') return this.showAbout();
  }

  openPanel(title, html) {
    this.el.title.textContent = title;
    this.el.body.innerHTML = html;
    this.el.panel.classList.remove('hidden');
  }

  closePanel() {
    this.el.panel.classList.add('hidden');
  }

  showAchievements() {
    const list = achievementList();
    const n = list.filter((a) => a.on).length;
    const rows = list
      .map((a) => {
        const at = a.at ? new Date(a.at) : null;
        const date = at ? `${at.getFullYear()}/${String(at.getMonth() + 1).padStart(2, '0')}/${String(at.getDate()).padStart(2, '0')}` : '';
        return (
          '<div class="ach ' + (a.on ? 'on' : 'off') + '">' +
          '<span class="ach-icon">' + a.icon + '</span>' +
          '<div class="ach-txt"><b>' + a.name + '</b><span>' + a.desc + '</span></div>' +
          '<span class="ach-state">' + (a.on ? '已达成 ' + date : '未达成') + '</span>' +
          '</div>'
        );
      })
      .join('');
    this.openPanel(
      `收藏成就 ${n}/${list.length}`,
      '<div class="ach-list">' + rows + '</div>' +
        '<p class="hp-note">成就记录在本机，不随存档格走；删档不会丢成就。</p>'
    );
  }

  showAbout() {
    this.openPanel(
      '关于游戏',
      '<div class="about">' +
        '<p class="about-lead">时空崩裂，英杰四散。<br />你被选为「天选之人」，穿过裂隙，把他们一个个带回来。</p>' +
        '<p>《逆转英杰传》是一款战棋游戏：在 16×12 的格子上调兵遣将，用兵种相克、地形、天气与八卦技能改写战局。每个时空有它自己的战场与规矩，有的要靠奇袭，有的要靠守城。</p>' +
        '<p>你的初始兵种由开局的五维问答决定——开放是门客、尽责是哨兵、外倾是弓兵、宜人是步兵、神经质是骑兵；两轮凑对了还能撞见隐藏的医者与雅客。</p>' +
        '<div class="about-meta">' +
        '<span>版本 ' + (document.getElementById('verTag')?.textContent || 'v53') + '</span><span>操作：空格结束回合 · R 重开 · 双击武将看详情</span>' +
        '</div>' +
        '<p class="hp-note">存档放在本机 AppData\\Roaming\\NiZhuanYingJieZhuan\\saves，共 4 格。</p>' +
        '</div>'
    );
  }
}







