"""编排世界数据：云溪镇大地图（120×96 无缝）+ 6 个室内小地图。
输出 data/world.json；加 --preview 再渲染一张全景缩略图。"""
import json
import math
import os
import random
import sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
ASSETS = os.path.join(ROOT, "assets")
META = json.load(open(os.path.join(ASSETS, "assets.json"), encoding="utf-8"))

W, H = 120, 96
ground = [["g"] * W for _ in range(H)]
blocked = [[0] * W for _ in range(H)]
props = []
buildings = []
npcs = []
doors = []
used = [[0] * W for _ in range(H)]


def inb(x, y):
    return 0 <= x < W and 0 <= y < H


def setg(x, y, c):
    if inb(x, y):
        ground[y][x] = c


def rectg(x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            setg(x, y, c)


def lineg(x0, y0, x1, y1, c, w=1):
    dx, dy = abs(x1 - x0), abs(y1 - y0)
    sx = 1 if x0 < x1 else -1
    sy = 1 if y0 < y1 else -1
    err = dx - dy
    x, y = x0, y0
    while True:
        for ox in range(w):
            for oy in range(w):
                setg(x + ox, y + oy, c)
        if x == x1 and y == y1:
            break
        e2 = 2 * err
        if e2 > -dy:
            err -= dy; x += sx
        if e2 < dx:
            err += dx; y += sy


def ellipse_fill(cx, cy, rx, ry, c):
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            if inb(x, y) and ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0:
                setg(x, y, c)


# ---------------- 1. 地形 ----------------
# 河流（纵向，略带弯曲的 5 格宽）
RIVER_L, RIVER_W = 67, 5
for y in range(H):
    lx = RIVER_L + int(math.sin(y * 0.11) * 1.4)
    for x in range(lx, lx + RIVER_W):
        setg(x, y, "W")
    for x in (lx - 1, lx + RIVER_W):
        if inb(x, y) and ground[y][x] == "g":
            setg(x, y, "a")

# 湖（东南）
ellipse_fill(101, 78, 12, 8, "W")
for y in range(H):
    for x in range(W):
        if ground[y][x] != "g":
            continue
        near = any(0 <= yy < H and 0 <= xx < W and ground[yy][xx] == "W"
                   for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)))
        if near:
            setg(x, y, "a")

# 广场（小一些、有圆角）
for y in range(31, 44):
    for x in range(36, 53):
        dx = min(x - 36, 52 - x)
        dy = min(y - 31, 43 - y)
        if dx + dy >= 1:
            setg(x, y, "o")
# 广场里的两小块草地（种树用的岛）
rectg(38, 33, 40, 35, "g")
rectg(48, 39, 50, 41, "g")
# 观前石阶
rectg(44, 27, 48, 31, "m")

# 农田
rectg(10, 58, 24, 70, "f")

# 道路
lineg(27, 41, 27, 44, "d", 2)       # 家门 → 南
lineg(27, 44, 36, 44, "d", 2)       # → 广场西南角
lineg(52, 45, 54, 45, "d", 2)       # 广场东南 → 符店
lineg(54, 45, 54, 46, "d", 2)
lineg(46, 44, 46, 66, "d", 2)       # 广场 → 南
lineg(46, 56, 34, 56, "d", 2)       # → 学堂
lineg(34, 53, 34, 56, "d", 2)
lineg(34, 56, 18, 56, "d", 2)       # → 谷仓
lineg(18, 51, 18, 56, "d", 2)
lineg(46, 66, 16, 66, "d", 2)       # → 农田东侧
lineg(16, 62, 16, 66, "d", 2)
lineg(46, 66, 46, 74, "d", 2)       # 南出口
lineg(52, 37, 64, 37, "d", 2)       # 广场东 → 桥
lineg(75, 37, 88, 37, "d", 2)       # 桥东
lineg(88, 37, 88, 60, "d", 2)
lineg(88, 60, 96, 67, "d", 2)
lineg(52, 37, 52, 44, "d", 2)       # 广场东侧接南街

