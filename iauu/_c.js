

/* =========================================================
   妖灵纪元 · 云溪篇 v0.2（参照 GBA 绿宝石的纵切片）
   数据与 ../data/*.json 同源
   ========================================================= */

const rnd=n=>Math.floor(Math.random()*n);
const pick=a=>a[rnd(a.length)];
const clamp=(v,a,b)=>v<a?a:(v>b?b:v);

/* ---------- 1. 属性 ---------- */
const TYPES=["乾","兑","坎","离","坤","震","巽","艮"];
const ELEM={乾:"金",兑:"草木",坎:"水生",离:"伴火",坤:"沙土",震:"雷电",巽:"驭风",艮:"岩石"};
const TCOL={乾:"#c9b07a",兑:"#6fae5a",坎:"#4f8fb5",离:"#c9542f",坤:"#b08a52",震:"#d9b83c",巽:"#7fb9ae",艮:"#8a8578"};
const TCOL2={乾:"#8a7346",兑:"#3f6b34",坎:"#2b5a75",离:"#7d2f18",坤:"#6f5330",震:"#8a7420",巽:"#4a7a72",艮:"#57534a"};
const CHART={乾:{兑:2,艮:2},兑:{坤:2,坎:2},坎:{离:2,乾:2},离:{乾:2,兑:2},
             坤:{震:2,巽:2},震:{巽:2,坤:2},巽:{艮:2,震:2},艮:{坎:2,离:2}};
const IMMUNE={震:{艮:0},坎:{巽:0}};
function eff(a,d){
  if(!a||!d||a==="无") return 1;
  if(IMMUNE[a]&&IMMUNE[a][d]!==undefined) return IMMUNE[a][d];
  if(CHART[a]&&CHART[a][d]===2) return 2;
  if(CHART[d]&&CHART[d][a]===2) return 0.5;
  return 1;
}

/* ---------- 2. 招式 ---------- */
const MV={
 "锐爪":{t:"乾",p:40,a:100,e:"物理",pp:35},
 "钢鳞冲":{t:"乾",p:65,a:95,e:"物理",pp:20,s:"def-1",ch:10},
 "万刃归宗":{t:"乾",p:90,a:85,e:"术法",pp:8,s:"selfdef-1"},
 "铁壁":{t:"乾",p:0,a:100,e:"变化",pp:20,s:"def+2"},
 "藤鞭":{t:"兑",p:40,a:100,e:"物理",pp:35},
 "吸汁":{t:"兑",p:50,a:100,e:"术法",pp:20,s:"drain"},
 "根缚":{t:"兑",p:0,a:95,e:"变化",pp:20,s:"spd-2"},
 "万木回春":{t:"兑",p:0,a:100,e:"变化",pp:8,s:"heal50"},
 "水箭":{t:"坎",p:40,a:100,e:"术法",pp:35},
 "漩涡":{t:"坎",p:65,a:90,e:"术法",pp:20,s:"acc-1",ch:20},
 "浊流奔涌":{t:"坎",p:90,a:85,e:"术法",pp:8},
 "渊渟":{t:"坎",p:0,a:100,e:"变化",pp:15,s:"heal30"},
 "火星":{t:"离",p:40,a:100,e:"术法",pp:35,st:"brn",ch:10},
 "烈焰冲":{t:"离",p:65,a:95,e:"物理",pp:20,st:"brn",ch:20},
 "火环":{t:"离",p:70,a:95,e:"术法",pp:15,st:"brn",ch:30},
 "焚天":{t:"离",p:95,a:80,e:"术法",pp:5,s:"recoil"},
 "沙尘":{t:"坤",p:40,a:95,e:"术法",pp:35,s:"acc-1",ch:30},
 "掷石":{t:"坤",p:65,a:95,e:"物理",pp:20},
 "流沙陷":{t:"坤",p:0,a:90,e:"变化",pp:20,s:"spd-2"},
 "黄泉覆":{t:"坤",p:90,a:85,e:"物理",pp:8,s:"flinch",ch:20},
 "电击":{t:"震",p:40,a:100,e:"术法",pp:35,st:"par",ch:10},
 "惊雷":{t:"震",p:65,a:95,e:"术法",pp:20,st:"par",ch:20},
 "雷网":{t:"震",p:0,a:90,e:"变化",pp:15,s:"par"},
 "九霄落雷":{t:"震",p:95,a:80,e:"术法",pp:5,st:"par",ch:30},
 "风刃":{t:"巽",p:40,a:100,e:"术法",pp:35,s:"first"},
 "疾风步":{t:"巽",p:0,a:100,e:"变化",pp:20,s:"spe+2"},
 "旋风":{t:"巽",p:65,a:95,e:"术法",pp:20,s:"flinch",ch:20},
 "天风卷":{t:"巽",p:90,a:85,e:"术法",pp:8},
 "碎岩击":{t:"艮",p:40,a:100,e:"物理",pp:35},
 "岩壁":{t:"艮",p:0,a:100,e:"变化",pp:20,s:"def+2"},
 "滚石":{t:"艮",p:65,a:90,e:"物理",pp:20},
 "万仞山":{t:"艮",p:95,a:80,e:"物理",pp:5,s:"selfspd-1"},
 "舍身撞":{t:"无",p:60,a:100,e:"物理",pp:20,s:"recoil"},
 "灵爆":{t:"无",p:50,a:100,e:"术法",pp:25},
 "缚":{t:"无",p:0,a:85,e:"变化",pp:15,s:"par"},
 "镇":{t:"无",p:0,a:100,e:"变化",pp:10,s:"cure"},
 "同心":{t:"无",p:0,a:100,e:"变化",pp:10,s:"heal25"}
};

/* ---------- 3. 图鉴 ---------- */
const DEX=[
 {no:"001",n:"钢爪猫",t:"乾",st:1,sp:"铁爪型",tr:"锐感：命中不受降低影响",mv:["锐爪","铁壁","舍身撞","灵爆"],c:2,
  d:"家猫在灵气里舔了太多铁屑，爪骨结晶成了钢。脾气还是猫的脾气——你不叫它，它不来。"},
 {no:"002",n:"铁甲獾",t:"乾",st:2,sp:"披甲型",tr:"硬化：物理伤害减一成半",mv:["钢鳞冲","锐爪","铁壁","舍身撞"],c:3,
  d:"把废弃机床的钢板一块块拱进背甲，越老的个体背上越像一件旧家电。"},
 {no:"003",n:"金银貂",t:"乾",st:3,sp:"合金型",tr:"嗅矿：可感知地下符矿",mv:["万刃归宗","钢鳞冲","铁壁","灵爆"],c:4,
  d:"通体覆着金银合金鳞。遇强敌会把全身金属收进皮下，只留一颗头露在外面装死。"},
 {no:"004",n:"藤尾兔",t:"兑",st:1,sp:"藤尾型",tr:"再生：每回合回一点体力",mv:["藤鞭","根缚","吸汁","灵爆"],c:2,
  d:"尾巴长成一条藤，能勾着树枝倒挂睡觉。受惊时整条藤会炸开成刺。"},
 {no:"005",n:"苔背鹿",t:"兑",st:2,sp:"苔衣型",tr:"沃土：草木招式威力提升",mv:["吸汁","藤鞭","万木回春","灵爆"],c:3,
  d:"背上长满苔衣，走过的地方草会自己长回来。农人把它当活的水土保持工程。"},
 {no:"006",n:"千根蟒",t:"兑",st:3,sp:"根须型",tr:"盘根：无法被强行替换",mv:["万木回春","吸汁","根缚","藤鞭"],c:4,
  d:"身体由上干条根须编成，能钻进混凝土裂缝把整栋楼撑开。"},
 {no:"007",n:"水阑鲤",t:"坎",st:1,sp:"水膜型",tr:"蓄水：离水不受伤",mv:["水箭","漩涡","渊渟","灵爆"],c:2,
  d:"鳞片间存着一层水膜，离水能活三天。会跃出水面用尾巴拍击符箓。"},
 {no:"008",n:"潮耳獭",t:"坎",st:2,sp:"听潮型",tr:"水听：可探知水域中的妖物",mv:["漩涡","水箭","渊渟","舍身撞"],c:3,
  d:"耳廓变成两片鳃，能听见水流里的灵气波动。捉妖队最爱的活体水听器。"},
 {no:"009",n:"深潭鲵",t:"坎",st:3,sp:"深潭型",tr:"汲灵：每回合吸取场地灵气",mv:["浊流奔涌","渊渟","漩涡","灵爆"],c:5,
  d:"在无人区的水库里长到七米，皮肤能吸走整条河的灵气。它浮上来时，水面会先陷下去。"},
 {no:"010",n:"火焰犬",t:"离",st:1,sp:"炉犬型",tr:"焰心：灼伤对手时回一点血",mv:["火星","烈焰冲","火环","灵爆"],c:2,
  d:"胸口有一簇烧不完的火。饿的时候火会变小，所以它总在讨吃的。"},
 {no:"011",n:"炙角羊",t:"离",st:2,sp:"岩芯角型",tr:"余温：被接触类招式攻击时反伤",mv:["火环","烈焰冲","火星","舍身撞"],c:3,
  d:"角是两截烧红的岩芯，撞墙会留下焦黑的洞。羊群过处，柏油路会软化。"},
 {no:"012",n:"熔心猿",t:"离",st:3,sp:"沸血型",tr:"沸血：半血以下火系威力暴涨",mv:["焚天","火环","烈焰冲","同心"],c:5,
  d:"心率高到能让血液沸腾，一冒火周身就腾白汽。旧时代的电厂遗址是它的巢。"},
 {no:"013",n:"沙行蜥",t:"坤",st:1,sp:"流沙型",tr:"烧结：沙系招式可造成灼伤",mv:["沙尘","掷石","流沙陷","灵爆"],c:2,
  d:"体温能把沙粒烧结成玻璃，跑过的地方留下一道亮痕。当地人靠这道痕找它。"},
 {no:"014",n:"厚甲蚁",t:"坤",st:2,sp:"砌体型",tr:"群砌：防御每回合自动提升",mv:["掷石","沙尘","流沙陷","舍身撞"],c:3,
  d:"工蚁有篮球大，把沙土压成砖用身体砌墙。一个蚁巢就是一座碉堡。"},
 {no:"015",n:"蜃壳龟",t:"坤",st:3,sp:"蜃楼型",tr:"蜃景：每场首次受击减半",mv:["黄泉覆","流沙陷","掷石","同心"],c:5,
  d:"壳里含着半吨沙，呼气喷出热浪，能在干燥地带造出海市蜃楼。"},
 {no:"016",n:"电气仓鼠",t:"震",st:1,sp:"电容型",tr:"蓄电：麻痹对手时提速",mv:["电击","雷网","惊雷","灵爆"],c:2,
  d:"颊囊改造成了电容，一次充满能点亮一间教室。电荷随心情溢出，摸它会麻。"},
 {no:"017",n:"蓄雷鹿",t:"震",st:2,sp:"引雷型",tr:"引雷：雷雨天出场攻击提升",mv:["惊雷","电击","雷网","舍身撞"],c:3,
  d:"角是两根避雷针，雷雨天主动站在高处引雷，把电存进角里过冬。"},
 {no:"018",n:"雷纹豹",t:"震",st:3,sp:"回路型",tr:"回路：连用同一招式威力递增",mv:["九霄落雷","惊雷","雷网","风刃"],c:5,
  d:"皮毛上的黑纹是导电回路，奔跑时全身放电，留下一股焦味的风。"},
 {no:"019",n:"飘羽雀",t:"巽",st:1,sp:"中空型",tr:"滑翔：上场首回合闪避提升",mv:["风刃","疾风步","旋风","灵爆"],c:2,
  d:"羽毛是中空的，能随风飘一整天不落地。群飞时会自发排成符纹的形状。"},
 {no:"020",n:"哨尾狐",t:"巽",st:2,sp:"哨音型",tr:"鸣哨：变化招式优先出手",mv:["旋风","风刃","疾风步","同心"],c:3,
  d:"尾巴能发出高频哨音改变气流。打架靠声音，哄幼崽睡觉也靠声音。"},
 {no:"021",n:"追风鹰",t:"巽",st:3,sp:"追风型",tr:"制空：对地面系伤害提升",mv:["天风卷","旋风","疾风步","舍身撞"],c:5,
  d:"翼展六米，俯冲时能带起小型龙卷。复土队制空的主力妖物。"},
 {no:"022",n:"砾壳蟹",t:"艮",st:1,sp:"砾壳型",tr:"黏壳：被攻击后防御提升",mv:["碎岩击","岩壁","滚石","灵爆"],c:2,
  d:"把碎石黏在壳上，壳越厚越值钱。捉妖师会为了壳上的矿脉抓它。"},
 {no:"023",n:"石脊犀",t:"艮",st:2,sp:"岩脊型",tr:"重压：体重越大招式越重",mv:["滚石","碎岩击","岩壁","舍身撞"],c:3,
  d:"脊背是一整条岩石带，撞一下能把卡车掀翻。性情温吞，除非你动它的石头。"},
 {no:"024",n:"碑甲象",t:"艮",st:3,sp:"负碑型",tr:"古碑：战斗内免疫一次封印",mv:["万仞山","岩壁","滚石","同心"],c:5,
  d:"背上驮着一块不知年月的石碑，碑上的字谁也没读懂。它走得很慢，慢到像在守墓。"}
];
const DEXN={}; DEX.forEach(d=>DEXN[d.n]=d);
const BASE={1:{hp:46,atk:48,def:42,spa:46,spd2:42,spe:52},
            2:{hp:66,atk:66,def:60,spa:62,spd2:58,spe:62},
            3:{hp:86,atk:86,def:80,spa:84,spd2:76,spe:76}};
const BASEFIX={
 "火焰犬":{hp:44,atk:56,def:38,spa:58,spd2:38,spe:54},
 "电气仓鼠":{hp:42,atk:50,def:36,spa:52,spd2:36,spe:66},
 "钢爪猫":{hp:46,atk:54,def:46,spa:44,spd2:44,spe:56},
 "藤尾兔":{hp:48,atk:46,def:44,spa:46,spd2:44,spe:56},
 "苔背鹿":{hp:74,atk:58,def:64,spa:62,spd2:62,spe:48},
 "铁甲獾":{hp:66,atk:70,def:72,spa:50,spd2:64,spe:44},
 "水阑鲤":{hp:46,atk:48,def:44,spa:50,spd2:44,spe:56},
 "沙行蜥":{hp:50,atk:50,def:48,spa:50,spd2:46,spe:48},
 "飘羽雀":{hp:40,atk:46,def:36,spa:48,spd2:36,spe:68},
 "砾壳蟹":{hp:52,atk:48,def:62,spa:40,spd2:54,spe:34}
};
function baseOf(n){ return BASEFIX[n]||BASE[(DEXN[n]||{st:1}).st]; }
function mkMon(name,lv){
  const d=DEXN[name], b=baseOf(name), L=lv;
  const m={no:d.no,name:d.n,type:d.t,level:L,exp:0,
    maxhp:Math.floor(b.hp*2*L/100)+L+10,
    atk:Math.floor(b.atk*2*L/100)+5, def:Math.floor(b.def*2*L/100)+5,
    spa:Math.floor(b.spa*2*L/100)+5, spd2:Math.floor(b.spd2*2*L/100)+5,
    spe:Math.floor(b.spe*2*L/100)+5,
    moves:d.mv.map(x=>({n:x,pp:MV[x].pp,max:MV[x].pp})),
    status:null,sleep:0,tame:70};
  m.hp=m.maxhp;
  return m;
}
function needExp(lv){ return lv*lv*5; }
function recalc(m){
  const b=baseOf(m.name), L=m.level, oldMax=m.maxhp;
  m.maxhp=Math.floor(b.hp*2*L/100)+L+10;
  m.atk=Math.floor(b.atk*2*L/100)+5; m.def=Math.floor(b.def*2*L/100)+5;
  m.spa=Math.floor(b.spa*2*L/100)+5; m.spd2=Math.floor(b.spd2*2*L/100)+5;
  m.spe=Math.floor(b.spe*2*L/100)+5;
  m.hp=Math.min(m.maxhp,m.hp+(m.maxhp-oldMax));
}
const EVO={"钢爪猫":"铁甲獾","藤尾兔":"苔背鹿","水阑鲤":"潮耳獭","火焰犬":"炙角羊",
  "沙行蜥":"厚甲蚁","电气仓鼠":"蓄雷鹿","飘羽雀":"哨尾狐","砾壳蟹":"石脊犀"};

/* ---------- 4. 状态 ---------- */
const SET={textSpeed:1,anim:true,sfx:true,bgm:true};
const G={scene:"title",flag:0,mapId:"home",name:"主角",
  player:{x:5,y:6,dir:1,step:0},
  party:[],box:[],bag:{"素符":5,"灵砂":2},money:1200,badges:[],dex:{},playtime:0,
  hasBag:false,mode:"map",frame:0};
const FLAG={EXAM:1,STARTER:2,SEAL1:3,FORGE:4,SEAL2:5};
const TEXTSPEED=[0.45,0.8,1.6];

/* ---------- 5. 音效 ---------- */
let AC=null;
function sfx(kind){
  if(!SET.sfx) return;
  try{
    if(!AC) AC=new (window.AudioContext||window.webkitAudioContext)();
    const t=AC.currentTime;
    const map={blip:[660,0.04,"square",0.05],ok:[880,0.07,"square",0.06],
      hit:[180,0.09,"square",0.08],super:[320,0.14,"sawtooth",0.09],
      weak:[120,0.12,"triangle",0.07],faint:[90,0.35,"triangle",0.09],
      heal:[1040,0.16,"sine",0.08],level:[1320,0.18,"square",0.07],
      badge:[880,0.1,"square",0.08]};
    const s=map[kind]||map.blip;
    const o=AC.createOscillator(), g=AC.createGain();
    o.type=s[2]; o.frequency.value=s[0]; g.gain.value=s[3];
    g.gain.exponentialRampToValueAtTime(0.0001,t+s[1]);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+s[1]+0.02);
  }catch(e){}
}
/* 极简 8bit 循环底噪：五声音阶，两轨，音量很低 */
const BGM={timer:null,step:0};
const BGM_SEQ=[0,4,7,9,7,4,2,4, 0,4,7,12,9,7,4,0];
const BGM_BASS=[0,0,-5,-5,2,2,-3,-3];
function note(f,dur,type,vol){
  try{
    if(!AC||!SET.sfx) return;
    const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();
    o.type=type; o.frequency.value=f;
    g.gain.value=vol;
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+dur+0.03);
  }catch(e){}
}
function bgmStart(){
  if(BGM.timer) return;
  try{ if(!AC) AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ return; }
  BGM.timer=setInterval(()=>{
    if(!SET.bgm||!SET.sfx) return;
    const i=BGM.step++%16;
    note(392*Math.pow(2,BGM_SEQ[i]/12),0.2,"triangle",0.035);
    if(i%2===0) note(196*Math.pow(2,BGM_BASS[(i/2)%8]/12),0.36,"sine",0.04);
  },250);
}

/* ---------- 6. 地图 ---------- */const MAPS={};
function newMap(id,name,w,h,fill,outdoor){
  const g=[];
  for(let y=0;y<h;y++){ const r=[]; for(let x=0;x<w;x++) r.push(fill); g.push(r); }
  MAPS[id]={id,name,w,h,g,outdoor:outdoor!==false,npcs:[],items:[],signs:[],warps:[],enc:null,blds:[],furn:[]};
  return MAPS[id];
}
function rct(m,x,y,w,h,t){
  for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++)
    if(m.g[j]&&m.g[j][i]!==undefined) m.g[j][i]=t;
}
function bld(m,x,y,w,doorX,label){
  rct(m,x,y,w,2,"R"); rct(m,x,y+2,w,1,"B");
  m.g[y+2][doorX]="D";
  m.blds.push({x,y,w,doorX,label});
}
const SOLID={T:1,R:1,B:1,W:1,K:1,c:1,S:1,"=":1};

