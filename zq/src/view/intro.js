// 开局：黑屏对话 + 取名 + 大五人测试（确认主玩家初始兵种）
// 流程：取名 → 是/是我吧 → 问吧/你是谁啊 → 10 题 → 评语 → 是我/不是我
//       → 不是我 → 算了（回评语）/ 好（再来 10 题）
//       → 两轮凑成「尽责+宜人」= 医者、「神经质+外倾」= 雅客，否则以第二轮为准
//       → 进入白屏剧情
import { PLAYER } from '../config.js?v=55';
import { CLASSES } from '../data/classes.js?v=55';
import { recalc } from '../engine/unit.js?v=55';
import { drawTest, scoreTest, resultOf, mergeRounds, commentText } from '../data/personality.js?v=55';
import { readAvatar, writeAvatar } from '../data/portraits.js?v=55';
import { FACE_SHAPES, HAIRS, EYES, BROWS, MOUTHS, SKIN_PAL, HAIR_PAL, BROW_PAL, EYE_PAL, loadCfg, saveCfg, avatarDataUrl, paintPreview, ensureAssets } from '../data/avatarGen.js?v=55';
import { keymap } from './keymap.js?v=55';
import { play } from '../engine/audio.js?v=55';

const SCALE = [
  { v: 1, emoji: '😡', label: '绝非' },
  { v: 2, emoji: '😒', label: '否认' },
  { v: 3, emoji: '😑', label: '难说' },
  { v: 4, emoji: '🙂', label: '是也' },
  { v: 5, emoji: '😆', label: '极对' },
];

const NAME_KEY = 'nz_player_name';

const AV_GROUPS = [
  { name: '脸型', list: FACE_SHAPES, key: 'face', hue: 'hSkin', hueName: '肤色', pal: SKIN_PAL },
  { name: '发型', list: HAIRS, key: 'hair', hue: 'hHair', hueName: '发色', pal: HAIR_PAL },
  { name: '眼型', list: EYES, key: 'eye', hue: 'hEye', hueName: '瞳色', pal: EYE_PAL },
  { name: '眉毛', list: BROWS, key: 'brow', hue: 'hBrow', hueName: '眉色', pal: BROW_PAL },
  { name: '嘴型', list: MOUTHS, key: 'mouth', hue: null, hueName: '', pal: null },
];

export class Intro {
  constructor(game, opts = {}) {
    this.game = game;
    this.onDone = opts.onDone;
    this.onMenu = opts.onMenu;
    this.onBack = opts.onBack;
    this.root = document.getElementById('intro');
    this.usedTexts = [];   // 第二轮尽量避开第一轮做过的题
    this.round = 0;
    this.typing = null;
    this.stage = 'name';
    this.focusIdx = 0;
    this.build();
    this.offKey = keymap.use((a) => this.onAction(a));
  }

