# 把 data/db.json 从 v1 迁到 v2：
#   1. 武将 wj 不再自带 x/y/faction（出生点改为按战局存）
#   2. 新增敌将 dj 表（先收编灵山四灵兽）
#   3. 战局 zj 增加 deploy（出生点区域，0/1 字符行）与 spawns（默认出场位置，指向 wj/dj）
#   4. 灵山从 src/data/maps.js 搬进战局表，调试台从此能看到它
# 用法：python tools/migrate-db-v2.py
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = os.path.join(ROOT, "data", "db.json")
DB_ORIG = os.path.join(ROOT, "data", "db.orig.json")
MAPS_JS = os.path.join(ROOT, "src", "data", "maps.js")

PASSABLE = set(".,fsCvc=" )  # 水域也算能摆（水手），只有高山不行


def read_rows(src, name):
    m = re.search(r"const %s = \[(.*?)\];" % name, src, re.S)
    if not m:
        raise SystemExit("maps.js 里找不到 %s" % name)
    return re.findall(r"'([^']*)'", m.group(1))


def zone_grid(rows, cells):
    """cells: [(x,y)] -> 与地形同尺寸的 0/1 行"""
    grid = [["0"] * len(rows[0]) for _ in rows]
    for x, y in cells:
        if 0 <= y < len(rows) and 0 <= x < len(rows[0]):
            grid[y][x] = "1"
    return ["".join(r) for r in grid]


def ring(x, y, r=1):
    out = []
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            out.append((x + dx, y + dy))
    return out


def main():
    with open(DB, "r", encoding="utf-8") as f:
        db = json.load(f)
    with open(MAPS_JS, "r", encoding="utf-8") as f:
        maps_js = f.read()

    skill_id = {s["key"]: s["id"] for s in db["skills"]}

    # ---------- 1. 武将：摘掉 faction / x / y ----------
    pos_by_hero = {}
    for h in db["heroes"]:
        if isinstance(h.get("x"), int) and isinstance(h.get("y"), int):
            pos_by_hero[h["id"]] = (h["x"], h["y"])
        for k in ("faction", "x", "y"):
            h.pop(k, None)

    # ---------- 2. 敌将 dj ----------
    beast_stat = {"wu": 18, "zhi": 10, "ti": 30, "min": 16, "xing": 14, "le": 12}
    beasts = [
        ("dj101", "beast-qinglong", "青龙灵兽", 20, 18, 4, ["tuxi", "rally"]),
        ("dj102", "beast-baihu", "白虎灵兽", 21, 19, 7, ["xianxue", "rally"]),
        ("dj103", "beast-zhuque", "朱雀灵兽", 21, 15, 11, ["baozha", "rally"]),
        ("dj104", "beast-xuanwu", "玄武灵兽", 22, 18, 14, ["dingxin", "rally"]),
    ]
    enemies = []
    for hid, key, name, lv, x, y, skills in beasts:
        enemies.append({
            "id": hid,
            "key": key,
            "name": name,
            "cls": "scout",
            "lv": lv,
            "leader": False,
            "stat": dict(beast_stat),
            "bio": "河图洛书小世界里游荡的灵兽，守着灵山的山门，不许外人越过。",
            "skills": [skill_id[k] for k in skills if k in skill_id],
            "bag": [],
            "_at": [x, y],
        })

    # ---------- 3. 战局 ----------
    lingshan_rows = read_rows(maps_js, "LINGSHAN_ROWS")
    width = len(lingshan_rows[0])
    for r in lingshan_rows:
        assert len(r) == width, "灵山地图行长不一致"

    maps = []
    for m in db["maps"]:
        if m["key"] == "xinye":
            m["deploy"] = {"shu": [], "wei": []}
            m["spawns"] = {
                "shu": [{"ref": hid, "x": p[0], "y": p[1]} for hid, p in pos_by_hero.items()],
                "wei": [],
            }
        maps.append(m)

    shu_zone = ring(2, 14, 1)  # 灵山脚下，主角默认站位 (3,13) 在里头
    wei_zone = []
    for e in enemies:
        wei_zone += ring(e["_at"][0], e["_at"][1], 1)
    wei_zone = [(x, y) for x, y in wei_zone if 0 <= x < width and 0 <= y < len(lingshan_rows)]

    maps.append({
        "id": "zj002",
        "key": "lingshan",
        "name": "灵山",
        "intro": "四合院外，云海翻涌。四只灵兽守住山门，须得逐个击破。",
        "maxTurns": 60,
        "goals": [
            "击破山门四兽：青龙 · 白虎 · 朱雀 · 玄武。",
            "主角阵亡即战役失败；四兽全灭则山门开启。",
        ],
        "rows": lingshan_rows,
        "deploy": {
            "shu": zone_grid(lingshan_rows, shu_zone),
            "wei": zone_grid(lingshan_rows, wei_zone),
        },
        "spawns": {
            "shu": [],
            "wei": [{"ref": e["id"], "x": e["_at"][0], "y": e["_at"][1]} for e in enemies],
        },
    })
    for e in enemies:
        e.pop("_at", None)
    db["maps"] = maps
    db["dj"] = enemies
    db["version"] = 2
    db["updatedAt"] = __import__("datetime").datetime.now().isoformat(timespec="seconds")
    db["meta"] = {
        "note": "ID 规则：bz 兵种 / jn 技能 / zb 装备 / dj 道具 / wj 武将 / zj 战局 / dj1xx 敌将",
        "spawns": "战局.spawns.{shu,wei} = [{ref:'wj001'|'dj101', x, y}]，默认出场位置",
        "deploy": "战局.deploy.{shu,wei} = 与地形同尺寸的 0/1 行，1 = 开战前可以把人摆在这一格",
    }

    order = ["version", "updatedAt", "meta", "classes", "skills", "items", "heroes", "dj", "maps"]
    out = {k: db[k] for k in order if k in db}
    for k in db:
        if k not in out:
            out[k] = db[k]

    text = json.dumps(out, ensure_ascii=False, indent=2)
    for p in (DB, DB_ORIG):
        with open(p, "w", encoding="utf-8") as f:
            f.write(text)
    print("武将 %d / 敌将 %d / 战局 %d / 灵山 %dx%d" % (
        len(out["heroes"]), len(out["dj"]), len(out["maps"]), width, len(lingshan_rows)))


if __name__ == "__main__":
    main()
