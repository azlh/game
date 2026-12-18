// 开场剧情：河图洛书（白屏之后 → 进战局之前）
// 步骤：{ bg, who, text, choices? }  who: me / friend / lib / longma / null(旁白)
import { avatarSrc } from '../data/portraits.js?v=35';
import { keymap } from './keymap.js?v=35';
import { play } from '../engine/audio.js?v=35';

const BG = {
  black: '',
  room: 'assets/scenes/room.png',
  street: 'assets/scenes/street.png',
  library: 'assets/scenes/library.png',
  shelf: 'assets/scenes/shelf.png',
  void: 'assets/scenes/void.png',
};

const SPEAKERS = {
  me: { name: '', color: '#f0d9a8' },
  friend: { name: '陆晨', color: '#8fd0ff' },
  lib: { name: '图书管理员', color: '#c9e08a' },
  longma: { name: '龙马 · 神龟', color: '#7fe0d0' },
};

function script(name) {
  const N = name || '你';
  return [
    { bg: 'black', who: 'me', text: '……你到底是谁？' },
    { bg: 'black', who: 'longma', text: '我是龙马，我是神龟。' },
    { bg: 'black', who: 'me', text: '龙马……神龟……' },
    { bg: 'black', who: null, text: '（声音散了。像水面被人抹了一把。）' },

    { bg: 'room', who: null, text: '（日光把窗帘照得发白。闹钟指向九点十七分。）' },
    { bg: 'room', who: 'me', text: '（我什么时候回的床？我明明还在写卷子……）' },
    {
      bg: 'room',
      who: null,
      text: '（心口还留着那句话的余音，莫名其妙。）',
      choices: [
        { label: '（刚才那是梦？）', reply: 'me|梦得这么真，连声音的凉意都还在。' },
        { label: '（龙马神龟，好像在哪听过。）', reply: null },
      ],
    },
    { bg: 'room', who: null, text: '咣——咣——窗户被楼下的人拍了两下。' },
    { bg: 'room', who: 'friend', text: `${N}！不是说好今天去图书馆吗？再磨蹭占不到座了！` },
    { bg: 'room', who: 'me', text: '……现在几点？' },
    { bg: 'room', who: 'friend', text: '九点二十。你那张脸，跟见了鬼似的。' },
    { bg: 'room', who: null, text: '（我套上鞋，抓了书包就出门。）' },

    { bg: 'street', who: 'friend', text: '听说图书馆新收了一批旧书，连馆长都亲自去搬。' },
    { bg: 'street', who: 'me', text: '陆晨，你听过“龙马神龟”吗？' },
    { bg: 'street', who: 'friend', text: '听着像庙里那对石像。你问这个干吗？' },
    { bg: 'street', who: 'me', text: '（我也不知道。这四个字从刚才起就在脑子里打转。）' },

    { bg: 'library', who: null, text: '（旧图书馆的木头味，一进门就压在鼻子上。）' },
    { bg: 'library', who: 'lib', text: '找书？新到的在里间，别乱翻上层，书架年头久了。' },
    {
      bg: 'library',
      who: 'me',
      text: '阿姨，我想问一下——“龙马神龟”是什么？',
      choices: [
        { label: '先问她知不知道这个说法', reply: null },
        { label: '直接说：我想找《河图洛书》', reply: 'me|我想找一本书，叫《河图洛书》。' },
      ],
    },
    { bg: 'library', who: 'lib', text: '龙马神龟啊……那是《河图洛书》的由来。' },
    { bg: 'library', who: 'lib', text: '古书上说，伏羲时黄河里浮出一匹龙马，背上驮着图，就是“河图”；大禹治水时洛水里浮出一只神龟，背上驮着书，就是“洛书”。' },
    { bg: 'library', who: 'lib', text: '一图一书，八卦与九畴都从这里来。后人拿它推天时、排兵阵，说得玄乎。' },
    { bg: 'library', who: 'friend', text: '阿姨，那这书真有人见过？' },
    { bg: 'library', who: 'lib', text: '见过的人不多。里间第三排最上层，有一册旧的，书脊是空的——谁也不敢动它。' },
    { bg: 'library', who: null, text: '（陆晨被同学叫走了。我一个人往里间走。）' },

    { bg: 'shelf', who: null, text: '（第三排，最上层。灰在光柱里浮着。）' },
    { bg: 'shelf', who: 'me', text: '……就是它。书脊上没有字，可我知道它叫什么。' },
    {
      bg: 'shelf',
      who: 'me',
      text: '（手刚碰到书脊，指尖一凉。）',
      choices: [
        { label: '“《河图洛书》。”念出声', reply: null },
        { label: '先抽出来看看', reply: null },
      ],
    },
    { bg: 'shelf', who: null, text: '轰——' },
    { bg: 'shelf', who: null, text: '（整排书架朝我压下来。书页翻成一片白。）' },

    { bg: 'black', who: 'longma', text: '别怕。你的身子还在书架底下，只是魂先到这儿了。' },
    { bg: 'black', who: 'me', text: '你到底想干什么？' },
    { bg: 'black', who: 'longma', text: '有人搅动时空。史书上的墨迹正在被一笔一笔擦掉。' },
    { bg: 'black', who: 'longma', text: '河图洛书是这世间的底图。底图一乱，所有年代都要跟着塌。' },
    { bg: 'black', who: 'me', text: '这跟我有什么关系？' },
    { bg: 'black', who: 'longma', text: '你摸到它了。摸到的人，就得进去把它补回来。' },
    { bg: 'void', who: 'longma', text: '这里是河图洛书的小世界。你看脚下——一格一格，都是没写完的命。' },
    {
      bg: 'void',
      who: 'me',
      text: '我怎么回原来的世界？',
      choices: [
        { label: '先问怎么回去', reply: null },
        { label: '先问这里是什么地方', reply: 'me|这里……到底是什么地方？' },
      ],
    },
    { bg: 'void', who: 'longma', text: '把被搅乱的时空一段一段扶正。补完了，路自然开。' },
    { bg: 'void', who: 'me', text: '我一个人？' },
    { bg: 'void', who: 'longma', text: '你一个人，挡不住那么多刀。' },
    { bg: 'void', who: 'longma', text: '但你可以借力——借那些本该死在那一夜的人。' },
    { bg: 'void', who: 'me', text: '借死人的力？' },
    { bg: 'void', who: 'longma', text: '只要历史线没被改写，他们的命就还在原处。你替他们把那一夜打赢，他们便替你把路打通。' },
    { bg: 'void', who: 'me', text: '……听起来像在骗人。' },
    { bg: 'void', who: 'longma', text: '你可以不信。可书架已经压下来了，你没有第二个身子好醒。' },
    { bg: 'void', who: null, text: '（光从脚下漫上来，一格一格，亮成棋盘。）' },
    { bg: 'black', who: null, text: '（远处的鼓声，一下，又一下。）' },
  ];
}