# 木桥
for x in range(63, 76):
    for y in (36, 37, 38):
        setg(x, y, "w")

# ---------------- 2. 建筑 ----------------
BL = META["buildings"]


def place_building(name, tx, ty, interior, label):
    b = BL[name]
    px = tx * 16 + 8 - b["ax"]
    py = ty * 16 + 16 - b["ay"]
    fx0, fy0 = px // 16, py // 16
    fx1, fy1 = (px + b["w"] - 1) // 16, (py + b["h"] - 1) // 16
    buildings.append({"s": name, "tx": tx, "ty": ty, "interior": interior, "label": label})
    for y in range(fy0, fy1 + 1):
        for x in range(fx0, fx1 + 1):
            if inb(x, y):
                used[y][x] = 1
                blocked[y][x] = 1
    blocked[ty][tx] = 0
    used[ty][tx] = 1
    doors.append({"x": tx, "y": ty, "to": interior})
    for dx in (-1, 0, 1):
        if inb(tx + dx, ty + 1):
            blocked[ty + 1][tx + dx] = 0
    return (fx0, fy0, fx1, fy1)


place_building("temple", 46, 26, "temple", "云溪观")
place_building("house", 27, 40, "house1", "家")
place_building("shop", 54, 44, "shop", "符店")
place_building("school", 34, 52, "school", "第一中学")
place_building("barn", 18, 50, "barn", "谷仓")
# 牌坊放在南街口（可穿过）
buildings.append({"s": "gate_arch", "tx": 46, "ty": 74, "interior": None, "label": "云溪镇"})
g = BL["gate_arch"]
gx = 46 * 16 + 8 - g["ax"]
gy = 74 * 16 + 16 - g["ay"]
for x in range(gx // 16, (gx + g["w"] - 1) // 16 + 1):
    for y in range(gy // 16, (gy + g["h"] - 1) // 16 + 1):
        if inb(x, y):
            blocked[y][x] = 1
for x in (45, 46, 47):
    blocked[74][x] = 0
    blocked[73][x] = 0

# ---------------- 2.5 高草遇敌区 ----------------
# 整格高草：走进去才会踩到野妖。四片草坡对应 data/rpg.js 里的 ENC 表名。
ZONES = []


def tall_patch(cx, cy, rx, ry, name):
    cells = []
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            if not inb(x, y) or used[y][x]:
                continue
            if ground[y][x] != "g":
                continue
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1.0:
                continue
            setg(x, y, "G")
            cells.append((x, y))
    if not cells:
        print(f"!! tall grass {name} 没落下任何格子")
        return
    ZONES.append({
        "name": name,
        "x0": min(c[0] for c in cells), "y0": min(c[1] for c in cells),
        "x1": max(c[0] for c in cells), "y1": max(c[1] for c in cells),
    })
    print(f"tall grass {name}: {len(cells)} 格")


tall_patch(11, 46, 6, 4, "田野草坡")
tall_patch(62, 51, 4.5, 4, "河滩芦苇")
tall_patch(96, 50, 8, 6, "后山林")
tall_patch(43, 12, 8, 5, "夜路草丛")

# ---------------- 3. 道具 ----------------
SP = META["sprites"]


def add_prop(name, tx, ty, solid=True):
    s = SP[name]
    props.append({"s": name, "tx": tx, "ty": ty})
    if solid and s["solid"]:
        for (ox, oy, ww, hh) in s["solid"]:
            for yy in range(ty + oy - hh + 1, ty + oy + 1):
                for xx in range(tx + ox, tx + ox + ww):
                    if inb(xx, yy):
                        blocked[yy][xx] = 1
    if inb(tx, ty):
        used[ty][tx] = 1


rnd = random.Random(20261229)

# 外围林带
for y in range(H):
    for x in range(W):
        if (x < 4 or x >= W - 4 or y < 3 or y >= H - 3) and ground[y][x] == "g":
            blocked[y][x] = 1
            used[y][x] = 1
            if rnd.random() < 0.34 and x % 2 == 0 and y % 2 == 0:
                add_prop(rnd.choice(["tree_a", "tree_b", "tree_pine"]), x, y)
            continue

# 树林 / 竹林
for (x0, y0, x1, y1, kinds, dens) in (
        (74, 6, 92, 34, ["bamboo", "tree_b"], 0.12),
        (8, 74, 42, 92, ["tree_a", "tree_b"], 0.12),
        (50, 76, 66, 92, ["tree_a", "tree_pine", "tree_b"], 0.12),
        (90, 6, 114, 32, ["tree_b", "tree_pine"], 0.13),
        (94, 34, 116, 62, ["tree_a", "tree_b"], 0.10),
):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if ground[y][x] != "g" or blocked[y][x]:
                continue
            if rnd.random() < dens and not (x % 2 or y % 2):
                add_prop(rnd.choice(kinds), x, y)

# 观前
for tx, ty in ((40, 29), (52, 29), (39, 25), (53, 25)):
    add_prop("stone_lantern", tx, ty)
for tx, ty in ((37, 22), (55, 21), (34, 20), (58, 24), (35, 27), (57, 28)):
    add_prop(rnd.choice(["tree_b", "bamboo", "tree_a"]), tx, ty)

# 广场
add_prop("well", 44, 36)
add_prop("bench", 41, 32)
add_prop("bench", 47, 32)
add_prop("lantern_post", 37, 32)
add_prop("lantern_post", 51, 42)
add_prop("barrel", 42, 40)
add_prop("crate", 43, 40)
add_prop("sign_board", 46, 33)
for tx, ty in ((39, 34), (49, 40)):
    add_prop("tree_b", tx, ty)
add_prop("pot_plant", 40, 31, solid=False)
add_prop("pot_plant", 48, 31, solid=False)

# 家门前小院
for x in range(24, 31):
    add_prop("fence_h", x, 39) if x not in (26, 27, 28) else None
add_prop("flower_r", 25, 41, solid=False)
add_prop("flower_y", 30, 41, solid=False)
add_prop("pot_plant", 24, 41, solid=False)
add_prop("sign", 31, 42)
add_prop("tree_a", 24, 35)
add_prop("bush_a", 31, 36)

# 符店旁的小货堆
add_prop("crate", 58, 46, True)
add_prop("barrel", 59, 46, True)
add_prop("sign", 56, 46)
add_prop("lantern_post", 58, 44)

# 学堂
add_prop("tree_a", 31, 47)
add_prop("bush_b", 39, 53)
add_prop("bench", 32, 55)
add_prop("flower_p", 30, 54, solid=False)

# 农田围栏 + 作物
for x in range(8, 27):
    add_prop("fence_h", x, 57)
    add_prop("fence_h", x, 71)
for y in range(57, 72):
    add_prop("fence_v", 7, y)
    add_prop("fence_v", 27, y)
add_prop("gate", 16, 71)
for y in range(59, 70, 2):
    for x in range(10, 25, 2):
        kind = ["cabbage", "radish", "herb"][(x + y) % 3]
        stage = 1 + ((x * 3 + y) % 3)
        add_prop(f"crop_{kind}_{stage}", x, y, solid=False)
add_prop("scarecrow", 22, 64)
add_prop("haystack", 12, 59)
add_prop("barrel", 25, 60)
add_prop("crate", 25, 62)

# 桥头
add_prop("barrel", 62, 39)
add_prop("crate", 77, 39)
add_prop("lantern_post", 62, 36)
add_prop("lantern_post", 77, 36)

# 路边花草（不挡路）
for y in range(3, H - 3):
    for x in range(4, W - 4):
        if ground[y][x] not in ("g", "o") or blocked[y][x] or used[y][x]:
            continue
        r = rnd.random()
        if r < 0.145:
            add_prop(rnd.choice(["grass_tuft_a", "grass_tuft_b", "weed_a"]), x, y, solid=False)
        elif r < 0.185:
            add_prop(rnd.choice(["flower_y", "flower_w", "flower_r", "flower_p"]), x, y, solid=False)
        elif r < 0.198:
            add_prop(rnd.choice(["bush_a", "bush_b", "rock_a"]), x, y)
        elif r < 0.204:
            add_prop("mushroom", x, y, solid=False)

# 湖边芦苇 / 睡莲
for i in range(30):
    x = rnd.randrange(86, 116)
    y = rnd.randrange(64, 92)
    if ground[y][x] == "a":
        add_prop(rnd.choice(["grass_tuft_b", "weed_a", "flower_w"]), x, y, solid=False)
for i in range(18):
    x = rnd.randrange(90, 112)
    y = rnd.randrange(70, 86)
    if ground[y][x] == "W":
        add_prop("water_lily", x, y, solid=False)

# 树下的石头、树桩、木头
for i in range(24):
    x = rnd.randrange(10, 110)
    y = rnd.randrange(8, 88)
    if ground[y][x] == "g" and not blocked[y][x] and not used[y][x]:
        add_prop(rnd.choice(["rock_b", "stump", "log"]), x, y)

# 水面不可通行
for y in range(H):
    for x in range(W):
        if ground[y][x] == "W":
            blocked[y][x] = 1

# ---------------- 4. NPC ----------------
npcs.append({"id": "ahe", "name": "阿禾", "tx": 41, "ty": 41, "dir": "up",
             "look": {"skin": 3, "hair": 3, "hairColor": "#1f1a16", "shirt": "#5c8fa8",
                      "pants": "#4a3a2a", "hat": 0, "shirtStyle": 1, "pantStyle": 0, "sleeve": 0},
             "lines": ["今年的灵汛来得早，河里的水都是暖的。",
                       "听说观主又在收弟子了，你要不要去试试？",
                       "往北走就是云溪观，石阶两边的灯到了夜里会自己亮。"]})
npcs.append({"id": "boy", "name": "小满", "tx": 49, "ty": 34, "dir": "down",
             "look": {"skin": 0, "hair": 5, "hairColor": "#c9503a", "shirt": "#d8c48a",
                      "pants": "#6b4a2e", "hat": 0, "shirtStyle": 2, "pantStyle": 1, "sleeve": 1},
             "lines": ["符店老板说，黄纸要压在石头下晒三天才不会走灵。",
                       "我阿娘不让我去河边……可是河边真的有鱼会发光。"]})
npcs.append({"id": "farmer", "name": "老周", "tx": 19, "ty": 66, "dir": "down",
             "look": {"skin": 4, "hair": 0, "hairColor": "#2f2a26", "shirt": "#6b7f5a",
                      "pants": "#2f2a24", "hat": 2, "shirtStyle": 2, "pantStyle": 0, "sleeve": 0},
             "lines": ["这几畦地是镇上分给你的，种子在符店可以换。",
                       "灵草要浇三次水才会发亮，别急着摘。"]})

# ---------------- 5. 室内 ----------------
def room(w, h, floor, wall="wall_p", name=""):
    gr = [[floor] * w for _ in range(h)]
    bl = [[0] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            if y < 3 or y == h - 1 or x == 0 or x == w - 1:
                gr[y][x] = wall
                bl[y][x] = 1
    return {"name": name, "w": w, "h": h, "ground": gr, "blocked": bl, "props": [], "npcs": [],
            "doors": [], "spawn": [w // 2, 4, "down"]}


def room_prop(rm, name, tx, ty, solid=None):
    rm["props"].append({"s": name, "tx": tx, "ty": ty})
    s = SP[name]
    if solid is None:
        solid = bool(s["solid"])
    if solid:
        for (ox, oy, ww, hh) in s["solid"]:
            for yy in range(ty + oy - hh + 1, ty + oy + 1):
                for xx in range(tx + ox, tx + ox + ww):
                    if 0 <= xx < rm["w"] and 0 <= yy < rm["h"]:
                        rm["blocked"][yy][xx] = 1


def room_door(rm, tx, ty, to, spawn, label=""):
    rm["blocked"][ty][tx] = 0
    rm["doors"].append({"x": tx, "y": ty, "to": to, "spawn": spawn, "label": label})


interiors = {}

# 家·一楼
r = room(14, 11, "plank", "wall_p", "家·一楼")
room_prop(r, "table", 4, 6); room_prop(r, "chair", 4, 7, solid=False)
room_prop(r, "counter", 9, 4); room_prop(r, "stove", 6, 4)
room_prop(r, "shelf", 12, 4); room_prop(r, "pot_plant", 2, 4, solid=False)
room_prop(r, "hanging_lantern", 7, 4, solid=False)
room_prop(r, "window_int", 3, 4, solid=False)
room_prop(r, "stairs_up", 11, 6)
room_prop(r, "rug", 4, 8, solid=False)
room_door(r, 7, 10, "world", [27, 41, "down"], "出门")
r["spawn"] = [7, 9, "up"]
r["npcs"].append({"id": "mom", "name": "母亲", "tx": 6, "ty": 6, "dir": "down",
                  "look": {"skin": 1, "hair": 4, "hairColor": "#3a2a24", "shirt": "#a8443a",
                           "pants": "#3f4a52", "hat": 0, "shirtStyle": 1, "pantStyle": 2, "sleeve": 0},
                  "lines": ["书包在你房间床边，别忘了带。",
                            "出门小心些，河边最近不太平。",
                            "回来吃饭，锅里给你留着汤。"]})
interiors["house1"] = r

# 家·二楼卧室
r = room(12, 10, "plank", "wall_p", "家·二楼·卧房")
room_prop(r, "bed_double", 8, 4)
room_prop(r, "nightstand", 10, 5)
room_prop(r, "shelf", 3, 4)
room_prop(r, "scroll_painting", 6, 4, solid=False)
room_prop(r, "rug", 6, 7, solid=False)
room_prop(r, "pot_plant", 1, 4, solid=False)
room_prop(r, "stairs_down", 1, 7)
room_prop(r, "window_int", 9, 4, solid=False)
room_door(r, 1, 9, "house1", [12, 8, "up"], "下楼")
r["spawn"] = [1, 8, "up"]
interiors["house2"] = r

# 符店
r = room(13, 10, "tilefloor", "wall_w", "符店")
room_prop(r, "counter", 6, 4)
room_prop(r, "shelf", 2, 4); room_prop(r, "shelf", 11, 4)
room_prop(r, "crate", 4, 3, solid=False); room_prop(r, "barrel", 9, 3, solid=False)
room_prop(r, "hanging_lantern", 6, 3, solid=False)
room_prop(r, "window_int", 10, 4, solid=False)
room_prop(r, "pot_plant", 1, 4, solid=False)
room_door(r, 6, 9, "world", [54, 45, "down"], "出门")
r["spawn"] = [6, 8, "up"]
r["npcs"].append({"id": "shopkeeper", "name": "符店老板", "tx": 6, "ty": 3, "dir": "down",
                  "look": {"skin": 2, "hair": 1, "hairColor": "#4a3a2a", "shirt": "#5b7a5a",
                           "pants": "#3f3a30", "hat": 4, "shirtStyle": 2, "pantStyle": 0, "sleeve": 1},
                  "lines": ["黄符三叠、朱砂一小包，够你用到后山了。",
                            "新到的引灵香，点一支能看见妖气。",
                            "记账可以，月底一起结。"]})
interiors["shop"] = r

# 云溪观大殿
r = room(18, 13, "marble", "wall_p", "云溪观·大殿")
room_prop(r, "altar", 9, 4)
room_prop(r, "screen", 6, 4, solid=False)
room_prop(r, "cushion", 7, 6, solid=False)
room_prop(r, "cushion", 11, 6, solid=False)
room_prop(r, "cushion", 9, 6, solid=False)
room_prop(r, "stone_lantern", 2, 5); room_prop(r, "stone_lantern", 16, 5)
room_prop(r, "hanging_lantern", 5, 4, solid=False)
room_prop(r, "hanging_lantern", 13, 4, solid=False)
room_prop(r, "lectern", 3, 4, solid=False)
room_prop(r, "rug", 9, 8, solid=False)
room_door(r, 9, 12, "world", [46, 27, "down"], "出门")
r["spawn"] = [9, 11, "up"]
r["npcs"].append({"id": "liuqinghe", "name": "柳青禾", "tx": 9, "ty": 5, "dir": "down",
                  "look": {"skin": 0, "hair": 2, "hairColor": "#1f2a33", "shirt": "#e8e2d0",
                           "pants": "#5c7d9c", "hat": 0, "shirtStyle": 1, "pantStyle": 2, "sleeve": 0},
                  "lines": ["你来了。灵气回来的这三年，镇上的孩子都醒了灵。",
                            "观里三只幼妖等着认主——火焰犬、仓鼠、钢爪猫，随你挑。",
                            "记住：符是借力，不是用力。"]})
interiors["temple"] = r

# 学堂
r = room(16, 11, "tilefloor", "wall_w", "第一中学")
room_prop(r, "lectern", 8, 4)
for (x, y) in ((4, 6), (11, 6), (4, 8), (11, 8)):
    room_prop(r, "table", x, y)
    room_prop(r, "chair", x, y + 1, solid=False)
room_prop(r, "bookcase_wall", 8, 4)
room_prop(r, "window_int", 3, 4, solid=False)
room_prop(r, "window_int", 12, 4, solid=False)
room_prop(r, "pot_plant", 1, 4, solid=False)
room_prop(r, "scroll_painting", 5, 4, solid=False)
room_door(r, 8, 10, "world", [34, 53, "down"], "出门")
r["spawn"] = [8, 9, "up"]
interiors["school"] = r

# 谷仓
r = room(14, 11, "stonefloor", "wall_w", "谷仓")
room_prop(r, "haystack", 3, 6); room_prop(r, "haystack", 11, 6)
room_prop(r, "crate", 6, 5, solid=False); room_prop(r, "barrel", 8, 5, solid=False)
room_prop(r, "crate", 7, 4, solid=False)
room_prop(r, "shelf", 5, 4)
room_prop(r, "hanging_lantern", 9, 4, solid=False)
room_door(r, 7, 10, "world", [18, 51, "down"], "出门")
r["spawn"] = [7, 9, "up"]
interiors["barn"] = r

interiors["house1"]["doors"].append({"x": 12, "y": 8, "to": "house2", "spawn": [1, 8, "up"], "label": "上楼"})

# ---------------- 6. 输出 ----------------
# 主路清障：土路/木桥格上不允许有实心道具，否则石碑、石头、花丛会把唯一的路堵死
ROADISH = ("d", "w")
road_zone = set()
for y in range(H):
    for x in range(W):
        if ground[y][x] in ROADISH:
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    if inb(x + dx, y + dy):
                        road_zone.add((x + dx, y + dy))
keep_props = []
for p in props:
    s = SP[p["s"]]
    st = []
    if s["solid"]:
        for (ox, oy, ww, hh) in s["solid"]:
            for yy in range(p["ty"] + oy - hh + 1, p["ty"] + oy + 1):
                for xx in range(p["tx"] + ox, p["tx"] + ox + ww):
                    st.append((xx, yy))
    if any((x, y) in road_zone for (x, y) in st):
        for (x, y) in st:
            if inb(x, y):
                blocked[y][x] = 0
        continue
    keep_props.append(p)
cleared = len(props) - len(keep_props)
props = keep_props
if cleared:
    print(f"cleared {cleared} props off the road")

world = {
    "name": "云溪镇",
    "w": W, "h": H,
    "ground": ["".join(row) for row in ground],
    "blocked": ["".join("1" if v else "0" for v in row) for row in blocked],
    "props": props,
    "buildings": buildings,
    "npcs": npcs,
    "doors": doors,
    "spawn": [28, 41, "down"],
    "zones": ZONES,
    "legend": {"g": "grass", "d": "dirt", "s": "stone", "o": "cobble", "w": "wood",
               "a": "sand", "f": "soil", "m": "marble", "W": "water",
               "P": "plank", "T": "tilefloor", "S": "stonefloor", "X": "wall_p", "Y": "wall_w",
               "M": "marble", "G": "grasstall"},
}
# 室内地面在 room() 里存的是材质全名，输出前统一换成单字母
INT_LETTER = {"plank": "P", "tilefloor": "T", "stonefloor": "S", "marble": "M",
              "wall_p": "X", "wall_w": "Y"}
for k, r in interiors.items():
    r["ground"] = ["".join(INT_LETTER.get(v, "P") for v in row) for row in r["ground"]]
    r["blocked"] = ["".join("1" if v else "0" for v in row) for row in r["blocked"]]
    # 出口画一道门框，否则玩家看不出哪里能出门（flat=贴地层，人物永远压在门前面）
    for d in r["doors"]:
        if d["to"] == "world":
            r["props"].append({"s": "indoor_door", "tx": d["x"], "ty": d["y"], "flat": 1})

out = {"world": world, "interiors": interiors}
path = os.path.join(ROOT, "data", "world.json")
with open(path, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
print("world ->", path, f"({W}×{H} tiles, {len(props)} props, {len(buildings)} buildings, "
      f"{len(interiors)} interiors)")


# ---------------- 7. 全景预览 ----------------
def preview():
    legend = world["legend"]
    tiles = {}
    for mat, m in META["materials"].items():
        tiles[mat] = [Image.open(os.path.join(ASSETS, "tiles", f)).convert("RGBA") for f in m["files"]]
    img = Image.new("RGBA", (W * 16, H * 16), (0, 0, 0, 255))
    for y in range(H):
        for x in range(W):
            mat = legend[world["ground"][y][x]]
            m = META["materials"][mat]
            if mat in ("plank", "tilefloor", "stonefloor", "wall_p", "wall_w"):
                idx = 0
            elif mat == "grass":
                idx = m["mask"]["255"]
            else:
                mask = 0
                for dx, dy, bit in ((0, -1, 1), (1, 0, 2), (0, 1, 4), (-1, 0, 8),
                                    (1, -1, 16), (1, 1, 32), (-1, 1, 64), (-1, -1, 128)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < W and 0 <= ny < H and legend[world["ground"][ny][nx]] == mat:
                        mask |= bit
                idx = m["mask"].get(str(mask), 0)
            atlas = tiles[mat][0]
            ti = atlas.crop(((idx % m["cols"]) * 16, (idx // m["cols"]) * 16,
                             (idx % m["cols"]) * 16 + 16, (idx // m["cols"]) * 16 + 16))
            img.alpha_composite(ti, (x * 16, y * 16))
    for p in props:
        s = SP[p["s"]]
        im = Image.open(os.path.join(ASSETS, "props", s["file"])).convert("RGBA")
        img.alpha_composite(im, (p["tx"] * 16 + 8 - s["ax"], p["ty"] * 16 + 16 - s["ay"]))
    for b in buildings:
        s = BL[b["s"]]
        im = Image.open(os.path.join(ASSETS, "buildings", s["file"])).convert("RGBA")
        img.alpha_composite(im, (b["tx"] * 16 + 8 - s["ax"], b["ty"] * 16 + 16 - s["ay"]))
    small = img.resize((W * 16 // 2, H * 16 // 2), Image.LANCZOS)
    small.save(os.path.join(HERE, "_world.png"))
    # 也切一张镇中心 1:1 局部，检查细节
    crop = img.crop((20 * 16, 18 * 16, 60 * 16, 48 * 16))
    crop.resize((crop.width, crop.height), Image.NEAREST).save(os.path.join(HERE, "_world_crop.png"))
    print("world preview -> _world.png / _world_crop.png")


if "--preview" in sys.argv:
    preview()
