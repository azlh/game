// 灵山第一战的教程：神龟飘在旁边当军师（不算武将，不参战）
// 只在「首次进灵山」出现，可跳过；看完写 nz_turtle_tut
const KEY = 'nz_turtle_tut';

export class TurtleTutorial {
  constructor(opts = {}) {
    this.game = opts.game;
    this.root = null;
    this.i = -1;
    this.timer = 0;
    this.steps = [
      { text: '喂喂，别僵着～第一次上战场吧？我在旁边给你当军师，不动手。', btn: '然后呢？' },
      { text: '灵山的妖兽会吸小世界的强者气息长个儿——你们越强，它们越大、越多。', btn: '记住了' },
      { text: '轮到我军时，先点一下自己的武将——脚下会亮出能走的格子。', btn: '明白了' },
      { text: '用方向键、或者直接点格子走过去。走近敌人，就能出手。', wait: 'move' },
      { text: '箭头指过去，按确认／点敌人，就是一刀。砍完这一回合就差不多用完了。', wait: 'combat' },
      { text: '按 X（结束回合）收手，敌人就会动。他们动的时候你看着就行。', wait: 'phase' },
      { text: '就这些啦～活下来，我在门口等你。', btn: '开打！', last: true },
    ];
  }

  static needed() {
    try { return !localStorage.getItem(KEY); } catch { return true; }
  }

  build() {
    const el = document.createElement('div');
    el.className = 'tut hidden';
    el.innerHTML =
      '<img class="tut-pic" src="assets/portraits/sg.png" alt="神龟">' +
      '<div class="tut-body">' +
      '  <div class="tut-who">神龟</div>' +
      '  <div class="tut-text"></div>' +
      '  <div class="tut-foot">' +
      '    <button class="tut-next">下一步</button>' +
      '    <button class="tut-skip">不用教了</button>' +
      '  </div>' +
      '</div>';
    document.body.appendChild(el);
    this.root = el;
    this.textEl = el.querySelector('.tut-text');
    this.nextEl = el.querySelector('.tut-next');
    this.nextEl.addEventListener('click', () => this.next());
    el.querySelector('.tut-skip').addEventListener('click', () => this.finish());
  }

  start() {
    if (!this.root) this.build();
    this.hooked = false;
    this.root.classList.remove('hidden');
    this.go(0);
    this.hook();
  }

  hook() {
    if (!this.game || this.hooked) return;
    this.hooked = true;
    this.lastPos = this.leaderPos();
    this.game.on('change', () => {
      const p = this.leaderPos();
      if (p && this.lastPos && (p.x !== this.lastPos.x || p.y !== this.lastPos.y)) {
        this.lastPos = p;
        this.fire('move');
      } else {
        this.lastPos = p;
      }
    });
    this.game.on('combat', () => this.fire('combat'));
    this.game.on('phase', (f) => { if (f !== 'shu') this.fire('phase'); });
    this.game.on('over', () => this.finish());
  }

  leaderPos() {
    const u = this.game?.units?.find((x) => x.leader) || this.game?.units?.[0];
    return u ? { x: u.x, y: u.y } : null;
  }

  /** 等某个事件才推进 */
  fire(kind) {
    const s = this.steps[this.i];
    if (!this.root || this.root.classList.contains('hidden')) return;
    if (!s || s.wait !== kind) return;
    this.next();
  }

  go(i) {
    this.i = i;
    if (i >= this.steps.length) return this.finish();
    const s = this.steps[i];
    this.textEl.textContent = s.text;
    this.nextEl.textContent = s.btn || (s.wait ? '好，我试试' : '下一步');
    this.root.classList.add('in');
  }

  next() {
    this.go(this.i + 1);
  }

  finish() {
    if (this.root) this.root.classList.add('hidden');
    try { localStorage.setItem(KEY, '1'); } catch { /* 忽略 */ }
    clearTimeout(this.timer);
  }
}
