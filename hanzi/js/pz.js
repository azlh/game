/* =====================================================================
   拼字平台 · pz.js（原 Game01-demo/main.js）
   数据与规则全部来自 data/hanzi-data.js（125 部件拼字总表 v10）+ js/core.js
   ===================================================================== */
const HANZI = window.HANZI;

const regionCounts = [15, 9, 15, 11, 10, 9, 11, 8, 10, 11, 8, 8];
const regionNames = ['人', '首', '身', '天', '地', '卉', '虫', '衣', '食', '住', '行', '器'];
// 方块配置表：id = 部件代码（001-125 与「部件说明」页一致）
const blockConfig = {
  1: { char: '己', effect: 'skinEllPulse' },
  2: { char: '子', effect: 'child' },
  3: { char: '儿', effect: 'crawl' },
  4: { char: '人', effect: 'stand' },
  5: { char: '亻', effect: 'triSkin' },
  6: { char: '大', effect: 'reach' },
  7: { char: '亣', effect: 'handsShake' },
  8: { char: '尢' },
  9: { char: '小', effect: 'handsFade' },
  10: { char: '尸', effect: 'skinNotch' },
  11: { char: '厶', effect: 'triFlesh' },
  12: { char: '㔾', effect: 'ovalFlesh' },
  13: { char: '勹', effect: 'ovalFlesh' },
  14: { char: '耂', effect: 'whiteHair' },
  15: { char: '女', effect: 'hourglass' },
  16: { char: '目', effect: 'eye' },
  17: { char: '耳', effect: 'ear' },
  18: { char: '口', effect: 'mouth' },
  19: { char: '舌', effect: 'tongue2' },
  20: { char: '自', effect: 'nose' },
  21: { char: '彡', effect: 'hair' },
  22: { char: '囟', effect: 'brain' },
  23: { char: '臼', effect: 'socket' },
  24: { char: '亾', effect: 'teeth' },
  25: { char: '手', effect: 'hand5' },
  26: { char: '龵', effect: 'palmRight' },
  27: { char: '又', effect: 'handStick' },
  28: { char: '乆', effect: 'footGas' },
  29: { char: '彐', effect: 'fistRight' },
  30: { char: '爪', effect: 'grabDown' },
  31: { char: '寸', effect: 'pinchLeft' },
  32: { char: '廾', effect: 'liftHands' },
  33: { char: '止', effect: 'toesTop' },
  34: { char: '𰆊', effect: 'footprint' },
  35: { char: '夊', effect: 'toesBottom' },
  36: { char: '乃', effect: 'twoCircles' },
  37: { char: '心', effect: 'heartbeat' },
  38: { char: '冎', effect: 'bone' },
  39: { char: '肉', effect: 'fleshmoon' },
  40: { char: '月', effect: 'moon' },
  41: { char: '日', effect: 'sun' },
  42: { char: '云', effect: 'cloud' },
  43: { char: '气', effect: 'wind' },
  44: { char: '申', effect: 'lightning' },
  45: { char: '火', effect: 'flame' },
  46: { char: '光', effect: 'lightburst' },
  47: { char: '雨', effect: 'rain' },
  48: { char: '水', effect: 'waterdrop' },
  49: { char: '巛', effect: 'waterflow' },
  50: { char: '冫', effect: 'frost' },
  51: { char: '凵', effect: 'kan' },
  52: { char: '土', effect: 'tri1' },
  53: { char: '𠂤', effect: 'tri2' },
  54: { char: '山', effect: 'tri3' },
  55: { char: '厂', effect: 'chang' },
  56: { char: '石', effect: 'hex' },
  57: { char: '玉', effect: 'jade' },
  58: { char: '金', effect: 'gold' },
  59: { char: '贝', effect: 'shell' },
  60: { char: '𡉅', effect: 'nautilus' },
  61: { char: '不', effect: 'sprout' },
  62: { char: '生', effect: 'seedling' },
  63: { char: '艹', effect: 'grass' },
  64: { char: '木', effect: 'branch' },
  65: { char: '片', effect: 'halfR' },
  66: { char: '干', effect: 'branchStretch' },
  67: { char: '禾', effect: 'wheat' },
  68: { char: '米', effect: 'riceGrain' },
  69: { char: '个', effect: 'bamboo' },
  70: { char: '虫', effect: 'bug' },
  71: { char: '牛', effect: 'ox' },
  72: { char: '龙', effect: 'dragon' },
  73: { char: '马', effect: 'horse' },
  74: { char: '羊', effect: 'sheep' },
  75: { char: '鸟', effect: 'bird' },
  76: { char: '犭', effect: 'dog' },
  77: { char: '𫧇', effect: 'beast' },
  78: { char: '甲', effect: 'armor' },
  79: { char: '习', effect: 'feather' },
  80: { char: '𠂆', effect: 'factory' },
  81: { char: '廿', effect: 'cornerLine' },
  82: { char: '幺', effect: 'silkThin' },
  83: { char: '乚', effect: 'silkThick' },
  84: { char: '𰀁', effect: 'spinFrame' },
  85: { char: '巾', effect: 'creamTri' },
  86: { char: '衣', effect: 'creamTrap' },
  87: { char: '冖', effect: 'capBall' },
  88: { char: '千', effect: 'rope' },
  89: { char: '力', effect: 'blade' },
  90: { char: '田', effect: 'riceEars' },
  91: { char: '用', effect: 'carveBottom' },
  92: { char: '勺', effect: 'carveLeft' },
  93: { char: '匕', effect: 'carveTR' },
  94: { char: '午', effect: 'quake' },
  95: { char: '凡', effect: 'insetEll' },
  96: { char: '皿', effect: 'bowl' },
  97: { char: '𠮛', effect: 'jar' },
  98: { char: '𠆢', effect: 'archKnob' },
  99: { char: '亠', effect: 'lid' },
  100: { char: '广', effect: 'changClean' },
  101: { char: '宀', effect: 'woodPlainTan' },
  102: { char: '冂', effect: 'woodPlainTan' },
  103: { char: '户', effect: 'changClean' },
  104: { char: '门', effect: 'doorOpen' },
  105: { char: '几', effect: 'woodPlain' },
  106: { char: '业', effect: 'pages' },
  107: { char: '𡆧', effect: 'smokeFlame' },
  108: { char: '囗', effect: 'stripedFrame' },
  109: { char: '车', effect: 'wheels' },
  110: { char: '彳', effect: 'tShape' },
  111: { char: '辶', effect: 'zou' },
  112: { char: '工', effect: 'gong' },
  113: { char: '丁', effect: 'ding' },
  114: { char: '册', effect: 'pages' },
  115: { char: '示', effect: 'tShape' },
  116: { char: '卜', effect: 'cracks' },
  117: { char: '㐅', effect: 'crackRays' },
  118: { char: '刀', effect: 'knifeArc' },
  119: { char: '斤', effect: 'knifeArc' },
  120: { char: '弋', effect: 'knifeArcUp' },
  121: { char: '𢆉', effect: 'knifeArc' },
  122: { char: '弓', effect: 'bowShot' },
  123: { char: '矢', effect: 'upTri' },
  124: { char: '丶', effect: 'plainEll' },
  125: { char: '一', effect: 'thickGrey' },
};

// ==== MERGE-FX-BEGIN （合并结果按表意部件配特效，已按 v10 部件代码重挂） ====
const mergeFx = {
  '016014': 'eye',
  '016063': 'eye',
  '016068': 'eye',
  '016075': 'eye',
  '016083': 'eye',
  '016088': 'eye',
  '016093': 'eye',
  '016111': 'eye',
  '016113': 'eye',
  '016117': 'eye',
  '017012': 'ear',
  '017018': 'ear',
  '017022': 'ear',
  '017032': 'ear',
  '017033': 'ear',
  '017045': 'ear',
  '018001': 'mouth',
  '018002': 'mouth',
  '018003': 'mouth',
  '018006': 'mouth',
  '018007': 'mouth',
  '018009': 'mouth',
  '018014': 'mouth',
  '018018': 'mouth',
  '018019': 'mouth',
  '018020': 'mouth',
  '018021': 'mouth',
  '018027': 'mouth',
  '018028': 'mouth',
  '018033': 'mouth',
  '018043': 'mouth',
  '018044': 'mouth',
  '018051': 'mouth',
  '018052': 'mouth',
  '018054': 'mouth',
  '018059': 'mouth',
  '018060': 'mouth',
  '018063': 'mouth',
  '018064': 'mouth',
  '018066': 'mouth',
  '018068': 'mouth',
  '018069': 'mouth',
  '018070': 'mouth',
  '018072': 'mouth',
  '018073': 'mouth',
  '018075': 'mouth',
  '018076': 'mouth',
  '018079': 'mouth',
  '018080': 'mouth',
  '018082': 'mouth',
  '018083': 'mouth',
  '018085': 'mouth',
  '018086': 'mouth',
  '018088': 'mouth',
  '018089': 'mouth',
  '018090': 'mouth',
  '018098': 'mouth',
  '018105': 'mouth',
  '018106': 'mouth',
  '018113': 'mouth',
  '018118': 'mouth',
  '018119': 'mouth',
  '018124': 'mouth',
  '020037': 'nose',
  '021020': 'hair',
  '021116': 'hair',
  '026108': 'knifeArc',
  '037003': 'heartbeat',
  '037006': 'heartbeat',
  '037009': 'heartbeat',
  '037019': 'heartbeat',
  '037022': 'heartbeat',
  '037033': 'heartbeat',
  '037041': 'heartbeat',
  '037046': 'heartbeat',
  '037047': 'heartbeat',
  '037056': 'heartbeat',
  '037061': 'heartbeat',
  '037062': 'heartbeat',
  '037063': 'heartbeat',
  '037066': 'heartbeat',
  '037072': 'heartbeat',
  '037075': 'heartbeat',
  '037083': 'heartbeat',
  '037084': 'heartbeat',
  '037093': 'heartbeat',
  '037098': 'heartbeat',
  '037099': 'heartbeat',
  '037118': 'heartbeat',
  '037123': 'heartbeat',
  '037124': 'heartbeat',
  '037125': 'heartbeat',
  '040041': 'sun',
  '041012': 'sun',
  '041014': 'sun',
  '041021': 'sun',
  '041023': 'sun',
  '041031': 'sun',
  '041033': 'sun',
  '041040': 'sun',
  '041041': 'sun',
  '041042': 'sun',
  '041046': 'sun',
  '041052': 'sun',
  '041055': 'sun',
  '041057': 'sun',
  '041062': 'sun',
  '041064': 'sun',
  '041066': 'sun',
  '041083': 'sun',
  '041087': 'sun',
  '041089': 'sun',
  '041099': 'sun',
  '041100': 'sun',
  '041106': 'sun',
  '041125': 'sun',
  '042089': 'cloud',
  '043074': 'wind',
  '043112': 'wind',
  '045009': 'flame',
  '045013': 'flame',
  '045014': 'flame',
  '045020': 'flame',
  '045023': 'flame',
  '045043': 'flame',
  '045045': 'flame',
  '045052': 'flame',
  '045054': 'flame',
  '045064': 'flame',
  '045066': 'flame',
  '045070': 'flame',
  '045089': 'flame',
  '045092': 'flame',
  '045107': 'flame',
  '045112': 'flame',
  '045113': 'flame',
  '045125': 'flame',
  '047013': 'rain',
  '047015': 'rain',
  '047021': 'rain',
  '047029': 'rain',
  '047055': 'rain',
  '047075': 'rain',
  '047090': 'rain',
  '048001': 'waterdrop',
  '048006': 'waterdrop',
  '048007': 'waterdrop',
  '048009': 'waterdrop',
  '048011': 'waterdrop',
  '048013': 'waterdrop',
  '048014': 'waterdrop',
  '048016': 'waterdrop',
  '048018': 'waterdrop',
  '048019': 'waterdrop',
  '048023': 'waterdrop',
  '048024': 'waterdrop',
  '048027': 'waterdrop',
  '048028': 'waterdrop',
  '048041': 'waterdrop',
  '048043': 'waterdrop',
  '048049': 'waterdrop',
  '048051': 'waterdrop',
  '048052': 'waterdrop',
  '048057': 'waterdrop',
  '048060': 'waterdrop',
  '048062': 'waterdrop',
  '048064': 'waterdrop',
  '048066': 'waterdrop',
  '048069': 'waterdrop',
  '048070': 'waterdrop',
  '048071': 'waterdrop',
  '048074': 'waterdrop',
  '048075': 'waterdrop',
  '048077': 'waterdrop',
  '048078': 'waterdrop',
  '048080': 'waterdrop',
  '048081': 'waterdrop',
  '048082': 'waterdrop',
  '048084': 'waterdrop',
  '048087': 'waterdrop',
  '048090': 'waterdrop',
  '048091': 'waterdrop',
  '048093': 'waterdrop',
  '048097': 'waterdrop',
  '048098': 'waterdrop',
  '048111': 'waterdrop',
  '048112': 'waterdrop',
  '048113': 'waterdrop',
  '048115': 'waterdrop',
  '048116': 'waterdrop',
  '048118': 'waterdrop',
  '048122': 'waterdrop',
  '048123': 'waterdrop',
  '049020': 'waterdrop',
  '049068': 'waterflow',
  '050003': 'frost',
  '050011': 'frost',
  '050041': 'frost',
  '050048': 'frost',
  '050073': 'frost',
  '050075': 'frost',
  '050083': 'frost',
  '050085': 'frost',
  '050099': 'frost',
  '050123': 'frost',
  '056009': 'hex',
  '056016': 'hex',
  '056020': 'hex',
  '056043': 'hex',
  '056048': 'hex',
  '056049': 'hex',
  '056063': 'hex',
  '056073': 'hex',
  '056075': 'hex',
  '056080': 'hex',
  '056081': 'hex',
  '056082': 'hex',
  '056084': 'hex',
  '056090': 'hex',
  '056091': 'hex',
  '056095': 'hex',
  '056100': 'hex',
  '057003': 'jade',
  '057016': 'jade',
  '057032': 'jade',
  '057048': 'jade',
  '057049': 'jade',
  '057054': 'jade',
  '057061': 'jade',
  '057064': 'jade',
  '057073': 'jade',
  '057080': 'jade',
  '057090': 'jade',
  '057093': 'jade',
  '057099': 'jade',
  '057116': 'jade',
  '057124': 'jade',
  '058003': 'gold',
  '058009': 'gold',
  '058011': 'gold',
  '058012': 'gold',
  '058014': 'gold',
  '058018': 'gold',
  '058040': 'gold',
  '058041': 'gold',
  '058043': 'gold',
  '058046': 'gold',
  '058055': 'gold',
  '058063': 'gold',
  '058071': 'gold',
  '058075': 'gold',
  '058078': 'gold',
  '058081': 'gold',
  '058085': 'gold',
  '058086': 'gold',
  '058088': 'gold',
  '058090': 'gold',
  '058092': 'gold',
  '058093': 'gold',
  '058097': 'gold',
  '058099': 'gold',
  '058113': 'gold',
  '058116': 'gold',
  '058120': 'gold',
  '058121': 'gold',
  '058123': 'gold',
  '059011': 'shell',
  '059014': 'shell',
  '059021': 'shell',
  '059055': 'shell',
  '059061': 'shell',
  '059067': 'shell',
  '059100': 'shell',
  '059107': 'shell',
  '059111': 'shell',
  '059116': 'shell',
  '059118': 'shell',
  '059120': 'shell',
  '063001': 'grass',
  '063011': 'grass',
  '063013': 'grass',
  '063014': 'grass',
  '063017': 'grass',
  '063037': 'grass',
  '063043': 'grass',
  '063060': 'grass',
  '063063': 'grass',
  '063064': 'grass',
  '063065': 'grass',
  '063066': 'grass',
  '063069': 'grass',
  '063070': 'grass',
  '063075': 'grass',
  '063079': 'grass',
  '063083': 'grass',
  '063085': 'grass',
  '063087': 'grass',
  '063089': 'grass',
  '063090': 'grass',
  '063092': 'grass',
  '063098': 'grass',
  '063099': 'grass',
  '063108': 'grass',
  '063111': 'grass',
  '063116': 'grass',
  '063117': 'grass',
  '063118': 'grass',
  '063119': 'grass',
  '064002': 'branch',
  '064007': 'branch',
  '064009': 'branch',
  '064011': 'branch',
  '064012': 'branch',
  '064016': 'branch',
  '064018': 'branch',
  '064021': 'branch',
  '064023': 'branch',
  '064027': 'branch',
  '064028': 'branch',
  '064031': 'branch',
  '064041': 'sun',
  '064045': 'branch',
  '064046': 'branch',
  '064049': 'branch',
  '064051': 'branch',
  '064052': 'branch',
  '064055': 'branch',
  '064057': 'branch',
  '064060': 'branch',
  '064061': 'branch',
  '064064': 'branch',
  '064066': 'branch',
  '064068': 'branch',
  '064074': 'branch',
  '064075': 'branch',
  '064076': 'branch',
  '064077': 'branch',
  '064089': 'branch',
  '064091': 'branch',
  '064093': 'branch',
  '064096': 'branch',
  '064097': 'branch',
  '064098': 'branch',
  '064105': 'branch',
  '064112': 'branch',
  '064113': 'branch',
  '064114': 'branch',
  '064115': 'branch',
  '064116': 'branch',
  '064117': 'branch',
  '064119': 'branch',
  '064120': 'branch',
  '064122': 'branch',
  '064124': 'branch',
  '064125': 'branch',
  '067002': 'wheat',
  '067003': 'wheat',
  '067009': 'wheat',
  '067011': 'wheat',
  '067015': 'wheat',
  '067018': 'wheat',
  '067023': 'wheat',
  '067036': 'wheat',
  '067041': 'wheat',
  '067043': 'wheat',
  '067045': 'wheat',
  '067066': 'wheat',
  '067075': 'wheat',
  '067085': 'wheat',
  '067087': 'wheat',
  '067090': 'wheat',
  '067092': 'wheat',
  '067099': 'wheat',
  '067105': 'wheat',
  '067118': 'wheat',
  '067123': 'wheat',
  '068002': 'riceGrain',
  '068006': 'riceGrain',
  '068007': 'riceGrain',
  '068015': 'riceGrain',
  '068018': 'riceGrain',
  '068047': 'riceGrain',
  '068084': 'riceGrain',
  '068092': 'riceGrain',
  '068093': 'riceGrain',
  '068116': 'riceGrain',
  '069001': 'bamboo',
  '069014': 'bamboo',
  '069021': 'bamboo',
  '069046': 'bamboo',
  '069062': 'bamboo',
  '069064': 'bamboo',
  '069066': 'bamboo',
  '069068': 'bamboo',
  '069072': 'bamboo',
  '069083': 'bamboo',
  '069090': 'bamboo',
  '069096': 'bamboo',
  '069097': 'bamboo',
  '069098': 'bamboo',
  '069099': 'bamboo',
  '069114': 'bamboo',
  '070001': 'bug',
  '070003': 'bug',
  '070011': 'bug',
  '070024': 'bug',
  '070041': 'bug',
  '070047': 'bug',
  '070053': 'bug',
  '070062': 'bug',
  '070064': 'bug',
  '070066': 'bug',
  '070073': 'bug',
  '070081': 'bug',
  '070091': 'bug',
  '070092': 'bug',
  '070097': 'bug',
  '070098': 'bug',
  '070108': 'bug',
  '070112': 'bug',
  '070114': 'bug',
  '070117': 'bug',
  '070122': 'bug',
  '074043': 'wind',
  '082001': 'silkThin',
  '082002': 'silkThin',
  '082007': 'silkThin',
  '082009': 'silkThin',
  '082013': 'silkThin',
  '082014': 'silkThin',
  '082018': 'silkThin',
  '082020': 'silkThin',
  '082042': 'silkThin',
  '082044': 'silkThin',
  '082052': 'silkThin',
  '082063': 'silkThin',
  '082068': 'silkThin',
  '082075': 'silkThin',
  '082078': 'silkThin',
  '082083': 'silkThin',
  '082084': 'silkThin',
  '082085': 'silkThin',
  '082088': 'silkThin',
  '082089': 'silkThin',
  '082090': 'silkThin',
  '082092': 'silkThin',
  '082093': 'silkThin',
  '082098': 'silkThin',
  '082107': 'silkThin',
  '082112': 'silkThin',
  '082114': 'silkThin',
  '082117': 'silkThin',
  '082118': 'silkThin',
  '082120': 'silkThin',
  '083041': 'sun',
  '085125': 'mouth',
  '109007': 'wheels',
  '109017': 'wheels',
  '109043': 'wheels',
  '109066': 'wheels',
  '109083': 'wheels',
  '109084': 'wheels',
  '109090': 'wheels',
  '109097': 'wheels',
  '109105': 'wheels',
  '109112': 'wheels',
  '109117': 'wheels',
  '109119': 'wheels',
  '112043': 'wind',
  '116021': 'hair',
  '118018': 'knifeArc',
  '122001': 'bowShot',
  '122021': 'bowShot',
  '122070': 'bowShot',
  '122080': 'bowShot',
  '122124': 'bowShot',
  '124018': 'mouth',
  '124037': 'heartbeat',
  '124057': 'jade',
  '124064': 'branch',
};
// ==== MERGE-FX-END