/* 家具：按真实占地面积摆，不再是"一块红方块"。s=1 不可通行 */
const FURN={
  bed1:{w:1,h:2,s:1},   // 单人床 1×2
  bed2:{w:2,h:2,s:1},   // 双人床 2×2
  desk2:{w:2,h:1,s:1},  // 书桌 / 长桌 2×1
  desk1:{w:1,h:1,s:1},  // 学堂小桌 1×1
  chair:{w:1,h:1,s:0},  // 椅子 可通行
  podium:{w:2,h:1,s:1}, // 讲台 2×1
  shelf:{w:1,h:2,s:1},  // 书架 1×2
  altar:{w:2,h:1,s:1},  // 香案 2×1
  counter:{w:2,h:1,s:1},// 柜台（可指定宽）
  anvil:{w:1,h:1,s:1},  // 铁砧 1×1
  stove:{w:2,h:2,s:1},  // 炉 2×2
  crate:{w:1,h:1,s:1},  // 木箱 1×1
  rug:{w:2,h:2,s:0},    // 地毯 可通行
  pot:{w:1,h:1,s:1},    // 花盆 1×1
  device:{w:1,h:1,s:1}  // 鉴定仪 / 仪器 1×1
};
function addFurn(m,t,x,y,w,h){ const d=FURN[t]; m.furn.push({t,x,y,w:w||d.w,h:h||d.h}); }
function furnAt(x,y){
  if(x<0||y<0||x>=map().w||y>=map().h) return null;
  return (map().furn||[]).find(f=>x>=f.x&&x<f.x+f.w&&y>=f.y&&y<f.y+f.h)||null;
}
function solidAt(x,y){
  const m=map();
  if(x<0||y<0||x>=m.w||y>=m.h) return true;
  if(SOLID[m.g[y][x]]) return true;
  const f=furnAt(x,y);
  return !!(f&&FURN[f.t].s);
}

/* 云溪镇 */
(function(){
  const m=newMap("town","云溪镇",30,20,".");
  rct(m,0,0,30,20,"T"); rct(m,1,1,28,18,".");
  bld(m,3,2,6,5,"家"); bld(m,11,2,7,14,"第一中学");
  bld(m,21,2,5,23,"符店"); bld(m,2,9,8,6,"云溪观");
  rct(m,3,7,23,1,","); rct(m,5,5,1,2,","); rct(m,14,5,1,2,",");
  rct(m,23,5,1,2,","); rct(m,6,12,20,1,",");
  rct(m,25,8,1,5,","); rct(m,25,7,1,1,",");
  rct(m,10,8,1,9,","); rct(m,14,17,2,3,",");
  rct(m,16,14,3,1,"F"); rct(m,8,15,3,1,"F");
  rct(m,9,13,3,3,"G");                       // 镇南草坡：可实测对战
  rct(m,27,13,2,3,"W");
  m.g[8][12]="S"; m.g[12][3]="S"; m.g[13][12]="S";
  m.signs=[{x:12,y:8,t:"云溪镇　往南：一号道路　往东：铁炉县"},
           {x:3,y:12,t:"云溪观　符箓鉴定与授印"},
           {x:12,y:13,t:"镇南草坡　低阶妖物出没。想试手，就踩进去。"}];
  m.enc=[["藤尾兔",2,4],["沙行蜥",2,4],["飘羽雀",3,4],["砾壳蟹",3,4]];
  m.warps=[
    {x:5,y:4,to:"home",tx:5,ty:7,dir:0},
    {x:14,y:4,to:"school",tx:7,ty:8,dir:0},
    {x:23,y:4,to:"shop",tx:6,ty:7,dir:0},
    {x:6,y:11,to:"guan",tx:7,ty:8,dir:0},
    {x:14,y:19,to:"route1",tx:10,ty:1,dir:1},
    {x:15,y:19,to:"route1",tx:11,ty:1,dir:1}
  ];
  m.npcs=[
    {x:7,y:6,look:"boy",name:"邻居小孩",lines:["听说鉴定仪八年没亮过八色了。","你要是过了，能不能让我摸一下你的符箓？就摸一下。"]},
    {x:18,y:8,look:"mom",name:"买菜的大婶",lines:["南边草甸里最近多了没登记的妖物。","年轻人别一个人去，符匣留一格空的，那是救命的。"]},
    {x:6,y:10,look:"boy",name:"守门道童",lines:["后院的门只给鉴定过的孩子开。","柳观主脾气好，但她不哄人。"]}
  ];
})();

/* 家 · 一楼 */
(function(){
  const m=newMap("home","家 · 一楼",12,9,"_",false);
  rct(m,0,0,12,9,"="); rct(m,1,1,10,7,"_");
  addFurn(m,"rug",3,3,4,3);       // 客厅地毡：踩得上去
  addFurn(m,"desk2",7,1);         // 靠墙长桌 2×1
  addFurn(m,"chair",7,2);         // 椅子：可通行
  addFurn(m,"shelf",1,1);         // 书架 1×2
  addFurn(m,"pot",3,1);           // 花盆 1×1
  m.g[8][5]="D"; m.g[8][4]="="; m.g[8][6]="=";
  m.g[3][9]="<";
  m.warps=[{x:5,y:8,to:"town",tx:5,ty:5,dir:1},
           {x:9,y:3,to:"home2",tx:8,ty:6,dir:0}];
  m.npcs=[{x:4,y:3,look:"mom",name:"母亲",id:"mom"}];
})();

/* 家 · 二楼自己的房间 */
(function(){
  const m=newMap("home2","自己的房间",11,8,"_",false);
  rct(m,0,0,11,8,"="); rct(m,1,1,9,6,"_");
  addFurn(m,"bed1",1,1);          // 单人床 1×2
  addFurn(m,"desk2",6,1);         // 书桌 2×1
  addFurn(m,"chair",6,2);         // 椅子：可通行
  addFurn(m,"shelf",9,1);         // 书架 1×2
  addFurn(m,"rug",3,4,2,2);       // 床边小地毡
  m.g[6][8]=">";
  m.signs=[{x:9,y:3,t:"书架上摊着《灵枢录》，页脚折了角。"}];
  m.warps=[{x:8,y:6,to:"home",tx:9,ty:3,dir:1}];
  m.items=[{x:5,y:5,item:"书包",flag:"bag1",special:"bag"}];
})();

/* 第一中学 */
(function(){
  const m=newMap("school","第一中学",14,10,"_",false);
  rct(m,0,0,14,10,"="); rct(m,1,1,12,8,"_");
  addFurn(m,"podium",6,2);                 // 讲台 2×1
  addFurn(m,"device",11,2);                // 符箓鉴定仪 1×1
  [2,4,6,8,10].forEach(x=>{ addFurn(m,"desk1",x,5); addFurn(m,"chair",x,6); });
  m.g[9][7]="D"; m.g[9][6]="="; m.g[9][8]="=";
  m.warps=[{x:7,y:9,to:"town",tx:14,ty:5,dir:1}];
  m.npcs=[{x:7,y:3,look:"teacher",name:"鉴定师",id:"judge"},
          {x:3,y:6,look:"boy",name:"同学",lines:["你的手也在抖啊。","我爸说，过不了就回去看店。他说得很轻松，我听着不轻松。"]}];
})();

/* 符店 */
(function(){
  const m=newMap("shop","符店",12,9,"_",false);
  rct(m,0,0,12,9,"="); rct(m,1,1,10,7,"_");
  addFurn(m,"counter",3,4,6,1);   // 柜台 6×1
  addFurn(m,"shelf",1,1); addFurn(m,"shelf",1,4);
  addFurn(m,"shelf",9,1); addFurn(m,"shelf",9,4);
  addFurn(m,"crate",4,1); addFurn(m,"crate",5,1);
  m.g[8][6]="D"; m.g[8][5]="="; m.g[8][7]="=";
  m.warps=[{x:6,y:8,to:"town",tx:23,ty:5,dir:1}];
  m.npcs=[{x:6,y:3,look:"clerk",name:"符店老板",id:"shop"}];
})();

/* 云溪观 */
(function(){
  const m=newMap("guan","云溪观",14,10,"_",false);
  rct(m,0,0,14,10,"="); rct(m,1,1,12,8,"_");
  addFurn(m,"altar",5,2,4,1);            // 正殿香案 4×1
  addFurn(m,"altar",2,5,2,1);            // 侧案 2×1
  addFurn(m,"altar",10,5,2,1);
  addFurn(m,"pot",1,1); addFurn(m,"pot",12,1);
  m.g[9][7]="D"; m.g[9][6]="="; m.g[9][8]="=";
  m.warps=[{x:7,y:9,to:"town",tx:6,ty:12,dir:1}];
  m.npcs=[{x:7,y:4,look:"liu",name:"柳青禾",id:"liu2"},
          {x:3,y:7,look:"boy",name:"巡香道童",id:"heal1"}];
})();

/* 一号道路 */
(function(){
  const m=newMap("route1","一号道路",24,22,".");
  rct(m,0,0,24,22,"T"); rct(m,1,1,22,20,".");
  rct(m,10,0,2,2,"."); rct(m,9,1,4,21,",");
  rct(m,0,10,2,2,"."); rct(m,22,10,2,2,".");
  rct(m,9,10,14,2,",");
  rct(m,3,3,5,5,"G"); rct(m,15,3,6,5,"G");
  rct(m,3,14,6,6,"G"); rct(m,14,14,7,6,"G");
  rct(m,2,9,6,1,"L"); rct(m,16,12,6,1,"L");
  rct(m,7,7,2,1,"F"); rct(m,17,10,2,1,"F");
  m.g[2][9]="S";
  m.signs=[{x:9,y:2,t:"一号道路　北：云溪镇　西：后山草甸　东：铁炉县"}];
  m.warps=[{x:10,y:0,to:"town",tx:14,ty:18,dir:0},
           {x:11,y:0,to:"town",tx:15,ty:18,dir:0},
           {x:0,y:10,to:"meadow",tx:20,ty:9,dir:3},
           {x:0,y:11,to:"meadow",tx:20,ty:10,dir:3},
           {x:23,y:10,to:"steel",tx:1,ty:10,dir:3},
           {x:23,y:11,to:"steel",tx:1,ty:11,dir:3}];
  m.npcs=[
    {x:6,y:8,look:"boy",name:"短裤小子 阿岩",id:"t1",
     lines:["喂！新来的捉妖师吧？","我在这条路上等了一上午了。来一场！"],
     trainer:{money:220,team:[["砾壳蟹",6]]}},
    {x:18,y:13,look:"girl",name:"野营少女 小满",id:"t2",
     lines:["草甸里的妖物最近变凶了。","我练了一个月，正好拿你试试。"],
     trainer:{money:280,team:[["飘羽雀",7],["藤尾兔",6]]}}
  ];
  m.enc=[["藤尾兔",4,7],["沙行蜥",4,7],["飘羽雀",4,7],["水阑鲤",5,7],["砾壳蟹",5,7]];
})();

/* 后山草甸 */
(function(){
  const m=newMap("meadow","后山草甸",22,18,".");
  rct(m,0,0,22,18,"T"); rct(m,1,1,20,16,".");
  rct(m,20,9,2,2,"."); rct(m,1,8,20,2,",");
  rct(m,3,3,5,4,"G"); rct(m,11,3,7,4,"G");
  rct(m,3,11,6,5,"G"); rct(m,12,11,7,5,"G");
  rct(m,9,6,2,3,"W");
  rct(m,4,10,1,1,"L"); rct(m,8,10,10,1,"L");
  m.g[8][18]="S";
  m.signs=[{x:18,y:8,t:"后山草甸　妖物等级较高，注意符箓余量"}];
  m.warps=[{x:21,y:9,to:"route1",tx:1,ty:10,dir:2},
           {x:21,y:10,to:"route1",tx:1,ty:11,dir:2}];
  m.items=[{x:5,y:6,item:"灵膏",flag:"mb1"}];
  m.npcs=[{x:15,y:9,look:"boy",name:"捕虫少年 小六",id:"t3",
    lines:["你也是来找妖物的？","草甸深处的会咬人。我带你看看什么叫咬人。"],
    trainer:{money:260,team:[["沙行蜥",7]]}}];
  m.enc=[["藤尾兔",5,8],["沙行蜥",5,8],["飘羽雀",5,8],["水阑鲤",6,8],["砾壳蟹",6,8],["火焰犬",6,7],["电气仓鼠",6,7]];
})();

/* 铁炉县 */
(function(){
  const m=newMap("steel","铁炉县",26,20,".");
  rct(m,0,0,26,20,"T"); rct(m,1,1,24,18,".");
  rct(m,0,10,2,2,".");
  bld(m,3,2,6,5,"关了的符店"); bld(m,12,2,7,15,"铸金观");
  bld(m,20,10,5,22,"伪符工坊");
  m.g[4][5]="B";
  rct(m,1,9,24,2,","); rct(m,5,5,1,4,","); rct(m,15,5,1,4,",");
  rct(m,9,11,10,1,","); rct(m,2,14,4,1,"G");
  m.g[9][8]="S";
  m.signs=[{x:8,y:9,t:"铁炉县　铸金观　往西：一号道路"}];
  m.warps=[{x:1,y:10,to:"route1",tx:22,ty:10,dir:1},
           {x:1,y:11,to:"route1",tx:22,ty:11,dir:1},
           {x:22,y:12,to:"forge",tx:6,ty:7,dir:0},
           {x:15,y:4,to:"guan2",tx:7,ty:8,dir:0}];
  m.npcs=[
    {x:8,y:13,look:"mom",name:"铁匠娘子",lines:["观主不接客，只接单。","你要是想见他，先去城东那间工坊看看。他这几天为那地方发火。"]},
    {x:15,y:11,look:"boy",name:"学徒",lines:["师父的手是符箓炸掉的。","那时候他还笑，说省钱。"]},
    {x:6,y:6,look:"clerk",name:"看店的老头",lines:["县里的符店三年前就关了。","现在买符，得去云溪镇，或者找巷子里的人。"]}
  ];
})();

/* 铸金观 */
(function(){
  const m=newMap("guan2","铸金观",14,10,"_",false);
  rct(m,0,0,14,10,"="); rct(m,1,1,12,8,"_");
  addFurn(m,"stove",4,2);          // 丹炉 2×2
  addFurn(m,"anvil",10,2);         // 铁砧 1×1
  addFurn(m,"crate",11,4); addFurn(m,"crate",12,4);
  m.g[9][7]="D"; m.g[9][6]="="; m.g[9][8]="=";
  m.warps=[{x:7,y:9,to:"steel",tx:15,ty:5,dir:1}];
  m.npcs=[{x:7,y:4,look:"smith",name:"铁铸",id:"tiezhu"},
          {x:3,y:3,look:"boy",name:"打杂学徒",id:"heal2"}];
})();

/* 伪符工坊 */
(function(){
  const m=newMap("forge","伪符工坊",12,9,"_",false);
  rct(m,0,0,12,9,"="); rct(m,1,1,10,7,"_");
  addFurn(m,"desk2",2,1);          // 工作台 2×1
  addFurn(m,"desk2",7,1);
  addFurn(m,"stove",8,4);          // 小熔炉 2×2
  addFurn(m,"crate",2,4); addFurn(m,"crate",3,4); addFurn(m,"crate",2,5);
  m.g[8][6]="D"; m.g[8][5]="="; m.g[8][7]="=";
  m.warps=[{x:6,y:8,to:"steel",tx:22,ty:13,dir:1}];
  m.npcs=[{x:6,y:3,look:"fob",name:"老蝠",id:"fob"}];
})();

/* ---------- 7. 存档 ---------- */
const SAVEKEY="iauu_save_v3";
const SETKEY="iauu_set_v1";
function saveGame(){
  const taken=[];
  for(const k in MAPS) (MAPS[k].items||[]).forEach(i=>{ if(i.taken) taken.push(i.flag); });
  const s={flag:G.flag,mapId:G.mapId,player:G.player,party:G.party,box:G.box,
    bag:G.bag,money:G.money,badges:G.badges,dex:G.dex,playtime:G.playtime,
    hasBag:G.hasBag,taken:taken};
  try{
    localStorage.setItem(SAVEKEY,JSON.stringify(s));
    localStorage.setItem(SETKEY,JSON.stringify(SET));
    return true;
  }catch(e){ return false; }
}
function hasSave(){ try{ return !!localStorage.getItem(SAVEKEY); }catch(e){ return false; } }
function loadSettings(){
  try{
    const s=JSON.parse(localStorage.getItem(SETKEY));
    if(s){ for(const k in SET) if(s[k]!==undefined) SET[k]=s[k]; }
  }catch(e){}
}
function loadGame(){
  try{
    const s=JSON.parse(localStorage.getItem(SAVEKEY)); if(!s) return false;
    G.flag=s.flag; G.mapId=s.mapId; G.player=s.player; G.party=s.party||[];
    G.box=s.box||[]; G.bag=s.bag; G.money=s.money||0; G.badges=s.badges||[];
    G.dex=s.dex||{}; G.playtime=s.playtime||0; G.hasBag=!!s.hasBag;
    (s.taken||[]).forEach(f=>{ for(const k in MAPS) (MAPS[k].items||[]).forEach(i=>{ if(i.flag===f) i.taken=true; }); });
    loadSettings();
    G.scene="game"; G.mode="map"; MENU.msg=""; MENU.detail=null;
    return true;
  }catch(e){ return false; }
}

/* ---------- 8. 渲染 ---------- */
const cv=document.getElementById("cv"), ctx=cv.getContext("2d");
/* v0.6 渲染：内部仍用 240×160 的逻辑坐标，但画布按 PX 倍超采样绘制，
   再以「整数倍」贴到屏幕上（旧的 768/240=3.2 是小数倍，像素忽粗忽细，这是画面发糊的主因）。*/
