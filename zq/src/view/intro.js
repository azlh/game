// 开局：黑屏对话 + 取名 + 大五人测试（确认主玩家初始兵种）
// 流程：取名 → 是/是我吧 → 问吧/你是谁啊 → 10 题 → 评语 → 是我/不是我
//       → 不是我 → 算了（回评语）/ 好（再来 10 题）
//       → 两轮凑成「尽责+宜人」= 医者、「神经质+外倾」= 雅客，否则以第二轮为准
//       → 画面变白
import { PLAYER } from '../config.js?v=18';
import { CLASSES } from '../data/classes.js?v=18';
import { recalc } from '../engine/unit.js?v=18';
import { drawTest, scoreTest, resultOf, mergeRounds, commentText } from '../data/personality.js?v=18';
import { PORTRAITS, avatarSrc, readAvatar, writeAvatar } from '../data/portraits.js?v=18';
import { play } from '../engine/audio.js?v=18';

const SCALE = [
  { v: 1, emoji: '😡', label: '绝非' },
  { v: 2, emoji: '😒', label: '否认' },
  { v: 3, emoji: '😑', label: '难说' },
  { v: 4, emoji: '🙂', label: '是也' },
  { v: 5, emoji: '😆', label: '极对' },
];

const NAME_KEY = 'nz_player_name';

export class Intro {
  constructor(game, opts = {}) {
    this.game = game;
    this.onDone = opts.onDone;
    this.root = document.getElementById('intro');
    this.usedTexts = [];   // 第二轮尽量避开第一轮做过的题
    this.round = 0;
    this.typing = null;
    this.build();
  }

  build() {
    this.root.innerHTML =
      '<div class="intro-stage">' +
      '  <div class="intro-hint" id="introHint"><span>在 <b>___</b> 上填入你的名字</span></div>' +
      '  <div class="intro-box" id="introBox">' +
      '    <div class="intro-text" id="introText"></div>' +
      '    <div class="intro-choices" id="introChoices"></div>' +
      '  </div>' +
      '  <div class="intro-progress" id="introProgress"></div>' +
      '</div>';

    this.el = {
      hint: this.root.querySelector('#introHint'),
      box: this.root.querySelector('#introBox'),
      text: this.root.querySelector('#introText'),
      choices: this.root.querySelector('#introChoices'),
      progress: this.root.querySelector('#introProgress'),
    };
    // 点对话框可以跳过打字
    this.el.box.addEventListener('click', (e) => {
      if (e.target.closest('input, button')) return;
      this.skipTyping();
    });
  }

  start() {
    this.root.classList.remove('hidden', 'white', 'fading');
    this.run().catch((e) => console.error('[intro]', e));
  }

  // ---------- 基础动作 ----------
  skipTyping() {
    if (this.typing) this.typing.skip();
  }