function findMerge(aId, bId) {
  const core = window.HanziCore;
  const hit = core && core.merge(aId, bId);
  if (!hit) return null;
  return {
    id: hit.id,
    char: core.plain(hit.tokens[0]),
    tokens: hit.tokens,
    effect: mergeFx[hit.id] || null,
  };
}

const app = document.getElementById('app');
const topArea = document.getElementById('topArea');
const dropZone = document.getElementById('dropZone');
const fxLayer = document.getElementById('fxLayer');

// =====================================================================
// 二、特效注册表（轻量：纯 DOM 小粒子 + CSS 关键帧，不用 gif / 视频）
//   start(block)  : 按下拖拽 / 常驻启动时触发（可加轮廓类等初始化）
//   update(block) : 拖拽移动 / 常驻间隔中持续触发（生成粒子）
//   stop(block)   : 松手 / 停止常驻时触发（清理）
// =====================================================================
const PALETTES = {
  flame:      ['#ff5722', '#ff9800', '#ffc107', '#ffeb3b'],
  lightning:  ['#a855f7', '#c084fc', '#7c3aed', '#e9d5ff'],
  lightburst: ['#ffffff', '#fde047', '#fbbf24'],
  frost:      ['#e0f2fe', '#bae6fd', '#ffffff'],
  moon:       ['#fff6d6', '#f5e6a8', '#ffffff'],
  sun:        ['#ff7a28', '#ffb13d', '#ffe08a'],
  cloud:      ['#ffffff', '#eceff1', '#e0f2fe'],
  wind:       ['#cfd8dc', '#eceff1', '#b0bec5'],
  rain:       ['#7dd3fc', '#38bdf8', '#bae6fd'],
  waterdrop:  ['#38bdf8', '#0ea5e9', '#7dd3fc'],
  waterflow:  ['#22d3ee', '#38bdf8', '#a5f3fc'],
  halo:       ['#fff7d6', '#ffe08a', '#ffffff', '#fde68a'],
  burstflame: ['#ff5722', '#ff7a1a', '#ffc107', '#ff3d00'],
  earth:      ['#8b6f47', '#a0825a', '#6b5335'],
  stone:      ['#9e9e9e', '#757575', '#bdbdbd'],
  jade:       ['#3fa67a', '#7fd6a8', '#b7e8cf'],
  goldfx:     ['#d4af37', '#f5d76e', '#fff1b8'],
  feather:    ['#ffffff', '#f1f5f9', '#e2e8f0'],
  factory:    ['#f59e0b', '#fbbf24', '#f97316'],
  reddot:     ['#ef4444', '#dc2626', '#f87171'],
  skin:       ['#d9a08a', '#c98a72', '#e8b8a4'],
  waveblue:   ['#93c5fd', '#bfdbfe', '#60a5fa'],
  organpink:  ['#c97b8a', '#ef6b6b', '#e89aa8'],
};
const MAX_PARTICLES = 40;
let particleCount = 0;

const pick = (arr) => arr[(Math.random() * arr.length) | 0];

function edgePoint(rect, side) {
  const r = Math.random();
  if (side === 'bottom') return { x: rect.left + r * rect.width, y: rect.bottom };
  if (side === 'top')    return { x: rect.left + r * rect.width, y: rect.top };
  if (side === 'left')   return { x: rect.left,  y: rect.top + r * rect.height };
  return { x: rect.right, y: rect.top + r * rect.height };
}
const randomSide = () => ['bottom', 'left', 'right', 'top'][(Math.random() * 4) | 0];

// 附加部件（角/爪/翅/腿/尾等）：随方块挂载，stop 时统一清理
function mountPart(block, cls, style) {
  const d = document.createElement('div');
  d.className = 'fx-app ' + cls;
  if (style) d.style.cssText = style;
  block.appendChild(d);
  return d;
}
function clearParts(block) {
  block.querySelectorAll('.fx-app').forEach((n) => n.remove());
}

// 「只有轮廓 + 静态附加部件」的通用特效：一次生成 start/update/stop
//   cls   : 方块轮廓类
//   parts : [[类名, 内联样式, 可选内部 HTML], ...] 挂载的附加部件
function shapeEffect(cls, parts = []) {
  return {
    start(block) {
      if (cls) block.classList.add(...cls.split(' '));
      parts.forEach(([cn, st, html]) => {
        const d = mountPart(block, cn, st);
        if (html) d.innerHTML = html;
      });
    },
    update() {},
    stop(block) {
      if (cls) block.classList.remove(...cls.split(' '));
      clearParts(block);
    },
  };
}

// 通用粒子生成器
function spawnParticle(rect, appRect, o) {
  if (particleCount >= MAX_PARTICLES) return;
  const p = document.createElement('div');
  p.className = 'fx-particle ' + o.cls;
  const w = Array.isArray(o.size) ? o.size[0] : o.size;
  const h = Array.isArray(o.size) ? o.size[1] : o.size;
  p.style.width = `${w}px`;
  p.style.height = `${h}px`;
  p.style.left = `${o.x - appRect.left - w / 2}px`;
  p.style.top = `${o.y - appRect.top - h / 2}px`;
  if (o.color) p.style.background = o.color;
  if (o.radius) p.style.borderRadius = o.radius;
  if (o.dx !== undefined) p.style.setProperty('--dx', `${o.dx}px`);
  if (o.dy !== undefined) p.style.setProperty('--dy', `${o.dy}px`);
  if (o.dist !== undefined) p.style.setProperty('--dist', `${o.dist}px`);
  if (o.rot !== undefined) p.style.setProperty('--rot', `${o.rot}deg`);
  p.style.animationDuration = `${o.duration}s`;
  fxLayer.appendChild(p);
  particleCount++;
  p.addEventListener('animationend', () => {
    p.remove();
    particleCount--;
  });
}

