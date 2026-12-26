// 小世界对话内容：龙马 / 神龟 / 议事堂 / 修缮房屋
// 每个函数返回台词数组，交给 view/estateTalk.js 播放
//
// 任务归属：龙马发全部主线，神龟发全部支线（外带灵山巡视这条主线，跟教程绑在一起）
import { acceptAll, acceptQuest, doneStep, hasQuest, stepDone } from './quests.js?v=52';
import { addZhengqi, giveMaterial, luoState, setLuo, zhengqi, zhengqiLabel } from './luoshu.js?v=52';
import { daysInfo } from './council.js?v=52';

const sayOf = (ctx) => ctx?.say || (() => {});

/** 龙马：初见 + 一口气把主线全交给你，之后按进度给提示 */
export function lmScript(ctx) {
  const say = sayOf(ctx);
  const lines = [];
  const first = !hasQuest('main_errors');

  if (first) {
    lines.push(
      { who: 'lm', text: '你醒了。别怕——这里是河图洛书里的一方小世界，一座四合院。' },
      { who: 'lm', text: '你的身体还留在图书馆的书架下面。时间在那里停着，是我们按住的。' },
      { who: 'me', text: '……你们到底是什么？' },
      { who: 'lm', text: '一匹从黄河里浮出来的马，一只从洛水里浮出来的龟。名字你在梦里听过了。' },
      { who: 'lm', text: '有人搅乱了时空。裂缝不止一处，这个世界正在一段一段地散开。' },
      { who: 'lm', text: '主线我都记在案上了，一次交给你。先看正堂里的河图，它会告诉你下一处节点在哪。', choices: [
        { label: '好，我跟你去', then: [{ who: 'lm', text: '跟紧我。别踩到自己的影子。' }] },
        { label: '我凭什么帮你们？', then: [
          { who: 'lm', text: '因为裂缝已经找上你了。今晚那一排书架，不是意外。' },
          { who: 'lm', text: '你不帮忙，它下次压下来的时候，没人按得住时间。' },
        ] },
      ] },
    );
  }

  const got = acceptAll('main');
  if (got.length) {
    lines.push({ run: () => say(`接受主线任务：${got.join('、')}`) });
  }
  if (!hasQuest('main_patrol')) {
    lines.push({ who: 'lm', text: '灵山巡视那一条，是神龟缠着要跟你去的。它就在庭院南边。' });
  }

  if (!stepDone('main_errors', 'hall')) {
    lines.push({ who: 'lm', text: '正堂在庭院北面，河图在那儿。进门就能看见。' });
  } else if (!stepDone('main_errors', 'peak')) {
    lines.push({ who: 'lm', text: '河图的亮痕指着大门外。出了大门就是灵山仙顶，先站上去。' });
  } else if (!stepDone('main_errors', 'foot')) {
    lines.push({ who: 'lm', text: '仙顶正右方是下山通道，踩上去就往下走。山脚那边更凶，别贪。' });
  } else {
    lines.push({ who: 'lm', text: '第一处节点踩过了。后面的章节，等河图自己显形。' });
  }

  const luo = luoState();
  if (!luo.unlocked) {
    lines.push({ who: 'lm', text: '洛书归神龟管，我插不上手。你去问它要。' });
  } else {
    lines.push({ who: 'lm', text: `洛书开了。正气值现在是 ${zhengqi()}（${zhengqiLabel()}）——你这一路的取舍，它都记着。` });
  }
  return lines;
}