  /** 打字机：支持跳过；返回 Promise */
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
      this.typing = { skip: done, timer: 0 };
      timer = setInterval(() => {
        i += 1;
        this.el.text.textContent = text.slice(0, i);
        if (i >= text.length) done();
      }, 22);
      if (this.typing) this.typing.timer = timer;
    });
  }

  /** 显示若干选项，返回被点的 value */
  choose(options) {
    this.el.choices.innerHTML = '';
    return new Promise((resolve) => {
      for (const opt of options) {
        const b = document.createElement('button');
        b.className = 'intro-btn' + (opt.primary ? ' primary' : '');
        b.textContent = opt.label;
        b.addEventListener('click', () => {
          play('click');
          this.el.choices.innerHTML = '';
          resolve(opt.value);
        });
        this.el.choices.appendChild(b);
      }
    });
  }

  async say(text, options) {
    await this.type(text);
    if (options) return this.choose(options);
    return null;
  }

  // ---------- 各阶段 ----------
  async run() {
    await this.stepName();
    if (this.dead) return;
    await this.stepAvatar();
    if (this.dead) return;

    // 「我不想回答」→ 随机命运
    let asked = await this.stepAskPerson();
    while (asked === 'refuse') {
      const pick = await this.say('好吧，任性的你将接受随机的命运', [
        { label: '随便', value: 'rand' },
        { label: '不行', value: 'back' },
      ]);
      if (this.dead) return;
      if (pick === 'rand') return this.finish(this.randomResult());
      asked = await this.stepAskPerson();
    }

    await this.stepAskQuestions();
    if (this.dead) return;

    // 第一轮
    const top1 = await this.playRound();
    let result = resultOf(top1);
    let accepted = await this.stepResult(result, true);

    while (accepted === 'no') {
      const pick = await this.say('那我们再做一次测试吧', [
        { label: '算了', value: 'back' },
        { label: '好', value: 'again' },
      ]);
      if (this.dead) return;
      if (pick === 'back') {
        accepted = await this.stepResult(result, true);
        continue;
      }
      // 第二轮
      const top2 = await this.playRound();
      result = mergeRounds(top1, top2);
      await this.stepResult(result, false); // 只有一个「是我」
      accepted = 'yes';
    }

    await this.finish(result);
  }

  /** 随机命运：五个普通兵种里随机一个 */
  randomResult() {
    const keys = ['openness', 'conscientiousness', 'extraversion', 'agreeableness', 'neuroticism'];
    return resultOf(keys[Math.floor(Math.random() * keys.length)]);
  }

  /** 中途作废（重复开局时避免两个流程抢同一个 DOM） */
  kill() {
    this.dead = true;
    clearInterval(this.typing?.timer);
    this.typing = null;
  }

  async stepName() {
    this.el.hint.classList.remove('hidden');
    this.el.text.innerHTML =
      '<input id="introName" class="intro-name" maxlength="8" placeholder="____" autocomplete="off" />，你就是天选之人吗？';
    const input = this.el.text.querySelector('#introName');
    input.value = this.playerName || '';
    input.focus();

    // 确认按钮固定放好，不再依赖失焦，避免「点选项又被弹回取名」
    this.el.choices.innerHTML = '';
    const ok = document.createElement('button');
    ok.className = 'intro-btn primary';
    ok.id = 'introNameOk';
    ok.textContent = '就是此人';
    this.el.choices.appendChild(ok);

    const name = await new Promise((resolve) => {
      let settled = false;
      const commit = () => {
        if (settled) return;
        const v = input.value.trim();
        if (!v) {
          input.focus();
          return;
        }
        settled = true;
        resolve(v);
      };
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commit();
        }
      });
      ok.addEventListener('click', commit);
    });

    this.playerName = name;
    try {
      localStorage.setItem(NAME_KEY, name);
    } catch {
      /* 忽略 */
    }
    this.el.hint.classList.add('hidden');
    this.el.choices.innerHTML = '';

    await this.say(name + '，你就是天选之人吗？', [
      { label: '是我', value: 'yes', primary: true },
      { label: '是我吧？', value: 'maybe' },
    ]);
  }

  // 选头像：十张预设像素人像
  async stepAvatar() {
    this.el.hint.classList.remove('hidden');
    this.el.hint.innerHTML = '<span>挑一副你要带进那个世界的模样</span>';
    await this.type('这副皮囊，往后要陪你走很远。挑一张吧。');
    this.el.choices.innerHTML = '';
    this.el.choices.classList.add('avatar-pick');

    let picked = readAvatar();
    const grid = document.createElement('div');
    grid.className = 'avatar-grid';
    const btns = PORTRAITS.map((p) => {
      const b = document.createElement('button');
      b.className = 'avatar-cell' + (p.id === picked ? ' on' : '');
      b.type = 'button';
      b.innerHTML = `<img src="${avatarSrc(p.id)}" alt="${p.label}" /><span>${p.label}</span>`;
      b.addEventListener('click', () => {
        picked = p.id;
        play('click');
        btns.forEach((x) => x.classList.toggle('on', x === b));
      });
      grid.appendChild(b);
      return b;
    });
    this.el.choices.appendChild(grid);

    await new Promise((resolve) => {
      const ok = document.createElement('button');
      ok.className = 'intro-btn primary avatar-ok';
      ok.textContent = '就这张';
      ok.addEventListener('click', () => {
        play('click');
        resolve();
      });
      this.el.choices.appendChild(ok);
    });

    this.playerAvatar = picked;
    writeAvatar(picked);
    this.el.choices.classList.remove('avatar-pick');
    this.el.choices.innerHTML = '';
    this.el.hint.classList.add('hidden');
    this.el.hint.innerHTML = '<span>在 <b>___</b> 上填入你的名字</span>';
  }

  async stepAskPerson() {
    const pick = await this.say('我想问你几个问题，希望你如实回答。', [
      { label: '问吧', value: 'ok', primary: true },
      { label: '你是谁啊？', value: 'who' },
      { label: '我不想回答', value: 'refuse' },
    ]);
    return pick;
  }

  async stepAskQuestions() {
    this.el.hint.classList.remove('hidden');
    this.el.hint.innerHTML = '<span>凭第一感觉选，没有对错</span>';
    await this.say('（接下来十问，请凭直觉作答。）', [
      { label: '开始', value: 'go', primary: true },
    ]);
    this.el.hint.classList.add('hidden');
    this.el.hint.innerHTML = '<span>在 <b>___</b> 上填入你的名字</span>';
  }

  /** 跑一轮 10 题，返回最高的维度 key */
  async playRound() {
    this.round += 1;
    const qs = drawTest(Math.random, this.round > 1 ? this.usedTexts : []);
    for (const q of qs) if (!this.usedTexts.includes(q.text)) this.usedTexts.push(q.text);
    const answers = [];

    for (let i = 0; i < qs.length; i++) {
      this.el.progress.textContent = '第 ' + (i + 1) + ' / ' + qs.length + ' 题';
      await this.type(qs[i].text);
      this.el.choices.innerHTML = '';
      this.el.choices.classList.add('scale');
      const v = await new Promise((resolve) => {
        SCALE.forEach((s) => {
          const b = document.createElement('button');
          b.className = 'intro-btn scale-btn';
          const face = document.createElement('span');
          face.className = 'sb-face';
          face.textContent = s.emoji;
          const lab = document.createElement('span');
          lab.className = 'sb-label';
          lab.textContent = s.label;
          b.appendChild(face);
          b.appendChild(lab);
          b.addEventListener('click', () => {
            play('click');
            this.el.choices.classList.remove('scale');
            this.el.choices.innerHTML = '';
            resolve(s.v);
          });
          this.el.choices.appendChild(b);
        });
      });
      answers.push(v);
    }

    this.el.progress.textContent = '';
    const scored = scoreTest(qs, answers);
    this.lastScore = scored;
    return scored.top;
  }

  /** 评语对话；allowNo=true 时给「是我 / 不是我」 */
  async stepResult(result, allowNo) {
    const text = commentText(result);
    await this.type(text);
    const options = [{ label: '是我', value: 'yes', primary: true }];
    if (allowNo) options.push({ label: '不是我', value: 'no' });
    return this.choose(options);
  }

  // ---------- 收尾：白屏一闪，直接进入剧情 ----------
  async finish(result) {
    this.pendingResult = result;
    this.applyToGame(result);
    this.root.classList.add('white');
    this.root.innerHTML = '<div class="intro-white"></div>';
    play('save');
    await new Promise((r) => setTimeout(r, 420));
    this.root.classList.add('fading');
    await new Promise((r) => setTimeout(r, 420));
    this.root.classList.add('hidden');
    this.onDone?.(result);
  }

  /** 把结果套到主玩家的主将身上 */
  applyToGame(result) {
    const g = this.game;
    const mine = g.units.filter((u) => u.faction === PLAYER);
    const hero = mine.find((u) => u.leader) || mine[0];
    if (!hero) return;
    const cls = CLASSES[result.cls];
    if (!cls) return;
    hero.cls = result.cls;
    if (this.playerAvatar) hero.avatar = avatarSrc(this.playerAvatar);
    recalc(hero, true);
    hero.status = {};
    g.pushLog(
      (this.playerName || '你') + '的初始兵种：' + cls.name + (result.kind === 'hidden' ? '（隐藏）' : '') +
        '，已授于主将 ' + hero.name,
      'info'
    );
    g.changed();
  }
}