const effects = {
  // 火焰：下沿与两侧向上飘散的小火花
  flame: {
    start() {},
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      for (let i = 0; i < 2; i++) {
        const side = Math.random() < 0.6 ? 'bottom' : (Math.random() < 0.5 ? 'left' : 'right');
        const pt = edgePoint(rect, side);
        spawnParticle(rect, appRect, {
          cls: 'fx-flame', x: pt.x, y: pt.y, size: 4 + Math.random() * 5,
          color: pick(PALETTES.flame),
          dx: (Math.random() - 0.5) * 24, dy: -(18 + Math.random() * 26),
          duration: 0.45 + Math.random() * 0.3,
        });
      }
    },
    stop() {},
  },

  // 紫色闪电
  lightning: {
    start() {},
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      for (let i = 0; i < 2; i++) {
        const pt = edgePoint(rect, randomSide());
        spawnParticle(rect, appRect, {
          cls: 'fx-dart', x: pt.x, y: pt.y, size: 3 + Math.random() * 3,
          color: pick(PALETTES.lightning),
          dx: (Math.random() - 0.5) * 30, dy: (Math.random() - 0.5) * 20,
          duration: 0.22 + Math.random() * 0.18,
        });
      }
      if (Math.random() < 0.25) {
        const pt = edgePoint(rect, randomSide());
        spawnParticle(rect, appRect, {
          cls: 'fx-bolt', x: pt.x, y: pt.y, size: [6, 26],
          color: pick(PALETTES.lightning),
          duration: 0.25,
        });
      }
    },
    stop() {},
  },

  // 光线发散：从中心向四周放射细线
  lightburst: {
    start() {},
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      for (let i = 0; i < 2; i++) {
        spawnParticle(rect, appRect, {
          cls: 'fx-ray', x: cx, y: cy, size: [18, 2],
          color: pick(PALETTES.lightburst),
          rot: Math.random() * 360, dist: 24 + Math.random() * 18,
          duration: 0.5 + Math.random() * 0.2,
        });
      }
    },
    stop() {},
  },

  // 月：右半圆轮廓 + 淡黄白光晕
  moon: {
    start(block) { block.classList.add('shape-moon'); },
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      const pt = edgePoint(rect, randomSide());
      spawnParticle(rect, appRect, {
        cls: 'fx-glow', x: pt.x, y: pt.y, size: 3 + Math.random() * 3,
        color: pick(PALETTES.moon),
        dx: (Math.random() - 0.5) * 14, dy: -(8 + Math.random() * 10),
        duration: 0.8 + Math.random() * 0.3,
      });
    },
    stop(block) { block.classList.remove('shape-moon'); },
  },

  // 日：全圆轮廓 + 橙红黄光晕
  sun: {
    start(block) { block.classList.add('shape-sun'); },
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      for (let i = 0; i < 2; i++) {
        const ang = Math.random() * Math.PI * 2;
        spawnParticle(rect, appRect, {
          cls: 'fx-glow', x: cx, y: cy, size: 3 + Math.random() * 3,
          color: pick(PALETTES.sun),
          dx: Math.cos(ang) * 16, dy: Math.sin(ang) * 16,
          duration: 0.6 + Math.random() * 0.3,
        });
      }
    },
    stop(block) { block.classList.remove('shape-sun'); },
  },

  // 云：上半圆轮廓 + 向上白絮
  cloud: {
    start(block) { block.classList.add('shape-cloud'); },
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      for (let i = 0; i < 2; i++) {
        const pt = edgePoint(rect, 'top');
        spawnParticle(rect, appRect, {
          cls: 'fx-fluff', x: pt.x, y: pt.y, size: 5 + Math.random() * 5,
          color: pick(PALETTES.cloud), radius: '50%',
          dx: (Math.random() - 0.5) * 10, dy: -(14 + Math.random() * 12),
          duration: 1.0 + Math.random() * 0.3,
        });
      }
    },
    stop(block) { block.classList.remove('shape-cloud'); },
  },

  // 气：风线横扫
  wind: {
    start() {},
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      for (let i = 0; i < 2; i++) {
        const y = rect.top + Math.random() * rect.height;
        const x = rect.left + rect.width / 2;
        spawnParticle(rect, appRect, {
          cls: 'fx-wind', x, y, size: [16 + Math.random() * 10, 1.5],
          color: pick(PALETTES.wind),
          dx: (Math.random() < 0.5 ? -1 : 1) * 14,
          duration: 0.8 + Math.random() * 0.3,
        });
      }
    },
    stop() {},
  },

  // 雨：细线垂直下落
  rain: {
    start() {},
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      for (let i = 0; i < 2; i++) {
        const x = rect.left + Math.random() * rect.width;
        spawnParticle(rect, appRect, {
          cls: 'fx-rain', x, y: rect.top, size: [1, 12 + Math.random() * 6],
          color: pick(PALETTES.rain),
          dy: rect.height + 10,
          duration: 0.6 + Math.random() * 0.2,
        });
      }
    },
    stop() {},
  },

  // 水：水滴落下
  waterdrop: {
    start() {},
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      for (let i = 0; i < 2; i++) {
        const pt = edgePoint(rect, 'bottom');
        spawnParticle(rect, appRect, {
          cls: 'fx-drop', x: pt.x, y: pt.y, size: 3 + Math.random() * 3,
          color: pick(PALETTES.waterdrop),
          radius: '50% 50% 50% 50% / 60% 60% 40% 40%',
          dx: (Math.random() - 0.5) * 6, dy: 20 + Math.random() * 16,
          duration: 0.5 + Math.random() * 0.25,
        });
      }
    },
    stop() {},
  },

  // 巛：水流右行
  waterflow: {
    start() {},
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      for (let i = 0; i < 2; i++) {
        const y = rect.top + Math.random() * rect.height;
        spawnParticle(rect, appRect, {
          cls: 'fx-flow', x: rect.left, y, size: [12 + Math.random() * 8, 1.5],
          color: pick(PALETTES.waterflow),
          dx: rect.width + 10,
          duration: 0.7 + Math.random() * 0.2,
        });
      }
    },
    stop() {},
  },

  // 结冰：冰晶闪烁
  frost: {
    start() {},
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      for (let i = 0; i < 2; i++) {
        const pt = edgePoint(rect, randomSide());
        spawnParticle(rect, appRect, {
          cls: 'fx-ice', x: pt.x, y: pt.y, size: 3 + Math.random() * 3,
          color: pick(PALETTES.frost),
          rot: 45,
          duration: 0.9 + Math.random() * 0.3,
        });
      }
    },
    stop() {},
  },

  // 明：光晕向四周柔和发散
  halo: {
    start() {},
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      for (let i = 0; i < 2; i++) {
        const ang = Math.random() * Math.PI * 2;
        spawnParticle(rect, appRect, {
          cls: 'fx-glow', x: cx, y: cy, size: 3 + Math.random() * 3,
          color: pick(PALETTES.halo),
          dx: Math.cos(ang) * 22, dy: Math.sin(ang) * 22,
          duration: 0.7 + Math.random() * 0.3,
        });
      }
    },
    stop() {},
  },

  // 炎：火焰朝四周爆发冒出
  burstflame: {
    start() {},
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      for (let i = 0; i < 2; i++) {
        const ang = Math.random() * Math.PI * 2;
        const d = 14 + Math.random() * 14;
        spawnParticle(rect, appRect, {
          cls: 'fx-flame', x: cx, y: cy, size: 4 + Math.random() * 4,
          color: pick(PALETTES.burstflame),
          dx: Math.cos(ang) * d, dy: Math.sin(ang) * d,
          duration: 0.45 + Math.random() * 0.25,
        });
      }
    },
    stop() {},
  },

  // 凵：上边框开口（缺口），左右下保留；顶部浮起深色小块模拟缺口出现
  kan: {
    start(block) { block.classList.add('shape-kan'); },
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      if (Math.random() < 0.4) {
        const pt = edgePoint(rect, 'top');
        spawnParticle(rect, appRect, {
          cls: 'fx-notch', x: pt.x, y: pt.y, size: [rect.width * 0.7, 4],
          duration: 0.7,
        });
      }
    },
    stop(block) { block.classList.remove('shape-kan'); },
  },

  // 土：土色单三角形
  tri1: {
    start(block) { block.classList.add('shape-tri1'); },
    update() {},
    stop(block) { block.classList.remove('shape-tri1'); },
  },

  // 𠂤：土色两个拼接三角形（菱形）
  tri2: {
    start(block) { block.classList.add('shape-tri2'); },
    update() {},
    stop(block) { block.classList.remove('shape-tri2'); },
  },

  // 山：土色三个拼接三角形（山峰）
  tri3: {
    start(block) { block.classList.add('shape-tri3'); },
    update() {},
    stop(block) { block.classList.remove('shape-tri3'); },
  },

  // 厂：右、下边框消失，偶尔小石头从上边框掉下
  chang: {
    start(block) { block.classList.add('shape-chang'); },
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      if (Math.random() < 0.5) {
        const pt = edgePoint(rect, 'top');
        spawnParticle(rect, appRect, {
          cls: 'fx-drop', x: pt.x, y: pt.y, size: 2 + Math.random() * 2,
          color: pick(PALETTES.stone),
          dx: (Math.random() - 0.5) * 6, dy: 18 + Math.random() * 14,
          duration: 0.5 + Math.random() * 0.25,
        });
      }
    },
    stop(block) { block.classList.remove('shape-chang'); },
  },

  // 石：灰色六边形，边缘闪动灰色细短线
  hex: {
    start(block) { block.classList.add('shape-hex'); },
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      const pt = edgePoint(rect, randomSide());
      spawnParticle(rect, appRect, {
        cls: 'fx-flow', x: pt.x, y: pt.y, size: [10, 1],
        color: pick(PALETTES.stone),
        dx: (Math.random() - 0.5) * 12,
        duration: 0.35 + Math.random() * 0.2,
      });
    },
    stop(block) { block.classList.remove('shape-hex'); },
  },

  // 玉：玉绿色边框，微微绿光浮现
  jade: {
    start(block) { block.classList.add('shape-jade'); },
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      const pt = edgePoint(rect, randomSide());
      spawnParticle(rect, appRect, {
        cls: 'fx-glow', x: pt.x, y: pt.y, size: 2 + Math.random() * 2,
        color: pick(PALETTES.jade),
        dx: (Math.random() - 0.5) * 12, dy: -(6 + Math.random() * 8),
        duration: 0.8 + Math.random() * 0.3,
      });
    },
    stop(block) { block.classList.remove('shape-jade'); },
  },

  // 金：金色边框，边缘金色光点浮现（不用光线）
  gold: {
    start(block) { block.classList.add('shape-gold'); },
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      const pt = edgePoint(rect, randomSide());
      spawnParticle(rect, appRect, {
        cls: 'fx-glow', x: pt.x, y: pt.y, size: 2 + Math.random() * 2,
        color: pick(PALETTES.goldfx),
        dx: (Math.random() - 0.5) * 10, dy: -(6 + Math.random() * 8),
        duration: 0.6 + Math.random() * 0.2,
      });
    },
    stop(block) { block.classList.remove('shape-gold'); },
  },

  // 贝：粉色开口向下扇贝
  shell: {
    start(block) { block.classList.add('shape-shell'); },
    update() {},
    stop(block) { block.classList.remove('shape-shell'); },
  },

  // 𡉅：海螺壳轮廓，底部声音波纹向外扩散
  nautilus: {
    start(block) { block.classList.add('shape-nautilus'); },
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      spawnParticle(rect, appRect, {
        cls: 'fx-ripple', x: cx, y: rect.bottom, size: [10, 10],
        duration: 0.9,
      });
    },
    stop(block) { block.classList.remove('shape-nautilus'); },
  },

  // 70 虫：上下半圆胶囊，顶部两只闪动小黑点（眼睛）
  bug: {
    start(block) {
      block.classList.add('shape-bug');
      mountPart(block, 'bug-eye', 'left:7px;top:6px;');
      mountPart(block, 'bug-eye', 'right:7px;top:6px;');
    },
    update() {},
    stop(block) { block.classList.remove('shape-bug'); clearParts(block); },
  },

  // 71 牛：顶部一对牛角，反复顶起 / 降下
  ox: {
    start(block) {
      block.classList.add('shape-ox');
      mountPart(block, 'ox-horn', 'left:3px;top:-6px;');
      mountPart(block, 'ox-horn ox-horn-r', 'right:3px;top:-6px;');
    },
    update() {},
    stop(block) { block.classList.remove('shape-ox'); clearParts(block); },
  },

  // 72 龙：龙头在上、龙尾在下，左右各两支龙爪摆动
  dragon: {
    start(block) {
      block.classList.add('shape-dragon');
      mountPart(block, 'dg-head', '');
      mountPart(block, 'dg-tail', '');
      mountPart(block, 'dg-claw', 'left:-5px;top:10px;');
      mountPart(block, 'dg-claw', 'left:-5px;top:28px;');
      mountPart(block, 'dg-claw dg-claw-r', 'right:-5px;top:10px;');
      mountPart(block, 'dg-claw dg-claw-r', 'right:-5px;top:28px;');
    },
    update() {},
    stop(block) { block.classList.remove('shape-dragon'); clearParts(block); },
  },

  // 73 马：右上角连通 L 形马鬃，下方马尾摆动
  horse: {
    start(block) {
      block.classList.add('shape-horse');
      mountPart(block, 'hs-mane', '');
      mountPart(block, 'hs-tail', '');
    },
    update() {},
    stop(block) { block.classList.remove('shape-horse'); clearParts(block); },
  },

  // 74 羊：顶部一对盘状羊角，反复顶起 / 降下
  sheep: {
    start(block) {
      block.classList.add('shape-sheep');
      mountPart(block, 'shp-horn', 'left:3px;top:-6px;');
      mountPart(block, 'shp-horn shp-horn-r', 'right:3px;top:-6px;');
    },
    update() {},
    stop(block) { block.classList.remove('shape-sheep'); clearParts(block); },
  },

  // 75 鸟：左右一对翅膀扇动
  bird: {
    start(block) {
      block.classList.add('shape-bird');
      mountPart(block, 'bd-wing', 'left:-9px;top:12px;');
      mountPart(block, 'bd-wing bd-wing-r', 'right:-9px;top:12px;');
    },
    update() {},
    stop(block) { block.classList.remove('shape-bird'); clearParts(block); },
  },

  // 76 犭：顶部突出舌头的狗嘴，反复顶起 / 降下
  dog: {
    start(block) {
      block.classList.add('shape-dog');
      mountPart(block, 'dg-mouth', '');
      mountPart(block, 'dg-tongue', '');
    },
    update() {},
    stop(block) { block.classList.remove('shape-dog'); clearParts(block); },
  },

  // 77 𫧇：下方四只兽腿跑动
  beast: {
    start(block) {
      block.classList.add('shape-beast');
      mountPart(block, 'bs-leg', 'left:4px;bottom:-7px;');
      mountPart(block, 'bs-leg bs-leg-2', 'left:11px;bottom:-7px;');
      mountPart(block, 'bs-leg bs-leg-3', 'right:11px;bottom:-7px;');
      mountPart(block, 'bs-leg bs-leg-4', 'right:4px;bottom:-7px;');
    },
    update() {},
    stop(block) { block.classList.remove('shape-beast'); clearParts(block); },
  },

  // 78 甲：六角菱状，表面高亮闪动
  armor: {
    start(block) {
      block.classList.add('shape-armor');
      mountPart(block, 'ar-flash', '');
    },
    update() {},
    stop(block) { block.classList.remove('shape-armor'); clearParts(block); },
  },

  // 79 习：周围白色羽毛飘落
  feather: {
    start(block) { block.classList.add('shape-feather'); },
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      const side = Math.random() < 0.5 ? 'left' : 'right';
      const pt = edgePoint(rect, side);
      spawnParticle(rect, appRect, {
        cls: 'fx-feather', x: pt.x, y: rect.top + Math.random() * rect.height * 0.4,
        size: [6, 9],
        color: pick(PALETTES.feather),
        dx: (Math.random() - 0.5) * 16, dy: 18 + Math.random() * 12,
        duration: 1.4 + Math.random() * 0.5,
      });
    },
    stop(block) { block.classList.remove('shape-feather'); },
  },

  // 80 𠂆：同 55 厂缺口，橙黄色；落下红色点状
  factory: {
    start(block) { block.classList.add('shape-factory'); },
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      if (Math.random() < 0.5) {
        const pt = edgePoint(rect, 'top');
        spawnParticle(rect, appRect, {
          cls: 'fx-drop', x: pt.x, y: pt.y, size: 2 + Math.random() * 2,
          color: pick(PALETTES.reddot),
          dx: (Math.random() - 0.5) * 6, dy: 18 + Math.random() * 14,
          duration: 0.5 + Math.random() * 0.25,
        });
      }
    },
    stop(block) { block.classList.remove('shape-factory'); },
  },

  // 16 目：上方一只大眼睛眨动（黑圆里有白眼）
  eye: {
    start(block) { mountPart(block, 'eye-ball', ''); },
    update() {},
    stop(block) { clearParts(block); },
  },

  // 17 耳：双半圆耳朵，声波从耳朵上方缓慢进入耳内
  ear: {
    start(block) { mountPart(block, 'ear', ''); mountPart(block, 'ear-lobe', ''); },
    update(block) {
      if (Math.random() > 0.45) return;          // 降低发射频率
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      spawnParticle(rect, appRect, {
        cls: 'fx-wave fx-wave-slow', x: cx, y: rect.top - 15, size: [11, 11],
        color: pick(PALETTES.waveblue), dx: 0, dy: 15,
        duration: 2.0,
      });
    },
    stop(block) { clearParts(block); },
  },

  // 18 口：张嘴在大嘴上（向下含舌头），声波从嘴里缓慢朝上发出
  mouth: {
    start(block) { mountPart(block, 'org-mouth', ''); },
    update(block) {
      if (Math.random() > 0.45) return;
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const my = rect.top + 5;                   // 嘴的位置（方块顶部内侧）
      spawnParticle(rect, appRect, {
        cls: 'fx-wave fx-wave-slow', x: cx, y: my, size: [10, 10],
        color: pick(PALETTES.waveblue), dx: (Math.random() - 0.5) * 5, dy: -18,
        duration: 2.0,
      });
    },
    stop(block) { clearParts(block); },
  },

  // 19 舌：上方大舌头摆动
  tongue2: {
    start(block) { mountPart(block, 'tongue-big', ''); },
    update() {},
    stop(block) { clearParts(block); },
  },

  // 20 自：尖头朝下的圆角三角鼻子，两个鼻孔向上出气
  nose: {
    start(block) { mountPart(block, 'nose', ''); },
    update(block) {
      if (Math.random() > 0.5) return;
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const off = Math.random() < 0.5 ? -3 : 3;  // 两个鼻孔交替
      spawnParticle(rect, appRect, {
        cls: 'fx-puff', x: cx + off, y: rect.top - 2, size: 3 + Math.random() * 2,
        color: '#ffffff',
        dx: off * 0.6, dy: -9 - Math.random() * 4,
        duration: 0.9,
      });
    },
    stop(block) { clearParts(block); },
  },

  // 21 彡：上方头发飘动
  hair: {
    start(block) {
      mountPart(block, 'hair-strand', 'left:5px;');
      mountPart(block, 'hair-strand', 'left:11px;');
      mountPart(block, 'hair-strand', 'left:17px;');
    },
    update() {},
    stop(block) { clearParts(block); },
  },

  // 22 囟：方块上部变半圆，大脑位于方块上部并由小变大
  brain: {
    start(block) {
      block.classList.add('shape-brain');
      mountPart(block, 'brain', '');
    },
    update() {},
    stop(block) { block.classList.remove('shape-brain'); clearParts(block); },
  },

  // 23 臼：内陷
  socket: {
    start(block) { block.classList.add('shape-socket'); },
    update() {},
    stop(block) { block.classList.remove('shape-socket'); },
  },

  // 24 亾：方块上方一颗带牙根的牙齿
  teeth: {
    start(block) { mountPart(block, 'tooth', ''); },
    update() {},
    stop(block) { clearParts(block); },
  },

  // =====================================================================
  // 「人」区域 1–15：肤色形体 + 手足
  // =====================================================================

  // 1 己：椭圆肤色边框
  skinEll: shapeEffect('shape-skin-ell'),

  // 1 己：椭圆压扁成正圆再弹回
  skinEllPulse: shapeEffect('shape-skin-ell shape-pulse'),

  // 2 子：顶部两根晃动短毛 + 左右边框肤色手挥动
  child: shapeEffect('shape-skin-rect', [
    ['sk-hair-short', 'left:9px;top:-7px;'],
    ['sk-hair-short', 'left:15px;top:-7px;animation-delay:.28s;'],
    ['sk-hand sk-wave', 'left:-8px;top:15px;transform-origin:right center;'],
    ['sk-hand sk-wave', 'right:-8px;top:15px;transform-origin:left center;animation-delay:.4s;'],
  ]),

  // 3 儿：底部左侧紧贴两只手、右侧紧贴两只脚，交替爬行（手脚一眼能分开）
  crawl: shapeEffect('shape-skin-rect', [
    ['sk-hand sk-crawl', 'left:-3px;bottom:-7px;width:6px;height:8px;',
      '<i style="position:absolute;left:1px;top:-2px;width:1px;height:3px;background:#d9a08a;border-radius:1px"></i>'
      + '<i style="position:absolute;left:3px;top:-2.5px;width:1px;height:3px;background:#d9a08a;border-radius:1px"></i>'],
    ['sk-hand sk-crawl', 'left:4px;bottom:-8px;width:6px;height:8px;animation-delay:.4s;',
      '<i style="position:absolute;left:1px;top:-2px;width:1px;height:3px;background:#d9a08a;border-radius:1px"></i>'
      + '<i style="position:absolute;left:3px;top:-2.5px;width:1px;height:3px;background:#d9a08a;border-radius:1px"></i>'],
    ['sk-foot sk-crawl', 'right:4px;bottom:-6px;width:7px;animation-delay:.2s;'],
    ['sk-foot sk-crawl', 'right:-3px;bottom:-6px;width:7px;animation-delay:.6s;'],
  ]),

  // 4 人：圆角三角形边框，底部两只脚交替抬起（站起来）
  stand: shapeEffect('shape-skin-tri', [
    ['sk-foot sk-stand', 'left:4px;bottom:-5px;'],
    ['sk-foot sk-stand', 'right:4px;bottom:-5px;animation-delay:.5s;'],
  ]),

  // 5 亻：肤色圆角三角形边框
  triSkin: shapeEffect('shape-skin-tri'),

  // 6 大：三角框，左右手 + 底部两只脚同时展开（无错拍）
  reach: shapeEffect('shape-skin-tri', [
    ['sk-hand sk-stretch-x', 'left:4px;top:19px;transform-origin:right center;'],
    ['sk-hand sk-stretch-x', 'right:4px;top:19px;transform-origin:left center;'],
    ['sk-foot sk-stretch-y', 'left:4px;bottom:-5px;transform-origin:top center;'],
    ['sk-foot sk-stretch-y', 'right:4px;bottom:-5px;transform-origin:top center;'],
  ]),

  // 7 亣：三角框，双脚不动，双手不断上下晃动
  handsShake: shapeEffect('shape-skin-tri', [
    ['sk-foot', 'left:4px;bottom:-5px;'],
    ['sk-foot', 'right:4px;bottom:-5px;'],
    ['sk-hand sk-bob', 'left:4px;top:18px;'],
    ['sk-hand sk-bob', 'right:4px;top:18px;animation-delay:.35s;'],
  ]),

  // 8 夭：肤色椭圆边框，四肢不断扭动
  ovalTwist: shapeEffect('shape-skin-ell', [
    ['sk-hand sk-twist', 'left:-7px;top:13px;'],
    ['sk-hand sk-twist', 'right:-7px;top:13px;animation-delay:.5s;'],
    ['sk-foot sk-twist', 'left:3px;bottom:-4px;'],
    ['sk-foot sk-twist', 'right:3px;bottom:-4px;animation-delay:.5s;'],
  ]),

  // 9 小：三角框，两只手同时伸出、同时缩小消失
  handsFade: shapeEffect('shape-skin-tri', [
    ['sk-hand sk-shrink', 'left:4px;top:19px;'],
    ['sk-hand sk-shrink', 'right:4px;top:19px;'],
  ]),

  // 10 尸：同 55 厂 的右下缺口，肉色边框，不掉小石头
  skinNotch: shapeEffect('shape-skin-notch'),

  // 11 厶：肉色圆角三角形边框
  triFlesh: shapeEffect('shape-skin-tri shape-flesh'),

  // 12 / 13 㔾 / 勹𠂉：椭圆肤色
  ovalFlesh: shapeEffect('shape-skin-ell shape-flesh'),

  // 14 耂：三角框 + 顶部晃动的白色毛发
  whiteHair: shapeEffect('shape-skin-tri no-edge', [
    ['sk-hair-white', 'left:10px;top:-8px;'],
    ['sk-hair-white', 'left:14px;top:-9px;animation-delay:.2s;'],
    ['sk-hair-white', 'left:18px;top:-8px;animation-delay:.4s;'],
  ]),

  // 15 女：肉色沙漏型边框
  hourglass: shapeEffect('shape-skin-hg shape-flesh no-edge'),

  // =====================================================================
  // 「身」区域 25–39：手 / 足 / 心 / 骨 / 肉
  // =====================================================================

  // 25 手：顶部一只五指晃动的掌
  hand5: shapeEffect('shape-skin-rect', [
    ['sk-hand5', 'left:8px;top:-16px;',
      '<i class="palm"></i>'
      + '<i class="sk-finger" style="left:1px;height:6px"></i>'
      + '<i class="sk-finger" style="left:3.6px;height:8px"></i>'
      + '<i class="sk-finger" style="left:6.2px;height:8.5px"></i>'
      + '<i class="sk-finger" style="left:8.8px;height:7.5px"></i>'
      + '<i class="sk-finger" style="left:11.4px;height:6px"></i>'],
  ]),

  // 26 龵：顶部朝右的手掌
  palmRight: shapeEffect('shape-skin-rect', [
    ['sk-hand-r', 'left:11px;top:-12px;',
      '<i class="palm"></i>'
      + '<i class="sk-finger" style="top:1px;width:9px"></i>'
      + '<i class="sk-finger" style="top:4px;width:11px"></i>'
      + '<i class="sk-finger" style="top:7px;width:10px"></i>'
      + '<i class="sk-finger" style="top:10px;width:8px"></i>'],
  ]),

  // 27 又：顶部一只朝左的手掌（26 龵 的镜像）
  handStick: shapeEffect('shape-skin-rect', [
    ['sk-hand-r', 'left:9px;top:-12px;scale:-1 1;',
      '<i class="palm"></i>'
      + '<i class="sk-finger" style="top:1px;width:9px"></i>'
      + '<i class="sk-finger" style="top:4px;width:11px"></i>'
      + '<i class="sk-finger" style="top:7px;width:10px"></i>'
      + '<i class="sk-finger" style="top:10px;width:8px"></i>'],
  ]),

  // 28 乆：三角框 + 底部两只脚，左上角气体向外发散
  footGas: {
    start(block) {
      block.classList.add('shape-skin-tri');
      mountPart(block, 'sk-foot sk-stand', 'left:4px;bottom:-5px;');
      mountPart(block, 'sk-foot sk-stand', 'right:4px;bottom:-5px;animation-delay:.5s;');
    },
    update(block) {
      if (Math.random() > 0.34) return;
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      spawnParticle(rect, appRect, {
        cls: 'fx-fluff', x: rect.left + 2, y: rect.top + 5,
        size: 4 + Math.random() * 3,
        color: '#eceff1',
        dx: -(9 + Math.random() * 12), dy: -(8 + Math.random() * 10),
        duration: 1.2,
      });
    },
    stop(block) { block.classList.remove('shape-skin-tri'); clearParts(block); },
  },

  // 29 彐：左边框向左展开的拳头（从右往左伸展）
  fistRight: shapeEffect('shape-skin-rect', [
    ['sk-hand sk-fist sk-extend-l', 'left:-3px;top:18px;scale:-1 1;',
      '<i style="position:absolute;left:1px;top:2px;width:1.2px;height:5px;background:#c98a72;border-radius:1px"></i>'
      + '<i style="position:absolute;left:3px;top:1.5px;width:1.2px;height:6px;background:#c98a72;border-radius:1px"></i>'
      + '<i style="position:absolute;left:5px;top:2px;width:1.2px;height:5px;background:#c98a72;border-radius:1px"></i>'],
  ]),

  // 30 爪：下边框朝下展开的五指掌（同 25 手，但翻转向下）
  grabDown: shapeEffect('shape-skin-rect', [
    ['sk-hand5', 'left:8px;bottom:-19px;scale:1 -1;',
      '<i class="palm"></i>'
      + '<i class="sk-finger" style="left:1px;height:6px"></i>'
      + '<i class="sk-finger" style="left:3.6px;height:8px"></i>'
      + '<i class="sk-finger" style="left:6.2px;height:8.5px"></i>'
      + '<i class="sk-finger" style="left:8.8px;height:7.5px"></i>'
      + '<i class="sk-finger" style="left:11.4px;height:6px"></i>'],
  ]),

  // 31 寸：左边框向左伸出捏合的手
  pinchLeft: shapeEffect('shape-skin-rect', [
    ['sk-hand sk-reach-l', 'left:-8px;top:19px;width:6px;height:7px;border-radius:50% 50% 50% 50% / 60% 60% 40% 40%;transform-origin:right center;',
      '<i style="position:absolute;left:-2px;top:0.5px;width:3px;height:1.4px;background:#d9a08a;border-radius:2px"></i>'
      + '<i style="position:absolute;left:-2px;top:4.5px;width:3px;height:1.4px;background:#d9a08a;border-radius:2px"></i>'],
  ]),

  // 32 廾：上边框两只手同时向上拉伸、抬起
  liftHands: shapeEffect('shape-skin-rect', [
    ['sk-hand sk-up', 'left:5px;top:-9px;'],
    ['sk-hand sk-up', 'right:5px;top:-9px;'],
  ]),

  // 33 止：上边框伸出 5 个脚趾头
  toesTop: shapeEffect('shape-skin-rect', [
    ['sk-toe', 'left:4px;top:-4px;'],
    ['sk-toe', 'left:9px;top:-5px;animation-delay:.15s;'],
    ['sk-toe', 'left:14px;top:-5px;animation-delay:.3s;'],
    ['sk-toe', 'left:19px;top:-4px;animation-delay:.45s;'],
    ['sk-toe', 'left:23px;top:-3px;animation-delay:.6s;'],
  ]),

  // 34 𰆊：下边框出现一个脚印
  footprint: shapeEffect('shape-skin-rect', [
    ['sk-print', 'left:8px;bottom:-10px;',
      '<i class="sole"></i>'
      + '<i class="toe" style="left:2px;top:3px"></i>'
      + '<i class="toe" style="left:5.5px;top:1px"></i>'
      + '<i class="toe" style="left:9px;top:2px"></i>'
      + '<i class="toe" style="left:11.5px;top:4.5px"></i>'
      + '<i class="toe" style="left:1px;top:6px"></i>'],
  ]),

  // 35 夊：下边框伸出 5 个脚趾头
  toesBottom: shapeEffect('shape-skin-rect', [
    ['sk-toe', 'left:4px;bottom:-4px;'],
    ['sk-toe', 'left:9px;bottom:-5px;animation-delay:.15s;'],
    ['sk-toe', 'left:14px;bottom:-5px;animation-delay:.3s;'],
    ['sk-toe', 'left:19px;bottom:-4px;animation-delay:.45s;'],
    ['sk-toe', 'left:23px;bottom:-3px;animation-delay:.6s;'],
  ]),

  // 36 乃：两个拼合的圆，从右边框向右喷射白色乳汁
  twoCircles: {
    start(block) { block.classList.add('shape-two-circ'); },
    update(block) {
      if (Math.random() > 0.38) return;
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      spawnParticle(rect, appRect, {
        cls: 'fx-rain',
        x: rect.right - 2,
        y: rect.top + rect.height * (0.22 + Math.random() * 0.56),
        size: [8, 1.5],
        color: '#ffffff',
        dx: 12 + Math.random() * 10, dy: 0,
        duration: 0.5,
      });
    },
    stop(block) { block.classList.remove('shape-two-circ'); },
  },

  // 37 心：心形暗红粗边框，像心跳一样搏动
  heartbeat: shapeEffect('shape-heart'),

  // 38 冎：骨头形状（泛光已去掉）
  bone: shapeEffect('shape-bone', [
    ['bone-knob', 'left:5px;top:1px;'],
    ['bone-knob', 'right:5px;top:1px;'],
    ['bone-knob', 'left:5px;bottom:1px;'],
    ['bone-knob', 'right:5px;bottom:1px;'],
  ]),

  // 39 肉：月 的半圆框，淡红粗边框，偶尔有血往下滴
  fleshmoon: {
    start(block) { block.classList.add('shape-halfmoon'); },
    update(block) {
      if (Math.random() > 0.12) return;
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      spawnParticle(rect, appRect, {
        cls: 'fx-drop',
        x: rect.left + rect.width * (0.35 + Math.random() * 0.5),
        y: rect.bottom - 2,
        size: 2 + Math.random() * 1.6,
        color: '#c0392b',
        dx: (Math.random() - 0.5) * 3, dy: 16 + Math.random() * 12,
        duration: 1.5 + Math.random() * 0.6,
      });
    },
    stop(block) { block.classList.remove('shape-halfmoon'); },
  },

  // =====================================================================
  // 「卉」61–69：草木枝苗
  // =====================================================================

  // 61 不：偏黄的黄绿椭圆框，顶端一根黄绿粗短线
  sprout: shapeEffect('shape-g-ell sx-2 sx-ygreen', [
    ['g-sprout-tick', 'left:11px;top:-5px;'],
  ]),

  // 62 生：黄绿粗框，顶部小苗左右各两片叶（共四片）
  seedling: shapeEffect('shape-rect-thick sx-lime', [
    ['g-seedling', 'left:8px;top:-14px;',
      '<i class="stem"></i>'
      + '<i class="leaf" style="left:-3px;top:-1px;transform-origin:right center;"></i>'
      + '<i class="leaf" style="left:-1px;top:8px;transform-origin:right center;animation-delay:.25s;"></i>'
      + '<i class="leaf leaf-r" style="left:9px;top:2px;transform-origin:left center;"></i>'
      + '<i class="leaf leaf-r" style="left:8px;top:11px;transform-origin:left center;animation-delay:.25s;"></i>'],
  ]),

  // 63 艹：绿色粗框，顶部草摇摆
  grass: shapeEffect('shape-rect-thick sx-green', [
    ['g-grass', 'left:6px;top:-12px;',
      '<i style="left:2px;height:11px"></i>'
      + '<i style="left:7px;height:13px;animation-delay:.2s"></i>'
      + '<i style="left:12px;height:10px;animation-delay:.4s"></i>'],
  ]),

  // 64 木：木头色粗框，顶部树枝摇摆，枝上长出绿色树叶
  branch: shapeEffect('shape-rect-thick sx-wood', [
    ['g-branch', 'left:5px;top:-13px;',
      '<i style="left:9px;bottom:0;width:2px;height:13px"></i>'
      + '<i style="left:2px;bottom:4px;width:8px;height:1.8px;transform:rotate(-42deg)"></i>'
      + '<i style="left:9px;bottom:10px;width:7px;height:1.8px;transform:rotate(18deg)"></i>'],
    ['g-leafy', 'left:1px;top:-15px;',
      '<i style="left:2px;top:4px;transform:rotate(-28deg);"></i>'
      + '<i style="left:8px;top:0;transform:rotate(14deg);animation-delay:.4s;"></i>'
      + '<i style="left:15px;top:5px;transform:rotate(28deg);animation-delay:.8s;"></i>'
      + '<i style="left:11px;top:10px;transform:rotate(-8deg);animation-delay:1.2s;"></i>'],
  ]),

  // 65 片：朝右的半椭圆，木色粗框
  halfR: shapeEffect('shape-halfR sx-2 sx-wood'),

  // 66 干：木头色粗框，顶部树枝伸展
  branchStretch: shapeEffect('shape-rect-thick sx-wood', [
    ['g-branch-stretch', 'left:5px;top:-13px;',
      '<i style="left:9px;bottom:0;width:2px;height:13px"></i>'
      + '<i style="left:2px;bottom:3px;width:9px;height:1.8px;transform:rotate(-46deg)"></i>'
      + '<i style="left:9px;bottom:9px;width:8px;height:1.8px;transform:rotate(22deg)"></i>'],
  ]),

  // 67 禾：麦黄色粗框，顶部麦穗晃动
  wheat: shapeEffect('shape-rect-thick sx-wheat', [
    ['g-wheat', 'left:10px;top:-16px;',
      '<i class="stem"></i>'
      + '<i style="left:1px;top:2px;width:3px;height:4px"></i>'
      + '<i style="left:6px;top:4px;width:3px;height:4px"></i>'
      + '<i style="left:1px;top:7px;width:3px;height:4px"></i>'
      + '<i style="left:6px;top:9px;width:3px;height:4px"></i>'],
  ]),

  // 68 米：椭圆框，周围米色米粒散落
  riceGrain: {
    start(block) { block.classList.add('shape-g-ell', 'sx-2', 'sx-millet'); },
    update(block) {
      if (Math.random() > 0.42) return;
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      const pt = edgePoint(rect, randomSide());
      spawnParticle(rect, appRect, {
        cls: 'fx-drop', x: pt.x, y: pt.y,
        size: 2 + Math.random() * 1.6,
        color: pick(['#e0cda0', '#efe0bd', '#d8c191']),
        radius: '50%',
        dx: (Math.random() - 0.5) * 10, dy: 10 + Math.random() * 12,
        duration: 0.9,
      });
    },
    stop(block) { block.classList.remove('shape-g-ell', 'sx-2', 'sx-millet'); },
  },

  // 69 个：竹青色粗框，顶部竹子伸展，周围竹叶飘散
  bamboo: {
    start(block) {
      block.classList.add('shape-rect-thick', 'sx-bamboo');
      const bam = mountPart(block, 'g-bamboo', 'left:5px;top:-15px;');
      bam.innerHTML = '<i class="pole" style="left:3px;bottom:0;height:15px"></i>'
        + '<i class="pole" style="left:11px;bottom:0;height:12px;transform:rotate(6deg)"></i>'
        + '<i class="leaf" style="left:5px;top:1px;transform:rotate(-24deg)"></i>'
        + '<i class="leaf" style="left:11px;top:4px;transform:rotate(18deg)"></i>';
    },
    update(block) {
      if (Math.random() > 0.4) return;
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      const pt = edgePoint(rect, randomSide());
      spawnParticle(rect, appRect, {
        cls: 'fx-leaf', x: pt.x, y: pt.y,
        size: [7, 3],
        color: pick(['#4f9d76', '#5fae86', '#3f8a64']),
        dx: (Math.random() - 0.5) * 18, dy: 16 + Math.random() * 10,
        rot: 160 + Math.random() * 140,
        duration: 1.7,
      });
    },
    stop(block) { block.classList.remove('shape-rect-thick', 'sx-bamboo'); clearParts(block); },
  },

  // =====================================================================
  // 「衣」81–88 / 「食」89–98：器物与织物
  // =====================================================================

  // 81 廿：驼色粗框，四角有线拉伸
  cornerLine: shapeEffect('shape-rect-thick sx-tan', [
    ['g-corner-line', 'left:2px;top:-9px;'],
    ['g-corner-line', 'right:2px;top:-9px;animation-delay:.4s;'],
    ['g-corner-line', 'left:2px;bottom:-9px;transform-origin:top center;animation-delay:.2s;'],
    ['g-corner-line', 'right:2px;bottom:-9px;transform-origin:top center;animation-delay:.6s;'],
  ]),

  // 82 幺：椭圆框，散乱白色细丝绕转
  silkThin: shapeEffect('shape-g-ell sx-2 sx-pale', [
    ['orbit orbit-thin', '',
      '<i style="right:-12px;top:6%;width:14px;height:1.6px"></i>'
      + '<i style="left:-13px;top:48%;width:15px;height:1.6px"></i>'
      + '<i style="right:-11px;bottom:12%;width:13px;height:1.6px"></i>'
      + '<i style="left:-10px;top:18%;width:11px;height:1.6px;transform:rotate(64deg)"></i>'],
  ]),

  // 83 乚：椭圆框，一条粗白线绕转
  silkThick: shapeEffect('shape-g-ell sx-2 sx-pale', [
    ['orbit orbit-thick', '', '<i style="right:-15px;top:46%;width:17px"></i>'],
  ]),

  // 84 𰀁：椭圆框，边框本身不断旋转
  spinFrame: shapeEffect('shape-spin sx-2 sx-pale'),

  // 85 巾：米色加粗圆角三角
  creamTri: shapeEffect('shape-tri-r sx-2 sx-cream'),

  // 86 衣：米色加粗圆角梯形
  creamTrap: shapeEffect('shape-trap sx-2 sx-cream'),

  // 87 冖：米色加粗朝上半圆，顶部有个晃动小圆球（像帽子）
  capBall: shapeEffect('shape-hup sx-2 sx-cream', [
    ['g-ball', 'left:9.5px;top:-13px;width:11px;height:11px;'],
  ]),

  // 88 千：下方绳子从乱晃变成紧绷
  rope: shapeEffect('shape-rect-thick sx-cream', [
    ['g-rope', 'left:14px;top:44px;'],
  ]),

  // 89 力：石灰色粗框，底部不断往上飘土粒
  blade: {
    start(block) { block.classList.add('shape-rect-thick', 'sx-grey'); },
    update(block) {
      if (Math.random() > 0.55) return;
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      spawnParticle(rect, appRect, {
        cls: 'fx-drop',
        x: rect.left + 3 + Math.random() * (rect.width - 6),
        y: rect.bottom - 1,
        size: 1.2 + Math.random() * 1.8,
        color: pick(['#b08a5a', '#8a6a44', '#c9a46a']),
        radius: '35%',
        dx: (Math.random() - 0.5) * 7,
        dy: -(10 + Math.random() * 12),
        duration: 1.3 + Math.random() * 0.5,
      });
    },
    stop(block) { block.classList.remove('shape-rect-thick', 'sx-grey'); },
  },

  // 90 田：黄土色粗框，顶端许多黄色稻穗冒出
  riceEars: shapeEffect('shape-rect-thick sx-earth', [
    ['g-rice', 'left:4px;top:-12px;',
      '<i style="left:0;height:10px"></i>'
      + '<i style="left:4px;height:12px;animation-delay:.15s"></i>'
      + '<i style="left:8px;height:13px;animation-delay:.3s"></i>'
      + '<i style="left:12px;height:12px;animation-delay:.45s"></i>'
      + '<i style="left:16px;height:10px;animation-delay:.6s"></i>'],
  ]),

  // 91 用：底部黑色遮挡块表示挖空，木色加粗，底部滴落水滴
  carveBottom: {
    start(block) {
      block.classList.add('shape-rect-thick', 'carve-b', 'sx-wood');
      mountPart(block, 'occ occ-bottom', '');
    },
    update(block) {
      if (Math.random() > 0.28) return;
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      spawnParticle(rect, appRect, {
        cls: 'fx-drop', x: rect.left + rect.width * 0.3, y: rect.bottom - 2,
        size: 2.2, color: '#7fb8d8',
        dx: 0, dy: 14 + Math.random() * 8,
        duration: 0.9,
      });
    },
    stop(block) { block.classList.remove('shape-rect-thick', 'carve-b', 'sx-wood'); clearParts(block); },
  },

  // 92 勺：左部黑色遮挡块表示左下挖空，木色加粗
  carveLeft: shapeEffect('shape-rect-thick sx-wood', [
    ['occ occ-left', ''],
  ]),

  // 93 匕：右上部黑色遮挡块表示右上挖空，木色加粗
  carveTR: shapeEffect('shape-rect-thick sx-wood', [
    ['occ occ-tr', ''],
  ]),

  // 94 午：石灰色加粗，下方轻微震动
  quake: shapeEffect('shape-rect-thick sx-grey shape-quake'),

  // 95 凡：椭圆框，有内陷感
  insetEll: shapeEffect('shape-g-ell shape-inset sx-2 sx-grey'),

  // 96 皿：碗型边框
  bowl: shapeEffect('shape-bowl sx-2 sx-tan'),

  // 97 𠮛：酒坛 / 水瓶形状
  jar: shapeEffect('shape-jar sx-2 sx-wood'),

  // 98 𠆢：朝上的半圆框，顶部圆把手
  archKnob: shapeEffect('shape-hup shape-half-h sx-2 sx-wood', [
    ['g-ball', 'left:9.5px;top:-13px;width:11px;height:11px;'],
  ]),

  // =====================================================================
  // 「住」99–109：屋宇门户
  // =====================================================================

  // 99 亠：同 52 土 的尖顶轮廓，上边框加粗
  lid: shapeEffect('shape-lid'),

  // 100 / 104 广 / 户：同 55 厂 的右下缺口，去掉落石特效
  changClean: shapeEffect('shape-chang sx-tanrose'),

  // 101 / 102 宀 / 冂：同 99 亠 的描边色，粗框
  woodPlainTan: shapeEffect('shape-rect-thick sx-tanrose'),

  // 101 / 102 / 105 / 106 宀 / 冂 / 门 / 几：同 91 用 的粗木框，无特效
  woodPlain: shapeEffect('shape-rect-thick sx-wood'),

  // 105 门：方块从中间裂开，两扇半片沿左右外边缘做透视翻转
  doorOpen: {
    start(block) {
      block.classList.add('door-open-host');
      const cfg = block._cfg || getConfig(block) || {};
      const ch = cfg.char || '';
      const l = mountPart(block, 'door-half door-half-l', '');
      l.innerHTML = '<em>' + ch + '</em>';
      const r = mountPart(block, 'door-half door-half-r', '');
      r.innerHTML = '<em>' + ch + '</em>';
    },
    update() {},
    stop(block) { block.classList.remove('door-open-host'); clearParts(block); },
  },

  // 103 𰃦：同 用 的粗木框 + 顶部光线射入
  roomLight: shapeEffect('shape-rect-thick sx-tanrose', [
    ['room-ray', ''],
  ]),

  // 107 业：周围有书页翻飞
  pages: {
    start() {},
    update(block) {
      if (Math.random() > 0.45) return;
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      const pt = edgePoint(rect, randomSide());
      spawnParticle(rect, appRect, {
        cls: 'fx-page', x: pt.x, y: pt.y,
        size: [5, 6],
        color: pick(['#fdfdfd', '#f1f1f1', '#e8e4d8']),
        dx: (Math.random() - 0.5) * 26, dy: 8 + Math.random() * 20,
        rot: Math.random() * 180,
        duration: 1.9,
      });
    },
    stop() {},
  },

  // 108 𡆧：上方灰烟上飘，下方小火焰燃烧
  smokeFlame: {
    start() {},
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      if (Math.random() < 0.42) {
        spawnParticle(rect, appRect, {
          cls: 'fx-fluff', x: rect.left + rect.width * (0.25 + Math.random() * 0.5),
          y: rect.top + 2,
          size: 5 + Math.random() * 3,
          color: pick(['#9e9e9e', '#bdbdbd', '#8a8a8a']),
          dx: (Math.random() - 0.5) * 10, dy: -(16 + Math.random() * 12),
          duration: 1.3,
        });
      }
      if (Math.random() < 0.5) {
        spawnParticle(rect, appRect, {
          cls: 'fx-flame', x: rect.left + rect.width * (0.2 + Math.random() * 0.6),
          y: rect.bottom - 1,
          size: 3 + Math.random() * 3,
          color: pick(PALETTES.flame),
          dx: (Math.random() - 0.5) * 8, dy: -(8 + Math.random() * 10),
          duration: 0.45,
        });
      }
    },
    stop() {},
  },

  // 109 囗：无圆角、加粗、条纹深灰边框
  stripedFrame: shapeEffect('shape-striped'),

  // =====================================================================
  // 「行」110–118：车与几何形体
  // =====================================================================

  // 110 车：上下两边各一个俯视车轮，辐条旋转
  wheels: shapeEffect('', [
    ['wheel', 'left:1px;top:-7px;', '<i></i><i></i>'],
    ['wheel', 'left:1px;bottom:-7px;', '<i></i><i></i>'],
  ]),

  // 111 / 116 彳 / 示：方块变成 T 型
  tShape: shapeEffect('shape-t'),

  // 112 辶：厂形但缺右上角，无特效
  zou: shapeEffect('shape-zou'),

  // 113 工：方块变成工型
  gong: shapeEffect('shape-gong'),

  // 114 丁：尖角朝下的三角
  ding: shapeEffect('shape-ding'),

  // 117 卜：椭圆方块，方块内两条裂缝不断浮现
  cracks: {
    start(block) {
      block.classList.add('shape-g-ell', 'sx-grey');
      mountPart(block, 'crack', 'left:9px;top:8px;transform:rotate(12deg);');
      mountPart(block, 'crack', 'right:8px;bottom:9px;transform:rotate(-16deg);animation-delay:1.1s;');
    },
    update() {},
    stop(block) { block.classList.remove('shape-g-ell', 'sx-grey'); clearParts(block); },
  },

  // 118 㐅：椭圆方块，随机裂缝不断浮现，周围发出光线
  crackRays: {
    start(block) {
      block.classList.add('shape-g-ell', 'sx-grey');
    },
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      // 随机位置的裂缝
      if (Math.random() < 0.16) {
        const c = mountPart(block, 'crack',
          `left:${4 + Math.random() * 18}px;top:${6 + Math.random() * 26}px;`
          + `height:${8 + Math.random() * 8}px;transform:rotate(${(Math.random() - 0.5) * 70}deg);`);
        setTimeout(() => c.remove(), 3400);
      }
      // 四个角各自向外飘的光点
      if (Math.random() < 0.55) {
        const corners = [
          [rect.left + 2, rect.top + 3, -1, -1],          // 左上
          [rect.right - 2, rect.top + 3, 1, -1],          // 右上
          [rect.right - 2, rect.bottom - 3, 1, 1],        // 右下
          [rect.left + 2, rect.bottom - 3, -1, 1],        // 左下
        ];
        const c = corners[Math.floor(Math.random() * 4)];
        spawnParticle(rect, appRect, {
          cls: 'fx-glow',
          x: c[0], y: c[1],
          size: 2 + Math.random() * 1.8,
          color: pick(['#ffd93d', '#ffe75e', '#fff3a8']),
          dx: c[2] * (5 + Math.random() * 7),
          dy: c[3] * (5 + Math.random() * 7),
          duration: 0.7 + Math.random() * 0.4,
        });
      }
    },
    stop(block) { block.classList.remove('shape-g-ell', 'sx-grey'); clearParts(block); },
  },

  // =====================================================================
  // 「器」119–128：刀斤弋弓矢一八九
  // =====================================================================

  // 119 刀 / 120 斤 / 122：下部弧线朝下的半圆框 + 甲式泛光
  knifeArc: {
    start(block) {
      block.classList.add('shape-arc-b');
      mountPart(block, 'ar-flash', '');
    },
    update() {},
    stop(block) { block.classList.remove('shape-arc-b'); clearParts(block); },
  },

  // 121 弋：同 119，但半圆鼓在顶部
  knifeArcUp: {
    start(block) {
      block.classList.add('shape-arc-u');
      mountPart(block, 'ar-flash', '');
    },
    update() {},
    stop(block) { block.classList.remove('shape-arc-u'); clearParts(block); },
  },

  // 123 弓：朝左的半椭圆框，木色粗箭从右边射向左方
  bowShot: {
    start(block) { block.classList.add('shape-halfL', 'sx-2', 'sx-grey'); },
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      if (Math.random() > 0.34) return;
      const pt = edgePoint(rect, 'right');
      spawnParticle(rect, appRect, {
        cls: 'fx-dart',
        x: pt.x, y: rect.top + rect.height * (0.32 + Math.random() * 0.36),
        size: [8, 3],
        color: pick(['#a9824a', '#8f6c38', '#c8a06a']),
        dx: -rect.width * 1.15, dy: 0,
        duration: 0.5,
      });
    },
    stop(block) { block.classList.remove('shape-halfL', 'sx-2', 'sx-grey'); clearParts(block); },
  },

  // 124 矢：三角框，底部向上飞速掠过的飞行痕迹线
  upTri: {
    start(block) { block.classList.add('shape-tri-u'); },
    update(block) {
      const rect = block.getBoundingClientRect();
      const appRect = app.getBoundingClientRect();
      if (Math.random() > 0.62) return;
      spawnParticle(rect, appRect, {
        cls: 'fx-dart',
        x: rect.left + rect.width * (0.3 + Math.random() * 0.4),
        y: rect.bottom + 2,
        size: [1.6, 9 + Math.random() * 4],
        color: pick(['#c9c9c9', '#a8a8a8', '#e6e6e6']),
        dx: (Math.random() - 0.5) * 3, dy: -(rect.height * 1.15),
        duration: 0.42,
      });
    },
    stop(block) { block.classList.remove('shape-tri-u'); clearParts(block); },
  },

  // 125 丶：纯椭圆框
  plainEll: shapeEffect('shape-g-ell sx-grey', []),

  // 126 一：加粗灰色边框
  thickGrey: shapeEffect('shape-rect-thick sx-grey', []),

  // 127 八：顶部两只手从中间向两端滑出
  handsOut: shapeEffect('', [
    ['sk-hand sk-out sk-dir-l', 'left:7px;top:-7px;'],
    ['sk-hand sk-out sk-dir-r', 'right:7px;top:-7px;'],
  ]),

  // 128 九：顶部一只弯折胳膊扭动
  armsTwist: shapeEffect('', [
    ['sk-arm sk-arm-twist-l', 'left:12px;top:-8px;'],
  ]),
};