const PX=2;
cv.width=240*PX; cv.height=160*PX;
ctx.imageSmoothingEnabled=false;
function fitScreen(){
  if(!cv.style) return;                       // 无头测试环境下没有 DOM style
  const vw=window.innerWidth||1024, vh=window.innerHeight||768;
  const z=Math.max(1,Math.min(3,Math.floor(Math.min((vw-48)/(240*PX),(vh-104)/(160*PX)))));
  cv.style.width=(240*PX*z)+"px";
  cv.style.height=(160*PX*z)+"px";
}
fitScreen();
window.addEventListener("resize",fitScreen);
const TS=16;
function map(){ return MAPS[G.mapId]; }
function tileAt(x,y){
  const m=map();
  if(x<0||y<0||x>=m.w||y>=m.h) return "T";
  return m.g[y][x];
}
function cam(){
  const m=map(), p=G.player;
  const mw=m.w*TS, mh=m.h*TS;
  let cx=p.x*TS+8-120, cy=p.y*TS+8-80;
  // 小于一屏的室内图居中，不留黑边
  cx = mw<=240 ? (mw-240)/2 : clamp(cx,0,mw-240);
  cy = mh<=160 ? (mh-160)/2 : clamp(cy,0,mh-160);
  return {x:cx,y:cy};
}
function drawTile(c,x,y,tx,ty){
  switch(c){
    case "T":
      ctx.fillStyle="#22371f"; ctx.fillRect(x,y,16,16);
      ctx.fillStyle="#1b2c1a"; ctx.fillRect(x+2,y+7,12,9);
      ctx.fillStyle="#2f4a2a"; ctx.fillRect(x+4,y+2,8,8); break;
    case "R":
      ctx.fillStyle="#3f332a"; ctx.fillRect(x,y,16,16);
      ctx.fillStyle="#54443a"; ctx.fillRect(x,y+2,16,2);
      ctx.fillStyle="#2e251f"; ctx.fillRect(x,y+13,16,3); break;
    case "B":
      ctx.fillStyle="#cdbb9c"; ctx.fillRect(x,y,16,16);
      ctx.fillStyle="#b6a486"; ctx.fillRect(x,y+14,16,2);
      ctx.fillStyle="#8fa4b0"; ctx.fillRect(x+3,y+3,4,4); ctx.fillRect(x+9,y+3,4,4); break;
    case "D":
      ctx.fillStyle="#cdbb9c"; ctx.fillRect(x,y,16,16);
      ctx.fillStyle="#3b2a1d"; ctx.fillRect(x+3,y+2,10,14);
      ctx.fillStyle="#e8c25a"; ctx.fillRect(x+10,y+8,2,2); break;
    case "W":{
      ctx.fillStyle="#25506b"; ctx.fillRect(x,y,16,16);
      ctx.fillStyle="#356d8c";
      const o=(G.frame>>4)%8;
      ctx.fillRect(x+o,y+5,6,2); ctx.fillRect(x+((o+4)%8),y+11,6,2); break;}
    case "G":
      ctx.fillStyle="#2f5230"; ctx.fillRect(x,y,16,16);
      ctx.fillStyle="#3d6b3c"; ctx.fillRect(x+1,y+2,14,12);
      ctx.fillStyle="#28452a";
      ctx.fillRect(x+2,y+9,2,5); ctx.fillRect(x+6,y+6,2,8); ctx.fillRect(x+10,y+8,2,6); ctx.fillRect(x+13,y+10,2,4);
      ctx.fillStyle="#4f8f52";
      ctx.fillRect(x+3,y+7,1,4); ctx.fillRect(x+7,y+4,1,6); ctx.fillRect(x+11,y+6,1,4);
      ctx.fillStyle="#223a23"; ctx.fillRect(x,y+14,16,2); break;
    case "F":
      ctx.fillStyle="#4a7442"; ctx.fillRect(x,y,16,16);
      ctx.fillStyle="#d98da0"; ctx.fillRect(x+4,y+5,3,3); ctx.fillRect(x+10,y+9,3,3);
      ctx.fillStyle="#f0e3a0"; ctx.fillRect(x+10,y+4,2,2); break;
    case "L":
      ctx.fillStyle="#6a8a52"; ctx.fillRect(x,y,16,16);
      ctx.fillStyle="#4b6a3c"; ctx.fillRect(x,y+10,16,6);
      ctx.fillStyle="#2f4726"; ctx.fillRect(x,y+10,16,2); break;
    case "<":
      ctx.fillStyle="#8a6a44"; ctx.fillRect(x,y,16,16);
      ctx.fillStyle="#6f5334"; ctx.fillRect(x+1,y+1,14,14);
      ctx.fillStyle="#a07d52";
      ctx.fillRect(x+2,y+3,12,3); ctx.fillRect(x+2,y+8,12,3); ctx.fillRect(x+2,y+13,12,2);
      ctx.fillStyle="#e8c25a"; ctx.fillRect(x+7,y+4,2,8); ctx.fillRect(x+5,y+5,6,2);
      break;
    case ">":
      ctx.fillStyle="#8a6a44"; ctx.fillRect(x,y,16,16);
      ctx.fillStyle="#6f5334"; ctx.fillRect(x+1,y+1,14,14);
      ctx.fillStyle="#a07d52";
      ctx.fillRect(x+2,y+3,12,3); ctx.fillRect(x+2,y+8,12,3); ctx.fillRect(x+2,y+13,12,2);
      ctx.fillStyle="#e8c25a"; ctx.fillRect(x+7,y+5,2,8); ctx.fillRect(x+5,y+11,6,2);
      break;
    case "S":
      ctx.fillStyle="#4a7442"; ctx.fillRect(x,y,16,16);
      ctx.fillStyle="#8a6a3c"; ctx.fillRect(x+6,y+5,4,11);
      ctx.fillStyle="#efe6d2"; ctx.fillRect(x+2,y+2,12,8);
      ctx.fillStyle="#8a6a3c"; ctx.fillRect(x+4,y+4,1,4); ctx.fillRect(x+7,y+4,1,4); break;
    case "=":
      ctx.fillStyle="#4a3c33"; ctx.fillRect(x,y,16,16);
      ctx.fillStyle="#5d4b3f"; ctx.fillRect(x,y,16,2);
      ctx.fillStyle="#3a2f28"; ctx.fillRect(x,y+13,16,3); break;
    case "c":
      ctx.fillStyle="#8a4a46"; ctx.fillRect(x,y,16,16);
      ctx.fillStyle="#9c5852"; ctx.fillRect(x+2,y+2,12,12); break;
    case "K":
      ctx.fillStyle="#8a6a44"; ctx.fillRect(x,y,16,16);
      ctx.fillStyle="#a07d52"; ctx.fillRect(x,y,16,6);
      ctx.fillStyle="#6f5334"; ctx.fillRect(x,y+13,16,3); break;
    case "_":{
      const id=((((tx||0)*53+(ty||0)*29))&255);
      ctx.fillStyle="#b89a6a"; ctx.fillRect(x,y,16,16);
      ctx.fillStyle="#ae9062"; ctx.fillRect(x+((id>>1)%4)*4, y+((id>>3)%4)*4, 5, 4);
      ctx.fillStyle="#c2a677"; ctx.fillRect(x+3+((id*5)%9), y+5+((id*3)%8), 1,1);
      ctx.fillStyle="#9e8257"; ctx.fillRect(x+11-((id*7)%7), y+11-((id*3)%7), 1,1);
      ctx.fillStyle="#a98c5e"; ctx.fillRect(x,y+15,16,1); break; }
    case ",":
      ctx.fillStyle="#b9a582"; ctx.fillRect(x,y,16,16);
      ctx.fillStyle="#a89772"; ctx.fillRect(x+3,y+5,2,2); ctx.fillRect(x+11,y+11,2,2); break;
    default:{
      const id=((((tx||0)*37+(ty||0)*91))&255);
      ctx.fillStyle="#4a7442"; ctx.fillRect(x,y,16,16);
      ctx.fillStyle=id%3===0?"#4e7a45":"#477341";
      ctx.fillRect(x+((id>>2)%3)*5+1, y+((id>>4)%3)*5+1, 6, 4);
      ctx.fillStyle="#3f6539";
      ctx.fillRect(x+2+((id*7)%9), y+3+((id*5)%8), 1,3);
      ctx.fillRect(x+5+((id*7)%8), y+6+((id*3)%7), 1,2);
      ctx.fillStyle="#5c8f4e";
      ctx.fillRect(x+3+((id*3)%9), y+4+((id*11)%7), 1,2);
      if(id%29===0){ ctx.fillStyle="#e6d98a"; ctx.fillRect(x+6,y+7,2,2); }
      else if(id%37===5){ ctx.fillStyle="#cf8b9d"; ctx.fillRect(x+9,y+4,2,2); }
      break; }
  }
}
/* 人物贴图：四向 + 两帧行走。dir 0=上(背) 1=下(前) 2=左 3=右 */
const LOOKP={
  hero:{body:"#e8c25a",body2:"#b9903a",trim:"#4f8f6a",hair:"#241f1c",skin:"#f0cb9e",pants:"#3a4a5a"},
  mom:{body:"#7a4a5a",body2:"#5e3543",trim:"#d8c2a0",hair:"#3a2a2a",skin:"#f0cb9e",pants:"#4a3a3e"},
  liu:{body:"#4f8f6a",body2:"#3a6d50",trim:"#e8c25a",hair:"#8a8a8a",skin:"#eec9a0",pants:"#3b4a44"},
  boy:{body:"#6f8aa6",body2:"#526a82",trim:"#d9e2ea",hair:"#241f1c",skin:"#f0cb9e",pants:"#3f4650"},
  girl:{body:"#c98aa0",body2:"#a0677c",trim:"#f2ece0",hair:"#4a2a30",skin:"#f2d2ac",pants:"#4a3340"},
  teacher:{body:"#5a6a8a",body2:"#434f68",trim:"#c8cfd6",hair:"#3a3a3a",skin:"#eec9a0",pants:"#333b47"},
  clerk:{body:"#8a7a4a",body2:"#6b5d36",trim:"#e8c25a",hair:"#3a2a20",skin:"#eec9a0",pants:"#403828"},
  fob:{body:"#5a4a5a",body2:"#413542",trim:"#8a6a8a",hair:"#151515",skin:"#cfae8a",pants:"#2a2530"},
  smith:{body:"#7a4a3a",body2:"#5b362a",trim:"#e8c25a",hair:"#201a18",skin:"#d9a97e",pants:"#332a26"}
};
function drawActor(x,y,look,dir,step){
  const P=LOOKP[look]||LOOKP.boy;
  const f=(step||0)%4, walk=(f===1||f===3), flip=(dir===2);  // 基图朝右，向左时才翻
  const px=(a,b,w,h,c)=>{ ctx.fillStyle=c; ctx.fillRect(x+(flip?16-a-w:a), y+b, w, h); };
  const OL="#241c18";
  // 影子
  ctx.fillStyle="rgba(18,24,20,.24)";
  ctx.beginPath(); ctx.ellipse(x+8,y+15.5,6,2,0,0,7); ctx.fill();
  // 腿 / 鞋（走路两帧交换）
  if(walk){
    px(5,9,2,4,P.pants); px(9,10,2,3,P.pants);
    px(4,14,3,1,"#211b18"); px(9,14,3,1,"#211b18");
  }else{
    px(5,9,2,4,P.pants); px(9,9,2,4,P.pants);
    px(4,14,3,1,"#211b18"); px(9,14,3,1,"#211b18");
  }
  // 袍身：描边 → 主体 → 领口 → 下摆 → 襟线
  px(2,0,12,10,OL);
  px(3,1,10,8,P.body);            // 肩比头宽，才不像棒棒糖
  px(4,1,8,1,P.trim);             // 领口
  px(5,2,1,5,P.trim);             // 襟线
  px(2,7,12,2,P.body2);           // 下摆
  px(2,8,12,1,"#241c18");
  // 手臂（走路时前后摆）
  if(walk){ px(1,3,2,3,P.skin); px(13,4,2,3,P.skin); }
  else    { px(2,4,1,3,P.skin); px(13,4,1,3,P.skin); }
  // 头（9 像素高，眼睛才放得下）
  px(3,-9,10,10,OL);
  px(4,-8,8,9,P.skin);
  if(dir===0){                       // 朝上：整片后脑
    px(4,-8,8,7,P.hair);
    px(5,-8,6,1,"#3a322c");
    px(7,-2,2,2,P.skin);             // 后颈
  }else if(dir===1){                 // 朝下：刘海 + 双眼 + 嘴
    px(4,-8,8,2,P.hair); px(5,-6,6,1,P.hair);
    px(4,-6,1,4,P.hair); px(11,-6,1,4,P.hair);
    px(6,-4,1,2,"#1b1b1b"); px(9,-4,1,2,"#1b1b1b");
    px(7,-1,2,1,"#c08a72");
  }else{                             // 侧身：后脑发 + 单眼
    px(4,-8,8,3,P.hair);
    px(4,-6,5,5,P.hair);
    px(9,-6,2,1,P.hair);
    px(9,-4,1,2,"#1b1b1b");
    px(10,-1,2,1,"#c08a72");
  }
}

/* 家具贴图 */
function drawFurn(f,c){
  const X=f.x*TS-c.x, Y=f.y*TS-c.y, W=f.w*TS, H=f.h*TS;
  const R=(a,b,w,h,col)=>{ ctx.fillStyle=col; ctx.fillRect(X+a,Y+b,w,h); };
  const edge=(a,b,w,h,col)=>{ ctx.fillStyle=col; ctx.fillRect(X+a,Y+b,w,1); ctx.fillRect(X+a,Y+b+h-1,w,1);
    ctx.fillRect(X+a,Y+b,1,h); ctx.fillRect(X+a+w-1,Y+b,1,h); };
  switch(f.t){
    case "rug": {                       // 地毡：可通行，踩上去
      R(0,0,W,H,"#7a4a46");
      R(1,1,W-2,H-2,"#9c5852");
      edge(1,1,W-2,H-2,"#e8c25a");
      R(3,3,W-6,H-6,"#8a4a46");
      const cx=W>>1, cy=H>>1;
      R(cx-3,cy-6,6,4,"#e8c25a"); R(cx-5,cy-2,10,3,"#e8c25a"); R(cx-3,cy+1,6,4,"#e8c25a");
      R(cx-2,cy-4,4,2,"#9c5852");
      for(let i=0;i<3;i++){ R(4,4+i*2,2,1,"#c07a6a"); R(W-6,4+i*2,2,1,"#c07a6a"); }
      break; }
    case "bed1": {                       // 1×2 单人床：米白床垫 + 青被 + 木架
      R(0,0,16,32,"#7d5a3a");
      R(1,1,14,30,"#f2ece0");           // 床垫
      R(2,2,12,6,"#ffffff");            // 枕头
      R(2,6,12,1,"#ddd3c0");
      R(2,9,12,16,"#6fd6c4");           // 被子
      R(2,9,12,2,"#8fe6d6");            // 折边
      R(2,16,12,1,"#4fb9a8"); R(2,22,12,1,"#4fb9a8");
      R(1,26,14,4,"#d8c8a4");           // 床尾垫
      R(1,26,14,1,"#b9a67f");
      R(0,0,16,3,"#4a3423");            // 床头板
      R(0,0,16,1,"#5e442d");
      edge(0,0,16,32,"#33241a");
      break; }
    case "bed2": {                       // 2×2 双人床
      R(0,0,32,32,"#7d5a3a");
      R(1,1,30,30,"#f2ece0");
      R(2,2,13,6,"#ffffff"); R(17,2,13,6,"#ffffff");
      R(2,6,13,1,"#ddd3c0"); R(17,6,13,1,"#ddd3c0");
      R(2,9,28,16,"#6fd6c4");
      R(2,9,28,2,"#8fe6d6");
      R(2,16,28,1,"#4fb9a8"); R(2,22,28,1,"#4fb9a8");
      R(1,26,30,4,"#d8c8a4");
      R(1,26,30,1,"#b9a67f");
      R(0,0,32,3,"#4a3423"); R(0,0,32,1,"#5e442d");
      edge(0,0,32,32,"#33241a");
      break; }
    case "desk2": {
      R(0,0,W,H,"#6f5334");
      R(1,0,W-2,10,"#a07d52");          // 桌面
      R(1,0,W-2,1,"#c09a66");
      R(3,10,3,5,"#6f5334"); R(W-6,10,3,5,"#6f5334");  // 桌腿
      R(6,3,W-14,4,"#8a6a44");          // 抽屉
      R(8,4,2,2,"#e8c25a");
      edge(0,0,W,H,"#4f3a24");
      break; }
    case "desk1": {
      R(0,1,16,11,"#6f5334");
      R(1,1,14,8,"#a07d52");
      R(1,1,14,1,"#c09a66");
      R(3,9,2,5,"#6f5334"); R(11,9,2,5,"#6f5334");
      R(8,3,3,3,"#e8c25a");             // 桌上的书
      edge(0,1,16,11,"#4f3a24");
      break; }
    case "chair": {                     // 可通行
      R(3,4,10,8,"#8a6a44");
      R(4,5,8,6,"#a07d52");
      R(4,1,8,3,"#8a6a44");             // 靠背
      R(3,12,2,3,"#6f5334"); R(11,12,2,3,"#6f5334");
      edge(3,4,10,8,"#4f3a24");
      break; }
    case "podium": {
      R(0,0,W,H,"#5b3f2a");
      R(1,0,W-2,8,"#8a6a44");
      R(1,0,W-2,1,"#b08c5a");
      R(3,9,W-6,6,"#5b3f2a");
      R(6,11,W-12,2,"#e8c25a");
      edge(0,0,W,H,"#3e2a1c");
      break; }
    case "shelf": {
      R(0,0,W,H,"#5b3f2a");
      R(1,2,W-2,H-4,"#3b2b1e");
      for(let s=0;s<3;s++){
        const yy=4+s*9;
        R(1,yy+7,W-2,1,"#8a6a44");
        const cols=["#b23a3a","#4f8f6a","#e8c25a","#6f8fd6","#c98aa0"];
        for(let b=0;b<4;b++) R(2+b*3, yy, 2, 6, cols[(s*4+b)%5]);
      }
      edge(0,0,W,H,"#3e2a1c");
      break; }
    case "altar": {
      R(0,2,W,H-2,"#6b2233");
      R(1,2,W-2,2,"#8a2f42");           // 红布
      R(2,H-2,W-4,2,"#e8c25a");
      const cx=W>>1;
      R(cx-4,0,8,4,"#c9a24a");          // 香炉
      R(cx-3,1,6,1,"#8a6a2a");
      R(cx-1,-4,1,4,"#8a8a8a"); R(cx+2,-3,1,3,"#8a8a8a");
      edge(0,2,W,H-2,"#43151f");
      break; }
    case "counter": {
      R(0,0,W,H,"#5b3f2a");
      R(1,0,W-2,7,"#a07d52");
      R(1,0,W-2,1,"#c09a66");
      for(let i=0;i<Math.floor(W/16);i++){ R(2+i*16,8,13,6,"#6f5334"); R(4+i*16,10,2,2,"#e8c25a"); }
      edge(0,0,W,H,"#3e2a1c");
      break; }
    case "anvil": {
      R(2,2,12,7,"#3f4348");
      R(0,3,16,3,"#565c63");
      R(6,4,4,1,"#8b929a");
      R(4,9,8,4,"#5b3f2a");             // 木墩
      edge(2,2,12,7,"#22262a");
      break; }
    case "stove": {
      R(0,0,W,H,"#4a3f3a");
      R(2,2,W-4,H-4,"#5f524a");
      R(4,H-14,W-8,10,"#2a1d16");       // 炉口
      R(6,H-11,W-12,6,"#c9542f");       // 火光
      R(8,H-10,W-16,3,"#e8c25a");
      R(4,3,W-8,3,"#7a6a60");
      edge(0,0,W,H,"#2b221f");
      break; }
    case "crate": {
      R(0,1,16,14,"#8a6a44");
      R(1,2,14,12,"#a07d52");
      R(1,2,14,1,"#c09a66");
      ctx.fillStyle="#6f5334";
      ctx.fillRect(X+2,Y+8,12,1); ctx.fillRect(X+8,Y+3,1,11);
      edge(0,1,16,14,"#4f3a24");
      break; }
    case "pot": {
      R(4,7,8,8,"#8a5a3a");
      R(5,7,6,2,"#a87a52");
      R(6,3,1,5,"#4f8f6a"); R(9,4,1,4,"#4f8f6a"); R(7,2,2,1,"#4f8f6a");
      ctx.fillStyle="#6fd6c4"; ctx.fillRect(X+7,Y+1,2,2);
      edge(4,7,8,8,"#5e3a24");
      break; }
    case "device": {                    // 符箓鉴定仪
      R(1,1,14,14,"#31363d");
      R(2,2,12,7,"#1c2026");            // 屏
      const cols=["#e8c25a","#6fd6c4","#b23a3a","#4f8f6a","#8a7ad6","#d9b83c","#6f8fd6","#c98aa0"];
      for(let i=0;i<8;i++) R(3+i*1.4, 10, 1, 3, cols[i]);
      R(3,13,8,1,"#5b6570");
      edge(1,1,14,14,"#14151a");
      break; }
  }
}
function drawWorld(){
  const m=map(), c=cam();
  for(let y=0;y<m.h;y++) for(let x=0;x<m.w;x++){
    const sx=x*TS-c.x, sy=y*TS-c.y;
    if(sx<-TS||sy<-TS||sx>240||sy>176) continue;
    drawTile(m.g[y][x],sx,sy,x,y);
  }
  (m.furn||[]).forEach(f=>{
    const sx=f.x*TS-c.x, sy=f.y*TS-c.y;
    if(sx<-64||sy<-64||sx>240||sy>176) return;
    drawFurn(f,c);
  });
  (m.items||[]).forEach(it=>{
    if(it.taken) return;
    const sx=it.x*TS-c.x, sy=it.y*TS-c.y;
    // 地上的物件：小包袱 / 书包
    const big=it.special==="bag";
    ctx.fillStyle="rgba(0,0,0,.25)"; ctx.fillRect(sx+3,sy+14,10,2);
    ctx.fillStyle=big?"#7a5a3a":"#4a5a6a";
    ctx.fillRect(sx+4,sy+(big?6:8),8,big?8:6);
    ctx.fillStyle=big?"#a07a52":"#5f7285"; ctx.fillRect(sx+4,sy+(big?6:8),8,2);
    ctx.fillStyle="#e8c25a"; ctx.fillRect(sx+7,sy+(big?9:10),2,2);
    ctx.fillStyle="#2a2320"; ctx.fillRect(sx+9,sy+(big?4:6),1,3);   // 背带
    if((G.frame>>4)%2===0){ ctx.fillStyle="rgba(232,194,90,.85)"; ctx.fillRect(sx+14,sy+3,2,2); }
  });
  (m.npcs||[]).forEach(n=>{
    const sx=n.x*TS-c.x, sy=n.y*TS-c.y;
    if(sx<-16||sy<-16||sx>240||sy>176) return;
    drawActor(sx,sy,n.look,n.dir===undefined?1:n.dir,n.step||0);
  });
  const p=G.player;
  drawActor(p.x*TS-c.x,p.y*TS-c.y,"hero",p.dir,p.step);
}
function wrapText(text,maxw,fs){
  ctx.font=fs+'px "Microsoft YaHei",monospace';
  const out=[]; let cur="";
  for(const ch of text){
    if(ch==="\n"){ out.push(cur); cur=""; continue; }
    if(ctx.measureText(cur+ch).width>maxw){ out.push(cur); cur=ch; }
    else cur+=ch;
  }
  if(cur) out.push(cur);
  return out;
}
function hpColor(r){ return r>0.5?"#4fae5a":(r>0.2?"#d9b83c":"#b23a3a"); }
function drawHUD(){
  ctx.font='9px "Microsoft YaHei",monospace';
  ctx.fillStyle="rgba(20,21,26,.72)"; ctx.fillRect(0,0,240,13);
  ctx.fillStyle="#c8cfd6"; ctx.fillText(map().name,5,9);
  ctx.fillStyle="#e8c25a"; ctx.fillText(G.money+" 铢",76,9);
  if(G.badges.length){ ctx.fillStyle="#c8cfd6"; ctx.fillText("道印 "+G.badges.length+"/8",124,9); }
  const me=G.party.find(x=>x.hp>0);
  if(me){
    ctx.fillStyle="#f2ece0"; ctx.fillText(me.name.slice(0,3)+" L"+me.level,164,9);
  }
  // 右上角：唤出灵讯（鼠标/触屏可点）
  ctx.fillStyle="#2b3138"; ctx.fillRect(220,1,18,11);
  ctx.strokeStyle="#e8c25a"; ctx.lineWidth=1; ctx.strokeRect(220.5,1.5,17,10);
  ctx.fillStyle="#e8c25a"; ctx.fillText("符",224,10);
  zone(220,1,18,12,"menu",null);
}

