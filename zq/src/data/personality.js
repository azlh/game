// 大五人（BFI-2 风格）测试题库与计分
// 每个维度 8 题池，每轮随机抽 2 题，共 10 题，保证五维都有覆盖
// key: +1 正向计分，-1 反向计分（同意度 1..5，反向后 = 6 - 原分）

export const DIMENSIONS = {
  openness: {
    key: 'openness',
    name: '开放性',
    cls: 'retainer',
    comment: '你思维活跃，眼光长远',
  },
  conscientiousness: {
    key: 'conscientiousness',
    name: '尽责性',
    cls: 'scout',
    comment: '你循序渐进，尽职尽责',
  },
  extraversion: {
    key: 'extraversion',
    name: '外倾性',
    cls: 'archer',
    comment: '你精力十足，热情似火',
  },
  agreeableness: {
    key: 'agreeableness',
    name: '宜人性',
    cls: 'infantry',
    comment: '你助人为乐，善于合作',
  },
  neuroticism: {
    key: 'neuroticism',
    name: '神经质',
    cls: 'cavalry',
    comment: '你勇往直前，从不停歇',
  },
};

// 隐藏职业：两轮结果凑成特定组合时出现
export const HIDDEN_CLASSES = {
  healer: { key: 'healer', cls: 'healer', comment: '你持之以恒，乐于助人' },
  scholar: { key: 'scholar', cls: 'scholar', comment: '你文思泉涌，创意无限' },
};

// 并列时的优先顺序（避免随机抖动，写死便于复现）
export const TIE_ORDER = ['openness', 'conscientiousness', 'extraversion', 'agreeableness', 'neuroticism'];

export const ITEMS = {
  openness: [
    { text: '我常独坐出神，想些不着边际的事。', key: 1 },
    { text: '见落花流水、残碑旧寺，我心里总要动一动。', key: 1 },
    { text: '我懒问来日之事，只求眼下安稳。', key: -1 },
    { text: '我脑中常起些古里古怪的念头，自己都觉得可笑。', key: 1 },
    { text: '我惯走熟路，凡事照旧例办，不肯另生枝节。', key: -1 },
    { text: '没走过的路，我反倒愿意去趟一趟。', key: 1 },
    { text: '论道谈玄、考订史册这类无用之事，我不大放在心上。', key: -1 },
    { text: '我喜欢把琴棋书画、兵法农事混在一处想。', key: 1 },
  ],
  conscientiousness: [
    { text: '我的行囊总是分门别类，刀剑在左，干粮在右。', key: 1 },
    { text: '事情不到临头，我总提不起手来。', key: -1 },
    { text: '既已应下的事，纵有千难，我也要办成。', key: 1 },
    { text: '我做事易散心，半途便搁下了。', key: -1 },
    { text: '出兵之前，我先把各路步骤排个明白。', key: 1 },
    { text: '我常漏了细微处，事后才追悔。', key: -1 },
    { text: '我对自己苛刻，要做便做到十分。', key: 1 },
    { text: '我的营帐总是乱作一团，懒得收拾。', key: -1 },
  ],
  extraversion: [
    { text: '众人环坐，我也能开口便说，不觉局促。', key: 1 },
    { text: '越是人多喧闹之处，我越觉意气飞扬。', key: 1 },
    { text: '一群人里，我多半是闷头不语那一个。', key: -1 },
    { text: '见了生面孔，我会上前攀谈两句。', key: 1 },
    { text: '独处一室，比赴宴赴会自在得多。', key: -1 },
    { text: '我说话总带着三分火热，压不住。', key: 1 },
    { text: '我不善周旋，常把场面说得冷下来。', key: -1 },
    { text: '当着众人，我肯把自己的主张讲出来。', key: 1 },
  ],
  agreeableness: [
    { text: '旁人求我一臂之力，我肯放下自家事情去帮。', key: 1 },
    { text: '我脾气急，三言两语便要与人争起来。', key: -1 },
    { text: '开口之前，我先替对方想一想。', key: 1 },
    { text: '我待人冷淡，别人的闲事一概不管。', key: -1 },
    { text: '见人有难处，我忍不住要伸手。', key: 1 },
    { text: '我总疑心旁人做事另有所图。', key: -1 },
    { text: '我宁愿先信人是出于好意。', key: 1 },
    { text: '别人过得好坏，与我没什么干系。', key: -1 },
  ],
  neuroticism: [
    { text: '夜里我常忧心，怕明日有不测之事。', key: 1 },
    { text: '纵是刀架颈上，我也能稳住心神。', key: -1 },
    { text: '我的喜怒来得快去得也快，起伏极大。', key: 1 },
    { text: '我极少焦躁，凡事看得开。', key: -1 },
    { text: '一句闲话，能叫我烦上一整日。', key: 1 },
    { text: '骤逢变故，我仍从容如常。', key: -1 },
    { text: '旁人一句褒贬，我要记挂许久。', key: 1 },
    { text: '我本是个散淡人，难得动气。', key: -1 },
  ],
};

const shuffle = (arr, rng) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * 抽一轮题：每个维度抽 2 题，共 10 题，最后整体打乱
 * 返回 [{ dim, text, key }]
 */
export function drawTest(rng = Math.random, avoidTexts = []) {
  const picked = [];
  for (const dim of Object.keys(ITEMS)) {
    let pool = ITEMS[dim].filter((it) => !avoidTexts.includes(it.text));
    if (pool.length < 2) pool = ITEMS[dim];
    const two = shuffle(pool, rng).slice(0, 2);
    for (const it of two) picked.push({ dim, text: it.text, key: it.key });
  }
  return shuffle(picked, rng);
}

/**
 * 计分：answers 是长度 10 的数组（1..5，按 drawTest 的顺序）
 * 每维 2 题，正向题直接加，反向题 6 分换算；满分 10
 */
export function scoreTest(questions, answers) {
  const dims = {};
  for (const dim of Object.keys(ITEMS)) dims[dim] = 0;
  questions.forEach((q, i) => {
    const raw = answers[i] || 3;
    dims[q.dim] += q.key < 0 ? 6 - raw : raw;
  });

  const ranked = Object.keys(dims).sort((a, b) => {
    if (dims[b] !== dims[a]) return dims[b] - dims[a];
    return TIE_ORDER.indexOf(a) - TIE_ORDER.indexOf(b);
  });

  return { dims, top: ranked[0], ranked };
}

const pairKey = (a, b) => [a, b].sort().join('+');

/** 单轮结果 → 普通职业 */
export function resultOf(top) {
  const d = DIMENSIONS[top];
  return { kind: 'normal', dim: top, cls: d.cls, comment: d.comment };
}

/**
 * 两轮结果合并：
 *  尽责 + 宜人 → 医者；神经质 + 外倾 → 雅客；其余以第二轮为准
 */
export function mergeRounds(firstTop, secondTop) {
  const pair = pairKey(firstTop, secondTop);
  if (pair === pairKey('conscientiousness', 'agreeableness')) {
    const h = HIDDEN_CLASSES.healer;
    return { kind: 'hidden', dim: secondTop, cls: h.cls, comment: h.comment };
  }
  if (pair === pairKey('neuroticism', 'extraversion')) {
    const h = HIDDEN_CLASSES.scholar;
    return { kind: 'hidden', dim: secondTop, cls: h.cls, comment: h.comment };
  }
  return resultOf(secondTop);
}

/** 评语文字（只显示括号里的那句） */
export const commentText = (res) => `（${res.comment}）`;