// =====================================================================
// 三、底部空白区常驻特效
// =====================================================================
const ambientMap = new Map();
const AMBIENT_INTERVAL = 120;

function startAmbient(block, effect) {
  if (ambientMap.has(block)) return;
  effect.start(block);
  const timer = setInterval(() => effect.update(block), AMBIENT_INTERVAL);
  ambientMap.set(block, { effect, timer });
}

function stopAmbient(block) {
  const entry = ambientMap.get(block);
  if (!entry) return;
  clearInterval(entry.timer);
  entry.effect.stop(block);
  ambientMap.delete(block);
}

// =====================================================================
// 四、方块工厂与配置读取
// =====================================================================
function getConfig(block) {
  if (block._cfg) return block._cfg;       // 合并方块自带配置
  return blockConfig[Number(block.dataset.id)] || null;
}

function createBlock(id, cfg, home) {
  const block = document.createElement('div');
  block.className = 'block' + (cfg && cfg.char ? ' has-char' : '')
    + (cfg && cfg.char && cfg.char.length > 1 ? ' multi-char' : '');
  block.dataset.id = String(id).padStart(3, '0');
  if (home !== undefined) block.dataset.home = home;
  block.textContent = cfg && cfg.char ? cfg.char : id;
  if (cfg) block._cfg = cfg;
  block.addEventListener('pointerdown', onPointerDown);
  return block;
}

