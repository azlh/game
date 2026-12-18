# -*- coding: utf-8 -*-
import json, io

H = [
 ("zhuyunwen","朱允炆","sailor",(6,16,10,11,10,12),"洪武之孙，建文帝。性宽仁而少断，削藩失策，靖难兵起后下落成谜，民间多有出亡之说。"),
 ("qijiguang","戚继光","sailor",(18,18,16,16,15,18),"登州人，抗倭名将。练义乌兵，创鸳鸯阵，大小八十余战未尝一败，著有《纪效新书》。"),
 ("limu","李牧","heavyinf",(20,18,17,14,13,16),"赵国北疆柱石。守雁门，习骑射，一战破匈奴十万；秦人畏之，闻其名而却步。"),
 ("sunce","孙策","heavyinf",(20,14,16,17,14,17),"孙伯符，江东小霸王。以父旧部起兵，数年间平定江东六郡，性豁达而好杀人。"),
 ("tandaoji","檀道济","heavyinf",(17,17,16,13,12,15),"南朝宋名将。北伐中原，唱筹量沙以退敌；后为文帝所忌，叹曰「乃坏汝万里长城」。"),
 ("gaochanggong","高长恭","heavyinf",(19,12,15,17,9,11),"兰陵王，北齐宗室。貌柔而勇，每战戴面具陷阵，邙山大捷，士卒歌《兰陵王入阵曲》。"),
 ("liubei","刘备","heavyinf",(14,16,14,13,16,19),"字玄德，中山靖王之后。织席贩履起家，以仁德收人心，三顾茅庐而得卧龙，终成三分之业。"),
 ("guoziyi","郭子仪","chariot",(18,19,17,13,17,20),"唐朝名将。安史之乱中收复两京，单骑退回纥，功盖天下而主不疑，位极人臣而众不嫉。"),
 ("changyuchun","常遇春","chariot",(22,10,18,16,13,15),"明初猛将，号「常十万」。自言能将十万众横行天下，每战身先士卒，未尝败北。"),
 ("wangjian","王翦","chariot",(19,20,16,12,16,17),"秦国名将。灭赵破燕，六十万大军平楚，善持重待机，功成而不居，得以善终。"),
 ("lijing","李靖","chariot",(18,22,15,14,17,18),"唐初兵家，封卫国公。夜袭阴山破突厥，著《李卫公问对》，后世尊为「兵神」。"),
 ("baiqi","白起","heavycav",(24,17,19,12,12,13),"秦国武安君。伊阙、长平连破强敌，攻城七十余座，平生未尝一败，人称「杀神」。"),
 ("xiangyu","项羽","heavycav",(25,10,20,18,11,12),"西楚霸王。力能扛鼎，巨鹿破釜沉舟，彭城三万破五十六万；垓山四面楚歌，自刎乌江。"),
 ("hanxin","韩信","heavycav",(18,22,15,16,13,14),"淮阴人，兵仙。背水一战、十面埋伏，助汉高祖定天下；功高震主，终死于长乐宫钟室。"),
 ("guanyu","关羽","heavycav",(23,14,18,14,12,16),"字云长，美髯公。青龙偃月刀在手，万军之中取上将首级；重然诺，傲上而不忍下，后世尊为武圣。"),
 ("yuwenyong","宇文邕","heavycav",(16,19,15,14,14,17),"北周武帝。诛权臣，灭北齐，统一北方；勤政节俭，正欲混一寰宇而英年早逝。"),
 ("yuanchonghuan","袁崇焕","heavycav",(17,18,15,13,8,11),"明末蓟辽督师。宁远城头红衣大炮重创后金，辽东数年赖以支撑；己巳之变后蒙冤下狱。"),
 ("maowenlong","毛文龙","heavycav",(16,12,14,15,9,12),"明末东江镇总兵。孤悬皮岛，招抚流亡，屡扰后金后方，牵制其西进之力。"),
 ("huoqubing","霍去病","heavycav",(22,15,18,20,17,18),"冠军侯。十七岁率八百骑深入大漠，六击匈奴，封狼居胥，饮马瀚海；二十四岁而卒。"),
 ("lvbu","吕布","heavycav",(25,6,19,19,8,10),"字奉先，人中吕布，马中赤兔。辕门射戟，勇冠当世；反复无常，终困于下邳白门楼。"),
 ("yueyi","乐毅","heavycav",(16,21,14,13,15,16),"燕国上将军。合五国之兵伐齐，连下七十余城；遭猜忌奔赵，作《报燕惠王书》。"),
 ("mengtian","蒙恬","horsebow",(19,17,17,14,14,16),"秦将。北逐匈奴七百余里，收河南地，筑长城，威震朔漠；后为二世所迫，吞药自尽。"),
 ("gaoxianzhi","高仙芝","horsebow",(18,17,15,15,10,12),"唐安西节度使。越葱岭远征小勃律，威震西域；怛罗斯一败，终因谗言被斩。"),
 ("yuefei","岳飞","horsebow",(22,18,18,15,12,15),"字鹏举，精忠报国。岳家军冻死不拆屋，饿死不掳掠；郾城大捷，直捣黄龙之志未酬。"),
 ("liji","李勣","horsebow",(18,20,16,13,15,17),"本名徐世勣，唐初名将。破东突厥、灭高句丽，出将入相，历事三朝，深得驭下之道。"),
 ("kuaitong","蒯通","crossbow",(8,20,10,12,14,15),"齐地辩士。说韩信据齐自立，三分天下；韩信不听，佯狂为巫以避祸。"),
 ("chairong","柴荣","crossbow",(17,18,16,14,13,17),"后周世宗。整军练卒，南征北战，有混一天下之志；惜天不假年，功业未竟。"),
 ("yangyouji","养由基","crossbow",(16,9,13,20,15,14),"春秋楚人，神射手。百步穿杨，力贯七札；鄢陵之战一箭定局，号称「养一箭」。"),
 ("xuetong","薛彤","gunner",(15,12,13,14,11,13),"南朝宋骁将。随军攻战，善用砲石器械，攻城摧垒，为军中先登之士。"),
 ("sunwu","孙武","gunner",(12,24,12,13,18,20),"齐人，兵圣。以《孙子兵法》十三篇见吴王，西破强楚，北威齐晋；其书为历代兵家之祖。"),
 ("luoshixin","罗士信","outrider",(21,8,17,16,12,14),"隋唐猛将。年十四即上阵，勇冠三军，每战先登；后守洺水，城陷不屈而死。"),
 ("gaojinzhi","高进之","outrider",(15,12,13,18,12,13),"北朝骁将。轻骑侦伺，来去如风，屡入敌境探虚实，军中号为先驱耳目。"),
 ("zhangfei","张飞","beast",(22,9,18,13,10,14),"字翼德，涿郡屠户出身。长坂桥头横矛一喝，曹军无人敢近；性烈如火，终为部下所害。"),
 ("jiangziya","姜子牙","beast",(10,23,12,12,20,21),"姜尚，渭水垂钓遇文王。辅周灭商，封于齐；传说能驱百兽、役鬼神，为兵家与谋略之祖。"),
 ("diaochan","貂蝉","spy",(6,17,9,16,15,14),"王允府中歌姬。受连环之计，周旋于董卓、吕布之间，终使父子相疑，董卓伏诛。"),
 ("sengrenguangxin","僧人光信","spy",(12,16,12,13,12,13),"乱世游僧。遍历诸国，交游市井，耳目遍于四方；袈裟之下，别有一番筹算。"),
 ("simashao","司马绍","spy",(14,18,13,15,13,15),"东晋明帝。性聪慧，善骑射；曾微服潜入王敦营中探其虚实，从容而返。"),
 ("tiansima","田司马","advisor",(8,19,9,11,12,14),"齐国田氏旁支，掌司马之职。善权谋，通军政，常为田氏画策于帷帐之中。"),
 ("jiayi","贾谊","advisor",(6,22,8,11,12,13),"洛阳才子。二十余岁召为博士，上《治安策》，痛哭流涕言天下事；梁王坠马，郁郁而终。"),
 ("pangtong","庞统","advisor",(8,22,10,12,11,14),"字士元，凤雏。与卧龙齐名，献上中下三策助刘备取益州；落凤坡中流矢而亡。"),
 ("wangyangming","王阳明","advisor",(12,23,12,13,16,20),"余姚人，心学宗师。龙场悟道，知行合一；平宁王之乱，用兵如神，文武兼备。"),
 ("wuqi","吴起","advisor",(20,21,17,13,10,14),"战国兵家。仕鲁、魏、楚，与士卒同甘苦，创魏武卒；著《吴子》，与孙武并称孙吴。"),
 ("zhouyu","周瑜","advisor",(18,21,15,15,14,16),"字公瑾，江东美周郎。赤壁一把火，破曹操八十万大军；雅量高致，精音律，曲有误周郎顾。"),
 ("zhangliang","张良","advisor",(7,24,9,12,18,19),"字子房，汉初三杰。博浪沙刺秦，圯上受书；运筹帷幄之中，决胜千里之外。"),
 ("zhugeliang","诸葛亮","advisor",(8,25,12,14,19,21),"字孔明，卧龙。躬耕南阳而知天下，隆中对定三分；鞠躬尽瘁，死而后已。"),
 ("bianque","扁鹊","healer",(5,20,9,12,15,16),"战国名医。望闻问切四诊之法传于世，虢太子尸厥得救，齐桓侯讳疾忌医而亡。"),
 ("huatuo","华佗","healer",(6,19,13,14,16,17),"沛国谯人，神医。麻沸散、五禽戏传于世，刮骨疗毒不改色；后为曹操所杀。"),
 ("sunsimiao","孙思邈","healer",(5,21,10,11,17,19),"唐代药王。著《千金方》，倡「大医精诚」；寿逾百岁，民间奉为药王菩萨。"),
 ("lishizhen","李时珍","healer",(5,20,11,12,16,18),"蕲州人。历二十七年，三易其稿，成《本草纲目》一百九十余万字，为药物学之集大成。"),
 ("yuji","虞姬","scholar",(7,15,10,18,10,11),"西楚霸王之姬。常随军帐中，剑舞和歌；垓下围急，歌「汉兵已略地」，与项羽诀别。"),
 ("wangbo","王勃","scholar",(5,19,10,12,10,14),"初唐四杰之首。六岁能文，作《滕王阁序》一挥而就；渡海溺水，惊悸而卒，年仅二十七。"),
 ("yichuangongzhu","义川公主","scholar",(8,16,11,13,14,16),"唐室公主。通音律，善骑射，常以雅乐慰军；史载其性聪敏，有丈夫之风。"),
]

