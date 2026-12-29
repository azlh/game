"""道具总览图：把 props 铺在草地底色上，方便肉眼检查。"""
import json
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.abspath(os.path.join(HERE, "..", "..", "assets"))


def main():
    meta = json.load(open(os.path.join(ASSETS, "assets.json"), encoding="utf-8"))
    tiles = Image.open(os.path.join(ASSETS, "tiles", "grass_0.png")).convert("RGBA")
    cols = meta["materials"]["grass"]["cols"]
    idx = meta["materials"]["grass"]["mask"]["255"]
    grass = tiles.crop(((idx % cols) * 16, (idx // cols) * 16, (idx % cols) * 16 + 16, (idx // cols) * 16 + 16))
    items = list(meta["sprites"].items())
    # 每行摆 8 个，格子按最大物件尺寸
    cw, ch = 72, 80
    per = 8
    rows = (len(items) + per - 1) // per
    sheet = Image.new("RGBA", (per * cw, rows * ch), (0, 0, 0, 255))
    for y in range(rows):
        for x in range(per):
            sheet.alpha_composite(grass.resize((cw, ch), Image.NEAREST), (x * cw, y * ch))
    for i, (name, s) in enumerate(items):
        img = Image.open(os.path.join(ASSETS, "props", s["file"])).convert("RGBA")
        cx = (i % per) * cw
        cy = (i // per) * ch
        px = cx + cw // 2 - s["ax"]
        py = cy + ch - 6 - (s["h"] - 1 - s["ay"])
        sheet.alpha_composite(img, (px, py))
    sheet = sheet.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST)
    out = os.path.join(HERE, "_props.png")
    sheet.save(out)
    print("props preview ->", out, sheet.size)


if __name__ == "__main__":
    main()