// ---------- 生成上方 12 个区域与 1~128 模板方块 ----------
let nextId = 1;

regionCounts.forEach((count, ri) => {
  const region = document.createElement('div');
  region.className = 'region';
  region.dataset.index = ri;
  region.innerHTML = `<div class="region-label">[${regionNames[ri]}]</div>`;

  for (let k = 0; k < count; k++) {
    const id = nextId;
    const cfg = blockConfig[id];
    region.appendChild(createBlock(id, cfg, ri));
    nextId++;
  }

  // 竖向滚轮转为区域内横向滚动（移动端/触控板均可查看显示不全的方块）
  region.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      region.scrollLeft += e.deltaY;
      e.preventDefault();
    }
  }, { passive: false });

  topArea.appendChild(region);
});

// =====================================================================
// 五、拖拽 + 复制 + 合并逻辑
// =====================================================================
let drag = null; // { block, cfg, effect, offsetX, offsetY, fromRegion }

function onPointerDown(e) {
  e.preventDefault();
  const src = e.currentTarget;
  const cfg = getConfig(src);
  const effect = cfg && cfg.effect ? effects[cfg.effect] : null;
  const rect = src.getBoundingClientRect();
  const appRect = app.getBoundingClientRect();
  const fromRegion = !!src.closest('.region');

  let block;
  let initLeft, initTop;   // 区内方块拖拽前的初始坐标（用于不可合并时弹回）
  if (fromRegion) {
    // 规则 1：从区域拿出是“复制”——原方块保留，拖拽副本
    block = createBlock(src.dataset.id, cfg, src.dataset.home);
    block.style.position = 'absolute';
    block.style.left = `${rect.left - appRect.left}px`;
    block.style.top = `${rect.top - appRect.top}px`;
    block.style.zIndex = 1000;
    app.appendChild(block);
  } else {
    // 底部区已有副本：拖动本体，临时挂到 app 下统一坐标系，并挂起常驻特效
    block = src;
    stopAmbient(block);
    initLeft = block.style.left;
    initTop = block.style.top;
    block.style.position = 'absolute';
    block.style.left = `${rect.left - appRect.left}px`;
    block.style.top = `${rect.top - appRect.top}px`;
    block.style.zIndex = 1000;
    app.appendChild(block);
  }

  if (effect) effect.start(block);

  drag = {
    block, cfg, effect,
    offsetX: e.clientX - rect.left,
    offsetY: e.clientY - rect.top,
    fromRegion,
    initLeft, initTop,
  };

  // 捕获指针：手指/鼠标移动移出方块时，事件仍持续派发给被拖拽方块，避免拖拽中断
  try { block.setPointerCapture(e.pointerId); } catch (_) {}
  block.addEventListener('pointermove', onPointerMove);
  block.addEventListener('pointerup', onPointerUp);
  block.addEventListener('pointercancel', onPointerUp);
}