export class Story {
  constructor(opts = {}) {
    this.playerName = opts.playerName || '';
    this.avatar = opts.avatar || 'p01';
    this.onDone = opts.onDone;
    this.onMenu = opts.onMenu;
    this.root = document.getElementById('story');
    this.steps = script(this.playerName);
    this.i = -1;
    this.typing = null;
    this.choices = null;
    this.build();
    this.offKey = keymap.use((a) => this.onAction(a));
  }

  build() {
    this.root.innerHTML =
      '<img class="st-bg" id="stBg" alt="" />' +
      '<div class="st-shade"></div>' +
      '<div class="st-box" id="stBox">' +
      '  <div class="st-face" id="stFace"></div>' +
      '  <div class="st-main">' +
      '    <div class="st-who" id="stWho"></div>' +
      '    <div class="st-text" id="stText"></div>' +
      '    <div class="st-choices" id="stChoices"></div>' +
      '  </div>' +
      '</div>' +
      '<div class="st-skip">' +
      '  <button id="stMenu">菜单 ☰</button>' +
      '</div>';

    this.el = {
      bg: this.root.querySelector('#stBg'),
      box: this.root.querySelector('#stBox'),
      face: this.root.querySelector('#stFace'),
      who: this.root.querySelector('#stWho'),
      text: this.root.querySelector('#stText'),
      choices: this.root.querySelector('#stChoices'),
    };
    this.el.box.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      if (this.typing) {
        this.typing.skip();
        return;
      }
      if (!this.choices) this.next();
    });
    // 右上角只留一个菜单键：跳过 / 快进 / 对话记录都在菜单的「对话」页里
    this.root.querySelector('#stMenu').addEventListener('click', () => {
      play('click');
      this.onMenu?.(this);
    });
  }

  // ---------- 键盘 / 手柄 ----------
  onAction(a) {
    if (this.root.classList.contains('hidden')) return false;
    if (document.querySelector('.mw:not(.hidden), .cross:not(.hidden)')) return false;
    if (a === 'menu') {
      this.onMenu?.(this);
      return true;
    }
    if (a === 'up' || a === 'left') { this.moveChoice(-1); return true; }
    if (a === 'down' || a === 'right') { this.moveChoice(1); return true; }
    if (a === 'confirm') {
      if (this.typing) { this.typing.skip(); return true; }
      const b = this.el.choices.querySelector('.kb-on') || this.el.choices.querySelector('button');
      if (b) b.click();
      return true;
    }
    if (a === 'cancel') {
      if (this.typing) this.typing.skip();
      return true;
    }
    return false;
  }

  marks() {
    return [...this.el.choices.querySelectorAll('button')];
  }

  focusIdxReset() {
    this.focusIdx = 0;
    this.marks().forEach((b, i) => b.classList.toggle('kb-on', i === 0));
  }

  moveChoice(d) {
    const list = this.marks();
    if (!list.length) return;
    this.focusIdx = ((this.focusIdx ?? 0) + d + list.length) % list.length;
    list.forEach((b, i) => b.classList.toggle('kb-on', i === this.focusIdx));
  }

  /** 快进：自动跳过打字并按第一个选项走 */
  fastForward() {
    this.stopAuto();
    this.auto = true;
    const tick = () => {
      if (!this.auto || this.root.classList.contains('hidden')) return this.stopAuto();
      if (this.typing) {
        this.typing.skip();
      } else if (this.choices) {
        const b = this.el.choices.querySelector('button');
        if (b) b.click();
      } else {
        this.next();
      }
      this.autoTimer = setTimeout(tick, 90);
    };
    this.autoTimer = setTimeout(tick, 60);
  }

  stopAuto() {
    this.auto = false;
    clearTimeout(this.autoTimer);
  }
  pushLog(who, text) {
    this.log = this.log || [];
    this.log.push({ who, text });
  }

  start() {
    this.root.classList.remove('hidden');
    this.root.classList.add('story-on');
    this.i = -1;
    this.next();
  }

  setBg(bg) {
    const src = BG[bg] || '';
    if (this.curBg === bg) return;
    this.curBg = bg;
    this.root.classList.toggle('st-black', !src);
    this.el.bg.src = src || '';
    this.el.bg.style.display = src ? 'block' : 'none';
  }

  whoName(who) {
    if (!who) return '';
    if (who === 'me') return this.playerName || '我';
    return SPEAKERS[who]?.name || '';
  }

  setWho(who) {
    const s = who ? SPEAKERS[who] : null;
    if (!s) {
      this.el.face.innerHTML = '';
      this.el.face.classList.add('hidden');
      this.el.who.textContent = '';
      return;
    }
    const name = who === 'me' ? this.playerName || '我' : s.name;
    const pic =
      who === 'me'
        ? avatarSrc(this.avatar)
        : who === 'friend'
        ? 'assets/portraits/friend.png'
        : who === 'lib'
        ? 'assets/portraits/librarian.png'
        : 'assets/portraits/longma.png';
    this.el.face.classList.remove('hidden');
    this.el.face.innerHTML = `<img src="${pic}" alt="" />`;
    this.el.who.textContent = name;
    this.el.who.style.color = s.color;
  }

  type(text) {
    return new Promise((resolve) => {
      this.el.text.textContent = '';
      let i = 0;
      let timer = 0;
      const done = () => {
        clearInterval(timer);
        this.typing = null;
        this.el.text.textContent = text;
        resolve();
      };
      this.typing = { skip: done };
      timer = setInterval(() => {
        i += 1;
        this.el.text.textContent = text.slice(0, i);
        if (i >= text.length) done();
      }, 24);
    });
  }

  async next() {
    this.i += 1;
    if (this.i >= this.steps.length) return this.finish();
    const step = this.steps[this.i];
    this.choices = null;
    this.el.choices.innerHTML = '';
    this.setBg(step.bg);
    this.setWho(step.who);
    this.root.classList.toggle('st-narration', !step.who);
    this.pushLog(this.whoName(step.who), step.text);
    await this.type(step.text);

    if (step.choices) {
      this.choices = step.choices;
      this.el.choices.innerHTML = '';
      step.choices.forEach((c) => {
        const b = document.createElement('button');
        b.className = 'st-choice';
        b.textContent = c.label;
        b.addEventListener('click', async () => {
          play('click');
          this.el.choices.innerHTML = '';
          this.choices = null;
          if (c.reply) {
            const [who, line] = c.reply.split('|');
            this.setWho(who);
            this.pushLog(this.whoName(who), line);
            await this.type(line);
          }
          this.next();
        });
        this.el.choices.appendChild(b);
      });
      this.focusIdxReset();
      return;
    }

    const more = document.createElement('button');
    more.className = 'st-next';
    more.textContent = this.i >= this.steps.length - 1 ? '进入战局' : '▼';
    more.addEventListener('click', (e) => {
      e.stopPropagation();
      play('click');
      this.next();
    });
    this.el.choices.appendChild(more);
    this.focusIdxReset();
  }

  skip() {
    this.finish();
  }

  finish() {
    this.stopAuto();
    this.choices = null;
    this.offKey?.();
    this.root.classList.add('hidden');
    this.root.classList.remove('story-on');
    this.onDone?.();
  }
}











