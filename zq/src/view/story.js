// 开场剧情：河图洛书（白屏之后 → 进战局之前）
//
// 步骤格式：
//   { bg, who, text }                    普通一句
//   { ..., choices: [{ label, to?, reply?, favor? }] }   选项
//   { ..., to: 'label' }                 说完之后跳到某个 label
//   { ..., end: 'home' | 'game' }        收尾：home = 坏结局退回首页，game = 进小世界
//   { mark: 'label' }                    只做跳转锚点，不显示
// who: me / friend / lib / lm / sg / null(旁白)
import { avatarSrc } from '../data/portraits.js?v=55';
import { keymap } from './keymap.js?v=55';
import { play } from '../engine/audio.js?v=55';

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
  friend: { name: '陆晨', color: '#8fd0ff', pic: 'assets/portraits/friend.png' },
  lib: { name: '图书管理员', color: '#c9e08a', pic: 'assets/portraits/librarian.png' },
  lm: { name: '龙马', color: '#7fe0d0', pic: 'assets/portraits/lm.png' },
  sg: { name: '神龟', color: '#a9d977', pic: 'assets/portraits/sg.png' },
};

const FAVOR_KEY = 'nz_favor';

function script(name) {
  const N = name || '你';
  return [
    // ================= 梦 =================
    { bg: 'black', who: null, text: '（声音没有停。黑暗深处，两点光慢慢浮上来。）', choices: [
      { label: '你们是谁？', to: 'd2' },
      { label: '为什么你们在我梦里？', to: 'd2' },
    ] },
    { mark: 'd2' },
    { bg: 'black', who: 'lm', text: '我们是龙马，和——' },
    { bg: 'black', who: 'sg', text: '还有我，神龟～' },
    { bg: 'black', who: null, text: '（一匹发光的马，一只笑眯眯的龟。梦里的光很薄。）' },
    { bg: 'black', who: null, text: '（它们好像已经等了我很久。）', choices: [
      { label: '龙马神龟？', to: 'd3' },
      { label: '这个梦真奇怪。', to: 'd3' },
    ] },
    { mark: 'd3' },
    { bg: 'black', who: 'lm', text: `我们马上就会见面……${N}。` },
    { bg: 'black', who: null, text: '（声音散了。像水面被人抹了一把。）' },

    // ================= 房间 =================
    { bg: 'room', who: null, text: `${N}！` },
    { bg: 'room', who: null, text: '（突然在自己房间里醒来，窗外有人一直在叫自己。）' },
    { bg: 'room', who: null, text: `（${N}打开窗户看去，是死党陆晨。）` },
    { bg: 'room', who: 'friend', text: `${N}！不是说你来我家找我，一起去图书馆吗？都要等到中午了！再不去都没位了！` },
    { bg: 'room', who: null, text: `（${N}看向时钟，竟然一觉睡到了十点。）` },
    { bg: 'room', who: 'friend', text: '赶紧出来啊！愣着干嘛？' },
    { bg: 'room', who: null, text: '（套上了鞋，随手抓上书包就出了门。）' },

    // ================= 图书馆 =================
    { bg: 'library', who: 'friend', text: '我就说吧！都没有位置了，都怪你！' },
    { bg: 'library', who: 'lib', text: '同学，请不要大声喧哗。' },
    { bg: 'library', who: 'friend', text: '抱歉，抱歉～' },
    { bg: 'library', who: null, text: `（${N}看着坐满人的阅读区。）` },

    { mark: 'pick' },
    { bg: 'library', who: null, text: '（接下来怎么办？）', choices: [
      { label: '询问陆晨', to: 'qFriend' },
      { label: '询问管理员', to: 'qLib' },
      { label: '自行寻找', to: 'qSelf' },
    ] },

    // —— 问陆晨：答非所问，回到选择 ——
    { mark: 'qFriend' },
    { bg: 'library', who: 'friend', text: '龙马？那个打网球的吗？他为什么和忍者神龟打起来了？' },
    { bg: 'library', who: null, text: '（……问错人了。）', to: 'pick' },

    // —— 自己找：书太多，回到选择 ——
    { mark: 'qSelf' },
    { bg: 'library', who: null, text: `${N}望着海量的书架，立即打消了这个念头。` },
    { bg: 'library', who: null, text: '（还是找个人问吧。）', to: 'pick' },

    // —— 问管理员：河图洛书的由来 ——
    { mark: 'qLib' },
    { bg: 'library', who: 'lib', text: '龙马神龟？那不就是河图洛书的由来嘛。' },
    { bg: 'library', who: null, text: '（这个名字，刚才在梦里听过。）', choices: [
      { label: '和我讲讲吧', to: 'lore1' },
      { label: '我梦到他们了', to: 'libSkip' },
    ] },

    { mark: 'lore1' },
    { bg: 'library', who: 'lib', text: '古书上说，伏羲时黄河里浮出一匹龙马，背上驮着图，就是“河图”；大禹治水时洛水里浮出一只神龟，背上驮着书，就是“洛书”。' },
    { bg: 'library', who: null, text: '（她把书脊转过来给我看。）', choices: [
      { label: '耐心听讲', to: 'lore2' },
      { label: '我梦到他们了', to: 'libSkip' },
    ] },

    { mark: 'lore2' },
    { bg: 'library', who: 'lib', text: '一图一书，八卦与九畴都从这里来。后人拿它推天时、排兵阵，说得玄乎。' },
    { bg: 'library', who: null, text: '（管理员停了停，像在等我问什么。）', choices: [
      { label: '继续耐心听讲', to: 'lore3' },
      { label: '我梦到他们了', to: 'libSkip' },
    ] },

    { mark: 'lore3' },
    { bg: 'library', who: 'lib', text: '说到底，河图洛书不是一本书，是一张图。天底下所有的位置、先后、命数，都画在那张图上。' },
    { bg: 'library', who: 'lib', text: '真要考究，你去文化区第四排，那儿有一批上古神话和神兽的书。', to: 'afterLib' },

    { mark: 'libSkip' },
    { bg: 'library', who: 'lib', text: '梦到？哈哈，看你很感兴趣啊。' },
    { bg: 'library', who: 'lib', text: '你去文化区第四排，可以找到有关的文献呢。', to: 'afterLib' },

    { mark: 'afterLib' },
    { bg: 'library', who: null, text: '（陆晨跑去漫画区看漫画了，自己一个人去看看吧。）' },

    // ================= 书籍区 =================
    { bg: 'shelf', who: null, text: `（${N}来到对应区域，翻了很多上古神话、神兽的书，越看越有意思。）` },
    { bg: 'shelf', who: null, text: '（时光飞快，很快下午五点了，准备去漫画区找陆晨。）' },
    { bg: 'shelf', who: null, text: '（路过最后一个书架，上面有一本很古老的书籍在发光。）' },
    { bg: 'shelf', who: null, text: '（那光很淡，像有人在书页里点了一盏灯。）', choices: [
      { label: '抽出来看', to: 'fall' },
      { label: '轻轻抽出', to: 'fall' },
    ] },

    { mark: 'fall' },
    { bg: 'shelf', who: null, text: '轰——' },
    { bg: 'shelf', who: null, text: `（整排书架突然朝${N}压来。速度极快，心里一惊，心想自己肯定躲不开。）` },
    { bg: 'black', who: null, text: '（……似乎时间突然暂停了。书架明明已经倾斜，却没有倒下。）' },

    { bg: 'black', who: 'sg', text: '还好我们跟着你，不然你现在就被压成饼了～' },
    { bg: 'black', who: 'lm', text: '果然你就是天选之人，河图会对你显现。' },

    { bg: 'black', who: null, text: '（一匹马，一只龟，就站在倾斜的书架底下。）', choices: [
      { label: '你们是什么怪物？', to: 'rude' },
      { label: '这是怎么回事？', to: 'rude' },
      { label: '卧槽，时间暂停？', to: 'rude' },
      { label: '谢谢你们', to: 'polite', favor: 'sg' },
    ] },

    { mark: 'rude' },
    { bg: 'black', who: 'sg', text: '你这人真没礼貌。龟刚刚救了你，你不先和我说一声谢谢？', choices: [
      { label: '沉默', to: 'rude2' },
      { label: '谢谢', to: 'polite2', favor: 'sg' },
    ] },
    { mark: 'rude2' },
    { bg: 'black', who: 'sg', text: '哼。' },
    { bg: 'black', who: 'sg', text: '算了，救人一命胜造七级浮屠，龟不和你计较。', to: 'meet' },

    { mark: 'polite2' },
    { bg: 'black', who: 'sg', text: '哈哈，真有礼貌～', to: 'meet' },

    { mark: 'polite' },
    { bg: 'black', who: 'sg', text: '嘿嘿，还是你懂事～', to: 'meet' },

    { mark: 'meet' },
    { bg: 'black', who: 'lm', text: '有人搅乱了时空，我们需要天选之人去找出裂缝点。' },
    { bg: 'black', who: null, text: '（龙马说得很慢，像在念一句念了很多年的话。）', choices: [
      { label: '天选之人？', reply: 'sg|没错没错，就是你～', to: 'explain' },
      { label: '关我什么事？', to: 'explain' },
      { label: '又是俗套的拯救世界的故事？', to: 'explain' },
    ] },

    { mark: 'explain' },
    { bg: 'black', who: 'lm', text: '如果你不找出裂缝点，这个世界就会毁灭。过去、现在、未来都会混乱在一起，时空会趋向崩坏。' },
    { bg: 'black', who: 'sg', text: '简单点说，你不拯救世界，世界就会毁灭，那我就让你现在就压成肉饼。' },
    { bg: 'black', who: 'lm', text: '神龟，你别捣乱。' },
    { bg: 'black', who: 'lm', text: '你不愿协助我们，我们会去找另一个时空的你。' },
    { bg: 'black', who: 'sg', text: '赶紧答应吧～和我们去拯救世界，到时候天道认可你，你可就成仙啦～' },

    { bg: 'black', who: null, text: '（书架停在头顶上。灰落下来，落得很慢。）', choices: [
      { label: '点头', to: 'yes' },
      { label: '摇头', to: 'no' },
    ] },

    // —— 摇头：坏结局，退回首页 ——
    { mark: 'no' },
    { bg: 'black', who: 'lm', text: '……那就随你。' },
    { bg: 'shelf', who: null, text: '（时间突然恢复正常。）' },
    { bg: 'shelf', who: null, text: `三米高的整排铁书架，朝${N}压下——` },
    { bg: 'black', who: null, text: '（眼前一黑。）', end: 'home' },

    // —— 点头：前往小世界 ——
    { mark: 'yes' },
    { bg: 'black', who: 'lm', text: '破坏时空的人已经找到你。这次的危险就是这个人做的，我们会把你转移到安全的地方。' },
    { bg: 'black', who: 'sg', text: '走吧～走吧～，河图洛书的小世界最安全了～很久没人去做客了呢。' },
    { bg: 'black', who: null, text: '（突然一阵强光，你感觉自己被吸入了那本发光的古书之中……）' },

    { bg: 'void', who: null, text: '（脚下亮起一格一格的棋盘。远处有鼓声，一下，又一下。）' },
    { bg: 'void', who: 'lm', text: '这里是河图洛书的小世界。一格一格，都是没写完的命。' },
    { bg: 'void', who: 'lm', text: '被搅乱的时空会一段段压过来。你一个人挡不住，得借那些本该死在那一夜的人的力。' },
    { bg: 'void', who: 'sg', text: '打赢一场，就多一个人肯跟着你～' },
    { bg: 'void', who: null, text: '（光从脚下漫上来，一格一格，亮成棋盘。）', end: 'game' },
  ];
}