function onPointerMove(e) {
  if (!drag) return;
  const appRect = app.getBoundingClientRect();
  drag.block.style.left = `${e.clientX - appRect.left - drag.offsetX}px`;
  drag.block.style.top = `${e.clientY - appRect.top - drag.offsetY}px`;
  if (drag.effect) drag.effect.update(drag.block);
}

function onPointerUp(e) {
  if (!drag) return;
  const { block, effect, offsetX, offsetY } = drag;

  block.removeEventListener('pointermove', onPointerMove);
  block.removeEventListener('pointerup', onPointerUp);
  block.removeEventListener('pointercancel', onPointerUp);
  if (effect) effect.stop(block);

  const zoneRect = dropZone.getBoundingClientRect();
  const insideZone =
    e.clientX >= zoneRect.left && e.clientX <= zoneRect.right &&
    e.clientY >= zoneRect.top && e.clientY <= zoneRect.bottom;

  if (!insideZone) {
    // 规则 1：落在底部区外，副本直接消失（不回原位）
    stopAmbient(block);
    block.remove();
    drag = null;
    return;
  }

  // 规则 2：检测落点下方是否有另一个底部区方块（临时隐藏自身以便命中）
  block.style.visibility = 'hidden';
  const hit = document.elementFromPoint(e.clientX, e.clientY);
  block.style.visibility = '';
  const target = hit && hit.closest('.block');
  const validTarget = target && target !== block && target.parentElement === dropZone;

  if (validTarget) {
    const merge = findMerge(block.dataset.id, target.dataset.id);
    if (merge) {
      doMerge(block, target, merge);
      drag = null;
      return;
    }
    // 不可合并：双方震动，拖拽方块弹回拖拽前的区内初始坐标
    rejectMerge(block, target);
    if (drag.initLeft != null) {
      block.style.position = 'absolute';
      block.style.left = drag.initLeft;
      block.style.top = drag.initTop;
      block.style.zIndex = 10;
      dropZone.appendChild(block);
      if (effect) startAmbient(block, effect);
    } else {
      placeInZone(block, e, offsetX, offsetY);
      if (effect) startAmbient(block, effect);
    }
    drag = null;
    return;
  }

  // 普通摆放：放入底部区并启动常驻特效
  placeInZone(block, e, offsetX, offsetY);
  if (effect) startAmbient(block, effect);
  pushHistory();
  drag = null;
}

function placeInZone(block, e, offsetX, offsetY) {
  const zoneRect = dropZone.getBoundingClientRect();
  block.style.position = 'absolute';
  block.style.left = `${e.clientX - zoneRect.left - offsetX}px`;
  block.style.top = `${e.clientY - zoneRect.top - offsetY}px`;
  block.style.zIndex = 10;
  dropZone.appendChild(block);
}

// 可合并：双方闪烁后两消一现
function doMerge(dragged, target, merge) {
  const tRect = target.getBoundingClientRect();
  const zoneRect = dropZone.getBoundingClientRect();
  const left = tRect.left - zoneRect.left;
  const top = tRect.top - zoneRect.top;

  dragged.classList.add('merge-flash');
  target.classList.add('merge-flash');

  setTimeout(() => {
    stopAmbient(dragged);
    stopAmbient(target);
    dragged.remove();
    target.remove();

    const merged = spawnMerged(merge, 0, left, top);

    // 一格多字：先落最常用的一字，同时弹出候选面板由操作者定夺
    if (merged._cfg.multi) {
      openPicker(merged);
    } else {
      gainToast(merged, merged.textContent, merged._cfg.trad);
    }
    pushHistory();
    noteMerged();
  }, 260);
}

/* 生成一个合成方块：tokenIndex 指定该格里的第几个字（0 = 最常用） */
function spawnMerged(merge, tokenIndex, left, top) {
  const idx = Math.max(0, Math.min(tokenIndex || 0, merge.tokens.length - 1));
  const token = merge.tokens[idx];
  const cfg = {
    id: merge.id,
    char: window.HanziCore.plain(token),
    token,
    trad: (String(token).match(/\[([^\]]*)\]/) || [])[1] || '',
    tokens: merge.tokens.slice(),
    tokenIndex: idx,
    multi: merge.tokens.length > 1,
    effect: merge.effect,
  };
  const el = createBlock(merge.id, cfg);
  el.classList.add('from-merge');
  if (cfg.multi) {
    el.classList.add('multi-char');
    el.title = `多字格：${merge.tokens.join(' / ')}（点一下可改字）`;
  }
  el.style.position = 'absolute';
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
  el.style.zIndex = 10;
  dropZone.appendChild(el);

  const meffect = effects[merge.effect];
  if (meffect) startAmbient(el, meffect);

  // 多字格：点击可重新打开候选面板改字
  el.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (el._cfg && el._cfg.multi) openPicker(el);
  });
  return el;
}

/* ---------------- 多字格候选面板 ---------------- */
const pickPanel = document.getElementById('pickPanel');
let pickState = null;   // { block }

function openPicker(block) {
  const cfg = block._cfg || {};
  const tokens = cfg.tokens || [];
  if (!pickPanel || tokens.length < 2) return;
  hideTip();
  pickState = { block };

  pickPanel.innerHTML = [
    `<div class="pick-title">此格可拼 <b>${tokens.length}</b> 字，请择一</div>`,
    `<div class="pick-list">`,
    tokens.map((t, i) => {
      const ch = window.HanziCore.plain(t);
      const tr = (String(t).match(/\[([^\]]*)\]/) || [])[1] || '';
      const on = i === cfg.tokenIndex ? ' is-on' : '';
      return `<button class="pick-item${on}" data-i="${i}" title="按 ${i + 1} 键也可"><span class="pick-no">${i + 1}</span>`
        + `<span class="pick-char">${ch}</span>`
        + (tr ? `<span class="pick-trad">［${tr}］</span>` : '')
        + `</button>`;
    }).join(''),
    `</div>`,
    `<div class="pick-foot">数字键 1–${tokens.length} 选择 · Esc 略过（保留第一字）</div>`,
  ].join('');
  pickPanel.hidden = false;

  // 定位到方块下方，超出视口则翻到上方 / 收进边界
  const r = block.getBoundingClientRect();
  pickPanel.style.left = '0px';
  pickPanel.style.top = '0px';
  const pw = pickPanel.offsetWidth;
  const ph = pickPanel.offsetHeight;
  let left = r.left + r.width / 2 - pw / 2;
  let top = r.bottom + 10;
  left = Math.max(10, Math.min(left, window.innerWidth - pw - 10));
  if (top + ph > window.innerHeight - 10) top = Math.max(10, r.top - ph - 10);
  pickPanel.style.left = `${left}px`;
  pickPanel.style.top = `${top}px`;
  requestAnimationFrame(() => pickPanel.classList.add('on'));

  pickPanel.querySelectorAll('.pick-item').forEach((b) => {
    b.addEventListener('click', (ev) => {
      ev.stopPropagation();
      pickToken(Number(b.dataset.i));
    });
  });
}

function pickToken(i) {
  if (!pickState) return;
  const { block } = pickState;
  const cfg = block._cfg || {};
  const tokens = cfg.tokens || [];
  const token = tokens[i];
  if (!token) return;

  cfg.token = token;
  cfg.tokenIndex = i;
  cfg.char = window.HanziCore.plain(token);
  cfg.trad = (String(token).match(/\[([^\]]*)\]/) || [])[1] || '';
  block.textContent = cfg.char;
  block.title = `多字格：${tokens.join(' / ')}（点一下可改字）`;

  block.classList.remove('pick-glow');
  void block.offsetWidth;
  block.classList.add('pick-glow');
  closePicker();
  gainToast(block, cfg.char, cfg.trad);
  pushHistory();
}

function closePicker() {
  if (!pickPanel) return;
  pickPanel.classList.remove('on');
  pickState = null;
  setTimeout(() => { if (!pickState) pickPanel.hidden = true; }, 160);
}

/* 点面板外 / 点别的方块即收起（保留当前字） */
document.addEventListener('pointerdown', (e) => {
  if (!pickState) return;
  const el = e.target;
  if (pickPanel && el.closest && el.closest('.pick-panel')) return;
  if (el.closest && el.closest('.block') === pickState.block) return;
  closePicker();
}, true);

/* ---------------- 得字浮卡 ---------------- */
const gainLayer = document.getElementById('gainLayer');
function gainToast(block, ch, trad) {
  if (!gainLayer || !block) return;
  const r = block.getBoundingClientRect();
  const card = document.createElement('div');
  card.className = 'gain-card';
  card.innerHTML = `<b>${ch}</b>${trad ? `<i>［${trad}］</i>` : ''}`;
  card.style.left = `${r.left + r.width / 2}px`;
  card.style.top = `${r.top}px`;
  gainLayer.appendChild(card);
  setTimeout(() => card.classList.add('out'), 900);
  setTimeout(() => card.remove(), 1500);
}

// 不可合并：双方震动一下
function rejectMerge(dragged, target) {
  dragged.classList.add('shake');
  target.classList.add('shake');
  setTimeout(() => {
    dragged.classList.remove('shake');
    target.classList.remove('shake');
  }, 320);
}

// =====================================================================
// 五·补、摆放区右上角两个工具方块
//   🚮 清空：点一下，摆放区里的方块全部消失
//   ✂  拆分：拖到某个「合并方块」上松手，它拆回合并前的两个原方块
// =====================================================================
const toolTrash = document.getElementById('toolTrash');
const toolScissors = document.getElementById('toolScissors');

