// 小世界里的对话框：复用开场的 .st-* 样式，单独一层，不和 story 抢节点
//
// 台词格式：
//   { who, text }                            一句（who: me / lm / sg / friend / lib / null）
//   { choices: [{ label, run?, then? }] }    选项；then 是选完插进来的后续台词
//   { run: fn }                              只执行，不显示
//   { close: true }                          结束
import { keymap } from './keymap.js?v=55';
import { play } from '../engine/audio.js?v=55';
import { readPlayerName } from '../engine/save.js?v=55';
import { avatarSrc, readAvatar } from '../data/portraits.js?v=55';

const SPEAKERS = {
  me: { color: '#f0d9a8' },
  friend: { name: '陆晨', color: '#8fd0ff', pic: 'assets/portraits/friend.png' },
  lib: { name: '图书管理员', color: '#c9e08a', pic: 'assets/portraits/librarian.png' },
  lm: { name: '龙马', color: '#7fe0d0', pic: 'assets/portraits/lm.png' },
  sg: { name: '神龟', color: '#a9d977', pic: 'assets/portraits/sg.png' },
};

export class EstateTalk {
  constructor() {
    this.root = null;
    this.queue = [];
    this.i = -1;
    this.typing = null;
    this.open = false;
    this.offKey = keymap.use((a) => this.onAction(a));
  }

  build() {
    this.root = document.createElement('div');
    this.root.className = 'story est-dlg hidden';
    this.root.innerHTML =
      '<div class="st-shade"></div>' +
      '<div class="st-box">' +
      '  <div class="st-face hidden"></div>' +
      '  <div class="st-main">' +
      '    <div class="st-who"></div>' +
      '    <div class="st-text"></div>' +
      '    <div class="st-foot"></div>' +
      '  </div>' +
      '</div>' +
      '<div class="st-choices"></div>';
    document.body.appendChild(this.root);
    this.el = {
      box: this.root.querySelector('.st-box'),
      face: this.root.querySelector('.st-face'),
      who: this.root.querySelector('.st-who'),
      text: this.root.querySelector('.st-text'),
      choices: this.root.querySelector('.st-choices'),
      foot: this.root.querySelector('.st-foot'),
    };
    this.el.box.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      if (this.typing) { this.typing.skip(); return; }
      if (!this.el.choices.classList.contains('has-choice')) this.advance();
    });
  }

  /** lines 为台词数组；onClose 在关闭后回调 */
  show(lines, onClose) {
    if (!this.root) this.build();
    this.queue = (lines || []).slice();
    this.onClose = onClose || null;
    this.open = true;
    this.i = -1;
    this.root.classList.remove('hidden');
    this.root.classList.add('story-on');
    this.go(0);
  }

  close() {
    if (!this.open) return;
    this.open = false;
    this.root.classList.add('hidden');
    this.root.classList.remove('story-on', 'st-narration');
    const cb = this.onClose;
    this.onClose = null;
    cb?.();
  }

  onAction(a) {
    if (!this.open) return false;
    if (a === 'confirm' || a === 'cancel') {
      if (a === 'cancel' && this.el.choices.querySelector('button.st-choice')) return true;
      if (this.typing) { this.typing.skip(); return true; }
      const b = this.el.choices.querySelector('button');
      if (b) b.click();
      else if (a === 'cancel') this.close();
      else this.advance();
      return true;
    }
    if (a === 'up' || a === 'left') { this.moveChoice(-1); return true; }
    if (a === 'down' || a === 'right') { this.moveChoice(1); return true; }
    return true;
  }

  moveChoice(d) {
    const list = [...this.el.choices.querySelectorAll('button')];
    if (!list.length) return;
    this.focusIdx = ((this.focusIdx ?? 0) + d + list.length) % list.length;
    list.forEach((b, i) => b.classList.toggle('kb-on', i === this.focusIdx));
  }

  setWho(who) {
    const s = who ? SPEAKERS[who] : null;
    if (!s) {
      this.el.face.classList.add('hidden');
      this.el.who.textContent = '';
      return;
    }
    const name = who === 'me' ? readPlayerName() || '我' : s.name;
    const pic = who === 'me' ? avatarSrc(readAvatar()) : s.pic;
    this.el.face.classList.remove('hidden');
    if (this.el.face.dataset.pic !== pic) {
      this.el.face.dataset.pic = pic;
      this.el.face.innerHTML = `<img src="${pic}" alt="" />`;
    }
    this.el.who.textContent = name;
    this.el.who.style.color = s.color;
  }

  type(text) {
    return new Promise((resolve) => {
      this.el.text.textContent = '';
      let i = 0;
      const done = () => {
        clearInterval(timer);
        this.typing = null;
        this.el.text.textContent = text;
        resolve();
      };
      this.typing = { skip: done };
      const timer = setInterval(() => {
        i += 2;
        this.el.text.textContent = text.slice(0, i);
        if (i >= text.length) done();
      }, 18);
    });
  }

  advance() {
    this.go(this.i + 1);
  }

  async go(i) {
    this.i = i;
    if (!this.open) return;
    if (i >= this.queue.length) return this.close();
    const step = this.queue[i];
    this.el.choices.innerHTML = '';
    this.el.choices.classList.remove('has-choice');
    this.el.foot.innerHTML = '';

    if (step.run) step.run();

    if (step.close) return this.close();

    if (step.choices) {
      this.setWho(step.who || null);
      this.root.classList.toggle('st-narration', !step.who);
      if (step.text) await this.type(step.text);
      this.el.choices.classList.add('has-choice');
      const wrap = document.createElement('div');
      step.choices.forEach((c) => {
        const b = document.createElement('button');
        b.className = 'st-choice';
        b.textContent = c.label;
        b.addEventListener('click', () => {
          play('click');
          this.el.choices.innerHTML = '';
          c.run?.();
          if (c.then && c.then.length) {
            this.queue.splice(this.i + 1, 0, ...c.then);
          }
          this.go(this.i + 1);
        });
        wrap.appendChild(b);
      });
      this.el.choices.appendChild(wrap);
      this.focusIdx = 0;
      this.moveChoice(0);
      return;
    }

    this.setWho(step.who || null);
    this.root.classList.toggle('st-narration', !step.who);
    await this.type(step.text || '');

    const more = document.createElement('button');
    more.className = 'st-next';
    more.textContent = '▼';
    more.addEventListener('click', (e) => {
      e.stopPropagation();
      play('click');
      this.advance();
    });
    this.el.foot.appendChild(more);
    this.focusIdx = 0;
  }
}

export const estTalk = new EstateTalk();