/** 神龟：支线全给它，另外拉着你去灵山挨第一顿打 */
export function sgScript(ctx) {
  const say = sayOf(ctx);
  const lines = [];

  const got = acceptAll('side');
  if (got.length) {
    lines.push({ run: () => say(`接受支线任务：${got.join('、')}`) });
  }

  // ---- 修缮住房 ----
  if (hasQuest('side_repair') && !stepDone('side_repair', 'ask')) {
    lines.push(
      { who: 'sg', text: '咦，你问屋子的事？那些宅子啊，木头都酥了，风一吹就掉渣～' },
      { who: 'sg', text: '我和龙马只会打架，不会上梁。我听说灵山里有懂建筑的神兽，脾气怪，但是手艺是真好。' },
      { run: () => { if (doneStep('side_repair', 'ask')) say('任务进度：问问龙马神龟他们 ✓'); } },
    );
  }

  // ---- 洛书 ----
  const luo = luoState();
  if (!luo.asked) {
    lines.push(
      { who: 'sg', text: '对了，正堂里那块洛书是我管的。想开它？先帮我找一样东西。' },
      { who: 'sg', text: '灵山仙顶的妖兽，身上带着玄龟甲片。你打赢一场，替我从它们身上剥一片回来。', choices: [
        { label: '好，我去找', run: () => { setLuo({ asked: true }); doneStep('side_luoshu', 'ask'); }, then: [
          { who: 'sg', text: '说好了～甲片硬，别用牙咬。' },
        ] },
        { label: '洛书有什么好？', then: [
          { who: 'sg', text: '打过的仗，可以从洛书里再打一遍。练手、补收漏掉的东西，都靠它。' },
          { who: 'sg', text: '还有一条正气值，跟着你的选择走，最后算总账的。' },
        ] },
      ] },
    );
  } else if (!luo.unlocked) {
    if (luo.material) {
      lines.push(
        { who: 'sg', text: '哦？这片甲片……对，就是它！' },
        { who: 'sg', text: '洛书开了。以后想再打哪一场，回正堂找我。' , choices: [
          { label: '多谢', run: () => { giveMaterial(); addZhengqi(1); say('洛书已开启 · 正气 +1'); } },
        ] },
      );
    } else {
      lines.push(
        { who: 'sg', text: '甲片呢？仙顶的妖兽身上有，打赢了自然掉。' },
        { who: 'sg', text: '它们会吸小世界的强者气息长个儿，你越强，它们越大——别嫌它们难打。' },
      );
    }
  } else {
    lines.push({ who: 'sg', text: `洛书开着呢。正气值 ${zhengqi()}（${zhengqiLabel()}），我记得清清楚楚～` });
  }

  // ---- 灵山巡视（主线，但由神龟拉你上路） ----
  if (!hasQuest('main_patrol')) {
    lines.push(
      { who: 'sg', text: '还有还有～灵山那边最近不太平，裂缝的味道我闻得到。' },
      { who: 'sg', text: '你陪我走一趟吧？我保证——我就在旁边看着，不动手。' },
      { who: 'me', text: '看着？' },
      { who: 'sg', text: '你总得自己学会怎么打嘛。我在旁边告诉你每一步该干什么，就够了。', choices: [
        { label: '好，一起去', then: [{ who: 'sg', text: '说定了～出了大门就是灵山仙顶，我在战场上等你！' }] },
        { label: '我自己去', then: [{ who: 'sg', text: '不行不行，第一次上战场，没人看着你会被踩扁的～' }] },
      ] },
    );
    lines.push({ run: () => { if (acceptQuest('main_patrol')) say('接受主线任务：灵山巡视'); } });
  } else if (!stepDone('main_patrol', 'go')) {
    lines.push({ who: 'sg', text: '大门就在台阶下面。走过去就是灵山仙顶，我在那儿等你～' });
  }

  if (!lines.length) lines.push({ who: 'sg', text: '慢慢来～这院子大，够你转一阵子的。' });
  return lines;
}

/** 正堂第一次看图：龙马讲河图与天数 */
export function hallScript(ctx) {
  const say = sayOf(ctx);
  const days = daysInfo();
  return [
    { who: 'lm', text: '看这块砖。图是活的，会跟着裂缝走。' },
    { who: null, text: '（砖面上浮出一张细密的图，图的东南角有一道亮痕。）' },
    { who: 'lm', text: '这是河图。它能把你送到有时空错误的节点——具体到哪儿、什么时候，它自己也不说。' },
    { who: 'lm', text: `图上这条刻度叫天数，是这条世界线走到结局的距离，现在是 ${days.pct}%。一共六章，走到第六章最后一节才满。` },
    { who: 'lm', text: '第一处亮痕在灵山。出了大门就是。' },
    { who: 'me', text: '就这么一张图？' },
    { who: 'lm', text: '还有一块洛书，归神龟管。你想回头重打旧仗，得去求它。' },
    { run: () => {
      if (doneStep('main_errors', 'hall')) say('任务进度：随龙马进入正堂，看河图 ✓');
    } },
  ];
}

/** 年久失修的屋子：接受「修缮住房」 */
export function houseScript(name, ctx) {
  const say = sayOf(ctx);
  const title = name || '这间屋子';
  if (hasQuest('side_repair')) {
    return [
      { who: null, text: `${title}：房屋年久失修，无法住人。` },
      { who: null, text: '（墙角的木头发黑，一按就是一个坑。要修，得先找到懂建筑的人。）', choices: [
        { label: '问问龙马神龟', then: [{ who: 'sg', text: '修房子？我可不会。灵山里有懂这个的，脾气不好，手艺是真好。' }] },
        { label: '先看看', then: [{ who: null, text: '（门轴锈死了，推都推不开。）' }] },
      ] },
    ];
  }
  return [
    { who: null, text: `${title}：房屋年久失修，无法住人，也许可以修复？` },
    { who: null, text: '（梁上落着灰，门轴也锈死了。）', choices: [
      { label: '接受任务', run: () => {
        if (acceptQuest('side_repair')) say('接受任务：修缮住房');
      }, then: [
        { who: null, text: '（要修好这间屋子，也许可以问问龙马神龟他们？）' },
        { who: null, text: '（任务已记下，打开任务面板可以查看分点进度。）' },
      ] },
      { label: '先算了', then: [
        { who: null, text: '（还是先放着吧。）' },
      ] },
    ] },
  ];
}