CLS = {
 "sailor":"水手","heavyinf":"重步","chariot":"战车","heavycav":"重骑","horsebow":"弓骑",
 "crossbow":"弩兵","gunner":"砲手","outrider":"斥候","beast":"兽使","spy":"间谍",
 "advisor":"谋士","healer":"医者","scholar":"雅客",
}

bag = [
 {"itemId":"dj001","count":2},
 {"itemId":"dj002","count":1},
 {"itemId":"dj003","count":3},
 {"itemId":"dj004","count":2},
]

PKG = {
 "sailor": ["jnl","shuichong","hongshui","rally","dingxin","baozha"],
 "heavyinf": ["rockfall","xianxue","shanbeng","jiaoma","rally","dingxin"],
 "chariot": ["shanbeng","rockfall","jiaoma","rally","dingxin","baozha"],
 "heavycav": ["qixi","tuxi","jiaoma","rally","dingxin","baozha"],
 "horsebow": ["huozhen","tuxi","jiaoma","rally","dingxin"],
 "crossbow": ["huozhen","liaoyuan","jiaoma","rally","dingxin"],
 "gunner": ["huozhen","liaoyuan","jiaoma","rally","dingxin","baozha"],
 "outrider": ["rockfall","xianxue","weibi","jiaoma","rally","dingxin"],
 "beast": ["weibi","yazhen","shehuo","jiaoma","rally","dingxin"],
 "spy": ["weibi","yazhen","shehuo","mihuo","tanting","rally","dingxin"],
 "advisor": ["xiefeng","kuangfeng","jufeng","xiance","mihuo","rally","dingxin"],
 "healer": ["baozha","yizhi","jiuji","jiedu","qingxing","rally","dingxin"],
 "scholar": ["zhuwei","zaoshi","guzhen","wengu","wenyan","duice","rally","dingxin"],
}

