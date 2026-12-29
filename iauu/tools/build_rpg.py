"""把 data/*.json 的原始表整理成运行时要用的紧凑表 → data/rpg.js。
招式效果用简码 s / st / ch 描述（沿用 v0.6 的战斗代码语义），避免在 JS 里再解析中文。
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))


def load(n):
    with open(os.path.join(ROOT, "data", n + ".json"), encoding="utf-8") as f:
        return json.load(f)


yaowu = load("yaowu")
moves = load("moves")
items = load("items")
types = load("types")
ui = load("ui")

# 招式 → 效果简码。s=自身/命中效果，st=附加状态，ch=触发率
EFF = {
    "Q01": {}, "Q02": {"st": "def-1", "ch": 10}, "Q03": {"s": "selfdef-1"}, "Q04": {"s": "def+2"},
    "D01": {}, "D02": {"s": "drain"}, "D03": {"s": "spd-2"}, "D04": {"s": "heal50"},
    "K01": {}, "K02": {"s": "acc-1", "ch": 20}, "K03": {}, "K04": {"s": "heal30cure"},
    "L01": {"st": "brn", "ch": 10}, "L02": {"st": "brn", "ch": 20}, "L03": {"st": "brn", "ch": 30},
    "L04": {"s": "recoil"},
    "S01": {"s": "acc-1", "ch": 30}, "S02": {}, "S03": {"s": "spd-2"}, "S04": {"s": "flinch", "ch": 20},
    "Z01": {"st": "par", "ch": 10}, "Z02": {"st": "par", "ch": 20}, "Z03": {"s": "parspd"},
    "Z04": {"st": "par", "ch": 30},
    "X01": {"s": "first"}, "X02": {"s": "spe+2"}, "X03": {"s": "flinch", "ch": 20}, "X04": {},
    "G01": {}, "G02": {"s": "def+2"}, "G03": {}, "G04": {"s": "selfspd-1"},
    "N01": {"s": "recoil"}, "N02": {}, "N03": {"s": "flinch"}, "N04": {"s": "clear"},
    "N05": {"s": "heal25tame"},
}

MV = {}
for m in moves:
    e = EFF.get(m["id"], {})
    MV[m["name"]] = {
        "id": m["id"], "t": m["type"], "e": m["category"],
        "p": m.get("power") or 0, "a": m.get("acc") or 100, "pp": m.get("pp") or 5,
        "s": e.get("s", ""), "st": e.get("st", ""), "ch": e.get("ch", 0),
        "note": m.get("effect", ""),
    }

DEX = []
for d in yaowu:
    DEX.append({
        "no": d["no"], "name": d["name"], "type": d["type"], "stage": d["stage"],
        "species": d.get("species", ""), "trait": d.get("trait", ""),
        "mv": d["moves"], "c": d.get("catch", 2),
        "d": d.get("dex", ""), "habitat": d.get("habitat", ""),
        "h": d.get("height", 0), "w": d.get("weight", 0),
    })

# 种族基数（沿用 v0.6 手调值，改这里就能整体调平衡）
BASE = {1: {"hp": 46, "atk": 48, "def": 42, "spa": 46, "spd2": 42, "spe": 52},
        2: {"hp": 66, "atk": 66, "def": 60, "spa": 62, "spd2": 58, "spe": 62},
        3: {"hp": 86, "atk": 86, "def": 80, "spa": 84, "spd2": 76, "spe": 76}}
BASEFIX = {
    "火焰犬": {"hp": 44, "atk": 56, "def": 38, "spa": 58, "spd2": 38, "spe": 54},
    "电气仓鼠": {"hp": 42, "atk": 50, "def": 36, "spa": 52, "spd2": 36, "spe": 66},
    "钢爪猫": {"hp": 46, "atk": 54, "def": 46, "spa": 44, "spd2": 44, "spe": 56},
    "藤尾兔": {"hp": 48, "atk": 46, "def": 44, "spa": 46, "spd2": 44, "spe": 56},
    "苔背鹿": {"hp": 74, "atk": 58, "def": 64, "spa": 62, "spd2": 62, "spe": 48},
    "铁甲獾": {"hp": 66, "atk": 70, "def": 72, "spa": 50, "spd2": 64, "spe": 44},
    "水阑鲤": {"hp": 46, "atk": 48, "def": 44, "spa": 50, "spd2": 44, "spe": 56},
    "沙行蜥": {"hp": 50, "atk": 50, "def": 48, "spa": 50, "spd2": 46, "spe": 48},
    "飘羽雀": {"hp": 40, "atk": 46, "def": 36, "spa": 48, "spd2": 36, "spe": 68},
    "砾壳蟹": {"hp": 52, "atk": 48, "def": 62, "spa": 40, "spd2": 54, "spe": 34},
}
EVO = {"钢爪猫": "铁甲獾", "藤尾兔": "苔背鹿", "水阑鲤": "潮耳獭", "火焰犬": "炙角羊",
       "沙行蜥": "厚甲蚁", "电气仓鼠": "蓄雷鹿", "飘羽雀": "哨尾狐", "砾壳蟹": "石脊犀"}

ITEM = {}
for i in items:
    ITEM[i["name"]] = {"kind": i.get("kind", ""), "price": i.get("price", 0),
                       "usage": i.get("usage", ""), "effect": i.get("effect", ""),
                       "cat": ui["itemCat"].get(i["name"], "其他")}

CHART = types["chart"]
TYPEINFO = {t["id"]: {"el": t["element"], "color": t["color"], "theme": t["theme"], "style": t["style"]}
            for t in types["types"]}

# 遇敌表：区域名 → [[妖物, 最低级, 最高级], ...]，权重靠重复条目调节
ENC = {
    "田野草坡": [["藤尾兔", 3, 5], ["藤尾兔", 3, 5], ["沙行蜥", 3, 5], ["飘羽雀", 3, 5],
             ["电气仓鼠", 4, 6], ["钢爪猫", 3, 5]],
    "河滩芦苇": [["水阑鲤", 4, 7], ["水阑鲤", 5, 8], ["潮耳獭", 9, 11], ["藤尾兔", 4, 6]],
    "后山林": [["砾壳蟹", 6, 9], ["沙行蜥", 6, 9], ["飘羽雀", 7, 10], ["石脊犀", 11, 13],
            ["飘羽雀", 6, 9]],
    "夜路草丛": [["火焰犬", 5, 8], ["火焰犬", 6, 9], ["哨尾狐", 10, 12], ["电气仓鼠", 6, 9]],
}

out = {"DEX": DEX, "MV": MV, "BASE": BASE, "BASEFIX": BASEFIX, "EVO": EVO,
       "ITEM": ITEM, "CHART": CHART, "TYPEINFO": TYPEINFO, "ENC": ENC,
       "STARTERS": ["火焰犬", "电气仓鼠", "钢爪猫"]}
path = os.path.join(ROOT, "data", "rpg.js")
with open(path, "w", encoding="utf-8") as f:
    f.write("/* 由 tools/build_rpg.py 生成，改数据请改 data/*.json 后重跑 */\n")
    f.write("window.RPG=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(f"rpg.js -> {len(DEX)} 妖物 / {len(MV)} 招式 / {len(ITEM)} 道具 / {len(ENC)} 遇敌区")
