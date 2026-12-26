// 第一章 · 战国：六节主线战役（河图推进）
// 每节 = 一张战场地图（mapKey）+ 敌将构成（forces）+ 被救的友军（ally）+ 战后招募（reward.recruit）
// 1.1 是必死局：吴起必死；结识戚继光（wj002）之后再打，吴起才会被摆到阵前、有救。
// 等级 / 敌方强度 / 结算经验不写在这里，统一看 data/balance.js 的 CH1_PACE。
export const CHAPTER1 = {
  id: 'ch1',
  no: 1,
  name: '第一章',
  title: '战国',
  note: '河图第一卷。六节走完，天数进一格。',
};

export const SECTIONS = [
  {
    id: 'ch1s1',
    no: '1.1',
    title: '吴起',
    battle: '郢都之战',
    year: '公元前381年 · 周安王二十一年',
    mapKey: 'ch1_yidu',
    maxTurns: 20,
    brief: '楚悼王刚死，旧贵族在郢都作乱，围住了吴起。',
    aim: '保吴起不死（这一节注定救不下）。',
    ally: {
      id: 'wuqi', name: '吴起', cls: 'advisor', lv: 4,
      pos: { x: 15, y: 5 }, hp: 6,
      bio: '楚国的令尹，正在被旧贵族围杀。',
    },
    rescue: {
      req: 'qijiguang',
      pos: { x: 4, y: 4 },
      hp: 52,
      near: { x: 7, y: 9 },
      text: '戚继光把船藏在河湾里，先一步把吴起接到了我军阵前。',
    },
    forces: [
      { name: '楚国旧贵族', cls: 'retainer', count: 1, place: [{ x: 5, y: 5 }] },
      { name: '楚国旧贵族', cls: 'retainer', count: 1, leader: true, place: [{ x: 16, y: 5 }] },
      {
        name: '宗室大臣', cls: 'scholar', count: 5,
        place: [{ x: 14, y: 4 }, { x: 14, y: 6 }, { x: 17, y: 4 }, { x: 17, y: 6 }, { x: 14, y: 5 }],
      },
    ],
    reward: { recruit: 'wuqi' },
    winText: [
      '吴起活着走出了郢都。他把令尹的印信按在案上，说这条命算是借你的。',
      '「往后河图指到哪，我就跟你到哪。」',
    ],
    loseText: [
      '乱箭穿过雨幕。吴起倒在郢都的宫墙下，旧贵族一拥而上。',
      '河图没有停。它只是把这一格记成了「未救」。',
      '史书上说，要等到很多年后，才有另一个名字能改写这一段。',
    ],
  },
  {
    id: 'ch1s2',
    no: '1.2',
    title: '救扁鹊',
    battle: '骊山之战',
    year: '公元前310年 · 周赧王五年',
    mapKey: 'ch1_lishan',
    maxTurns: 16,
    brief: '秦太医令李醯嫉恨扁鹊，派刺客追到骊山脚下。',
    aim: '保住扁鹊，击破李醯。',
    ally: {
      id: 'bianque', name: '扁鹊', cls: 'healer', lv: 3,
      pos: { x: 3, y: 6 }, hp: 46,
      bio: '被李醯追杀的游医，背着半箱药。',
    },
    forces: [
      { name: '李醯', cls: 'advisor', count: 1, leader: true, place: [{ x: 11, y: 4 }] },
      { name: '秦国刺客', cls: 'spy', count: 1, place: [{ x: 10, y: 6 }] },
      { name: '秦国刺客', cls: 'spy', count: 1, place: [{ x: 12, y: 6 }] },
    ],
    reward: { recruit: 'bianque' },
    winText: [
      '李醯的尸首被抬下了骊山。扁鹊收起药箱，先给你把了脉。',
      '「你这身子，是被河图拖着走的。往后我跟着，至少不至于死在半路上。」',
    ],
    loseText: [
      '等赶到时，骊山脚下只剩一只翻倒的药箱。',
      '河图暗了一格。你还有一次机会——重来这一节。',
    ],
  },
  {
    id: 'ch1s3',
    no: '1.3',
    title: '病救田司马',
    battle: '临淄之战',
    year: '公元前510年 · 周敬王十年',
    mapKey: 'ch1_linzi',
    maxTurns: 18,
    req: 'bianque',
    brief: '鲍氏、高氏在田穰苴的汤药里下了毒，又派门客来补刀。',
    aim: '扁鹊解毒，保住田司马，击破鲍氏。',
    ally: {
      id: 'tiansima', name: '田司马', cls: 'advisor', lv: 4,
      pos: { x: 4, y: 7 }, hp: 42,
      bio: '齐国的司马田穰苴，中毒后握不住剑。',
    },
    forces: [
      { name: '鲍氏', cls: 'retainer', count: 1, leader: true, place: [{ x: 10, y: 3 }] },
      { name: '高氏', cls: 'advisor', count: 1, place: [{ x: 10, y: 6 }] },
      {
        name: '齐国贵族', cls: 'scholar', count: 4,
        place: [{ x: 9, y: 2 }, { x: 9, y: 5 }, { x: 11, y: 4 }, { x: 11, y: 7 }],
      },
    ],
    reward: { recruit: 'tiansima' },
    winText: [
      '扁鹊把解药灌下去，田司马咳出一口黑血，扶着案站了起来。',
      '「临淄的门客，往后归你调。」',
    ],
    loseText: [
      '药碗碎在地上。田司马没能熬到解药入口。',
      '河图把这一节退回到未走的样子。',
    ],
  },
  {
    id: 'ch1s4',
    no: '1.4',
    title: '抢险白起',
    battle: '杜邮之战',
    year: '公元前257年 · 周赧王五十八年',
    mapKey: 'ch1_duyou',
    maxTurns: 20,
    brief: '范雎进谗，秦昭王赐剑杜邮。白起刚要自裁，追兵到了。',
    aim: '抢在赐剑之前救下白起，击破范雎。',
    ally: {
      id: 'baiqi', name: '白起', cls: 'heavycav', lv: 5,
      pos: { x: 4, y: 7 }, hp: 46,
      bio: '被赐死在杜邮的武安君，手边只有一把赐剑。',
    },
    forces: [
      { name: '范雎', cls: 'strategist', count: 1, leader: true, place: [{ x: 12, y: 4 }] },
      {
        name: '秦国将士', cls: 'infantry', count: 4,
        place: [{ x: 9, y: 3 }, { x: 9, y: 5 }, { x: 10, y: 2 }, { x: 10, y: 7 }],
      },
      {
        name: '秦国将士', cls: 'archer', count: 4,
        place: [{ x: 11, y: 3 }, { x: 11, y: 6 }, { x: 12, y: 2 }, { x: 12, y: 7 }],
      },
    ],
    reward: { recruit: 'baiqi' },
    winText: [
      '赐剑落在泥里。白起看了很久，才弯腰把它捡起来，收回鞘中。',
      '「杜邮之后，白起不再替秦王杀人。」',
    ],
    loseText: [
      '剑锋一转。等你的兵冲进杜邮亭，只剩一具还温着的尸身。',
      '河图记下这一格，允许你重来。',
    ],
  },
  {
    id: 'ch1s5',
    no: '1.5',
    title: '抢险李牧',
    battle: '邯郸之战',
    year: '公元前229年 · 赵王迁七年',
    mapKey: 'ch1_handan',
    maxTurns: 22,
    brief: '郭开受了秦国的金，谗言赵王，夺了李牧的兵权，又派兵来围。',
    aim: '保住李牧，击破郭开。',
    ally: {
      id: 'limu', name: '李牧', cls: 'heavyinf', lv: 6,
      pos: { x: 4, y: 8 }, hp: 52,
      bio: '赵国最后的长城，被自己人围在邯郸城外。',
    },
    forces: [
      { name: '郭开', cls: 'advisor', count: 1, leader: true, place: [{ x: 12, y: 5 }] },
      {
        name: '赵国将士', cls: 'heavyinf', count: 6,
        place: [{ x: 9, y: 3 }, { x: 9, y: 6 }, { x: 11, y: 2 }, { x: 11, y: 7 }, { x: 13, y: 4 }, { x: 13, y: 8 }],
      },
      {
        name: '赵国将士', cls: 'archer', count: 3,
        place: [{ x: 10, y: 4 }, { x: 10, y: 8 }, { x: 12, y: 2 }],
      },
      {
        name: '赵国将士', cls: 'cavalry', count: 3,
        place: [{ x: 13, y: 2 }, { x: 14, y: 5 }, { x: 13, y: 9 }],
      },
    ],
    reward: { recruit: 'limu' },
    winText: [
      '郭开的车驾被截在邯郸城门下。李牧收剑，望着城头很久没说话。',
      '「赵王不要这座城了。我要。」',
    ],
    loseText: [
      '邯郸城头的旗换了一面。李牧没能等到你。',
      '河图把这一节留住，等你再来。',
    ],
  },
  {
    id: 'ch1s6',
    no: '1.6',
    title: '蒙恬',
    battle: '阳周之战',
    year: '公元前210年 · 秦始皇三十七年',
    mapKey: 'ch1_yangzhou',
    maxTurns: 24,
    brief: '沙丘之变后，赵高矫诏，把蒙恬囚在阳周，要他就死。',
    aim: '保住蒙恬，击破赵高，走完第一章。',
    ally: {
      id: 'mengtian', name: '蒙恬', cls: 'horsebow', lv: 7,
      pos: { x: 4, y: 8 }, hp: 54,
      bio: '北逐匈奴三十万的大将，被一纸伪诏困在阳周。',
    },
    forces: [
      { name: '赵高', cls: 'strategist', count: 1, leader: true, place: [{ x: 13, y: 5 }] },
      {
        name: '秦国将士', cls: 'heavyinf', count: 6,
        place: [{ x: 8, y: 3 }, { x: 8, y: 6 }, { x: 10, y: 2 }, { x: 10, y: 8 }, { x: 12, y: 3 }, { x: 12, y: 8 }],
      },
      {
        name: '秦国将士', cls: 'crossbow', count: 5,
        place: [{ x: 9, y: 4 }, { x: 9, y: 7 }, { x: 11, y: 2 }, { x: 11, y: 6 }, { x: 13, y: 2 }],
      },
      {
        name: '秦国将士', cls: 'cavalry', count: 4,
        place: [{ x: 14, y: 3 }, { x: 14, y: 5 }, { x: 14, y: 7 }, { x: 13, y: 9 }],
      },
    ],
    reward: { recruit: 'mengtian' },
    winText: [
      '赵高的伪诏被撕成两半，扔在阳周的雪地里。蒙恬接过你的缰绳。',
      '「三十万北军，认的是印，不是诏。你把这印替我拿回来了。」',
      '河图翻过一页。第一章 · 战国，到此为止。',
    ],
    loseText: [
      '阳周的雪落了一夜。蒙恬饮下那杯药酒时，还在看北边的方向。',
      '河图把这一节留住。第一章还没有走完。',
    ],
  },
];

export function getSection(id) {
  return SECTIONS.find((s) => s.id === id) || null;
}

export function sectionByMap(mapKey) {
  return SECTIONS.find((s) => s.mapKey === mapKey) || null;
}

/** 招募目标（按 db 武将 key 取）；title 用于剧情文案 */
export const RECRUIT_NAMES = {
  wuqi: '吴起', bianque: '扁鹊', tiansima: '田司马', baiqi: '白起', limu: '李牧', mengtian: '蒙恬',
};