/* ---------- 9. 对话 ---------- */
const DLG={on:false,items:[],i:0,shown:0,cb:null};
function say(text,who){ DLG.items.push({t:text,w:who||""}); }
function startDlg(cb){
  DLG.on=true; DLG.i=0; DLG.shown=0; DLG.cb=cb||null; G.mode="dialog";
}
function dlgDone(){
  const it=DLG.items[DLG.i];
  return !it || DLG.shown>=it.t.length;
}
function dlgAdvance(){
  if(!DLG.items.length){ DLG.on=false; G.mode="map"; return; }
  if(!dlgDone()){ DLG.shown=DLG.items[DLG.i].t.length; return; }
  sfx("blip");
  if(DLG.i<DLG.items.length-1){ DLG.i++; DLG.shown=0; return; }
  DLG.on=false; DLG.items=[]; const f=DLG.cb; DLG.cb=null;
  G.mode="map"; if(f) f();
}
function drawDlg(){
  const it=DLG.items[DLG.i]; if(!it) return;
  const hasN=!!it.w;
  const h=hasN?56:46, top=160-h-2;
  ctx.fillStyle="#14151a"; ctx.fillRect(0,top,240,h);
  ctx.fillStyle="#f2ece0"; ctx.fillRect(2,top+2,236,h-4);
  ctx.font='10px "Microsoft YaHei",monospace';
  let y0=top+16;
  if(hasN){
    const w=ctx.measureText(it.w).width+12;
    ctx.fillStyle="#e8c25a"; ctx.fillRect(6,top-9,w,14);
    ctx.fillStyle="#14151a"; ctx.fillText(it.w,12,top+2);
    y0=top+22;
  }
  const full=it.t.slice(0,Math.floor(DLG.shown));
  const lines=wrapText(full,220,10);
  ctx.fillStyle="#14151a";
  lines.slice(0,3).forEach((l,i)=>ctx.fillText(l,10,y0+i*13));
  if(dlgDone()&&(G.frame>>4)%2===0){ ctx.fillStyle="#b23a3a"; ctx.fillRect(228,top+h-10,5,4); }
  zone(0,top,240,h,"a",null);
}

