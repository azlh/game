"""建筑总览：把六栋建筑铺在草地上，检查比例与门的位置。"""
import json
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.abspath(os.path.join(HERE, "..", "..", "assets"))


def grass_tile():
    meta = json.load(open(os.path.join(ASSETS, "assets.json"), encoding="utf-8"))
    m = meta["materials"]["grass"]
    atlas = Image.open(os.path.join(ASSETS, "tiles", m["files"][0])).convert("RGBA")
    idx = m["mask"]["255"]
    x = (idx % m["cols"]) * 16
    y = (idx // m["cols"]) * 16
    return atlas.crop((x, y, x + 16, y + 16))


def main():
    meta = json.load(open(os.path.join(ASSETS, "assets.json"), encoding="utf-8"))
    g = grass_tile()
    bl = meta["buildings"]
    # 从左到右摆开
    total_w = sum(v["w"] for v in bl.values()) + 40 * len(bl)
    H = max(v["h"] for v in bl.values()) + 60
    sheet = Image.new("RGBA", (total_w, H), (0, 0, 0, 255))
    for y in range(0, H, 16):
        for x in range(0, total_w, 16):
            sheet.alpha_composite(g, (x, y))
    x0 = 20
    for name, b in bl.items():
        img = Image.open(os.path.join(ASSETS, "buildings", b["file"])).convert("RGBA")
        sheet.alpha_composite(img, (x0, H - 40 - b["h"]))
        x0 += b["w"] + 40
    sheet = sheet.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST)
    out = os.path.join(HERE, "_buildings.png")
    sheet.save(out)
    print("buildings preview ->", out, sheet.size)


if __name__ == "__main__":
    main()