heroes=[]
with open("data/db.json",encoding="utf-8") as f:
    SKILL_ID = {s["key"]: s["id"] for s in json.load(f)["skills"]}
for i,(key,name,cls,st,bio) in enumerate(H):
    heroes.append({
        "id":"wj%03d"%(i+1),
        "key":key,
        "name":name,
        "faction":"shu",
        "cls":cls,
        "lv":20,
        "leader":False,
        "x":1+(i%12),
        "y":1+(i//12)*2,
        "stat":{"wu":st[0],"zhi":st[1],"ti":st[2],"min":st[3],"xing":st[4],"le":st[5]},
        "bio":bio,
        "skills":[SKILL_ID[k] for k in PKG[cls]],
        "bag":[dict(b) for b in bag],
    })

def patch(path):
    with open(path,encoding="utf-8") as f: db=json.load(f)
    db["heroes"]=heroes
    # 地图侧只保留阵营引用，不存武将
    with open(path,"w",encoding="utf-8") as f:
        json.dump(db,f,ensure_ascii=False,indent=2)
    print(path, len(db["heroes"]))

patch("data/db.json")
patch("data/db.orig.json")

# 生成 roster.js 兜底数据
head = """// 武将数据（与 data/db.json 同步；浏览器运行时以 db 为准）
// stat: 武力 wu / 智力 zhi / 体质 ti / 敏捷 min / 幸运 xing / 乐观 le（隐藏）
// cls 见 data/classes.js；技能由兵种在对应等级自动解锁

const bag = () => [
  { key: 'zhuanzhi', name: '专职要义', count: 2, desc: '初始兵种 Lv20 时转职为中级兵种' },
  { key: 'jingtong', name: '精通总纲', count: 1, desc: '中级兵种 Lv40 时转职为高级兵种' },
  { key: 'yaoshang', name: '伤药', count: 3, desc: '恢复少量活力（暂未开放使用）' },
  { key: 'xingshen', name: '醒神散', count: 2, desc: '解除混乱/麻痹（暂未开放使用）' },
];

export const SHU_UNITS = [
"""
body=[]
for h in heroes:
    s=h["stat"]
    body.append("  {\n    id: '%s', name: '%s', cls: '%s', lv: 20, x: %d, y: %d,\n    stat: { wu: %d, zhi: %d, ti: %d, min: %d, xing: %d, le: %d },\n    skills: [%s],\n    items: bag(),\n    bio: '%s',\n  }," % (
        h["key"],h["name"],h["cls"],h["x"],h["y"],s["wu"],s["zhi"],s["ti"],s["min"],s["xing"],s["le"],
        ", ".join("'%s'"%k for k in PKG[h["cls"]]),h["bio"]))
tail = "];\n\nexport const WEI_UNITS = [];\n"
open("src/data/roster.js","w",encoding="utf-8").write(head+"\n".join(body)+"\n"+tail)
print("roster ok", len(heroes))
