// 武将数据
// stat: 武力 wu / 智力 zhi / 体质 ti / 敏捷 min / 幸运 xing / 乐观 le（隐藏）
//   → 活力(HP)、精力(MP)、信心、攻防闪避等派生值在 engine/unit.js 里算
// cls 见 data/classes.js；skills 见 data/skills.js；lv 决定转职资格
// items 是道具栏（右侧详情页第二页），本版只做展示 + 转职消耗
// bio 是武将详情页的介绍；兵力不用手写，由体质算

const ZHIZHUANG = { key: 'zhuanzhi', name: '专职要义', count: 2, desc: '初始兵种 Lv20 时转职为中级兵种' };
const JINGTONG = { key: 'jingtong', name: '精通总纲', count: 1, desc: '中级兵种 Lv40 时转职为高级兵种' };
const YAOSHANG = { key: 'yaoshang', name: '伤药', count: 3, desc: '恢复少量活力（暂未开放使用）' };
const XINGSHEN = { key: 'xingshen', name: '醒神散', count: 2, desc: '解除混乱/麻痹（暂未开放使用）' };

const bag = () => [ZHIZHUANG, JINGTONG, YAOSHANG, XINGSHEN].map((i) => ({ ...i }));

export const SHU_UNITS = [
  {
    id: 'liubei', name: '刘备', cls: 'infantry', lv: 40, leader: true, x: 3, y: 10,
    stat: { wu: 12, zhi: 16, ti: 14, min: 12, xing: 15, le: 18 },
    skills: ['jnl', 'rockfall', 'xianxue', 'tiaobo', 'baozha', 'rally', 'dingxin', 'jiaoma', 'jijiang'],
    items: bag(),
    bio: '中山靖王之后，织席贩履起家。平生以仁德收人心，得失不离其众。新野小城，是他寄身之所，也是他起势之地。',
  },
  {
    id: 'guanyu', name: '关羽', cls: 'cavalry', lv: 40, x: 1, y: 9,
    stat: { wu: 20, zhi: 13, ti: 16, min: 14, xing: 12, le: 15 },
    skills: ['tuxi', 'baozha', 'rally', 'dingxin', 'jijiang'],
    items: bag(),
    bio: '河东解良人，美髯公。青龙偃月刀在手，万军之中取上将首级。重然诺，傲上而不忍下。',
  },
  {
    id: 'zhangfei', name: '张飞', cls: 'scout', lv: 40, x: 2, y: 9,
    stat: { wu: 21, zhi: 8, ti: 17, min: 13, xing: 10, le: 14 },
    skills: ['rockfall', 'xianxue', 'weibi', 'baozha', 'rally', 'dingxin', 'jijiang', 'jiaoma'],
    items: bag(),
    bio: '涿郡屠户出身，性烈如火。长坂桥头横矛一喝，曹军无人敢近。隐刃出手只打斜角，正十字反倒空着。',
  },
  {
    id: 'zhaoyun', name: '赵云', cls: 'cavalry', lv: 40, x: 3, y: 9,
    stat: { wu: 19, zhi: 14, ti: 15, min: 18, xing: 14, le: 16 },
    skills: ['tuxi', 'baozha', 'rally', 'dingxin', 'jijiang'],
    items: bag(),
    bio: '常山真定人，白袍银枪。长坂坡七进七出，怀抱幼主全身而退。谨慎持重，一生未有过失。',
  },
  {
    id: 'huangzhong', name: '黄忠', cls: 'archer', lv: 40, x: 4, y: 9,
    stat: { wu: 18, zhi: 11, ti: 13, min: 15, xing: 13, le: 13 },
    skills: ['yinhuo', 'baozha', 'rally', 'dingxin', 'jijiang'],
    items: bag(),
    bio: '南阳人，老而弥坚。定军山一役阵斩夏侯渊，年近七旬仍能开三石之弓，箭无虚发。',
  },
  // ---- 测试用武将：诸葛亮会全部技能（门客） ----
  {
    id: 'zhugeliang', name: '诸葛亮', cls: 'retainer', lv: 40, x: 5, y: 9, test: true,
    stat: { wu: 8, zhi: 22, ti: 12, min: 15, xing: 18, le: 20 },
    skills: 'ALL',
    items: bag(),
    bio: '琅琊阳都人，卧龙。躬耕南阳而知晓天下，一席隆中对定三分之势。此人身兼百家之术，凡本作已有技能皆可施放，专为测试而设。',
  },
  {
    id: 'huatuo', name: '华佗', cls: 'healer', lv: 40, x: 5, y: 10, test: true,
    stat: { wu: 6, zhi: 19, ti: 13, min: 14, xing: 16, le: 17 },
    skills: ['baozha', 'yizhi', 'jiuji', 'qinglong', 'jiedu', 'qingxing', 'rally', 'dingxin', 'jijiang'],
    items: bag(),
    bio: '沛国谯人，神医。麻沸散、五禽戏传于世，刮骨疗毒不改色。医者之刃为飞刃，取斜角隔空二格。',
  },
  {
    id: 'xushu', name: '徐庶', cls: 'scholar', lv: 40, x: 4, y: 10, test: true,
    stat: { wu: 9, zhi: 18, ti: 12, min: 13, xing: 15, le: 16 },
    skills: ['zhuwei', 'zaoshi', 'baihu', 'guzhen', 'wengu', 'wenyan', 'duice', 'wangmei', 'chongzheng', 'rally', 'dingxin', 'baozha'],
    items: bag(),
    bio: '颍川人，字元直。走马荐诸葛，一身才学尽付他人。雅客无刃，擅长鼓舞、助威、定心一类强军之术。',
  },
  {
    id: 'yuji', name: '于吉', cls: 'taoist', lv: 40, x: 6, y: 10, test: true,
    stat: { wu: 7, zhi: 20, ti: 11, min: 14, xing: 17, le: 15 },
    skills: ['huanshu', 'pili', 'tianlei', 'leiting', 'xiefeng', 'kuangfeng', 'jufeng', 'baozha', 'rally', 'qingxing'],
    items: bag(),
    bio: '琅琊人，方外道士。符水治病，祈雨祷晴，江东士民奉若神明。震雷一系幻术唯道士可用。',
  },
];

