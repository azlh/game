"""一键生成全部美术资源。用法：
    python gen.py                # 全部
    python gen.py terrain chars  # 只跑指定阶段
    python gen.py preview        # 额外输出一张拼接测试图 tools/art/_preview.png
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
ASSETS = os.path.join(ROOT, "assets")
sys.path.insert(0, HERE)

STAGES = sys.argv[1:]
ALL = not STAGES
meta = {"tile": 16, "materials": {}, "sprites": {}, "chars": {}, "ui": {}, "buildings": {}}


def want(s):
    return ALL or s in STAGES


if want("terrain"):
    print("[1/5] 地形图集")
    from terrain import build
    os.makedirs(os.path.join(ASSETS, "tiles"), exist_ok=True)
    build(os.path.join(ASSETS, "tiles"), meta)

if want("chars"):
    print("[2/5] 角色分层")
    from chars import build as build_chars
    os.makedirs(os.path.join(ASSETS, "chars"), exist_ok=True)
    build_chars(os.path.join(ASSETS, "chars"), meta)

if want("props"):
    print("[3/5] 道具·植被·家具")
    from props import build as build_props
    os.makedirs(os.path.join(ASSETS, "props"), exist_ok=True)
    build_props(os.path.join(ASSETS, "props"), meta)

if want("buildings"):
    print("[4/5] 建筑外立面")
    from buildings import build as build_buildings
    os.makedirs(os.path.join(ASSETS, "buildings"), exist_ok=True)
    build_buildings(os.path.join(ASSETS, "buildings"), meta)

if want("ui"):
    print("[5/5] UI 框件")
    from ui import build as build_ui
    os.makedirs(os.path.join(ASSETS, "ui"), exist_ok=True)
    build_ui(os.path.join(ASSETS, "ui"), meta)

if want("beasts"):
    print("[6/6] 妖物立绘 + 战斗背景")
    from beasts import build as build_beasts
    build_beasts(ASSETS, meta)

path = os.path.join(ASSETS, "assets.json")
old = {}
if os.path.exists(path):
    with open(path, "r", encoding="utf-8") as f:
        old = json.load(f)
for k in ("materials", "sprites", "chars", "ui", "buildings", "beasts", "battle"):
    if not meta[k] and k in old:
        meta[k] = old[k]
with open(path, "w", encoding="utf-8") as f:
    json.dump(meta, f, ensure_ascii=False, separators=(",", ":"))
print("OK ->", path)

if want("preview"):
    from preview import contact_sheet
    contact_sheet(meta, os.path.join(HERE, "_preview.png"), ASSETS)