  build() {
    this.root.innerHTML =
      '<div class="intro-stage">' +
      '  <div class="intro-hint" id="introHint"><span>一个模糊的声音叫出了你的名字（在 <b>___</b> 上填入你的名字）</span></div>' +
      '  <div class="intro-box" id="introBox">' +
      '    <button class="intro-back hidden" id="introBack" type="button">‹ 返回上一题</button>' +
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
      back: this.root.querySelector('#introBack'),
    };
    // 右上角「返回上一题」：回到前一题重新作答（第一题时禁用）
    this.el.back.addEventListener('click', (e) => {
      e.stopPropagation();
      this.backQuestion();
    });
    // 点对话框可以跳过打字；点空白处等同确认
    this.el.box.addEventListener('click', (e) => {
      if (e.target.closest('input, button')) return;
      if (this.typing) {
        this.skipTyping();
        return;
      }
      if (this.stage === 'name') return;
      const btn = this.el.choices.querySelector('button');
      if (btn) btn.click();
    });
  }

  start() {
    this.root.classList.remove('hidden', 'white', 'fading');
    this.run().catch((e) => {
      if (!this.dead) console.error('[intro]', e);
    });
  }

  // ---------- 键盘 / 手柄 ----------
  focusables() {
    return [...this.el.choices.querySelectorAll('button:not([disabled])')];
  }

  markFocus() {
    const list = this.focusables();
    list.forEach((b, i) => b.classList.toggle('kb-on', i === this.focusIdx));
    const cur = list[this.focusIdx];
    if (cur) cur.scrollIntoView({ block: 'nearest' });
  }

  moveFocus(d) {
    const n = this.focusables().length;
    if (!n) return;
    this.focusIdx = (this.focusIdx + d + n) % n;
    this.markFocus();
  }

  onAction(a) {
    if (this.dead || this.root.classList.contains('hidden')) return false;
    // 系统窗口/十字窗开着时，按键交给它们
    if (document.querySelector('.mw:not(.hidden), .cross:not(.hidden)')) return false;
    if (a === 'menu') {
      this.onMenu?.();
      return true;
    }
    if (this.stage === 'avatar') return this.avatarKey(a);
    if (this.stage === 'name') return this.nameKey(a);
    // 十问里按返回键（Backspace / Esc）= 回上一题
    if (a === 'cancel' && this.qToken) return this.backQuestion();
    if (a === 'up' || a === 'left') { this.moveFocus(-1); return true; }
    if (a === 'down' || a === 'right') { this.moveFocus(1); return true; }
    if (a === 'confirm') {
      const list = this.focusables();
      const b = list[this.focusIdx] || list[0];
      if (b) { b.click(); return true; }
      if (this.typing) { this.skipTyping(); return true; }
      return true;
    }
    if (a === 'cancel') {
      if (this.typing) { this.skipTyping(); return true; }
      return true;
    }
    return false;
  }

  avatarKey(a) {
    const av = this.av;
    if (!av) return false;
    if (a === 'up' || a === 'down') {
      av.row = (av.row + (a === 'down' ? 1 : -1) + AV_GROUPS.length) % AV_GROUPS.length;
      this.paintAvFocus();
      return true;
    }
    if (a === 'left' || a === 'right') {
      const g = AV_GROUPS[av.row];
      av.step(g.key, a === 'right' ? 1 : -1);
      return true;
    }
    if (a === 'confirm') {
      av.ok.click();
      return true;
    }
    return true;
  }

  paintAvFocus() {
    if (!this.av) return;
    this.av.rows.forEach((row, i) => row.classList.toggle('kb-on', i === this.av.row));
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
    this.focusIdx = 0;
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
      this.markFocus();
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
    this.qToken = null;
    this.qResolve = null;
    this.el?.back?.classList.add('hidden');
    this.offKey?.();
  }

  async stepName() {
    this.stage = 'name';
    this.nameTyping = false;
    this.nameFocus = 0;
    this.el.hint.classList.remove('hidden');
    this.el.hint.innerHTML = '<span>一个模糊的声音叫出了你的名字（在 <b>___</b> 上填入你的名字）</span>';
    this.el.text.innerHTML =
      '<input id="introName" class="intro-name intro-blank" maxlength="8" placeholder="____" autocomplete="off" />，你就是天选之人吗？';
    const input = this.el.text.querySelector('#introName');
    const blank = input;
    input.value = this.playerName || '';

    const btnYes = document.createElement('button');
    btnYes.className = 'intro-btn primary';
    btnYes.textContent = '是';
    const btnNo = document.createElement('button');
    btnNo.className = 'intro-btn';
    btnNo.textContent = '不是';
    this.el.choices.innerHTML = '';
    this.el.choices.appendChild(btnYes);
    this.el.choices.appendChild(btnNo);

    const mark = () => {
      blank.classList.toggle('kb-on', this.nameFocus === 0 && !this.nameTyping);
      [btnYes, btnNo].forEach((b, i) =>
        b.classList.toggle('kb-on', this.nameFocus === i + 1 && !this.nameTyping)
      );
    };
    const startTyping = () => {
      this.nameTyping = true;
      this.nameFocus = 0;
      input.focus();
      const n = input.value.length;
      input.setSelectionRange(n, n);
      mark();
    };
    const stopTyping = () => {
      this.nameTyping = false;
      input.blur();
      mark();
    };
    this.nameApi = { input, blank, mark, startTyping, stopTyping, btnYes, btnNo };

    blank.addEventListener('click', startTyping);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        stopTyping();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        stopTyping();
      }
    });

    mark();

    // 只有「是」且名字非空才继续；「不是」回首页
    const name = await new Promise((resolve) => {
      let done = false;
      const commit = () => {
        if (done) return;
        const v = input.value.trim();
        if (!v) {
          // 没填名字：无效，退回可选名字的状态
          this.el.box.classList.add('shake');
          setTimeout(() => this.el.box.classList.remove('shake'), 420);
          this.nameFocus = 0;
          startTyping();
          return;
        }
        done = true;
        resolve(v);
      };
      btnYes.addEventListener('click', commit);
      btnNo.addEventListener('click', () => {
        if (done) return;
        done = true;
        resolve(null);
      });
    });

    this.nameApi = null;
    this.el.choices.innerHTML = '';
    this.el.hint.classList.add('hidden');

    if (!name) {
      // 不是天选之人：回首页
      this.kill();
      this.onBack?.();
      return;
    }

    this.playerName = name;
    try {
      localStorage.setItem(NAME_KEY, name);
    } catch {
      /* 忽略 */
    }
    this.focusIdx = 0;
    this.stage = 'talk';
  }

  /** 取名阶段的键控：上/左、下/右在「名字 → 是 → 不是」间移动 */
  nameKey(a) {
    const api = this.nameApi;
    if (!api) return false;
    if (this.nameTyping) {
      if (a === 'cancel') { api.stopTyping(); return true; }
      return false; // 输入中把按键留给输入框
    }
    if (a === 'up' || a === 'left') {
      this.nameFocus = (this.nameFocus + 2) % 3;
      api.mark();
      return true;
    }
    if (a === 'down' || a === 'right') {
      this.nameFocus = (this.nameFocus + 1) % 3;
      api.mark();
      return true;
    }
    if (a === 'confirm') {
      if (this.nameFocus === 0) api.startTyping();
      else if (this.nameFocus === 1) api.btnYes.click();
      else api.btnNo.click();
      return true;
    }
    return false;
  }
  // 选头像：脸型 / 发型 / 眼型 / 眉毛 / 配饰，各自一个色相滑块
  async stepAvatar() {
    this.stage = 'avatar';
    this.el.hint.classList.remove('hidden');
    this.el.hint.innerHTML = '<span>捏一张你要带进那个世界的脸</span>';
    await this.type('这副皮囊，往后要陪你走很远。慢慢捏。');
    this.el.choices.innerHTML = '';
    this.el.choices.classList.add('avatar-build');

    const cfg = loadCfg();
    ensureAssets();
    const wrap = document.createElement('div');
    wrap.className = 'av-build';
    wrap.innerHTML =
      '<div class="av-left">' +
      '  <div class="av-frame">' +
      '    <canvas id="avPreview" class="av-preview" width="256" height="256"></canvas>' +
      '  </div>' +
      '  <div class="av-tools">' +
      '    <button class="intro-btn" id="avRandom" type="button">随机</button>' +
      '    <button class="intro-btn primary" id="avOk" type="button">就这张</button>' +
      '  </div>' +
      '</div>' +
      '<div class="av-right" id="avRows"></div>';
    this.el.choices.appendChild(wrap);

    const rowsEl = wrap.querySelector('#avRows');
    rowsEl.innerHTML = AV_GROUPS.map(
      (g) =>
        `<div class="av-row" data-key="${g.key}">` +
        `<span class="av-name">${g.name}</span>` +
        `<div class="av-ctl">` +
        `<button class="av-arrow" type="button" data-d="-1">‹</button>` +
        `<span class="av-val">${g.list[cfg[g.key]]}</span>` +
        `<button class="av-arrow" type="button" data-d="1">›</button>` +
        `</div>` +
        (g.hue
          ? `<label class="av-color">` +
            `<input type="range" min="0" max="${g.pal.length - 1}" step="1" value="${cfg[g.hue]}" data-hue="${g.hue}" ` +
            `style="background:linear-gradient(90deg,${g.pal.join(',')})" />` +
            `<span>${g.hueName}</span>` +
            `</label>`
          : `<span class="av-color dim">—</span>`) +
        `</div>`
    ).join('');

    const preview = wrap.querySelector('#avPreview');
    const paint = () => paintPreview(preview, cfg);
    paint();

    const step = (key, d) => {
      const g = AV_GROUPS.find((x) => x.key === key);
      cfg[key] = (cfg[key] + d + g.list.length) % g.list.length;
      rowsEl.querySelector(`.av-row[data-key="${key}"] .av-val`).textContent = g.list[cfg[key]];
      paint();
    };

    const rows = [...rowsEl.querySelectorAll('.av-row')];
    rowsEl.querySelectorAll('.av-arrow').forEach((b) => {
      b.addEventListener('click', () => {
        step(b.closest('.av-row').dataset.key, Number(b.dataset.d));
        play('click');
      });
    });
    rowsEl.querySelectorAll('input[data-hue]').forEach((inp) => {
      inp.addEventListener('input', () => {
        cfg[inp.dataset.hue] = Number(inp.value);
        paint();
      });
    });
    wrap.querySelector('#avRandom').addEventListener('click', () => {
      AV_GROUPS.forEach((g) => {
        cfg[g.key] = Math.floor(Math.random() * g.list.length);
        if (g.hue) cfg[g.hue] = Math.floor(Math.random() * g.pal.length);
      });
      rows.forEach((row) => {
        const g = AV_GROUPS.find((x) => x.key === row.dataset.key);
        row.querySelector('.av-val').textContent = g.list[cfg[g.key]];
        if (g.hue) row.querySelector('input[data-hue]').value = cfg[g.hue];
      });
      paint();
      play('click');
    });

    const ok = wrap.querySelector('#avOk');
    this.av = { cfg, step, rows, row: 0, ok, paint };
    this.paintAvFocus();

    await new Promise((resolve) => {
      ok.addEventListener('click', () => {
        play('click');
        resolve();
      });
    });

    await ensureAssets();
    this.playerAvatar = avatarDataUrl(cfg);
    writeAvatar(this.playerAvatar);
    saveCfg(cfg);
    this.av = null;
    this.stage = 'talk';
    this.el.choices.classList.remove('avatar-build');
    this.el.choices.innerHTML = '';
    this.el.hint.classList.add('hidden');
    this.el.hint.innerHTML = '<span>一个模糊的声音叫出了你的名字（在 <b>___</b> 上填入你的名字）</span>';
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
    this.el.hint.innerHTML = '<span>一个模糊的声音叫出了你的名字（在 <b>___</b> 上填入你的名字）</span>';
  }

  /** 单题：打字 → 五个选项；返回 { v } 或 { back: true } */
  async askOne(q, idx, total) {
    this.qIdx = idx;
    this.el.progress.textContent = '第 ' + (idx + 1) + ' / ' + total + ' 题';
    this.el.choices.innerHTML = '';
    this.el.choices.classList.add('scale');
    this.focusIdx = 0;
    this.el.back.disabled = idx === 0;
    const token = {};
    this.qToken = token;
    const typed = this.type(q.text);
    const answer = await new Promise((resolve) => {
      this.qResolve = resolve;
      typed.then(() => {
        if (this.qToken !== token) return;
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
            if (this.qToken !== token) return;
            play('click');
            this.qToken = null;
            this.qResolve = null;
            this.el.choices.classList.remove('scale');
            this.el.choices.innerHTML = '';
            resolve({ v: s.v });
          });
          this.el.choices.appendChild(b);
        });
        this.markFocus();
      });
    });
    if (this.qToken === token) this.qToken = null;
    return answer;
  }

  /** 回上一题：正在打字就先跳完，再退回去重答 */
  backQuestion() {
    if (!this.qToken) return false;
    if (this.qIdx === 0) {
      // 第一题没有上一题，只把打字跳过
      this.skipTyping();
      return true;
    }
    clearInterval(this.typing?.timer);
    this.typing = null;
    const r = this.qResolve;
    this.qResolve = null;
    this.qToken = null;
    this.el.choices.classList.remove('scale');
    this.el.choices.innerHTML = '';
    this.el.back.disabled = true;
    play('click');
    r?.({ back: true });
    return true;
  }

  /** 跑一轮 10 题，返回最高的维度 key */
  async playRound() {
    this.round += 1;
    const qs = drawTest(Math.random, this.round > 1 ? this.usedTexts : []);
    for (const q of qs) if (!this.usedTexts.includes(q.text)) this.usedTexts.push(q.text);
    const answers = [];
    this.el.back.classList.remove('hidden');
    let i = 0;
    while (i < qs.length) {
      const r = await this.askOne(qs[i], i, qs.length);
      if (this.dead) {
        this.el.back.classList.add('hidden');
        throw new Error('intro killed');
      }
      if (r && r.back) {
        i = Math.max(0, i - 1);
        answers.length = i;
        continue;
      }
      answers[i] = r.v;
      i += 1;
    }
    this.el.back.classList.add('hidden');
    this.qIdx = -1;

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

  // ---------- 收尾：直接进入剧情（不闪白、不露战场） ----------
  async finish(result) {
    this.pendingResult = result;
    this.applyToGame(result);
    this.el.back.classList.add('hidden');
    this.root.classList.add('hidden');
    this.offKey?.();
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
    if (this.playerAvatar) hero.avatar = this.playerAvatar;
    recalc(hero, true);
    hero.status = {};
    g.pushLog(
      (this.playerName || '你') + '的初始兵种：' + cls.name + (result.kind === 'hidden' ? '（隐藏）' : '') +
        '，此后以此身份行走。',
      'info'
    );
    g.changed();
  }
}