// 魏军当作「中级兵种对手」：同样 Lv40，兵种保持已转职状态
export const WEI_UNITS = [
  {
    id: 'caocao', name: '曹操', cls: 'heavycav', lv: 40, leader: true, x: 13, y: 3,
    stat: { wu: 16, zhi: 20, ti: 14, min: 13, xing: 16, le: 17 },
    skills: ['qixi', 'baozha', 'rally', 'dingxin', 'jiaoma', 'jijiang'],
    items: [],
    bio: '沛国谯人，挟天子以令诸侯。兵法、诗文、权谋皆精，麾下猛将如云，号为「治世之能臣，乱世之奸雄」。',
  },
  {
    id: 'xiahoudun', name: '夏侯惇', cls: 'chariot', lv: 40, x: 13, y: 7,
    stat: { wu: 18, zhi: 10, ti: 16, min: 13, xing: 11, le: 15 },
    skills: ['baozha', 'rally', 'dingxin', 'jiaoma'],
    items: [],
    bio: '曹操族弟，独目将军。拔矢啖睛，勇烈过人，常为大军先锋，所过之处敌军辟易。',
  },
  {
    id: 'zhangliao', name: '张辽', cls: 'horsebow', lv: 40, x: 14, y: 9,
    stat: { wu: 19, zhi: 15, ti: 15, min: 16, xing: 13, le: 15 },
    skills: ['huozhen', 'baozha', 'rally', 'dingxin'],
    items: [],
    bio: '雁门马邑人，原属吕布。逍遥津八百破十万，江东小儿闻其名不敢夜啼。',
  },
  {
    id: 'xuchu', name: '许褚', cls: 'heavyinf', lv: 40, x: 12, y: 8,
    stat: { wu: 22, zhi: 6, ti: 18, min: 11, xing: 9, le: 12 },
    skills: ['shanbeng', 'rally', 'dingxin'],
    items: [],
    bio: '谯国谯人，号「虎痴」。力能拽牛尾倒行百步，宿卫中军，寸步不离曹操左右。',
  },
  {
    id: 'yujin', name: '于禁', cls: 'crossbow', lv: 40, x: 12, y: 6,
    stat: { wu: 14, zhi: 14, ti: 14, min: 12, xing: 10, le: 11 },
    skills: ['huozhen', 'baozha', 'rally', 'dingxin'],
    items: [],
    bio: '泰山钜平人，治军严整，五子良将之一。最善持重坚守，营垒森然不可犯。',
  },
];