// ---------- 🚮 清空 ----------
function clearZone() {
  const blocks = [...dropZone.querySelectorAll('.block')];
  blocks.forEach((b) => {
    stopAmbient(b);
    b.classList.add('block-out');
  });
  setTimeout(() => {
    blocks.forEach((b) => b.remove());
    pushHistory();
  }, 220);
}

if (toolTrash) {
  toolTrash.addEventListener('click', (e) => {
    e.stopPropagation();
    hideTip();
    clearZone();
    toolTrash.classList.add('tool-poke');
    setTimeout(() => toolTrash.classList.remove('tool-poke'), 260);
  });
}

// ---------- ✂ 拆分 ----------
// 合成方块 id = 6 位：前 3 位是拖拽方块，后 3 位是目标方块
function splitMerged(target) {
  const id = target.dataset.id || '';
  if (!/^\d{6}$/.test(id)) return false;
  const idA = id.slice(0, 3);
  const idB = id.slice(3);
  const cfgA = blockConfig[Number(idA)];
  const cfgB = blockConfig[Number(idB)];
  if (!cfgA || !cfgB) return false;

  const zRect = dropZone.getBoundingClientRect();
  const r = target.getBoundingClientRect();
  const baseLeft = r.left - zRect.left;
  const baseTop = r.top - zRect.top;
  const gap = r.width + 8;

  stopAmbient(target);
  target.remove();

  const maxLeft = Math.max(4, dropZone.clientWidth - r.width - 4);
  const maxTop = Math.max(4, dropZone.clientHeight - r.height - 4);
  const spawn = (bid, cfg, dx) => {
    const el = createBlock(bid, cfg);
    el.style.position = 'absolute';
    el.style.left = `${Math.max(4, Math.min(baseLeft + dx, maxLeft))}px`;
    el.style.top = `${Math.max(4, Math.min(baseTop, maxTop))}px`;
    el.style.zIndex = 10;
    el.classList.add('split-in');
    dropZone.appendChild(el);
    const fx = cfg && cfg.effect ? effects[cfg.effect] : null;
    if (fx) startAmbient(el, fx);
    setTimeout(() => el.classList.remove('split-in'), 420);
    return el;
  };
  spawn(idA, cfgA, 0);
  spawn(idB, cfgB, gap);
  setTimeout(() => { pushHistory(); syncHud(); }, 30);
  return true;
}

if (toolScissors) {
  let sDrag = null;

  const resetTool = () => {
    toolScissors.classList.remove('dragging');
    toolScissors.style.position = '';
    toolScissors.style.left = '';
    toolScissors.style.top = '';
    toolScissors.style.right = '';
    toolScissors.style.bottom = '';
  };

  toolScissors.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    hideTip();
    const r = toolScissors.getBoundingClientRect();
    toolScissors.classList.add('dragging');
    // 拖拽期间改为 fixed 跟随指针
    toolScissors.style.position = 'fixed';
    toolScissors.style.right = 'auto';
    toolScissors.style.bottom = 'auto';
    toolScissors.style.left = `${r.left}px`;
    toolScissors.style.top = `${r.top}px`;
    sDrag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    try { toolScissors.setPointerCapture(e.pointerId); } catch (_) {}
  });

  toolScissors.addEventListener('pointermove', (e) => {
    if (!sDrag) return;
    toolScissors.style.left = `${e.clientX - sDrag.dx}px`;
    toolScissors.style.top = `${e.clientY - sDrag.dy}px`;
  });

  const endScissors = (e) => {
    if (!sDrag) return;
    sDrag = null;
    toolScissors.style.pointerEvents = 'none';        // 先让开，才能命中下面的方块
    const hit = document.elementFromPoint(e.clientX, e.clientY);
    toolScissors.style.pointerEvents = '';
    const block = hit && hit.closest ? hit.closest('.block') : null;
    let ok = false;
    if (block && block.parentElement === dropZone) ok = splitMerged(block);
    if (!ok && block) {
      block.classList.add('shake');
      setTimeout(() => block.classList.remove('shake'), 320);
    }
    resetTool();
  };

  toolScissors.addEventListener('pointerup', endScissors);
  toolScissors.addEventListener('pointercancel', endScissors);
}
// =====================================================================
// 五、方块说明表（悬停卡的数据源）
//   trad    : 繁体字，有才填（卡片自动加 []，避免重复）
//   same    : 【同件】同部件字，按用户给的对照表
//   meaning : 【含义】释义；不确定或读不懂的方块留空字符串
// =====================================================================
const blockDoc = {
  // ---------- 「人」1–15 ----------
  1:  { same: '巳 巴 𠃜 也 它', meaning: '「己」象绳结之形，本义为自身、自己。' },
  2:  { same: '了 𠫓（亥 充）', meaning: '象初生婴儿头大、两臂被襁褓裹住之形，本义为幼儿。' },
  3:  { trad: '兒', same: '兀 元 兄 兑', meaning: '象小儿头大囟门未合之形，本义为孩童。' },
  4:  { same: '𠤎 入', meaning: '象人侧身站立之形，本义即人。' },
  5:  { same: '𡈼 ↾ [菐]', meaning: '「人」作左偏旁时的写法，凡从亻之字多与人的行为、身份有关。' },
  6:  { same: '天 去', meaning: '象正面张臂叉腿站立的大人之形，本义为大。' },
  7:  { same: '亦 [䜌] 立 交', meaning: '「大」的异体写法，字书多视作大字变形，独立成字极少用。' },
  8:  { same: '无 旡（乔）（免）', meaning: '象人屈颈侧首之形，本义为弯曲，引申为短命、夭折。' },
  9:  { same: '少 肖 尗', meaning: '象细微之物分散之形，本义为细小。' },
  10: { same: '尺', meaning: '象人横卧或端坐之形，本义为尸体；古亦借作屋宇之形。' },
  11: { same: '公 厷 勾（台）', meaning: '象臂肘回环之形，为「私」的本字。' },
  12: { same: '卩 卯 卬 夗', meaning: '「卩」的变体，象人屈膝跪坐之形，多作部件表示跪、节。' },
  13: { same: '𠂉（包 句 色）', meaning: '象人曲身有所包裹之形，本义为包裹、弯曲。' },
  14: { same: '寿（老 孝 者 考）', meaning: '「老」的省形，凡从耂之字多与年长、年老有关。' },
  15: { same: '母（每）', meaning: '象女子敛手跪坐之形，本义为女性。' },
  // ---------- 「首」16–24 ----------
  16: { same: '罒（见 [見]）', meaning: '象眼睛横置之形，本义为眼目，作偏旁常写作「罒」。' },
  17: { same: '咠', meaning: '象耳朵轮廓之形，本义为耳朵。' },
  18: { same: '曰 甘 吉 曹（只 [戠]）', meaning: '象张开的嘴形，本义为口，引申为出入、孔道。' },
  19: { same: '言 讠', meaning: '象口中伸出舌头之形，本义为舌头，引申为言语。' },
  20: { same: '页 {頁} 面 身 首 县', meaning: '象人的鼻子之形，本义为鼻；古人指鼻称己，故引申为自己。' },
  21: { same: '长 毛 而 冉 勿', meaning: '象毛饰披垂之形，本义为须发、毛饰，引申为文采。' },
  22: { same: '㐫 甶（禺 甹）', meaning: '象婴儿头顶骨缝未合之处，本义为囟门。' },
  23: { same: '西（臽 舀 臿 叟 鼠）', meaning: '象地上凿出的舂米坑臼之形，本义为臼。' },
  24: { same: '凶 齿 曷 匈', meaning: '「亡」的异体，象人躲入隐蔽处，本义为逃亡、没有。' },
  // ---------- 「身」25–39 ----------
  25: { same: '手', meaning: '象五指张开之形，本义为手。' },
  26: { same: '龵 𠂇 𠂋 刁', meaning: '「手」作偏旁时的变体，多写在字的上部或左侧。' },
  27: { same: '又 夂 支 攴 叉', meaning: '象右手之形，本义为右手，借为「再、又」。' },
  28: { same: '乆 又 [𦰩]（雚 堇）', meaning: '「久」的异体，本义为长久、迟缓。' },
  29: { same: '彐 𰀄 コ ユ', meaning: '象手爪之形，多作部件，与手的抓取有关。' },
  30: { same: '爪 爫 ⺈', meaning: '象覆手向下抓物之形，本义为指甲、抓取。' },
  31: { same: '寸 龴', meaning: '指事字，在手下加一点表示脉门一寸之处，本义为长度单位，引申为法度。' },
  32: { same: '廾 并 关', meaning: '象双手捧举之形，本义为拱手、捧物。' },
  33: { same: '止 癶 龰（正）疋', meaning: '象人脚趾之形，本义为足，引申为停住、止息。' },
  34: { same: '𰆊', meaning: '' },
  35: { same: '夊', meaning: '象人缓步、拖足而行之形，多作部件表示行走迟缓。' },
  36: { same: '乃', meaning: '象绳索纠绕之形，本义为拖拉，借为「于是、就」。' },
  37: { same: '心 忄 㣺', meaning: '象心脏之形，本义为心，引申为心思、意念。' },
  38: { same: '冎', meaning: '象剔去肉后露出的骨架之形，本义为剔骨。' },
  39: { same: '肉 ⺼ 𱼀 夕', meaning: '象切成块的肉之形，本义为肌肉，作偏旁常写作「月」。' },
  // ---------- 「天」40–50 ----------
  40: { same: '夕 舟', meaning: '象月牙残缺之形，本义为月亮；作偏旁时又代「肉」。' },
  41: { same: '⦢ 百 昔（旦 星 𠃓 [昜] 东 [東]）', meaning: '象太阳之形，本义为太阳，引申为白昼、一天。' },
  42: { trad: '雲', same: '会', meaning: '象云气回旋之形，本义为云气。' },
  43: { trad: '氣', same: 'Λ 乞 欠 于 平', meaning: '象云气层叠上浮之形，本义为云气，引申为气息。' },
  44: { same: '电', meaning: '象闪电舒展之形，本义为雷电，引申为伸展、申明。' },
  45: { same: '灬', meaning: '象火焰上腾之形，本义为火。' },
  46: { same: '⺌ 佥 [僉]（𫇦 [𤇾] 当 尚）', meaning: '象人头顶火炬之形，本义为光明、明亮。' },
  47: { same: '（需）', meaning: '象天上下落雨点之形，本义为降雨。' },
  48: { same: '氵 氺 求', meaning: '象水流曲折之形，本义为水。' },
  49: { same: '𡿨 川 𫶧 㐬', meaning: '「川」的变体，象流水之形，本义为河流。' },
  50: { same: '⺀', meaning: '「冰」的省形，凡从冫之字多与寒冷、凝结有关。' },
  // ---------- 「地」51–60 ----------
  51: { same: '匚 区 井', meaning: '象盛物的凹形器皿，本义为坑坎、容器。' },
  52: { same: '𭠍 [垚]（尧 [堯]）', meaning: '象地面上隆起的土堆之形，本义为泥土、土地。' },
  53: { same: 'リ 丘 㠯 阜 阝', meaning: '象土阜层层堆叠之形，本义为土堆、聚众。' },
  54: { same: '（耑）', meaning: '象三峰并立之形，本义为山。' },
  55: { trad: '廠', same: '厃（危）产（反 辰）', meaning: '象山崖侧立之形，本义为崖岸，作偏旁表示屋宇、山石。' },
  56: { same: '串 毌（贯）', meaning: '象山崖下横卧石块之形，本义为石头。' },
  57: { same: '𤣩 王 士', meaning: '象绳串玉片之形，本义为美玉。' },
  58: { same: '钅', meaning: '象土中埋有金属块之形，本义为金属，特指黄金。' },
  59: { trad: '貝', same: '员', meaning: '古以贝壳为货币，引申指代财物。' },
  60: { same: '古 𥃭（孛 壴）', meaning: '' },
  // ---------- 「卉」61–69 ----------
  61: { same: '才 不 {褱 睘} 否 丕', meaning: '象花萼房之形，后被借作否定词「不」。' },
  62: { same: '丰 龶 𡗗 星（麦 𫠤 敖 青）', meaning: '象草木从土中萌出之形，本义为生长、出生。' },
  63: { same: '䒑 屮 乇 屯 卉 贲 𠀎 出', meaning: '「艸」作偏旁时的写法，凡从艹之字多与草木有关。' },
  64: { same: '朩 未 末 朱 某 喿 束 朿', meaning: '象树木枝干根系之形，本义为树。' },
  65: { same: '丬 爿 疒（壮 将）', meaning: '象剖开木头的一半，本义为木片、扁薄之物。' },
  66: { same: '𬂛 丫 下 上（旱 早 𠦝）', meaning: '象带杈的猎具或盾牌之形，本义为盾，引申为干犯。' },
  67: { same: '耒 术 秉 兼', meaning: '象谷穗低垂之形，本义为谷子、禾苗。' },
  68: { same: '果 娄', meaning: '象米粒散落之形，本义为去壳的谷物。' },
  69: { trad: '個', same: '亇 矛 柔 可 𥫗 竹', meaning: '「竹」的一半之形，本义为一枝竹，借为量词。' },
  // ---------- 「虫」70–80 ----------
  70: { trad: '蟲', same: '虽', meaning: '象蛇虫盘曲之形，本义为虫类，为「蟲」的简体。' },
  71: { same: '𠂒 先', meaning: '象牛头与双角之形，本义为牛。' },
  72: { trad: '龍', same: '尤 尢', meaning: '象龙形之字，本义为传说中的神兽。' },
  73: { trad: '馬', same: '馬', meaning: '象马之形，本义为马。' },
  74: { same: '𦍌', meaning: '象羊头与弯角之形，本义为羊，古人以羊为美善。' },
  75: { trad: '鳥', same: '乌 [烏] 隹 雚 焦 燕', meaning: '象鸟之形，本义为飞鸟。' },
  76: { same: '豕 犬 象 豸', meaning: '「犬」作左偏旁时的写法，凡从犭之字多与兽类有关。' },
  77: { same: '能 熊 鹿 昆 毕 [畢]', meaning: '' },
  78: { same: '鱼 [魚] 黾 [黽] 龟 [龜] 鲁', meaning: '象种子外壳开裂或甲胄之形，本义为甲壳、铠甲。' },
  79: { trad: '習', same: '卂 飞 羽 非', meaning: '本作「習」，从羽从白，象鸟数飞之形，本义为练习、学习。' },
  80: { same: '皮 虍 {𧆨} 虎 瓜', meaning: '' },
  // ---------- 「衣」81–88 / 「食」89–98 ----------
  81: { same: '革 世 枼 度', meaning: '两个「十」并写之形，本义为二十。' },
  82: { same: '纟 [糹] 么 兹 乡', meaning: '象一小束细丝之形，本义为小、幼。' },
  83: { same: '乙 {㙯/意} 争 丩 玨', meaning: '象物弯曲隐蔽之形，多作部件，与屈曲、隐匿有关。' },
  84: { same: '𰀁 [叀] 专 [專] 𠬤 [睪] 卒', meaning: '' },
  85: { same: '方 𭤨 中 㡀', meaning: '象布巾下垂之形，本义为佩带的布巾。' },
  86: { same: '衤 襄', meaning: '象上衣之形，本义为上装，泛指衣服。' },
  87: { same: '冃 冒 央 农 [農]', meaning: '象自上覆盖之形，本义为覆盖，多作字头「冖」。' },
  88: { same: '千 {韯 䙴} 垂', meaning: '从十从人，本义为数字千。' },
  89: { same: '万 厉 [厲] 加 乍', meaning: '象耒耜翻土之形，本义为力气、用力。' },
  90: { same: '由 卤 甫 周 里', meaning: '象阡陌纵横的农田之形，本义为田地。' },
  91: { same: '甬 角', meaning: '象有柄的桶形器，本义为使用、施行。' },
  92: { same: '斗', meaning: '象勺中盛物之形，本义为勺子。' },
  93: { same: '饣 {飠} 𰀠 㫐 艮 良 食 氏 氐 旨', meaning: '象汤匙之形，本义为匙；古亦指短匕。' },
  94: { same: '缶 𦈢', meaning: '象舂米的木杵之形，本义为杵，借为地支第七位。' },
  95: { same: '瓦', meaning: '象盘皿之形，本义为盘，引申为凡是、平凡。' },
  96: { same: '𠀠 其 𥃬', meaning: '象饮食器具之形，本义为器皿。' },
  97: { same: '酉 豆 壴 鬲 畐 同', meaning: '' },
  98: { same: '亼 亽 今 合 余 仓', meaning: '「入」的变形，作字头表示向下汇聚、覆盖。' },
  // ---------- 「住」99–109 ----------
  99: { same: '𣅀 㐭 京 高', meaning: '象器物上盖之形，多作字头「亠」。' },
  100: { same: '庄 麻', meaning: '象依山崖架屋之形，本义为宽大的屋宇，引申为广大。' },
  101: { same: '六', meaning: '象房屋顶盖之形，凡从宀之字多与房屋、居处有关。' },
  102: { same: '网 罓 乛 㓁 禸', meaning: '象城郭或围合覆盖之形，多作偏旁「冂」。' },
  103: { same: '囱 囪 匆 龸 𰃮 {𦥯} 尚 𫩠', meaning: '' },
  104: { trad: '戶', same: '戶 卢 {盧}', meaning: '象单扇门之形，本义为门，引申为住户、人家。' },
  105: { trad: '門', same: '[門]', meaning: '象两扇对开的门之形，本义为门户。' },
  106: { same: '丙 两', meaning: '象凭靠的小几之形，本义为几案，引申为几微、将近。' },
  107: { trad: '業', same: '亚 [亞] 虚 [虛]', meaning: '象悬挂乐器的大架之形，本义为事业、功业。' },
  108: { same: '𡆧 𫠣 [柬] 曾', meaning: '' },
  109: { same: '邑 阝 那 回', meaning: '象四面围合之形，本义为围绕，多作偏旁「囗」。' },
  // ---------- 「行」110–118 ----------
  110: { trad: '車', same: '[車]', meaning: '象车舆、车轮与车轴之形，本义为车辆。' },
  111: { same: '亍', meaning: '象路口半边之形，凡从彳之字多与行走、道路有关。' },
  112: { same: '廴 之 乏', meaning: '「辵」作偏旁时的写法，表示行走、路途。' },
  113: { same: '𢀖 {巠} 巨', meaning: '象工匠用的矩尺之形，本义为工匠、做工。' },
  114: { same: '𠄐 丂 宁 亏', meaning: '象钉子的俯视之形，本义为钉，借为天干第四位。' },
  115: { same: '冊 曲 扁', meaning: '象竹简用绳编连之形，本义为书册。' },
  116: { same: '礻 主', meaning: '象祭台之形，本义为神事，引申为昭示、显现。' },
  117: { same: '占', meaning: '象龟甲灼烧后的裂纹之形，本义为占卜。' },
  118: { same: '乂 七 丯 文 父 义 [義] 害 兆', meaning: '象交错的两画，为「五」的古形，后表示交叉、错误。' },
  // ---------- 「器」119–128 ----------
  119: { same: '𱍸 刂 刃 亡 殳 [𠬛]', meaning: '象刀之形，本义为刀。' },
  120: { same: '兵 斥', meaning: '象横刃的斧头之形，本义为斧，借为重量单位。' },
  121: { same: '戈 戋 {戔}', meaning: '象系绳的箭之形，本义为用绳箭射猎。' },
  122: { same: '辛 䇂 南 [鬳]', meaning: '' },
  123: { same: '夷 弟 引', meaning: '象弓身弯曲之形，本义为弓。' },
  124: { same: '失 至（畀 寅）夬', meaning: '象箭之形，本义为箭。' },
  125: { same: '丿 丨 为', meaning: '象灯焰上的一点，本义为灯火之主，后作笔画「点」。' },
  126: { same: '二 三 亖 四 五 吾 兰', meaning: '一横之形，本义为数字一，引申为专一、同一。' },
  127: { same: '丷 龹 半', meaning: '象一物被分开背向之形，本义为分别，借为数字八。' },
  128: { same: '丸 卵 执 [執]', meaning: '象屈曲究尽之形，借为数字九。' },
};