export class Story {
  constructor(opts = {}) {
    this.playerName = opts.playerName || '';
    this.avatar = opts.avatar || 'p01';
    this.onDone = opts.onDone;
    this.onMenu = opts.onMenu;
    this.onBack = opts.onBack;
    this.root = document.getElementById('story');
    this.steps = [];
    this.labels = {};
    const raw = script(this.playerName);
    for (const s of raw) {
      if (s.mark) { this.labels[s.mark] = this.steps.length; continue; }
      this.steps.push(s);
    }
    this.i = -1;
    this.typing = null;
    this.choices = null;
    this.favor = {};
    try { this.favor = JSON.parse(localStorage.getItem(FAVOR_KEY) || '{}') || {}; } catch { this.favor = {}; }
    this.log = [];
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
      '    <div class="st-foot" id="stFoot"></div>' +
      '  </div>' +
      '</div>' +
      '<div class="st-choices" id="stChoices"></div>' +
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
      foot: this.root.querySelector('#stFoot'),
    };
    this.el.box.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      if (this.typing) {
        this.typing.skip();
        return;
      }
      if (!this.choices) this.advance();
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

  /** 快进：自动跳过打字并按第一个选项走（选项成环时自我终止） */
  fastForward() {
    this.stopAuto();
    this.auto = true;
    this.ffTick = 0;
    const tick = () => {
      if (!this.auto || this.root.classList.contains('hidden')) return this.stopAuto();
      this.ffTick += 1;
      if (this.ffTick > 400) return this.stopAuto();
      if (this.typing) {
        this.typing.skip();
      } else if (this.choices) {
        const b = this.el.choices.querySelector('button');
        if (b) b.click();
      } else {
        this.advance();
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
    this.go(0);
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
      this.el.face.dataset.pic = '';
      this.el.face.classList.add('hidden');
      this.el.who.textContent = '';
      return;
    }
    const name = who === 'me' ? this.playerName || '我' : s.name;
    const pic = who === 'me' ? avatarSrc(this.avatar) : s.pic;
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

  /** 好感度 +1，并在屏幕上飘一条提示 */
  addFavor(key) {
    if (!key) return;
    this.favor[key] = (this.favor[key] || 0) + 1;
    try { localStorage.setItem(FAVOR_KEY, JSON.stringify(this.favor)); } catch { /* 忽略 */ }
    const tip = document.createElement('div');
    tip.className = 'st-toast';
    tip.textContent = `${SPEAKERS[key]?.name || key} 好感 +1`;
    this.root.appendChild(tip);
    setTimeout(() => tip.classList.add('out'), 1100);
    setTimeout(() => tip.remove(), 2100);
  }

  jump(label) {
    const i = this.labels[label];
    if (i == null) return this.go(this.i + 1);
    return this.go(i);
  }

  /** 说完这一句之后去哪：有 to 就跳，否则下一句 */
  advance() {
    if (this.pendingTo) {
      const t = this.pendingTo;
      this.pendingTo = null;
      return this.jump(t);
    }
    return this.go(this.i + 1);
  }

  async go(i) {
    this.i = i;
    if (i >= this.steps.length) return this.finish();
    const step = this.steps[i];
    this.pendingTo = step.to || null;
    this.choices = null;
    this.el.choices.innerHTML = '';
    this.el.choices.classList.remove('has-choice');
    this.el.foot.innerHTML = '';
    this.setBg(step.bg);
    this.setWho(step.who);
    this.root.classList.toggle('st-narration', !step.who);
    this.pushLog(this.whoName(step.who), step.text);
    await this.type(step.text);

    if (step.end) return this.endStep(step.end);

    if (step.choices) {
      this.choices = step.choices;
      this.el.choices.innerHTML = '';
      this.el.choices.classList.add('has-choice');
      step.choices.forEach((c) => {
        const b = document.createElement('button');
        b.className = 'st-choice';
        b.textContent = c.label;
        b.addEventListener('click', async () => {
          play('click');
          this.el.choices.innerHTML = '';
          this.choices = null;
          if (c.favor) this.addFavor(c.favor);
          if (c.reply) {
            const [who, line] = c.reply.split('|');
            this.setWho(who);
            this.pushLog(this.whoName(who), line);
            await this.type(line);
          }
          if (c.to) this.jump(c.to);
          else this.go(this.i + 1);
        });
        this.el.choices.appendChild(b);
      });
      this.focusIdxReset();
      return;
    }

    const more = document.createElement('button');
    more.className = 'st-next';
    more.textContent = step.to ? '▼' : i >= this.steps.length - 1 ? '进入小世界' : '▼';
    more.addEventListener('click', (e) => {
      e.stopPropagation();
      play('click');
      this.advance();
    });
    this.el.foot.appendChild(more);
    this.focusIdxReset();
  }

  /** 收尾：坏结局先黑屏再退回首页 */
  endStep(kind) {
    this.root.classList.add('st-dark');
    if (kind === 'home') {
      this.root.classList.add('st-narration');
      setTimeout(() => this.finish(true), 1300);
      return;
    }
    setTimeout(() => this.finish(false), 900);
  }

  skip() {
    this.finish(false);
  }

  finish(abort = false) {
    this.stopAuto();
    this.choices = null;
    this.pendingTo = null;
    this.offKey?.();
    this.root.classList.add('hidden');
    this.root.classList.remove('story-on', 'st-dark');
    if (abort) this.onBack?.();
    else this.onDone?.();
  }
}