/* ---------- 10. 战斗 ---------- */
let B=null;
function stageMul(s){ return s>=0?(2+s)/2:2/(2-s); }
function bStat(mon,side,key){
  const s=B.st[side][key]||0;
  let v=mon[key]*stageMul(s);
  if(key==="spe"&&mon.status==="par") v*=0.5;
  return Math.max(1,Math.floor(v));
}
function newSideSt(){ return {atk:0,def:0,spa:0,spd2:0,spe:0,acc:0,eva:0}; }
function startBattle(enemy,opt){
  opt=opt||{};
  B={enemy,msgs:[],after:null,phase:"menu",sel:0,idx:0,
     st:{p:newSideSt(),e:newSideSt()},
     pActive:(G.party.find(m=>m.hp>0)||null),
     trainer:opt.trainer||null,teamIdx:0,isTrainer:!!opt.trainer,
     anim:{shake:0,flash:0},tries:0,flinch:null};
  G.mode="battle";
  G.dex[enemy.no]={seen:1,caught:(G.dex[enemy.no]||{}).caught||0};
  bPush((opt.trainer?opt.trainer.name+" 派出了 ":"野生的 ")+enemy.name+" 出现了！");
  B.after=()=>{ B.phase="menu"; B.sel=0; B.idx=0; };
}
function bPush(t){ B.msgs.push(t); }
function calcDamage(att,def,mv,aSide,dSide){
  const e=eff(mv.t,def.type);
  const phys=mv.e==="物理";
  let A=bStat(att,aSide,phys?"atk":"spa");
  const D=bStat(def,dSide,phys?"def":"spd2");
  if(att.status==="brn"&&phys) A=Math.floor(A*0.5);
  const crit=Math.random()<1/16;
  const stab=(mv.t===att.type)?1.5:1;
  let dmg=Math.floor(((2*att.level/5+2)*mv.p*A/D)/50)+2;
  dmg=dmg*e*stab*(crit?1.5:1)*(0.85+Math.random()*0.15);
  return {dmg:e===0?0:Math.max(1,Math.floor(dmg)),e,crit};
}
function doMove(user,target,mvName,uSide,tSide){
  const mv=MV[mvName];
  bPush(user.name+" 使用了 "+mvName+"！");
  let hitRate=mv.a*stageMul(B.st[uSide].acc||0)/stageMul(B.st[tSide].eva||0);
  if(Math.random()*100>hitRate){ bPush("但是没有命中。"); return; }
  if(mv.e==="变化"){ applyChange(user,target,mv,uSide,tSide); return; }
  const r=calcDamage(user,target,mv,uSide,tSide);
  if(r.e===0){ bPush("对 "+target.name+" 完全没有效果……"); sfx("weak"); return; }
  target.hp=Math.max(0,target.hp-r.dmg);
  if(SET.anim){ B.anim.shake=6; if(r.e===2) B.anim.flash=8; }
  sfx(r.e===2?"super":(r.e===0.5?"weak":"hit"));
  let line="";
  if(r.crit) line+="会心一击！";
  if(r.e===2) line+="效果拔群！";
  if(r.e===0.5) line+="效果不太好……";
  bPush(line+target.name+" 受到 "+r.dmg+" 点伤害。");
  if(mv.s==="drain"){
    const h=Math.max(1,Math.floor(r.dmg/2));
    user.hp=Math.min(user.maxhp,user.hp+h);
    bPush(user.name+" 吸取了 "+h+" 点体力。");
  }
  if(mv.s==="recoil"){
    const h=Math.max(1,Math.floor(r.dmg/4));
    user.hp=Math.max(0,user.hp-h);
    bPush(user.name+" 受到反噬，损失 "+h+" 点体力。");
  }
  if(mv.st&&target.hp>0&&!target.status&&Math.random()*100<(mv.ch||0)) applyStatus(target,mv.st);
  if(mv.s==="flinch") B.flinch=target;
}
function applyStatus(mon,st){
  mon.status=st;
  if(st==="brn") bPush(mon.name+" 被灼伤了！");
  if(st==="par") bPush(mon.name+" 麻痹了，行动变慢！");
  if(st==="slp"){ mon.sleep=1+rnd(3); bPush(mon.name+" 睡着了！"); }
}
function applyChange(user,target,mv,uSide,tSide){
  const s=mv.s||"";
  const up=(side,key,n)=>{ B.st[side][key]=clamp((B.st[side][key]||0)+n,-4,4); };
  if(s==="def+2"){ up(uSide,"def",2); bPush(user.name+" 的防御大幅提升了！"); }
  else if(s==="spe+2"){ up(uSide,"spe",2); bPush(user.name+" 的速度大幅提升了！"); }
  else if(s==="spd-2"){ up(tSide,"spe",-2); bPush(target.name+" 的速度大幅下降了！"); }
  else if(s==="acc-1"){ up(tSide,"acc",-1); bPush(target.name+" 的命中下降了！"); }
  else if(s==="def-1"){ up(tSide,"def",-1); bPush(target.name+" 的防御下降了！"); }
  else if(s==="selfdef-1"){ up(uSide,"def",-1); bPush(user.name+" 的防御下降了！"); }
  else if(s==="selfspd-1"){ up(uSide,"spe",-1); bPush(user.name+" 的速度下降了！"); }
  else if(s==="par"){ if(!target.status) applyStatus(target,"par"); else bPush("但是失败了。"); }
  else if(s==="cure"){ user.status=null; user.sleep=0; bPush(user.name+" 的异常状态被清除了！"); }
  else if(s==="heal50"||s==="heal30"||s==="heal25"){
    const rate=s==="heal50"?0.5:(s==="heal30"?0.3:0.25);
    const h=Math.floor(user.maxhp*rate);
    user.hp=Math.min(user.maxhp,user.hp+h);
    bPush(user.name+" 回复了 "+h+" 点体力。"); sfx("heal");
  } else if(s==="flinch"){ B.flinch=target; }
}
function turnResolve(action){
  const me=B.pActive, en=B.enemy;
  B.flinch=null;
  let playerFirst=true;
  if(action.type==="move"){
    const pm=MV[me.moves[action.idx].n];
    if(pm.s==="first") playerFirst=true;
    else {
      const ps=bStat(me,"p","spe"), es=bStat(en,"e","spe");
      playerFirst=(ps>es)||(ps===es&&Math.random()<0.5);
    }
  }
  const enemyTurn=()=>{
    if(en.hp<=0) return;
    if(B.flinch===en){ bPush(en.name+" 因为畏缩无法行动！"); return; }
    if(en.status==="par"&&Math.random()<0.25){ bPush(en.name+" 因麻痹无法行动！"); return; }
    if(en.status==="slp"){ if(en.sleep>0){ en.sleep--; bPush(en.name+" 还在睡。"); return; } en.status=null; }
    const pool=en.moves.filter(m=>MV[m.n].e!=="变化");
    doMove(en,me,(Math.random()<0.75&&pool.length)?pick(pool).n:pick(en.moves).n,"e","p");
  };
  const playerTurn=()=>{
    if(me.hp<=0) return;
    if(me.status==="par"&&Math.random()<0.25){ bPush(me.name+" 因麻痹无法行动！"); return; }
    if(me.status==="slp"){ if(me.sleep>0){ me.sleep--; bPush(me.name+" 还在睡。"); return; } me.status=null; bPush(me.name+" 醒了！"); }
    const slot=me.moves[action.idx];
    slot.pp=Math.max(0,slot.pp-1);
    doMove(me,en,slot.n,"p","e");
  };
  if(action.type==="move"){
    if(playerFirst){ playerTurn(); if(en.hp>0) enemyTurn(); }
    else { if(en.hp>0) enemyTurn(); if(me.hp>0) playerTurn(); }
  } else enemyTurn();
  [[me,"p"],[en,"e"]].forEach(pair=>{
    const mon=pair[0];
    if(mon&&mon.hp>0&&mon.status==="brn"){
      const d=Math.max(1,Math.floor(mon.maxhp/16));
      mon.hp=Math.max(0,mon.hp-d);
      bPush(mon.name+" 受到灼伤伤害 "+d+" 点。");
    }
  });
  B.after=()=>postTurn(me,en);
}
function postTurn(me,en){
  if(en.hp<=0){ enemyFainted(); return; }
  if(!me||me.hp<=0){ playerFainted(); return; }
  B.phase="menu"; B.sel=0; B.idx=0;
}
function enemyFainted(){
  const en=B.enemy;
  bPush(en.name+" 倒下了！"); sfx("faint");
  const me=B.pActive;
  if(me) gainExp(me,en.level*18);
  if(B.isTrainer&&B.teamIdx<B.trainer.team.length-1){
    B.teamIdx++;
    const t=B.trainer.team[B.teamIdx];
    B.st.e=newSideSt();
    B.after=()=>{
      B.enemy=mkMon(t[0],t[1]);
      G.dex[B.enemy.no]={seen:1,caught:(G.dex[B.enemy.no]||{}).caught||0};
      bPush(B.trainer.name+" 派出了 "+t[0]+"！");
      B.after=()=>{ B.phase="menu"; B.sel=0; B.idx=0; };
    };
    return;
  }
  B.after=()=>endBattle(true);
}
function playerFainted(){
  const me=B.pActive;
  bPush(me.name+" 倒下了！"); sfx("faint");
  B.st.p=newSideSt();
  if(!G.party.some(m=>m.hp>0)){
    B.after=()=>{
      bPush("你的符箓一张张暗了下去……");
      bPush("再睁眼时，你躺在最近的偏房里。符箓替你挡了一下。");
      B.after=()=>{
        G.party.forEach(m=>{ m.hp=m.maxhp; m.status=null; });
        G.money=Math.max(0,G.money-Math.floor(G.money*0.1));
        warpTo("town",5,6,1);
        B=null; G.mode="map";
      };
    };
    return;
  }
  B.phase="faint"; B.idx=0;
}
function endBattle(win){
  if(win&&B.isTrainer&&B.trainer){
    const tr=B.trainer, prize=tr.money||200;
    G.money+=prize;
    bPush("你获得了 "+prize+" 灵铢。");
    B.after=()=>{
      if(tr.after) bPush(tr.name+"："+tr.after);
      B.after=()=>{
        if(tr.npc) tr.npc.done=true;
        B=null; G.mode="map";
        if(tr.onWin) tr.onWin();
        if(DLG.items.length){ startDlg(); }
      };
    };
    return;
  }
  B.after=()=>{ B=null; G.mode="map"; };
}
function gainExp(mon,amount){
  bPush(mon.name+" 获得了 "+amount+" 点经验。");
  mon.exp+=amount;
  let leveled=false;
  while(mon.level<30&&mon.exp>=needExp(mon.level)){
    mon.exp-=needExp(mon.level);
    mon.level++; recalc(mon); leveled=true;
    bPush(mon.name+" 升到了 "+mon.level+" 级！"); sfx("level");
  }
  if(leveled&&mon.level>=16&&EVO[mon.name]){
    const to=EVO[mon.name];
    bPush("咦……？"+mon.name+" 的样子有点不对。");
    bPush("（"+mon.name+" 进化成了 "+to+"！）");
    const keep={exp:mon.exp,tame:mon.tame,hp:mon.hp,maxhp:mon.maxhp};
    const nm=mkMon(to,mon.level);
    nm.exp=keep.exp; nm.tame=keep.tame;
    nm.hp=Math.min(nm.maxhp,Math.max(1,keep.hp+nm.maxhp-keep.maxhp));
    Object.assign(mon,nm);
    G.dex[mon.no]={seen:1,caught:1};
    sfx("level");
  }
}
function tryCatch(ball){
  const en=B.enemy;
  G.bag[ball]=(G.bag[ball]||0)-1;
  const mult=ball==="赤符"?1.5:(ball==="玄符"?2:1);
  const cond=(3*en.maxhp-2*en.hp)/(3*en.maxhp);
  const stB=en.status?(en.status==="slp"?1.3:(en.status==="par"?1.15:1)):1;
  const a=Math.max(3,Math.min(255,Math.floor(cond*(en.catchRate||2)*62*mult*stB)));
  bPush("你甩出了 "+ball+"。符纸在空中展开，纹路一圈圈亮起来。");
  if(Math.random()*256<a){
    bPush("……妖物的身影被压进符面。符纹闭合。"); sfx("ok");
    const mon=mkMon(en.name,en.level);
    mon.hp=Math.max(1,en.hp); mon.tame=50;
    G.dex[en.no]={seen:1,caught:1};
    bPush("（"+en.name+" 已收入符匣）");
    if(G.party.length<6) G.party.push(mon); else G.box.push(mon);
    B.after=()=>endBattle(false);
  }else{
    bPush("符箓弹开了。妖物挣了出来。");
    B.after=()=>{
      const me=B.pActive;
      if(en.status==="par"&&Math.random()<0.25) bPush(en.name+" 因麻痹无法行动！");
      else {
        const pool=en.moves.filter(m=>MV[m.n].e!=="变化");
        doMove(en,me,(Math.random()<0.75&&pool.length)?pick(pool).n:pick(en.moves).n,"e","p");
      }
      B.after=()=>postTurn(me,en);
    };
  }
}
function runAway(){
  const me=B.pActive, en=B.enemy;
  if(B.isTrainer){ bPush("训练家对战不能逃走！"); B.after=()=>{ B.phase="menu"; }; return; }
  const a=Math.floor(me.spe*128/Math.max(1,en.spe))+30*B.tries;
  B.tries++;
  if(a>255||Math.random()*256<a){
    bPush("你退回到了安全的地方。");
    B.after=()=>{ B=null; G.mode="map"; };
  }else{
    bPush("没能逃掉！");
    B.after=()=>{
      const pool=en.moves.filter(m=>MV[m.n].e!=="变化");
      doMove(en,me,(Math.random()<0.75&&pool.length)?pick(pool).n:pick(en.moves).n,"e","p");
      B.after=()=>postTurn(me,en);
    };
  }
}
const BMENU=["招式","符箓","队友","逃走"];
function bKey(k){
  if(!B) return;
  if(B.msgs.length){
    if(k!=="a") return;
    B.msgs.shift(); sfx("blip");
    if(!B.msgs.length&&B.after){ const f=B.after; B.after=null; f(); }
    return;
  }
  // 消息放完后仍有待执行的后续（例如结算、连锁演出），先跑完再回到操作
  if(B.after){ const f=B.after; B.after=null; f(); return; }
  const me=B.pActive;
  if(B.phase==="menu"){
    if(k==="up") B.sel=0;        // ↑ 招式
    else if(k==="left") B.sel=1; // ← 换兽
    else if(k==="right") B.sel=2;// → 背包
    else if(k==="down") B.sel=3; // ↓ 逃走
    if(k==="a"){
      sfx("ok");
      if(B.sel===0){ B.phase="move"; B.idx=0; }
      else if(B.sel===1){ B.phase="bag"; B.idx=0; }
      else if(B.sel===2){ B.phase="switch"; B.idx=0; }
      else { B.phase="wait"; runAway(); }
    }
  } else if(B.phase==="move"){
    if(!me){ B.phase="faint"; return; }
    const n=me.moves.length;
    if(B.idx>=n) B.idx=0;
    if(k==="up") B.idx=0;
    else if(k==="right") B.idx=Math.min(1,n-1);
    else if(k==="down") B.idx=Math.min(2,n-1);
    else if(k==="left") B.idx=Math.min(3,n-1);
    else if(k==="b") B.phase="menu";
    else if(k==="a"){
      if(me.moves[B.idx].pp<=0){ bPush("这个招式的灵力用完了。"); return; }
      B.phase="wait"; turnResolve({type:"move",idx:B.idx});
    }
  } else if(B.phase==="bag"){
    const list=Object.keys(G.bag).filter(x=>G.bag[x]>0&&(x.indexOf("符")>=0||x==="灵砂"||x==="灵膏"));
    if(!list.length){ bPush("符匣是空的。"); B.phase="menu"; return; }
    if(k==="up") B.idx=(B.idx+list.length-1)%list.length;
    else if(k==="down") B.idx=(B.idx+1)%list.length;
    else if(k==="b") B.phase="menu";
    else if(k==="a"){
      const it=list[B.idx];
      if(it.indexOf("符")>=0){
        if(B.isTrainer){ bPush("不能对别人的妖物扔符箓。"); return; }
        B.phase="wait"; tryCatch(it);
      }else{
        const heal=it==="灵砂"?20:60;
        if(!me||me.hp>=me.maxhp){ bPush("体力是满的。"); return; }
        me.hp=Math.min(me.maxhp,me.hp+heal); G.bag[it]--; sfx("heal");
        B.phase="wait";
        bPush("你对 "+me.name+" 使用了 "+it+"，回复 "+heal+" 点体力。");
        B.after=()=>{
          const en=B.enemy;
          const pool=en.moves.filter(m=>MV[m.n].e!=="变化");
          doMove(en,me,(Math.random()<0.75&&pool.length)?pick(pool).n:pick(en.moves).n,"e","p");
          B.after=()=>postTurn(me,en);
        };
      }
    }
  } else if(B.phase==="switch"||B.phase==="faint"){
    const list=G.party;
    if(k==="up") B.idx=(B.idx+list.length-1)%list.length;
    else if(k==="down") B.idx=(B.idx+1)%list.length;
    else if(k==="b"&&B.phase==="switch") B.phase="menu";
    else if(k==="a"){
      const m=list[B.idx];
      if(!m||m.hp<=0||m===B.pActive) return;
      const idx=G.party.indexOf(m);
      G.party.splice(idx,1); G.party.unshift(m);
      B.pActive=m; B.st.p=newSideSt(); sfx("ok");
      if(B.phase==="faint"){
        B.phase="menu"; B.sel=0; B.idx=0;
        bPush("上吧，"+m.name+"！");
        return;
      }
      B.phase="wait";
      bPush("回来吧。上吧，"+m.name+"！");
      B.after=()=>{
        const en=B.enemy;
        const pool=en.moves.filter(x=>MV[x.n].e!=="变化");
        doMove(en,m,(Math.random()<0.75&&pool.length)?pick(pool).n:pick(en.moves).n,"e","p");
        B.after=()=>postTurn(m,en);
      };
    }
  }
}
function panel(x,y,w,h){
  ctx.fillStyle="#f2ece0"; ctx.fillRect(x,y,w,h);
  ctx.strokeStyle="#14151a"; ctx.lineWidth=1; ctx.strokeRect(x+.5,y+.5,w-1,h-1);
}
function bar(x,y,w,h,r){
  ctx.fillStyle="#c9c9c9"; ctx.fillRect(x,y,w,h);
  ctx.fillStyle=hpColor(r); ctx.fillRect(x,y,Math.max(0,w*clamp(r,0,1)),h);
}
function tag(x,y,st){
  const m={brn:["灼","#c9542f"],par:["麻","#d9b83c"],slp:["睡","#4f8fb5"]}[st];
  if(!m) return;
  ctx.fillStyle=m[1]; ctx.fillRect(x,y,11,10);
  ctx.fillStyle="#14151a"; ctx.font='8px "Microsoft YaHei",monospace'; ctx.fillText(m[0],x+2,y+8);
}
/* 妖物立绘：按卦象出生型，像素块拼，front/back 决定有没有眼睛 */
const BSHAPE={乾:"quad",兑:"biped",坎:"fish",离:"quad",坤:"serpent",震:"quad",巽:"bird",艮:"blob"};
function drawBeast(cx,cy,mon,S0,flipX){
  const S=S0||1;
  const c=TCOL[mon.type]||"#9a9a9a", d=TCOL2[mon.type]||"#5a5a5a";
  if(flipX){ ctx.save(); ctx.translate(cx*2,0); ctx.scale(-1,1); }
  const R=(a,b,w,h,col)=>{ ctx.fillStyle=col;
    ctx.fillRect(Math.round(cx+a*S),Math.round(cy+b*S),
                 Math.max(1,Math.round(w*S)),Math.max(1,Math.round(h*S))); };
  const DK="#1d1d22", LT="rgba(255,255,255,.34)", SH="rgba(0,0,0,.20)";
  ctx.fillStyle="rgba(0,0,0,.26)";
  ctx.beginPath(); ctx.ellipse(cx,cy+1,15*S,4*S,0,0,7); ctx.fill();
  const sh=BSHAPE[mon.type]||"quad";
  if(sh==="quad"){
    R(-4,-9,9,8,d); R(-13,-11,9,9,c);            // 后腿 / 身
    R(-13,-15,26,11,d); R(-12,-16,24,10,c);
    R(-10,-12,18,4,LT);                          // 腹
    R(5,-26,12,11,c); R(5,-27,12,3,d);           // 头
    R(4,-29,4,5,d); R(13,-29,4,5,d);             // 耳
    R(13,-23,3,3,DK); R(13,-23,1,1,"#fff");      // 眼
    R(15,-18,4,2,DK);                            // 口
    R(-11,0,4,2,DK); R(-3,0,4,2,DK); R(4,0,4,2,DK); R(10,0,4,2,DK);
    R(-17,-19,5,3,d);                            // 尾
    if(mon.level>=16){ R(-14,-20,4,4,d); R(-9,-21,4,4,d); }
  }else if(sh==="bird"){
    R(-6,-17,13,12,c); R(-6,-18,13,4,d);
    R(-13,-16,5,9,d);                            // 翅
    R(-2,-25,10,8,c); R(-2,-26,10,3,d);          // 头
    R(7,-22,5,3,"#e8c25a");                      // 喙
    R(3,-23,2,2,DK); R(3,-23,1,1,"#fff");
    R(-9,-9,4,9,d);                              // 尾羽
    R(-3,0,2,2,"#e8c25a"); R(3,0,3,2,"#e8c25a"); // 爪
    R(-7,-12,11,3,LT);
  }else if(sh==="fish"){
    R(-9,-16,17,12,c); R(-9,-17,17,3,d);
    R(-3,-5,11,4,c); R(-13,-13,5,7,d);           // 尾鳍
    R(-4,-20,7,4,d);                             // 背鳍
    R(5,-14,3,3,DK); R(5,-14,1,1,"#fff");
    R(-9,-11,14,3,LT);
    R(-6,-2,4,2,"rgba(255,255,255,.25)");
  }else if(sh==="serpent"){
    R(-12,-6,24,6,d); R(-11,-7,22,5,c);          // 盘身
    R(-7,-13,15,7,d); R(-6,-14,13,6,c);
    R(1,-27,10,9,c); R(1,-28,10,3,d);            // 头
    R(9,-24,3,3,DK); R(9,-24,1,1,"#fff");
    R(1,-31,3,4,d); R(8,-31,3,4,d);              // 角
    R(-14,-9,4,4,c);
    R(-5,-10,12,2,LT);
  }else if(sh==="blob"){
    R(-12,-13,24,12,d); R(-11,-14,22,11,c);
    R(-8,-18,7,5,d); R(1,-19,8,6,d);             // 石疙瘩
    R(3,-12,3,3,DK); R(3,-12,1,1,"#fff");
    R(-3,-12,3,3,DK); R(-5,-8,9,2,DK);           // 嘴
    R(-9,-10,16,3,LT);
    R(-10,-1,4,2,"rgba(0,0,0,.25)");
  }else{ // biped：草木类，细腰 + 叶冠 + 尾巴
    R(-6,-2,4,2,DK); R(3,-2,4,2,DK);              // 脚
    R(-5,-11,10,9,c); R(-5,-12,10,2,d);           // 躯干
    R(-3,-8,6,2,LT);                              // 腹
    R(-9,-10,3,6,d); R(7,-10,3,6,d);              // 手臂
    R(-5,-22,10,10,c); R(-5,-23,10,3,d);          // 头
    R(-2,-18,2,2,DK); R(2,-18,2,2,DK);            // 双眼
    R(2,-18,1,1,"#fff");
    R(-3,-15,6,1,DK);                             // 嘴
    R(0,-27,3,5,"#4f8f6a"); R(0,-28,3,2,"#6fae5a"); // 叶冠
    R(-4,-25,3,4,"#4f8f6a"); R(3,-26,3,4,"#4f8f6a");
    R(-11,-7,5,3,d);                              // 尾巴
  }
  if(mon.status==="brn"){ ctx.fillStyle="rgba(201,84,47,.30)"; ctx.fillRect(cx-16*S,cy-30*S,32*S,30*S); }
  if(mon.status==="par"){ ctx.fillStyle="rgba(217,184,60,.26)"; ctx.fillRect(cx-16*S,cy-30*S,32*S,30*S); }
  if(mon.status==="slp"){ ctx.fillStyle="rgba(90,140,190,.26)"; ctx.fillRect(cx-16*S,cy-30*S,32*S,30*S); }
  if(flipX) ctx.restore();
}
function drawBattle(){
  const en=B.enemy, me=B.pActive;
  B.t=(B.t||0)+1;
  const shake=B.anim.shake>0?rnd(3)-1:0;
  if(B.anim.shake>0) B.anim.shake--;
  ctx.save(); if(shake) ctx.translate(shake,0);
  /* 背景：天 / 远山 / 草地，仿 GBA 三层色带 */
  if(map().outdoor){
    const sky=ctx.createLinearGradient(0,0,0,52);
    sky.addColorStop(0,"#8fb8c9"); sky.addColorStop(0.55,"#a9c8d2"); sky.addColorStop(1,"#c3d6d5");
    ctx.fillStyle=sky; ctx.fillRect(0,0,240,52);
    // 两团软云
    ctx.fillStyle="rgba(255,255,255,.55)";
    ctx.beginPath(); ctx.ellipse(150,11,16,4,0,0,7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(160,9,8,2.6,0,0,7); ctx.fill();
    ctx.fillStyle="rgba(255,255,255,.4)";
    ctx.beginPath(); ctx.ellipse(196,22,20,4,0,0,7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(206,20,10,2.5,0,0,7); ctx.fill();
    ctx.fillStyle="#4a7a63"; ctx.fillRect(0,44,240,26);
    // 远山
    ctx.fillStyle="#3d6a58";
    ctx.beginPath(); ctx.moveTo(-10,58); ctx.lineTo(50,26); ctx.lineTo(110,58); ctx.fill();
    ctx.beginPath(); ctx.moveTo(90,58); ctx.lineTo(160,30); ctx.lineTo(230,58); ctx.fill();
    ctx.fillStyle="rgba(226,238,236,.16)"; ctx.fillRect(0,50,240,8);
    ctx.fillStyle="#568a6c"; ctx.fillRect(0,58,240,18);
    ctx.fillStyle="#6aa079"; ctx.fillRect(0,58,240,4);
    // 前景草
    ctx.fillStyle="#4d8a5c"; ctx.fillRect(0,76,240,42);
    for(let i=0;i<26;i++){
      const gx=(i*11+((G.frame>>3)%11))%244-2;
      ctx.fillStyle=i%2?"#5c9c69":"#437a52";
      ctx.fillRect(gx,80+(i%5)*6,2,4);
    }
  }else{
    ctx.fillStyle="#2a2630"; ctx.fillRect(0,0,240,52);
    ctx.fillStyle="#3a3444"; ctx.fillRect(0,30,240,40);
    ctx.fillStyle="#474053"; ctx.fillRect(0,66,240,52);
    ctx.fillStyle="#544b62"; ctx.fillRect(0,66,240,3);
    for(let i=0;i<5;i++){ ctx.fillStyle="#3a3444"; ctx.fillRect(8+i*48,74,34,1); }
  }
  // 站台
  const enter=Math.min(1,B.t/12);
  const ex=176+(1-enter)*76, px=62-(1-enter)*76;
  ctx.fillStyle="rgba(20,30,24,.28)";
  ctx.beginPath(); ctx.ellipse(172,60,30,7,0,0,7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(62,99,40,10,0,0,7); ctx.fill();
  drawBeast(ex,58,en,1.15,true);
  if(me) drawBeast(px,98,me,1.4,false);
  ctx.restore();
  if(B.anim.flash>0){ B.anim.flash--; ctx.fillStyle="rgba(255,255,255,.16)"; ctx.fillRect(0,0,240,118); }

  /* 敌人信息框：左上 */
  ctx.fillStyle="#f2ece0"; ctx.fillRect(8,6,110,26);
  ctx.strokeStyle="#14151a"; ctx.strokeRect(8.5,6.5,109,25);
  ctx.font='9px "Microsoft YaHei",monospace';
  ctx.fillStyle="#14151a"; ctx.fillText(en.name,13,15);
  ctx.fillStyle="#4a4a4a"; ctx.font='8px "Microsoft YaHei",monospace';
  ctx.fillText("Lv"+en.level,98,16);
  ctx.fillStyle="#2b2b2b"; ctx.fillRect(13,20,96,4);
  bar(13,20,96,4,en.hp/en.maxhp);
  if(en.status) tag(100,9,en.status);
  /* 我方信息框：右下 */
  if(me){
    ctx.fillStyle="#f2ece0"; ctx.fillRect(120,60,114,36);
    ctx.strokeStyle="#14151a"; ctx.strokeRect(120.5,60.5,113,35);
    ctx.font='9px "Microsoft YaHei",monospace';
    ctx.fillStyle="#14151a"; ctx.fillText(me.name,125,70);
    ctx.fillStyle="#4a4a4a"; ctx.font='8px "Microsoft YaHei",monospace';
    ctx.fillText("Lv"+me.level,206,70);
    ctx.fillStyle="#2b2b2b"; ctx.fillRect(125,73,102,4);
    bar(125,73,102,4,me.hp/me.maxhp);
    ctx.fillStyle="#14151a"; ctx.font='8px "Microsoft YaHei",monospace';
    ctx.fillText(me.hp+"/"+me.maxhp,206,86);
    // 经验条
    const r=clamp(me.exp/needExp(me.level),0,1);
    ctx.fillStyle="#c9c9c9"; ctx.fillRect(125,90,102,2);
    ctx.fillStyle="#6fd6c4"; ctx.fillRect(125,90,102*r,2);
    if(me.status) tag(122,63,me.status);
  }
  /* 底部对话框 */
  ctx.fillStyle="#14151a"; ctx.fillRect(0,117,240,43);
  ctx.fillStyle="#f2ece0"; ctx.fillRect(2,119,236,39);
  ctx.font='10px "Microsoft YaHei",monospace';
  if(B.msgs.length){
    const lines=wrapText(B.msgs[0],222,10);
    ctx.fillStyle="#14151a";
    lines.slice(0,2).forEach((l,i)=>ctx.fillText(l,9,133+i*14));
    if((G.frame>>3)%2===0){ ctx.fillStyle="#b23a3a"; ctx.fillRect(224,145,5,4); }
    zone(0,117,240,43,"a",null);
    return;
  }
  if(B.phase==="menu"){
    // 十字：↑招式 ←换兽 →背包 ↓逃走（按方向直接指到那一项，A 确认）
    ctx.fillStyle="#e6dfd0";
    ctx.fillRect(98,118,48,42); ctx.fillRect(50,131,140,14);
    const cell=(cx,cy,w,h,txt,i)=>{
      const on=B.sel===i;
      ctx.fillStyle=on?"#e8c25a":"#e6dfd0"; ctx.fillRect(cx,cy,w,h);
      ctx.strokeStyle=on?"#14151a":"#b9b1a0"; ctx.strokeRect(cx+.5,cy+.5,w-1,h-1);
      ctx.font='bold 11px "Microsoft YaHei",monospace';
      ctx.fillStyle=on?"#14151a":"#3a3a3a";
      ctx.fillText(txt,cx+(w-ctx.measureText(txt).width)/2,cy+h-3);
      zone(cx,cy,w,h,"a",()=>{ B.sel=i; });
    };
    ctx.font='10px "Microsoft YaHei",monospace'; ctx.fillStyle="#4a4a4a";
    ctx.fillText("怎么做？",7,141);
    cell(98,118,48,14,"招式",0);
    cell(50,131,48,14,"换兽",1);
    cell(142,131,48,14,"背包",2);
    cell(98,144,48,14,"逃走",3);
    return;
  }
  if(B.phase==="move"&&me){
    // 招式十字：↑第1招 →第2招 ↓第3招 ←第4招，中心显示 PP
    const cur=me.moves[B.idx];
    ctx.fillStyle="#f2ece0"; ctx.fillRect(2,98,236,62);
    ctx.strokeStyle="#14151a"; ctx.strokeRect(2.5,98.5,235,61);
    ctx.fillStyle="#ded6c4";
    ctx.fillRect(58,99,60,60); ctx.fillRect(2,119,176,20);
    const texts=[];
    const cell=(cx,cy,w,h,i)=>{
      const m=me.moves[i]; if(!m) return;
      const on=B.idx===i, mv=MV[m.n], dead=m.pp<=0;
      ctx.fillStyle=on?"#e8c25a":"#f7f2e6"; ctx.fillRect(cx,cy,w,h);
      ctx.strokeStyle=on?"#14151a":"#b9b1a0"; ctx.strokeRect(cx+.5,cy+.5,w-1,h-1);
      ctx.fillStyle=TCOL[mv.t]; ctx.fillRect(cx+2,cy+5,2,h-10);
      texts.push({t:m.n.slice(0,4),x:cx+w/2,y:cy+h-5,col:dead?"#b23a3a":(on?"#14151a":"#33332f")});
      zone(cx,cy,w,h,"a",()=>{ B.idx=i; });
    };
    cell(58,99,60,20,0);      // ↑ 第1招
    cell(120,119,58,20,1);    // → 第2招
    cell(58,139,60,20,2);     // ↓ 第3招
    cell(2,119,54,20,3);      // ← 第4招
    if(cur){
      ctx.fillStyle="#14151a"; ctx.fillRect(58,119,60,20);
      ctx.strokeStyle="#e8c25a"; ctx.strokeRect(58.5,119.5,59,19);
      ctx.font='10px "Microsoft YaHei",monospace';
      ctx.fillStyle="#e8c25a";
      const t="PP "+cur.pp+"/"+cur.max;
      ctx.fillText(t,58+(60-ctx.measureText(t).width)/2,133);
      const cmv=MV[cur.n], ce=eff(cmv.t,en.type);
      ctx.fillStyle="#f7f2e6"; ctx.fillRect(180,99,58,60);
      ctx.strokeStyle="#b9b1a0"; ctx.strokeRect(180.5,99.5,57,59);
      ctx.font='9px "Microsoft YaHei",monospace';
      ctx.fillStyle="#4a4a4a";
      ctx.fillText("威力 "+(cmv.e==="变化"?"—":cmv.p),184,112);
      ctx.fillText("命中 "+cmv.a,184,123);
      ctx.fillStyle=TCOL[cmv.t]; ctx.fillRect(184,127,8,8);
      ctx.fillStyle="#4a4a4a"; ctx.fillText(cmv.t,195,134);
      ctx.fillStyle=ce===2?"#4f8f6a":(ce===0.5?"#b23a3a":(ce===0?"#8a8a8a":"#3a3a3a"));
      ctx.fillText(ce===2?"拔群":ce===0.5?"不佳":ce===0?"无效":"普通",184,149);
    }
    ctx.font='bold 12px "Microsoft YaHei",monospace';
    ctx.textAlign="center";
    texts.forEach(o=>{ ctx.fillStyle=o.col; ctx.fillText(o.t,o.x,o.y); });
    ctx.textAlign="left";
    return;
    return;
  }
  if(B.phase==="bag"){
    const list=Object.keys(G.bag).filter(x=>G.bag[x]>0&&(x.indexOf("符")>=0||x==="灵砂"||x==="灵膏"));
    list.slice(0,3).forEach((it,i)=>{
      const cy=130+i*12, on=B.idx===i;
      if(on){ ctx.fillStyle="#e8c25a"; ctx.fillRect(6,cy-9,222,12); }
      ctx.fillStyle="#14151a"; ctx.font='9px "Microsoft YaHei",monospace';
      ctx.fillText(it,12,cy);
      ctx.fillStyle="#4a4a4a"; ctx.fillText("×"+G.bag[it],180,cy);
      zone(6,cy-9,222,12,"a",()=>{ B.idx=i; });
    });
    return;
  }
  if(B.phase==="switch"||B.phase==="faint"){
    if(B.phase==="faint"){ ctx.fillStyle="#14151a"; ctx.fillText("要派谁上场？",9,130); }
    G.party.slice(0,4).forEach((m,i)=>{
      const cy=(B.phase==="faint"?139:130)+i*10;
      if(B.idx===i){ ctx.fillStyle="#e8c25a"; ctx.fillRect(6,cy-8,222,10); }
      ctx.fillStyle=m.hp>0?"#14151a":"#b23a3a"; ctx.font='8px "Microsoft YaHei",monospace';
      ctx.fillText(m.name+" L"+m.level+"　"+m.hp+"/"+m.maxhp+"　"+m.type+(m.status?" ["+m.status+"]":""),12,cy+1);
      zone(6,cy-8,222,10,"a",()=>{ B.idx=i; });
    });
    return;
  }
  ctx.fillStyle="#14151a"; ctx.fillText("……",9,136);
}


/* ---------- 11. 符机（独立窗口：首页选栏，确认键进入） ---------- */
const MTABS=["符箓组","妖兽录","背包","学生卡","存档设置"];
const MENU={tab:0,idx:0,cat:0,scroll:0,detail:null,msg:"",focus:"tabs"};
const CATS=["丹药","符箓","心法","法宝"];
const ITEMCAT={"灵砂":"丹药","灵膏":"丹药","素符":"符箓","赤符":"符箓","玄符":"符箓",
  "鉴定手册":"心法","碎符残页":"心法","八象歌":"心法","青穗印":"法宝","炉心印":"法宝"};
const SETROWS=[{k:"save",n:"保存进度"},{k:"load",n:"读取进度"},{k:"text",n:"文字速度"},
  {k:"anim",n:"战斗动画"},{k:"sfx",n:"音效"},{k:"bgm",n:"背景乐"}];
let MPICK=null;

function openMenu(tab){
  G.mode="menu"; MENU.tab=tab||0; MENU.idx=0; MENU.scroll=0; MENU.detail=null; MENU.msg="";
  MENU.focus="body"; MENU.cat=0;
}
function bagList(cat){ return Object.keys(G.bag).filter(n=>G.bag[n]>0&&ITEMCAT[n]===cat); }
function itemDesc(n){
  const m={"素符":"最基础的黄纸符，封印率 1.0 倍。战斗中从「符箓」里扔出去。",
    "赤符":"朱砂灵墨画的重符，封印率 1.5 倍。",
    "玄符":"信息兽做的液晶卡符，封印率 2.0 倍，背面符纹会自己亮。",
    "灵砂":"粗炼的灵砂，回复妖物 20 点体力。",
    "灵膏":"熬了七天的灵膏，回复妖物 60 点体力。",
    "青穗印":"云溪观的道印。柳青禾给的，边角有个指甲掐出来的印子。",
    "炉心印":"铸金观的道印。背面被炉火烤出一层薄锈。",
    "鉴定手册":"天枢捉妖总局配发。八象基础、封印礼仪、以及三条随时可以放弃的规矩。",
    "碎符残页":"吴龙破维仪上的补笔残页。字迹很潦草，像是在赶时间。"};
  return m[n]||"";
}
function useItem(n){
  const cat=ITEMCAT[n];
  if(cat==="丹药"){
    const m=G.party.find(x=>x.hp<x.maxhp);
    if(!m){ MENU.msg="没有需要回复的妖物。"; return; }
    const heal=n==="灵砂"?20:60;
    m.hp=Math.min(m.maxhp,m.hp+heal); G.bag[n]--;
    sfx("heal"); MENU.msg="对 "+m.name+" 使用了 "+n+"，回复 "+heal+" 点体力。";
    return;
  }
  if(cat==="符箓"){ MENU.msg="符箓要在战斗里甩出去。打开战斗菜单的「符箓」一栏。"; return; }
  if(cat==="心法"){ MENU.detail={type:"book",n}; return; }
  MENU.msg=itemDesc(n);
}
function mKey(act){
  if(MENU.detail){
    if(act==="a"&&MENU.detail.type==="mon"){
      const m=MENU.detail.m, i=G.party.indexOf(m);
      if(i>0){ G.party.splice(i,1); G.party.unshift(m); MENU.idx=0; MENU.msg=m.name+" 排到第一格。"; sfx("ok"); }
      else MENU.msg=m.name+" 已经是第一个了。";
      MENU.detail=null; return;
    }
    if(act==="a"||act==="b"||act==="menu") MENU.detail=null;
    return;
  }
  const n=MTABS.length;
  const switchTab=d=>{ MENU.tab=(MENU.tab+d+n)%n; MENU.idx=0; MENU.cat=0; MENU.msg=""; sfx("blip"); };
  const setToggle=(d)=>{
    const row=SETROWS[MENU.idx];
    if(row.k==="text"){ SET.textSpeed=(SET.textSpeed+d+3)%3; MENU.msg="文字速度："+["慢","普通","快"][SET.textSpeed]; }
    else if(row.k==="anim"){ SET.anim=!SET.anim; MENU.msg="战斗动画："+(SET.anim?"开":"关"); }
    else if(row.k==="sfx"){ SET.sfx=!SET.sfx; MENU.msg="音效："+(SET.sfx?"开":"关"); }
    else if(row.k==="bgm"){ SET.bgm=!SET.bgm; MENU.msg="背景乐："+(SET.bgm?"开":"关"); }
    sfx("blip");
  };
  if(act==="menu"||act==="b"){ G.mode="map"; MENU.msg=""; sfx("blip"); return; }

  /* Q/E：换标签；背包页里就是换分类 */
  if(act==="prev"||act==="next"){
    const d=(act==="next"?1:-1);
    if(MENU.tab===2&&G.hasBag){ MENU.cat=(MENU.cat+d+4)%4; MENU.idx=0; MENU.msg=""; sfx("blip"); return; }
    switchTab(d); return;
  }

  /* 方向键：只在当前页里移动光标 */
  if(act==="up"||act==="down"||act==="left"||act==="right"){
    if(MENU.tab===0){                              // 符箓组：3×2 网格
      const col=MENU.idx%3, row=(MENU.idx-col)/3;
      let c=col, r=row;
      if(act==="left") c=(col+2)%3;
      else if(act==="right") c=(col+1)%3;
      else r=(row+1)%2;
      MENU.idx=r*3+c; MENU.msg=""; sfx("blip"); return;
    }
    if(MENU.tab===4&&(act==="left"||act==="right")){   // 设置页：←→ 改值
      setToggle(act==="right"?1:-1); return;
    }
    const lens=[6,Math.max(1,DEX.filter(d=>G.dex[d.no]).length),
                Math.max(1,G.hasBag?bagList(CATS[MENU.cat]).length:1),1,SETROWS.length];
    const cnt=lens[MENU.tab]||1;
    if(act==="up"){ MENU.idx=(MENU.idx+cnt-1)%cnt; MENU.msg=""; sfx("blip"); return; }
    if(act==="down"){ MENU.idx=(MENU.idx+1)%cnt; MENU.msg=""; sfx("blip"); return; }
    return;
  }

  if(act!=="a"&&act!=="view") return;
  sfx("ok");
  if(MENU.tab===0){
    const m=G.party[MENU.idx];
    if(!m){ MENU.msg="这个槽位是空的。"; return; }
    MENU.detail={type:"mon",m};
  }else if(MENU.tab===1){
    const list=DEX.filter(d=>G.dex[d.no]);
    if(!list.length){ MENU.msg="妖兽录还是空的。先去草坡踩几脚。"; return; }
    MENU.detail={type:"dex",d:list[Math.min(MENU.idx,list.length-1)]};
  }else if(MENU.tab===2){
    if(!G.hasBag){ MENU.msg="还没有书包。回二楼自己房间，床边那个。"; return; }
    const list=bagList(CATS[MENU.cat]);
    if(!list.length){ MENU.msg="这一栏是空的。"; return; }
    useItem(list[Math.min(MENU.idx,list.length-1)]);
  }else if(MENU.tab===3){
    MENU.msg="学生卡。进无人区要刷它，别弄丢了。";
  }else{
    const row=SETROWS[MENU.idx];
    if(row.k==="save") MENU.msg=saveGame()?"已存档。":"存档失败（浏览器不让写）。";
    else if(row.k==="load"){
      if(hasSave()){ if(loadGame()) return; MENU.msg="读取失败。"; }
      else MENU.msg="没有找到存档。";
    }
    else if(row.k==="text"){ SET.textSpeed=(SET.textSpeed+1)%3; MENU.msg="文字速度："+["慢","普通","快"][SET.textSpeed]; }
    else if(row.k==="anim"){ SET.anim=!SET.anim; MENU.msg="战斗动画："+(SET.anim?"开":"关"); }
    else if(row.k==="sfx"){ SET.sfx=!SET.sfx; MENU.msg="音效："+(SET.sfx?"开":"关"); }
    else if(row.k==="bgm"){ SET.bgm=!SET.bgm; MENU.msg="背景乐："+(SET.bgm?"开":"关"); }
  }
}
function pickKey(act){
  if(act==="up"){ MPICK.idx=(MPICK.idx+2)%3; sfx("blip"); }
  else if(act==="down"){ MPICK.idx=(MPICK.idx+1)%3; sfx("blip"); }
  else if(act==="a"){
    const cb=MPICK.cb, i=MPICK.idx; MPICK=null; G.mode="map"; cb(i);
  }
}
function drawMenu(){
  ctx.fillStyle="#0d0f12"; ctx.fillRect(0,0,240,160);
  ctx.fillStyle="#1b2026"; ctx.fillRect(3,3,234,154);
  ctx.strokeStyle="#e8c25a"; ctx.lineWidth=1; ctx.strokeRect(3.5,3.5,233,153);
  ctx.fillStyle="#22272e"; ctx.fillRect(4,4,232,13);
  ctx.font='9px "Microsoft YaHei",monospace';
  ctx.fillStyle="#e8c25a"; ctx.fillText("灵讯",8,14);
  ctx.fillStyle=G.hasBag?"#6fd6c4":"#5b6570"; ctx.fillText(G.hasBag?"已连接":"未连接",36,14);
  ctx.fillStyle="#7c8794"; ctx.fillText("道印 "+G.badges.length+"/8",112,14);
  ctx.fillText("灵铢 "+G.money,180,14);
  // 标签行：当前页高亮，Q/E 切换
  MTABS.forEach((t,i)=>{
    const x=4+i*46, w=44, on=MENU.tab===i;
    ctx.fillStyle=on?"#3b3122":"#1e2329";
    ctx.fillRect(x,18,w,13);
    ctx.font='8px "Microsoft YaHei",monospace';
    ctx.fillStyle=on?"#e8c25a":"#6b7480";
    ctx.fillText(t,x+(w-ctx.measureText(t).width)/2,27);
    if(on){ ctx.fillStyle="#e8c25a"; ctx.fillRect(x,30,w,1); }
    zone(x,18,w,13,"a",()=>{
      MENU.tab=i; MENU.idx=0; MENU.cat=0; MENU.msg=""; MENU.detail=null; MENU.focus="body";
    });
  });
  const t=MENU.tab;
  if(t===0) drawSlots();
  else if(t===1) drawDexList();
  else if(t===2) drawBagPage();
  else if(t===3) drawCard();
  else drawSettings();
  ctx.fillStyle="#151a1f"; ctx.fillRect(4,140,232,15);
  ctx.font='8px "Microsoft YaHei",monospace';
  if(MENU.msg){
    ctx.fillStyle="#6fd6c4"; ctx.fillText(MENU.msg.slice(0,26),9,150);
  }else{
    ctx.fillStyle="#5b6570";
    ctx.fillText(t===2?"Q/E 换分类　↑↓ 选　Z 用　X 关闭"
      :(t===4?"Q/E 换页　↑↓ 选行　←→ 改值　Z 执行"
      :"Q/E 换页　↑↓←→ 选　Z 确认　X 关闭"),9,150);
  }
  if(MENU.detail) drawDetail();
}
function slotRect(i){
  const col=i%3, row=Math.floor(i/3);
  return {x:6+col*76, y:36+row*38, w:74, h:34};
}
function drawSlots(){
  for(let i=0;i<6;i++){
    const r=slotRect(i), m=G.party[i], on=MENU.idx===i&&MENU.focus==="body";
    ctx.fillStyle=on?"#26332e":"#1c2126"; ctx.fillRect(r.x,r.y,r.w,r.h);
    ctx.strokeStyle=on?"#e8c25a":"#2f363d"; ctx.lineWidth=1;
    ctx.strokeRect(r.x+.5,r.y+.5,r.w-1,r.h-1);
    if(m){
      ctx.fillStyle=TCOL[m.type]; ctx.fillRect(r.x+1,r.y+1,2,r.h-2);
      drawBeast(r.x+17,r.y+29,m,0.5);
      ctx.font='9px "Microsoft YaHei",monospace'; ctx.fillStyle="#f2ece0";
      ctx.fillText(m.name.slice(0,4),r.x+32,r.y+12);
      ctx.fillStyle="#7c8794"; ctx.font='8px "Microsoft YaHei",monospace';
      ctx.fillText("L"+m.level+" "+m.type,r.x+32,r.y+23);
      ctx.fillStyle="#2f363d"; ctx.fillRect(r.x+32,r.y+26,r.w-38,3);
      ctx.fillStyle=hpColor(m.hp/m.maxhp);
      ctx.fillRect(r.x+32,r.y+26,(r.w-38)*clamp(m.hp/m.maxhp,0,1),3);
      if(m.status) tag(r.x+r.w-13,r.y+2,m.status);
    }else{
      ctx.fillStyle="#3a434c"; ctx.font='9px "Microsoft YaHei",monospace';
      ctx.fillText("空",r.x+32,r.y+20);
    }
    zone(r.x,r.y,r.w,r.h,"a",()=>{ MENU.idx=i; MENU.focus="body"; });
  }
  ctx.fillStyle="#5b6570"; ctx.font='8px "Microsoft YaHei",monospace';
  ctx.fillText("六格：封印的妖物按顺序住进来，第一格出战。",8,128);
}
function drawDexList(){
  const list=DEX.filter(d=>G.dex[d.no]);
  ctx.font='9px "Microsoft YaHei",monospace';
  ctx.fillStyle="#7c8794";
  ctx.fillText("已登记 "+list.length+" / 24",8,34);
  if(!list.length){
    ctx.fillStyle="#5b6570"; ctx.font='8px "Microsoft YaHei",monospace';
    ctx.fillText("还没见过妖物。南边镇南草坡踩几脚。",8,52);
    return;
  }
  const start=clamp(MENU.idx-4,0,Math.max(0,list.length-9));
  list.slice(start,start+9).forEach((d,i)=>{
    const idx=start+i, y=48+i*10, on=MENU.idx===idx&&MENU.focus==="body";
    if(on){ ctx.fillStyle="#26332e"; ctx.fillRect(6,y-8,228,11); }
    ctx.font='9px "Microsoft YaHei",monospace';
    ctx.fillStyle=TCOL[d.t]; ctx.fillText("●",8,y);
    ctx.fillStyle=on?"#f2ece0":"#c8cfd6"; ctx.fillText(d.no+" "+d.n,18,y);
    ctx.fillStyle="#5b6570"; ctx.fillText(d.t,110,y);
    ctx.fillText((G.dex[d.no]||{}).caught?"已封印":"目击",150,y);
    zone(6,y-8,228,11,"a",()=>{ MENU.idx=idx; MENU.focus="body"; });
  });
}
function drawBagPage(){
  if(!G.hasBag){
    ctx.fillStyle="#1c2126"; ctx.fillRect(8,36,224,86);
    ctx.strokeStyle="#2f363d"; ctx.strokeRect(8.5,36.5,223,85);
    ctx.font='10px "Microsoft YaHei",monospace';
    ctx.fillStyle="#e8c25a"; ctx.fillText("符囊未解锁",16,54);
    ctx.fillStyle="#7c8794"; ctx.font='8px "Microsoft YaHei",monospace';
    wrapText("背包在二楼自己房间的床边。没背书包出门，母亲会拦你。",208,8)
      .forEach((l,i)=>ctx.fillText(l,16,70+i*11));
    ctx.fillStyle="#5b6570";
    ctx.fillText("（回家 → 上楼 → 床边那个包）",16,106);
    return;
  }
  CATS.forEach((c,i)=>{
    const x=6+i*57, on=MENU.cat===i;
    ctx.fillStyle=on?"#e8c25a":"#22272e"; ctx.fillRect(x,34,55,13);
    ctx.font='8px "Microsoft YaHei",monospace';
    ctx.fillStyle=on?"#14151a":"#7c8794";
    ctx.fillText(c+(i===MENU.cat?" ◂▸":""),x+6,43);
    zone(x,34,55,13,"a",()=>{ MENU.cat=i; MENU.idx=0; MENU.msg=""; MENU.focus="body"; });
  });
  const list=bagList(CATS[MENU.cat]);
  if(!list.length){
    ctx.fillStyle="#5b6570"; ctx.font='9px "Microsoft YaHei",monospace';
    ctx.fillText("这一栏是空的。",10,64);
    return;
  }
  list.forEach((n,i)=>{
    const y=58+i*12, on=MENU.idx===i&&MENU.focus==="body";
    if(on){ ctx.fillStyle="#26332e"; ctx.fillRect(6,y-8,140,12); }
    ctx.fillStyle=on?"#f2ece0":"#c8cfd6"; ctx.font='9px "Microsoft YaHei",monospace';
    ctx.fillText(n,12,y);
    ctx.fillStyle="#e8c25a"; ctx.fillText("×"+G.bag[n],118,y);
    zone(6,y-8,140,12,"a",()=>{ MENU.idx=i; MENU.focus="body"; });
  });
  const cur=list[Math.min(MENU.idx,list.length-1)];
  if(cur){
    ctx.fillStyle="#1c2126"; ctx.fillRect(150,54,86,74);
    ctx.strokeStyle="#2f363d"; ctx.strokeRect(150.5,54.5,85,73);
    ctx.fillStyle="#e8c25a"; ctx.font='9px "Microsoft YaHei",monospace';
    ctx.fillText(cur,158,66);
    ctx.fillStyle="#9aa4ae"; ctx.font='8px "Microsoft YaHei",monospace';
    wrapText(itemDesc(cur),72,8).slice(0,7).forEach((l,i)=>ctx.fillText(l,158,78+i*9));
  }
}
function drawCard(){
  const x=6,y=32,w=228,h=104;
  ctx.fillStyle="#f2ece0"; ctx.fillRect(x,y,w,h);
  ctx.strokeStyle="#14151a"; ctx.strokeRect(x+.5,y+.5,w-1,h-1);
  ctx.fillStyle="#14151a"; ctx.fillRect(x,y,w,14);
  ctx.font='9px "Microsoft YaHei",monospace';
  ctx.fillStyle="#e8c25a"; ctx.fillText("天枢捉妖总局 · 学生卡",x+6,y+11);
  // 头像框
  ctx.fillStyle="#cdbb9c"; ctx.fillRect(x+8,y+18,34,38);
  ctx.strokeStyle="#8a7a5a"; ctx.strokeRect(x+8.5,y+18.5,33,37);
  ctx.save(); ctx.beginPath(); ctx.rect(x+8,y+18,34,38); ctx.clip();
  ctx.translate(x+8,y+52); drawActor(9,0,"hero",1,0); ctx.restore();
  // 右侧信息两列
  ctx.font='11px "Microsoft YaHei",monospace'; ctx.fillStyle="#14151a";
  ctx.fillText(G.flag>=FLAG.EXAM?G.name:"（未鉴定）",x+52,y+30);
  ctx.font='8px "Microsoft YaHei",monospace'; ctx.fillStyle="#5b6570";
  ctx.fillText("编号",x+52,y+44); ctx.fillText("No.200-0417",x+76,y+44);
  ctx.fillText("资格",x+52,y+56); ctx.fillText(G.flag>=FLAG.EXAM?"见习捉妖师":"学生",x+76,y+56);
  ctx.fillText("灵铢",x+52,y+68); ctx.fillText(String(G.money)+" 铢",x+76,y+68);
  const tt=Math.floor(G.playtime/60);
  ctx.fillText("时间",x+164,y+44); ctx.fillText(Math.floor(tt/60)+":"+("0"+(tt%60)).slice(-2),x+188,y+44);
  ctx.fillText("图鉴",x+164,y+56); ctx.fillText(Object.keys(G.dex).length+" / 24",x+188,y+56);
  // 道印：单独一条，不和信息挤在一起
  ctx.fillStyle="#5b6570"; ctx.font='7px "Microsoft YaHei",monospace';
  ctx.fillText("道印",x+8,y+86);
  for(let i=0;i<8;i++){
    const bx=x+30+i*19, by=y+74;
    ctx.strokeStyle="#c9b07a"; ctx.strokeRect(bx+.5,by+.5,17,17);
    if(G.badges[i]){
      ctx.fillStyle="#e8c25a"; ctx.fillRect(bx+1,by+1,16,16);
      ctx.fillStyle="#14151a"; ctx.font='9px "Microsoft YaHei",monospace';
      ctx.fillText(G.badges[i].slice(0,1),bx+5,by+12);
    }
  }
  ctx.fillStyle="#8a8272"; ctx.font='7px "Microsoft YaHei",monospace';
  ctx.fillText("八印集齐方可入无人区纵深",x+8,y+100);
  ctx.fillStyle="#5b6570"; ctx.font='7px "Microsoft YaHei",monospace';
  ctx.fillText("天枢局 · 云溪镇第一中学 发",x+132,y+100);
}
function drawSettings(){
  SETROWS.forEach((r,i)=>{
    const y=44+i*14, on=MENU.idx===i&&MENU.focus==="body";
    if(on){ ctx.fillStyle="#26332e"; ctx.fillRect(8,y-10,224,14); }
    ctx.font='9px "Microsoft YaHei",monospace';
    ctx.fillStyle=on?"#f2ece0":"#c8cfd6"; ctx.fillText(r.n,14,y);
    let v="";
    if(r.k==="text") v="◂ "+["慢","普通","快"][SET.textSpeed]+" ▸";
    if(r.k==="anim") v=SET.anim?"开":"关";
    if(r.k==="sfx") v=SET.sfx?"开":"关";
    if(r.k==="bgm") v=SET.bgm?"开":"关";
    if(r.k==="save") v="↓ Z";
    if(r.k==="load") v=hasSave()?"↓ Z":"无";
    ctx.fillStyle="#e8c25a"; ctx.fillText(v,168,y);
    zone(8,y-10,224,14,"a",()=>{ MENU.idx=i; MENU.focus="body"; });
  });
  ctx.fillStyle="#5b6570"; ctx.font='8px "Microsoft YaHei",monospace';
  ctx.fillText("←→ 改值　Z 执行/切换",14,132);
}
function drawDetail(){
  const d=MENU.detail;
  ctx.fillStyle="rgba(10,12,16,.97)"; ctx.fillRect(6,34,228,102);
  ctx.strokeStyle="#e8c25a"; ctx.strokeRect(6.5,34.5,227,101);
  ctx.font='10px "Microsoft YaHei",monospace';
  if(d.type==="mon"){
    const m=d.m;
    drawBeast(28,80,m,0.6);
    ctx.fillStyle="#f2ece0";
    ctx.fillText(m.name+"　L"+m.level+"　"+m.type+"·"+ELEM[m.type],52,50);
    ctx.fillStyle="#7c8794"; ctx.font='8px "Microsoft YaHei",monospace';
    ctx.fillText("体力 "+m.hp+"/"+m.maxhp+"　攻 "+m.atk+"　防 "+m.def,52,62);
    ctx.fillText("术攻 "+m.spa+"　术防 "+m.spd2+"　速度 "+m.spe,52,72);
    ctx.fillText("驯服 "+m.tame+"　经验 "+m.exp+"/"+needExp(m.level),52,82);
    ctx.fillText("特性："+DEXN[m.name].tr,52,92);
    ctx.fillStyle="#c8cfd6"; ctx.font='9px "Microsoft YaHei",monospace';
    m.moves.forEach((s,i)=>{
      const mv=MV[s.n];
      ctx.fillText(s.n+"　"+(mv.e==="变化"?"变化":mv.p)+"　"+mv.t+"　PP "+s.pp+"/"+s.max,52,106+i*11);
    });
    ctx.fillStyle="#6fd6c4"; ctx.font='8px "Microsoft YaHei",monospace';
    ctx.fillText("Z：设为出战　其他键返回",14,131);
  }else if(d.type==="dex"){
    const x=d.d;
    ctx.fillStyle=TCOL[x.t]; ctx.fillRect(14,42,30,30);
    drawBeast(29,70,{name:x.n,type:x.t,status:null},0.45);
    ctx.fillStyle="#14151a"; ctx.font='8px "Microsoft YaHei",monospace';
    ctx.fillText(x.st===3?"终":"初",24,56);
    ctx.font='10px "Microsoft YaHei",monospace';
    ctx.fillStyle="#f2ece0"; ctx.fillText("No."+x.no+"　"+x.n,52,50);
    ctx.fillStyle="#7c8794"; ctx.font='8px "Microsoft YaHei",monospace';
    ctx.fillText(x.t+"·"+ELEM[x.t]+"　"+x.sp,52,62);
    ctx.fillText("捕获："+((G.dex[x.no]||{}).caught?"已封印":"仅目击"),52,74);
    ctx.fillStyle="#c8cfd6"; ctx.font='9px "Microsoft YaHei",monospace';
    wrapText(x.d,168,9).slice(0,3).forEach((l,i)=>ctx.fillText(l,52,90+i*12));
    ctx.fillStyle="#e8c25a"; ctx.font='8px "Microsoft YaHei",monospace';
    ctx.fillText("特性："+x.tr,14,118);
    ctx.fillText("招式："+x.mv.join(" / "),14,129);
  }else{
    const title={"鉴定手册":"捉妖师执业手册","碎符残页":"碎符残页","八象歌":"八象歌"}[d.n]||d.n;
    const body={
      "鉴定手册":"第一条，不要对没封印的妖物说出自己的名字。\n第二条，符匣永远留一格空的。\n第三条，以上两条，随时可以放弃，命只有一条。",
      "碎符残页":"「……铜环上的一百零八道刻痕，不是刻度，是算式。我算过三遍。灵气不是漏的，是我放的。」",
      "八象歌":"金断草木石断水，水浇火熄火熔金。\n土掩雷声风蚀岩，雷裂风气沙裹风。"
    }[d.n]||itemDesc(d.n);
    ctx.fillStyle="#e8c25a"; ctx.font='10px "Microsoft YaHei",monospace';
    ctx.fillText(title,16,50);
    ctx.fillStyle="#c8cfd6"; ctx.font='9px "Microsoft YaHei",monospace';
    let yy=66;
    body.split("\n").forEach(line=>{
      wrapText(line,200,9).forEach(l=>{ ctx.fillText(l,16,yy); yy+=13; });
      yy+=2;
    });
    ctx.fillStyle="#5b6570"; ctx.font='8px "Microsoft YaHei",monospace';
    ctx.fillText("任意键返回",178,131);
  }
}


/* ---------- 12. 交互 ---------- */
const face={0:[0,-1],1:[0,1],2:[-1,0],3:[1,0]};
function warpTo(id,x,y,dir){
  G.mapId=id; G.player.x=x; G.player.y=y; G.player.dir=dir===undefined?1:dir;
  // 落在楼梯格上：记住「往回一步」的方向，站在楼梯上按这个方向可以直接下楼/上楼
  const m=map(), t=(m.g[y]&&m.g[y][x])||"", d=G.player.dir;
  if(t==="<"||t===">"){
    G.stair={x:x,y:y,back:d===0?1:d===1?0:d===2?3:2};
    G.player.dir = d===0?1:d===1?0:d===2?3:2;   // 落地朝背离楼梯的方向，避免连跳
  }else G.stair=null;
}
function interact(){
  const p=G.player, d=face[p.dir];
  const tx=p.x+d[0], ty=p.y+d[1], m=map();
  const t=tileAt(tx,ty);
  if(t==="S"){
    const s=(m.signs||[]).find(s=>s.x===tx&&s.y===ty);
    say(s?s.t:"牌子上什么都没写。"); startDlg(); return;
  }
  if(t==="D"||t==="<"||t===">"){
    const w=(m.warps||[]).find(w=>w.x===tx&&w.y===ty);
    if(w){ warpTo(w.to,w.tx,w.ty,w.dir); sfx("ok"); return; }
  }
  const item=(m.items||[]).find(i=>i.x===tx&&i.y===ty&&!i.taken);
  if(item){ pickup(item); return; }
  const n=(m.npcs||[]).find(n=>n.x===tx&&n.y===ty);
  if(n){ talk(n); return; }
  // 隔着柜台也能点单
  const f2=furnAt(tx,ty);
  if(f2&&f2.t==="counter"){
    const n2=(m.npcs||[]).find(n=>n.x===tx+d[0]&&n.y===ty+d[1]);
    if(n2){ talk(n2); return; }
  }
  // 家具互动
  const fu=furnAt(tx,ty);
  if(fu){
    const T={
      bed1(){ say("（一张窄床，被子叠得整齐。）"); startDlg(); },
      bed2(){ say("（一张双人床，铺得平整。）"); startDlg(); },
      desk2(){ say("（桌面上留着一圈浅印，像是长期放符匣留下的。）"); startDlg(); },
      desk1(){ say("（学堂的小桌，桌面刻着一行字：还差一点。）"); startDlg(); },
      chair(){ say("（一把木椅。坐上去能歇一会儿，但没什么用。）"); startDlg(); },
      shelf(){ say("（书脊上写着《八象歌》《封印礼仪》《符纸考》。）"); startDlg(); },
      altar(){ say("（香案上的香灰是温的。）"); startDlg(); },
      counter(){ say("（柜台擦得很亮，边角包着铜皮。）"); startDlg(); },
      stove(){ say("（炉口的火苗喘着气，热气扑在脸上。）"); startDlg(); },
      anvil(){ say("（铁砧上有一道新砸出来的白印。）"); startDlg(); },
      crate(){ say("（一箱旧符，纸边全卷了。）"); startDlg(); },
      pot(){ say("（一盆快枯的草，泥是湿的。）"); startDlg(); },
      rug(){ say("（一块旧地毡，踩上去软。）"); startDlg(); },
      device(){ if(G.flag<FLAG.EXAM) say("（符箓鉴定仪。鉴定师不让你自己碰。）"); else say("（八个小灯现在只亮着一盏，像是它在打瞌睡。）"); startDlg(); }
    };
    if(fu.t==="bed1"&&m.id==="home2"){ restHere(); return; }
    (T[fu.t]||(()=>{ say("（没什么特别的。）"); startDlg(); }))();
    return;
  }
}
function restHere(){
  G.party.forEach(x=>{ x.hp=x.maxhp; x.status=null; x.sleep=0; });
  sfx("heal");
  say("你在床上躺了一会儿。窗外的雨停了。（队伍已恢复）");
  startDlg();
}
function pickup(item){
  item.taken=true;
  if(item.special==="bag"){
    G.hasBag=true; sfx("ok");
    say("你拎起那个旧书包。背带磨白了，里面垫着一层母亲缝的布。");
    say("（符囊已解锁。按菜单键唤出灵讯 → 选「背包」，分丹药、符箓、心法、法宝四栏。）");
    startDlg(); return;
  }
  G.bag[item.item]=(G.bag[item.item]||0)+1;
  say("拾到了 "+item.item+" ×1。"); sfx("ok"); startDlg();
}
function talk(n){
  if(n.trainer&&!n.done){
    n.lines.forEach(l=>say(l,n.name));
    startDlg(()=>{
      const t=n.trainer;
      startBattle(mkMon(t.team[0][0],t.team[0][1]),
        {trainer:{name:n.name,team:t.team,money:t.money,npc:n,
          after:"输了就是输了。下次我把符匣留满再来。"}});
    });
    return;
  }
  if(n.trainer&&n.done){ say("……你还想再来一场？我先回去练练。",n.name); startDlg(); return; }
  if(n.id&&NPCID[n.id]){ NPCID[n.id](); return; }
  (n.lines||["……"]).forEach(l=>say(l,n.name));
  startDlg();
}
function healParty(text){
  G.party.forEach(m=>{ m.hp=m.maxhp; m.status=null; m.sleep=0; });
  sfx("heal");
  say(text||"（队伍已恢复）");
  startDlg();
}
const NPCID={
  mom(){
    if(G.flag<FLAG.EXAM){
      say("母亲：起来了。今天鉴定，你要是过不了，就回来帮我看店，我不嫌你笨。","母亲");
      say("母亲：手别抖。你爸当年也抖，抖归抖，还是过了。","母亲");
      startDlg();
    }else if(G.flag<FLAG.SEAL2){
      say("母亲：坐下。符纸一张张摊在桌上，我看看边角起毛了没有。","母亲");
      say("母亲：（她一张张理顺，用米浆把翘起的角落粘回去。队伍已恢复。）","母亲");
      G.party.forEach(m=>{ m.hp=m.maxhp; m.status=null; m.sleep=0; });
      sfx("heal"); startDlg();
    }else{
      say("母亲：柳观主说你过了。她说得挺轻，我听着挺重。","母亲");
      say("母亲：符纸我理好了。饭在锅里，凉了自己热。","母亲");
      G.party.forEach(m=>{ m.hp=m.maxhp; m.status=null; m.sleep=0; });
      sfx("heal"); startDlg();
    }
  },
  heal1(){
    healParty("巡香道童：把符箓放在阵心，香灰落下来就好了。（队伍已恢复）");
  },
  heal2(){
    healParty("打杂学徒：炉边有热沙，符纸埋在沙里焐一焐就不裂了。（队伍已恢复）");
  },
  judge(){
    if(G.flag<FLAG.EXAM){
      say("鉴定师：把手放上去，别紧张。","鉴定师");
      say("……机器先是响了七声，第八声卡住，然后整间教室的灯都亮了起来。");
      say("鉴定师：八色全亮。孩子，你这不是通过，你这是把我们这台机器点亮了。","鉴定师");
      startDlg(()=>{
        G.flag=FLAG.EXAM;
        G.bag["素符"]=(G.bag["素符"]||0)+3;
        G.bag["灵砂"]=(G.bag["灵砂"]||0)+2;
        G.bag["鉴定手册"]=1;
        say("（获得 灵讯 ×1、素符 ×3、灵砂 ×2）");
        say("鉴定师：记住，符箓不是让你变强的东西。它是让你能跟妖物讲道理的东西。","鉴定师");
        say("鉴定师：去云溪观吧，柳观主在等你。","鉴定师");
        startDlg();
      });
    }else{
      say("鉴定师：机器又暗回去了。它八年才亮一次，你运气好。","鉴定师");
      startDlg();
    }
  },
  shop(){
    say("符店老板：素符两百，灵砂三百，灵膏七百。","符店老板");
    say("符店老板：先说好，我这只卖正品。八十块的那种，你去问巷子里的老蝠。","符店老板");
    startDlg(()=>{ G.mode="shop"; });
  },
  doorkid(){
    say("守门道童：后院的门只给鉴定过的孩子开。","守门道童");
    say("守门道童：柳观主脾气好，但她不哄人。","守门道童");
    startDlg();
  },
  liu2(){
    if(G.flag<FLAG.EXAM){
      say("柳青禾：先去过学校那一关。符箓不认努力，只认天赋，这很公平，也很不讲理。","柳青禾");
      startDlg();
    }else if(G.flag===FLAG.EXAM){
      say("柳青禾：来后院。挑一只，别挑好看的，挑你愿意陪它挨骂的。","柳青禾");
      startDlg(()=>pickStarter());
    }else if(G.flag===FLAG.STARTER){
      const maxLv=Math.max.apply(null,G.party.map(m=>m.level).concat([0]));
      if(maxLv<8){
        say("柳青禾：苔背鹿八级。你现在去，只会输。","柳青禾");
        say("柳青禾：一号道路和后山草甸里的妖物，够你练到八级。","柳青禾");
        startDlg();
        return;
      }
      say("柳青禾：后院没人，正好。","柳青禾");
      say("柳青禾：我不考你招式，我考你一件事——你输的时候还站不站得住。","柳青禾");
      startDlg(()=>{
        startBattle(mkMon("苔背鹿",8),{trainer:{
          name:"云溪观主 柳青禾",team:[["苔背鹿",8]],money:600,
          after:"你昨天输给我，是因为你只想赢。今天你输了一半，还想赢——那就够了。",
          onWin(){
            G.flag=FLAG.SEAL1; G.badges.push("青穗"); G.bag["青穗印"]=1; sfx("badge");
            say("（获得 道印 · 青穗印）");
            say("柳青禾：下一站在铁炉县。那里的观主不接客，只接单。","柳青禾");
            say("柳青禾：从一号道路往东，路上有人等着打你。","柳青禾");
          }}});
      });
    }else{
      say("柳青禾在后院浇一株快要枯死的藤。她抬头看了你一眼，没说话，把水壶递给你。","柳青禾");
      startDlg();
    }
  },
  fob(){
    if(G.flag<FLAG.SEAL1){
      say("老蝠：小道友，正品赤符六百，我这八十。符是纸，纸能差多少？","老蝠");
      say("老蝠：（笑）差的是命，不是纸。","老蝠");
      say("你把那张皱巴巴的符推了回去。老蝠耸耸肩。","");
      startDlg();
    }else if(G.flag<FLAG.FORGE){
      say("老蝠：哟，青穗印。观里的人也舍得给你。","老蝠");
      say("老蝠：这工坊里就我一个老头子，和一箱卖不掉的破符。","老蝠");
      say("话音没落，里屋传来一声闷响，像有什么东西拿头撞墙。","");
      say("老蝠：……那箱符，昨天有一张自己亮了。","老蝠");
      say("老蝠：你要是打，先回观里把符箓焐一焐——热符打得准。","老蝠");
      say("老蝠：还有，火性的东西，用水压，或者用沙埋。别拿铁的往上撞。","老蝠");
      startDlg(()=>{
        say("失控的妖物从里屋冲了出来，符纸碎片粘在它身上，像一层烧焦的皮。");
        startDlg(()=>{
          startBattle(mkMon("炙角羊",9),{trainer:{
            name:"失控的妖物",team:[["炙角羊",9]],money:0,
            after:"它倒下时，身上那些符纸碎片一片片剥落，露出底下正常的毛。",
            onWin(){
              G.flag=FLAG.FORGE;
              say("老蝠：……它本来不咬人的。","老蝠");
              say("老蝠：那批符的朱砂掺了工业染料。封印没封住，只封住了一半。","老蝠");
              say("（工坊已清理。去铸金观找铁铸。）");
            }}});
        });
      });
    }else{
      say("老蝠：我这辈子不会再碰那种符了。","老蝠");
      startDlg();
    }
  },
  tiezhu(){
    if(G.flag<FLAG.SEAL1){
      say("铁铸：铸金观不收没有道印的人。出去。","铁铸");
      startDlg();
    }else if(G.flag<FLAG.FORGE){
      say("铁铸：你身上有青穗印的味道。柳青禾看人还行。","铁铸");
      say("铁铸：城东那间工坊，去查。查完再跟我说话。","铁铸");
      say("铁铸：符不是绳子。绳子断了妖还在，符断了，妖就疯了。","铁铸");
      startDlg();
    }else if(G.flag<FLAG.SEAL2){
      say("铁铸：工坊的事我听说了。你比我当年快。","铁铸");
      say("铁铸：来打吧。我一只手，你也未必赢。","铁铸");
      startDlg(()=>{
        startBattle(mkMon("钢爪猫",11),{trainer:{
          name:"铸金观主 铁铸",team:[["钢爪猫",11],["铁甲獾",13]],money:900,
          after:"手是符炸掉的。那时候我还笑，说省钱。",
          onWin(){
            G.flag=FLAG.SEAL2; G.badges.push("炉心"); G.bag["炉心印"]=1; sfx("badge");
            say("（获得 道印 · 炉心印）");
            say("铁铸：你那符用得比我想的稳。","铁铸");
            say("铁铸：八印才走两步。剩下六个县，一个比一个难看。","铁铸");
            say("—— 本篇纵切片到此结束 ——");
          }}});
      });
    }else{
      say("铁铸：炉子还热着。你要不要试试自己打一张符？","铁铸");
      say("铁铸：算了。你先去把剩下六个县走完。","铁铸");
      startDlg();
    }
  }
};
function pickStarter(){
  MPICK={idx:0,items:["火焰犬　离·伴火　爆发型","电气仓鼠　震·雷电　速攻型","钢爪猫　乾·金　耐久型"],
    cb(i){
      const names=["火焰犬","电气仓鼠","钢爪猫"];
      const mon=mkMon(names[i],6);
      G.party.push(mon);
      G.dex[mon.no]={seen:1,caught:1};
      G.flag=Math.max(G.flag,FLAG.STARTER);
      sfx("ok");
      say("柳青禾把三张符推到你面前，符面上的纹路还在缓缓流动。","柳青禾");
      say("你伸手，按在了那张符上。");
      say("（"+mon.name+" 加入了队伍。驯服度 70。）");
      say("柳青禾：一号道路和后山草甸都有没登记的妖物。去练手，别死。","柳青禾");
      say("（按 X 打开符机。走进草丛会遇到妖物，Z 交互，M 静音。）");
      startDlg();
    }};
  G.mode="menu";
}

/* ---------- 13. 商店 ---------- */
const SHOP={idx:0,list:[["素符",200],["灵砂",300],["灵膏",700]]};
function shopKey(k){
  if(k==="b"||k==="menu"){ G.mode="map"; return; }
  if(k==="up") SHOP.idx=(SHOP.idx+SHOP.list.length-1)%SHOP.list.length;
  if(k==="down") SHOP.idx=(SHOP.idx+1)%SHOP.list.length;
  if(k==="a"){
    const it=SHOP.list[SHOP.idx];
    if(G.money<it[1]){ say("符店老板：钱不够。","符店老板"); startDlg(); return; }
    G.money-=it[1]; G.bag[it[0]]=(G.bag[it[0]]||0)+1; sfx("ok");
  }
}
function drawShop(){
  ctx.fillStyle="#14151a"; ctx.fillRect(0,0,240,160);
  ctx.fillStyle="#22272e"; ctx.fillRect(0,0,240,16);
  ctx.font='10px "Microsoft YaHei",monospace';
  ctx.fillStyle="#e8c25a"; ctx.fillText("符店",8,12);
  ctx.fillStyle="#c8cfd6"; ctx.fillText("灵铢 "+G.money,180,12);
  SHOP.list.forEach((it,i)=>{
    const y=42+i*26, on=i===SHOP.idx;
    if(on){ ctx.fillStyle="#e8c25a"; ctx.fillRect(8,y-14,224,22); }
    ctx.fillStyle=on?"#14151a":"#f2ece0"; ctx.fillText(it[0],22,y);
    ctx.fillStyle=on?"#3a2f18":"#e8c25a"; ctx.fillText(it[1]+" 铢",150,y);
    zone(8,y-14,224,22,"a",()=>{ SHOP.idx=i; });
  });
  ctx.fillStyle="#5b6570"; ctx.font='8px "Microsoft YaHei",monospace';
  ctx.fillText("↑↓ 选择　Z 购买　X 离开",12,150);
}

/* ---------- 14. 标题 ---------- */
let TITLE_SEL=0;
function drawTitle(){
  const g=ctx.createLinearGradient(0,0,0,160);
  g.addColorStop(0,"#101a1c"); g.addColorStop(1,"#1b2a24");
  ctx.fillStyle=g; ctx.fillRect(0,0,240,160);
  ctx.fillStyle="rgba(111,214,196,.13)";
  ctx.beginPath(); ctx.moveTo(120,0); ctx.lineTo(140,40); ctx.lineTo(112,58);
  ctx.lineTo(132,110); ctx.lineTo(118,160); ctx.lineTo(96,160); ctx.lineTo(110,104);
  ctx.lineTo(92,56); ctx.lineTo(112,38); ctx.closePath(); ctx.fill();
  ctx.fillStyle="rgba(232,194,90,.12)";
  for(let i=0;i<26;i++){
    const y=(G.frame*0.4+i*17)%160, x=92+Math.sin((G.frame+i*30)/40)*22+(i%5)*3;
    ctx.fillRect(x,y,1,3);
  }
  ctx.font='bold 22px "Microsoft YaHei",monospace';
  ctx.fillStyle="#f2ece0"; ctx.fillText("妖 灵 纪 元",54,62);
  ctx.font='9px "Microsoft YaHei",monospace';
  ctx.fillStyle="#6fd6c4"; ctx.fillText("灵历二百年 · 云溪篇",86,78);
  const list=hasSave()?["继续旅程","新的旅程"]:["新的旅程"];
  list.forEach((t,i)=>{
    const y=106+i*18, on=(TITLE_SEL%list.length)===i;
    if(on){ ctx.fillStyle="#e8c25a"; ctx.fillRect(80,y-11,80,15); }
    ctx.fillStyle=on?"#14151a":"#c8cfd6"; ctx.fillText(t,102,y);
    zone(80,y-11,80,15,"a",()=>{ TITLE_SEL=i; });
  });
  ctx.fillStyle="#5b6570"; ctx.font='8px "Microsoft YaHei",monospace';
  ctx.fillText("↑↓ 选择　Z / 回车 开始　（支持手柄与触屏）",56,150);
}
function startNew(){
  G.scene="game"; G.mode="map"; G.flag=0; G.mapId="home";
  G.player={x:5,y:6,dir:1,step:0};
  G.party=[]; G.box=[]; G.bag={"素符":5,"灵砂":2}; G.money=1200; G.badges=[]; G.dex={};
  G.playtime=0; G.hasBag=false;
  say("母亲：起来了。今天鉴定，你要是过不了，就回来帮我看店，我不嫌你笨。","母亲");
  say("母亲：先上二楼把书包背上。空手出门，符匣塞哪儿？","母亲");
  say("（方向键/WASD 移动，Z 或回车 交互，R/Home 或点右上角 唤出灵讯，X 返回。）");
  startDlg();
}

/* ---------- 15. 输入：键盘 / 鼠标 / 手柄 / 触屏 → 同一套动作 ----------
   up down left right  移动、选择
   a     Z / Enter / Space        确认、交互（鼠标左键、触屏点击）
   b     X / Esc / Backspace      取消、返回（点空白处）
   menu  R / Home                 唤出右侧栏（顶栏右上角按钮）
   view  Tab / Delete             功能键：直接翻到妖兽录
   prev  Q / PageUp               上一栏、向左（鼠标上滚）
   next  E / PageDown             下一栏、向右（鼠标下滚）
   run   Shift                    疾行（按住）
   mute  M                        静音开关
*/
const keys={};
const IN={zones:[],ptr:{x:-9,y:-9},touch:false,touchHold:null,
  padPrev:{},padLast:null,padRep:0,padActive:false};
const KMAP={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",
  w:"up",s:"down",a:"left",d:"right",W:"up",S:"down",A:"left",D:"right",Shift:"run",
  z:"a",Z:"a",Enter:"a"," ":"a",
  x:"b",X:"b",Escape:"b",Backspace:"b",
  r:"menu",R:"menu",Home:"menu",
  Tab:"view",Delete:"view",
  q:"prev",Q:"prev",PageUp:"prev",
  e:"next",E:"next",PageDown:"next",
  m:"mute",M:"mute"};

window.addEventListener("keydown",e=>{
  const k=KMAP[e.key];
  if(!k) return;
  e.preventDefault();
  if(keys[k]) return;
  keys[k]=true; press(k);
});
window.addEventListener("keyup",e=>{
  const k=KMAP[e.key];
  if(k){ e.preventDefault(); keys[k]=false; }
});

/* 屏幕坐标 → 240×160 内部坐标 */
function toLocal(cx,cy){
  const r=cv.getBoundingClientRect();
  const w=Math.max(1,r.width), h=Math.max(1,r.height);
  return {x:(cx-r.left)*240/w, y:(cy-r.top)*160/h};
}
function zone(x,y,w,h,act,hover){ IN.zones.push({x,y,w,h,act,hover}); }
function hitZone(px,py){
  for(let i=IN.zones.length-1;i>=0;i--){
    const z=IN.zones[i];
    if(px>=z.x&&px<z.x+z.w&&py>=z.y&&py<z.y+z.h) return z;
  }
  return null;
}
function pointerMove(px,py){
  IN.ptr.x=px; IN.ptr.y=py;
  const z=hitZone(px,py);
  if(z&&z.hover) z.hover();
}
function pointerTap(px,py){
  const z=hitZone(px,py);
  if(z){ press(z.act||"a"); return; }
  if(G.mode==="map"&&G.scene==="game"){ clickWalk(px,py); return; }
  press("b");
}
let PATH=null, OPENFACE=null;
function walkable(x,y,asGoal){
  const m=map();
  if(x<0||y<0||x>=m.w||y>=m.h) return false;
  const t=m.g[y][x];
  if(t==="="||t==="L") return false;
  if((t==="D"||t==="<"||t===">")&&!asGoal) return false;   // 门与楼梯只当终点，不当路过点
  if(solidAt(x,y)) return false;
  if((m.npcs||[]).some(n=>n.x===x&&n.y===y)) return false;
  return true;
}
function findPath(sx,sy,tx,ty){
  const m=map(), W=m.w, H=m.h;
  if(tx<0||ty<0||tx>=W||ty>=H) return null;
  if(!walkable(tx,ty,true)) return null;
  const N=W*H, prev=new Int32Array(N).fill(-2), seen=new Uint8Array(N);
  const q=[sy*W+sx]; seen[sy*W+sx]=1; prev[sy*W+sx]=-1;
  for(let head=0;head<q.length;head++){
    const cur=q[head], cx=cur%W, cy=(cur-cx)/W;
    if(cx===tx&&cy===ty) break;
    const nb=[[cx,cy-1],[cx,cy+1],[cx-1,cy],[cx+1,cy]];
    for(let i=0;i<4;i++){
      const nx=nb[i][0], ny=nb[i][1];
      if(nx<0||ny<0||nx>=W||ny>=H) continue;
      const k=ny*W+nx;
      if(seen[k]||!walkable(nx,ny)) continue;
      seen[k]=1; prev[k]=cur; q.push(k);
    }
  }
  const gk=ty*W+tx;
  if(!seen[gk]) return null;
  const out=[]; let k=gk;
  while(prev[k]>=0){ const cx=k%W; out.push([cx,(k-cx)/W]); k=prev[k]; }
  out.reverse();
  return out;
}
function faceTo(x,y){
  const p=G.player;
  if(x<p.x) p.dir=2; else if(x>p.x) p.dir=3; else if(y<p.y) p.dir=0; else if(y>p.y) p.dir=1;
}
function clickWalk(px,py){
  const c=cam(), p=G.player;
  const tx=Math.floor((px+c.x)/TS), ty=Math.floor((py+c.y)/TS);
  if(tx===p.x&&ty===p.y) return;
  if(walkable(tx,ty,true)){
    const pth=findPath(p.x,p.y,tx,ty);
    if(pth&&pth.length){ PATH=pth; OPENFACE=null; }
    return;
  }
  // 点到人 / 门口 / 告示牌：走到最近的可站格，再朝它按一次确认
  let best=null;
  [[tx,ty-1],[tx,ty+1],[tx-1,ty],[tx+1,ty]].forEach(([ax,ay])=>{
    if(!walkable(ax,ay)) return;
    const pth=findPath(p.x,p.y,ax,ay);
    if(pth&&(!best||pth.length<best.length)) best=pth;
  });
  if(best&&best.length){ PATH=best; OPENFACE=[tx,ty]; }
}
function pathStep(){
  if(PATH&&!PATH.length){
    const f=OPENFACE; PATH=null; OPENFACE=null;
    if(f){ faceTo(f[0],f[1]); } 
    if(f&&G.mode==="map") interact();
    return;
  }
  if(!PATH) return;
  if(G.mode!=="map"){ PATH=null; OPENFACE=null; return; }
  const now=performance.now();
  if(now-lastMove<(keys.run?58:112)) return;
  const p=G.player, n=PATH[0], dx=n[0]-p.x, dy=n[1]-p.y;
  if(Math.abs(dx)+Math.abs(dy)!==1){ PATH=null; OPENFACE=null; return; }
  p.dir = dy<0?0:dy>0?1:dx<0?2:3;
  if(!attemptMove(dx,dy)){ PATH=null; OPENFACE=null; return; }
  PATH.shift();
}
cv.addEventListener("mousemove",e=>{ const p=toLocal(e.clientX,e.clientY); pointerMove(p.x,p.y); });
cv.addEventListener("mousedown",e=>{
  if(e.button!==0) return;
  const p=toLocal(e.clientX,e.clientY); pointerMove(p.x,p.y); pointerTap(p.x,p.y);
});
cv.addEventListener("contextmenu",e=>{ e.preventDefault(); press("b"); });
cv.addEventListener("wheel",e=>{
  e.preventDefault();
  press(e.deltaY<0?"prev":"next");
},{passive:false});
cv.addEventListener("touchstart",e=>{
  IN.touch=true;
  const t=e.changedTouches[0], p=toLocal(t.clientX,t.clientY);
  pointerMove(p.x,p.y);
  const z=hitZone(p.x,p.y);
  if(z&&["up","down","left","right"].indexOf(z.act||"")>=0){ keys[z.act]=true; IN.touchHold=z.act; }
  pointerTap(p.x,p.y);
  e.preventDefault();
},{passive:false});
cv.addEventListener("touchend",e=>{
  if(IN.touchHold){ keys[IN.touchHold]=false; IN.touchHold=null; }
  e.preventDefault();
},{passive:false});

/* 手柄：十字键 / 左摇杆 = 方向，A=确认，B=取消，Start=菜单，Select=功能，RB/RT=上一栏，LB/LT=下一栏 */
function padPoll(){
  if(typeof navigator==="undefined"||!navigator.getGamepads) return;
  const pads=navigator.getGamepads();
  let gp=null;
  for(let i=0;i<pads.length;i++){ if(pads[i]){ gp=pads[i]; break; } }
  if(!gp) return;
  const btn=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed);
  const ax=gp.axes[0]||0, ay=gp.axes[1]||0;
  let d=null;
  if(btn(12)||ay<-0.55) d="up";
  else if(btn(13)||ay>0.55) d="down";
  else if(btn(14)||ax<-0.55) d="left";
  else if(btn(15)||ax>0.55) d="right";
  if(d){
    ["up","down","left","right"].forEach(x=>{ keys[x]=(d===x); });
    IN.padActive=true;
    if(G.mode!=="map"&&G.scene==="game"){
      if(IN.padLast!==d){ press(d); IN.padLast=d; IN.padRep=G.frame; }
      else if(G.frame-IN.padRep>9){ press(d); IN.padRep=G.frame; }
    }
  }else if(IN.padActive){
    ["up","down","left","right"].forEach(x=>{ keys[x]=false; });
    IN.padActive=false;
  }
  if(!d) IN.padLast=null;
  const map={0:"a",1:"b",2:"b",3:"view",8:"view",9:"menu",4:"next",6:"next",5:"prev",7:"prev"};
  for(const k in map){
    const on=btn(+k);
    if(on&&!IN.padPrev[k]) press(map[k]);
    IN.padPrev[k]=on;
  }
}

function press(act){
  if(!BGM.timer) bgmStart();
  if(act==="mute"){ SET.sfx=!SET.sfx; return; }
  if(act==="run") return;
  if(MPICK){ pickKey(act); return; }
  if(G.scene==="title"){
    const n=hasSave()?2:1;
    if(act==="up"||act==="prev") TITLE_SEL=(TITLE_SEL+n-1)%n;
    if(act==="down"||act==="next") TITLE_SEL=(TITLE_SEL+1)%n;
    if(act==="a"||act==="menu"){
      sfx("ok");
      if(hasSave()&&TITLE_SEL%n===0){ if(!loadGame()) startNew(); }
      else startNew();
    }
    return;
  }
  if(G.mode==="dialog"){
    if(act==="a"||act==="b"||act==="menu"||act==="next") dlgAdvance();
    return;
  }
  if(G.mode==="battle"){ bKey(act); return; }
  if(G.mode==="menu"){ mKey(act); return; }
  if(G.mode==="shop"){ shopKey(act); return; }
  if(act==="menu"){ openMenu(); return; }
  if(act==="view"){ openMenu(1); return; }
  if(act==="a") interact();
}

/* ---------- 16. 移动 ---------- */
let lastMove=0;
function tryMove(force){
  let dx=0,dy=0;
  if(keys.up){ dy=-1; G.player.dir=0; }
  else if(keys.down){ dy=1; G.player.dir=1; }
  else if(keys.left){ dx=-1; G.player.dir=2; }
  else if(keys.right){ dx=1; G.player.dir=3; }
  if(!dx&&!dy) return;
  PATH=null; OPENFACE=null;
  const now=performance.now();
  if(!force&&now-lastMove<(keys.run?58:118)) return;
  attemptMove(dx,dy);
}
function attemptMove(dx,dy){
  const m=map(), p=G.player;
  // 正站在楼梯格上：按「往回一步」的方向，直接走楼梯
  const curW=(m.warps||[]).find(w=>w.x===p.x&&w.y===p.y);
  if(curW&&G.stair&&G.stair.x===p.x&&G.stair.y===p.y){
    const b=G.stair.back, bdx=b===2?-1:(b===3?1:0), bdy=b===0?-1:(b===1?1:0);
    if(dx===bdx&&dy===bdy){ G.stair=null; warpTo(curW.to,curW.tx,curW.ty,curW.dir); sfx("ok"); return true; }
  }
  const nx=p.x+dx, ny=p.y+dy;
  if(nx<0||ny<0||nx>=m.w||ny>=m.h) return false;
  const t=m.g[ny][nx];
  if(t==="L"){ if(dy!==1) return false; }
  else if(solidAt(nx,ny)) return false;
  if((m.npcs||[]).some(n=>n.x===nx&&n.y===ny)) return false;
  // 没背书包不许出门
  if((t==="D"||t==="<"||t===">")&&m.id==="home"&&!G.hasBag){
    const w=(m.warps||[]).find(w=>w.x===nx&&w.y===ny);
    if(w&&w.to==="town"){
      G.player.dir=0;
      say("母亲：站住。书包呢？","母亲");
      say("母亲：空着手出门，符匣塞哪儿？上二楼，你房里，床边那个包。","母亲");
      startDlg();
      return false;
    }
  }
  lastMove=performance.now();
  p.x=nx; p.y=ny; p.step=(p.step+1)%4;
  if(G.stair&&(G.stair.x!==nx||G.stair.y!==ny)) G.stair=null;
  const onItem=(m.items||[]).find(i=>i.x===p.x&&i.y===p.y&&!i.taken);
  if(onItem){ pickup(onItem); return true; }
  if(t==="D"||t==="<"||t===">"){
    const w=(m.warps||[]).find(w=>w.x===nx&&w.y===ny);
    if(w){ warpTo(w.to,w.tx,w.ty,w.dir); sfx("ok"); return true; }
  }
  if(t==="G"&&m.enc&&G.party.some(x=>x.hp>0)&&Math.random()<0.13){
    const e=pick(m.enc);
    const mon=mkMon(e[0],e[1]+rnd(e[2]-e[1]+1));
    mon.catchRate=DEXN[e[0]].c;
    startBattle(mon);
  }
  return true;
}

/* ---------- 17. 主循环 ---------- */
function render(){
  IN.zones.length=0;
  ctx.setTransform(PX,0,0,PX,0,0);
  ctx.imageSmoothingEnabled=false;
  ctx.fillStyle="#0d0f12"; ctx.fillRect(0,0,240,160);
  if(G.scene==="title"){ drawTitle(); return; }
  if(G.mode==="battle"&&B) drawBattle();
  else if(G.mode==="menu") drawMenu();
  else if(G.mode==="shop") drawShop();
  else {
    drawWorld(); drawHUD();
    if(G.mode==="dialog"&&DLG.on) drawDlg();
    else if(G.mode==="map"&&IN.touch) drawTouch();
  }
  if(MPICK) drawPick();
}
function drawTouch(){
  const b=(x,y,w,h,act,glyph)=>{
    ctx.fillStyle="rgba(20,21,26,.55)"; ctx.fillRect(x,y,w,h);
    ctx.strokeStyle="rgba(232,194,90,.5)"; ctx.strokeRect(x+.5,y+.5,w-1,h-1);
    ctx.fillStyle="#f2ece0"; ctx.font='9px "Microsoft YaHei",monospace';
    ctx.fillText(glyph,x+5,y+11);
    zone(x,y,w,h,act,null);
  };
  b(18,104,16,14,"up","↑");
  b(18,136,16,14,"down","↓");
  b(0,120,16,14,"left","←");
  b(36,120,16,14,"right","→");
  b(196,112,22,20,"a","A");
  b(166,136,20,18,"b","B");
}
function drawPick(){
  ctx.fillStyle="rgba(10,11,14,.96)"; ctx.fillRect(0,0,240,160);
  ctx.font='10px "Microsoft YaHei",monospace';
  ctx.fillStyle="#f2ece0";
  wrapText("挑一只，别挑好看的，挑你愿意陪它挨骂的。",214,10).slice(0,2)
    .forEach((l,i)=>ctx.fillText(l,12,26+i*14));
  MPICK.items.forEach((t,i)=>{
    const y=70+i*26, on=MPICK.idx===i;
    if(on){ ctx.fillStyle="#e8c25a"; ctx.fillRect(10,y-15,220,22); }
    ctx.fillStyle=on?"#14151a":"#f2ece0";
    ctx.fillText(t,20,y);
    zone(10,y-15,220,22,"a",()=>{ MPICK.idx=i; });
  });
  ctx.fillStyle="#5b6570"; ctx.font='8px "Microsoft YaHei",monospace';
  ctx.fillText("↑↓ 选择　Z 确认",12,150);
}
let tick=0;
function loop(){
  G.frame++;
  if(G.scene==="game"){
    if(++tick>=60){ tick=0; G.playtime++; }
    if(G.mode==="dialog"&&DLG.on){
      const it=DLG.items[DLG.i];
      if(it&&DLG.shown<it.t.length) DLG.shown+=TEXTSPEED[SET.textSpeed];
    }
    if(G.mode==="map"){ try{ if(keys.up||keys.down||keys.left||keys.right) tryMove(); else pathStep(); }catch(e){ console.error(e); } }
  }
  try{ padPoll(); }catch(e){}
  try{ render(); }catch(e){ console.error(e); }
  requestAnimationFrame(loop);
}
loadSettings();
requestAnimationFrame(loop);