// =====================================================================
// 六、悬停说明卡：鼠标悬停方块时弹出 2:3 白色圆角卡
//   上半块 = 大字[繁体]；下半块 = 【同件】… 换行 【含义】…
//   数据来自上面的 blockDoc（按方块 id 取）
// =====================================================================
const hoverTip = document.createElement('div');
hoverTip.className = 'block-tip';
hoverTip.setAttribute('aria-hidden', 'true');
document.body.appendChild(hoverTip);

const HOVER_OK = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
let tipTimer = 0;

function hideTip() {
  clearTimeout(tipTimer);
  hoverTip.classList.remove('on');
}

function tipDataFor(el) {
  if (!el || !el.classList || !el.classList.contains('block')) return null;
  const doc = blockDoc[Number(el.dataset.id)];
  if (!doc) return null;                   // 合成字等没有说明数据的不弹卡
  const cfg = getConfig(el) || {};
  return {
    char: cfg.char || el.textContent || '',
    trad: doc.trad || '',
    same: doc.same || '',
    meaning: doc.meaning || '',
  };
}

function placeTip(el) {
  const r = el.getBoundingClientRect();
  const w = hoverTip.offsetWidth || 180;
  const h = hoverTip.offsetHeight || 270;
  // 默认贴在方块右侧，右边放不下就翻到左侧，再夹在视口内
  let left = r.right + 10;
  if (left + w > window.innerWidth - 8) left = r.left - w - 10;
  if (left < 8) left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
  let top = r.top + r.height / 2 - h / 2;
  top = Math.max(8, Math.min(top, window.innerHeight - h - 8));
  hoverTip.style.left = `${left}px`;
  hoverTip.style.top = `${top}px`;
}

function showTip(el) {
  if (drag) return;                        // 正在拖方块：不弹
  const cfg = tipDataFor(el);
  if (!cfg) { hideTip(); return; }
  const trad = cfg.trad ? `<span class="tip-trad">[${cfg.trad}]</span>` : '';
  hoverTip.innerHTML =
    `<div class="tip-char"><span class="tip-big">${cfg.char || ''}</span>${trad}</div>` +
    `<div class="tip-body">` +
      `<div class="tip-line"><span class="tip-tag">【同件】</span>${cfg.same || '—'}</div>` +
      `<div class="tip-line"><span class="tip-tag">【含义】</span>${cfg.meaning}</div>` +
    `</div>`;
  hoverTip.classList.add('on');
  placeTip(el);
}

if (HOVER_OK) {
  // 事件委托：区域里的方块、摆放区里的方块、合成出的方块都走同一套
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    clearTimeout(tipTimer);
    if (drag) { hideTip(); return; }        // 拖动过程中不弹卡（含拖到别处时经过的方块）
    const el = e.target.closest ? e.target.closest('.block') : null;
    if (!el) { hideTip(); return; }
    tipTimer = setTimeout(() => showTip(el), 120);
  });
  document.addEventListener('pointerout', (e) => {
    const from = e.target.closest ? e.target.closest('.block') : null;
    const to = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.block') : null;
    if (from && from === to) return;   // 只是在同一方块内部的子元素间移动
    hideTip();
  });
  document.addEventListener('pointerdown', hideTip, true);   // 开始拖拽就收卡
  window.addEventListener('scroll', hideTip, true);
  window.addEventListener('resize', hideTip);
}

// =====================================================================
// 八、撤销 / 重做、计数、整理、快捷键、操作说明
//   历史按「摆放区快照」记录：每次增删或改字存一帧，撤销即整区重建
// =====================================================================
const hudChars = document.getElementById('hudChars');
const hudMerges = document.getElementById('hudMerges');
const btnUndo = document.getElementById('btnUndo');
const btnRedo = document.getElementById('btnRedo');
const btnTidy = document.getElementById('btnTidy');
const btnHelp = document.getElementById('btnHelp');
const helpMask = document.getElementById('helpMask');
const helpClose = document.getElementById('helpClose');

const HIST_LIMIT = 60;
const hist = { stack: [], index: -1 };
let mergeCount = 0;

function zoneSnapshot() {
  return [...dropZone.querySelectorAll('.block')].map((b) => {
    const cfg = b._cfg || {};
    return {
      id: b.dataset.id,
      text: b.textContent,
      token: cfg.token || null,
      trad: cfg.trad || '',
      tokens: cfg.tokens ? cfg.tokens.slice() : null,
      tokenIndex: cfg.tokenIndex || 0,
      effect: cfg.effect || null,
      left: b.style.left,
      top: b.style.top,
    };
  });
}

function pushHistory() {
  const snap = JSON.stringify(zoneSnapshot());
  const cur = hist.stack[hist.index];
  if (cur && JSON.stringify(cur) === snap) return;   // 没变化就不记
  hist.stack = hist.stack.slice(0, hist.index + 1);
  hist.stack.push(JSON.parse(snap));
  if (hist.stack.length > HIST_LIMIT) hist.stack.shift();
  hist.index = hist.stack.length - 1;
  syncHud();
}

/* 用一个快照重建摆放区（不带动画，瞬间还原） */
function applySnapshot(snap) {
  [...dropZone.querySelectorAll('.block')].forEach((b) => {
    stopAmbient(b);
    b.remove();
  });
  (snap || []).forEach((item) => {
    let cfg;
    if (item.tokens) {
      cfg = {
        id: item.id, char: item.text, token: item.token, trad: item.trad,
        tokens: item.tokens, tokenIndex: item.tokenIndex,
        multi: item.tokens.length > 1, effect: item.effect,
      };
    } else {
      cfg = blockConfig[Number(item.id)] || { char: item.text };
    }
    const el = createBlock(item.id, cfg);
    if (cfg.multi) el.classList.add('multi-char');
    el.style.position = 'absolute';
    el.style.left = item.left;
    el.style.top = item.top;
    el.style.zIndex = 10;
    dropZone.appendChild(el);
    if (cfg.multi) {
      el.title = `多字格：${cfg.tokens.join(' / ')}（点一下可改字）`;
      el.addEventListener('click', (ev) => { ev.stopPropagation(); openPicker(el); });
    }
    const eff = effects[cfg.effect];
    if (eff) startAmbient(el, eff);
  });
  syncHud();
}

function undo() {
  if (hist.index <= 0) return;
  hist.index -= 1;
  applySnapshot(hist.stack[hist.index]);
  flashBtn(btnUndo);
}

function redo() {
  if (hist.index >= hist.stack.length - 1) return;
  hist.index += 1;
  applySnapshot(hist.stack[hist.index]);
  flashBtn(btnRedo);
}

function flashBtn(btn) {
  if (!btn) return;
  btn.classList.remove('ctrl-poke');
  void btn.offsetWidth;
  btn.classList.add('ctrl-poke');
}

function syncHud() {
  const blocks = [...dropZone.querySelectorAll('.block')];
  const chars = blocks.filter((b) => b.dataset.id.length === 6).length;
  if (hudChars) hudChars.textContent = String(chars);
  if (hudMerges) hudMerges.textContent = String(mergeCount);
  if (btnUndo) btnUndo.classList.toggle('is-off', hist.index <= 0);
  if (btnRedo) btnRedo.classList.toggle('is-off', hist.index >= hist.stack.length - 1);
}

function noteMerged() {
  mergeCount += 1;
  syncHud();
}

/* ---------------- 整理：把摆放区方块按网格排齐 ---------------- */
function tidyZone() {
  const blocks = [...dropZone.querySelectorAll('.block')];
  if (!blocks.length) return;
  const gap = 10;
  const pad = 14;
  const w = blocks[0].offsetWidth || 30;
  const h = blocks[0].offsetHeight || 45;
  const usable = dropZone.clientWidth - pad * 2 - 60;   // 右侧留出工具按钮位
  const perRow = Math.max(1, Math.floor((usable + gap) / (w + gap)));
  blocks.forEach((b, i) => {
    const col = i % perRow;
    const row = Math.floor(i / perRow);
    b.style.transition = 'left .32s cubic-bezier(.22,.61,.36,1), top .32s cubic-bezier(.22,.61,.36,1)';
    b.style.left = `${pad + col * (w + gap)}px`;
    b.style.top = `${pad + row * (h + gap)}px`;
    b.style.zIndex = 10;
    setTimeout(() => { b.style.transition = ''; }, 400);
  });
  pushHistory();
  flashBtn(btnTidy);
}

/* ---------------- 操作说明 ---------------- */
function openHelp() {
  if (!helpMask) return;
  helpMask.hidden = false;
  requestAnimationFrame(() => helpMask.classList.add('on'));
}
function closeHelp() {
  if (!helpMask) return;
  helpMask.classList.remove('on');
  setTimeout(() => { helpMask.hidden = true; }, 180);
}

if (btnUndo) btnUndo.addEventListener('click', (e) => { e.stopPropagation(); undo(); });
if (btnRedo) btnRedo.addEventListener('click', (e) => { e.stopPropagation(); redo(); });
if (btnTidy) btnTidy.addEventListener('click', (e) => { e.stopPropagation(); hideTip(); tidyZone(); });
if (btnHelp) btnHelp.addEventListener('click', (e) => { e.stopPropagation(); openHelp(); });
if (helpClose) helpClose.addEventListener('click', closeHelp);
if (helpMask) helpMask.addEventListener('click', (e) => { if (!e.target.closest('.help-card')) closeHelp(); });

/* ---------------- 快捷键 ---------------- */
window.addEventListener('keydown', (e) => {
  const t = e.target;
  const tag = t && t.tagName ? t.tagName.toLowerCase() : '';
  if (tag === 'input' || tag === 'textarea' || (t && t.isContentEditable)) return;

  const key = e.key;
  const lower = key.length === 1 ? key.toLowerCase() : key;
  const mod = e.ctrlKey || e.metaKey;

  if (key === 'Escape') {
    if (pickState) { closePicker(); return; }
    if (helpMask && !helpMask.hidden) { closeHelp(); return; }
    hideTip();
    return;
  }

  if (mod && lower === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
  if (mod && lower === 'y') { e.preventDefault(); redo(); return; }

  if (pickState && /^[1-9]$/.test(key)) { e.preventDefault(); pickToken(Number(key) - 1); return; }
  if (pickState) return;

  if (helpMask && !helpMask.hidden) return;

  if (lower === '?' || (key === '/' && e.shiftKey)) { e.preventDefault(); openHelp(); return; }
  if (lower === 't') { e.preventDefault(); tidyZone(); return; }
  if (key === 'Delete' || key === 'Backspace') {
    e.preventDefault();
    hideTip();
    clearZone();
    pushHistory();
    return;
  }
});

/* ---------------- 拖拽时的抬起视觉 ---------------- */
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest ? e.target.closest('.block') : null;
  if (el) el.classList.add('is-drag');
}, true);
document.addEventListener('pointerup', () => {
  document.querySelectorAll('.block.is-drag').forEach((b) => b.classList.remove('is-drag'));
  dropZone.classList.remove('is-over');
}, true);

/* 拖到摆放区上方时，虚线框变色提示可放 */
document.addEventListener('pointermove', (e) => {
  if (!drag) { dropZone.classList.remove('is-over'); return; }
  const r = dropZone.getBoundingClientRect();
  const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  dropZone.classList.toggle('is-over', inside);
}, true);

// 初始帧 + 计数归零
pushHistory();
syncHud();

//（注：内容由AI生成）
