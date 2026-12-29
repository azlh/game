"""开局封面：用游戏内的同一套素材拼一张像素主视觉（黄昏的云溪镇），
风格与游戏完全一致，标题文字交给 HTML 层压在上面。"""
import json
import math
import os
import random
from PIL import Image

from pal import Canvas, C, mix, shade, hash2, CLEAR

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.abspath(os.path.join(HERE, "..", "..", "assets"))
W, H = 640, 360
HORIZON = 214


def load(path):
    return Image.open(path).convert("RGBA")


def tile_atlas(mat, meta, variant=0):
    m = meta["materials"][mat]
    return load(os.path.join(ASSETS, "tiles", m["files"][variant])), m


def fill_tiles(cv, atlas, m, x0, y0, x1, y1, idx=None):
    idx = idx if idx is not None else m["mask"]["255"]
    cols = m["cols"]
    tx = (idx % cols) * 16
    ty = (idx // cols) * 16
    tile = atlas.crop((tx, ty, tx + 16, ty + 16))
    for y in range(y0, y1, 16):
        for x in range(x0, x1, 16):
            cv.im.alpha_composite(tile, (x, y))
    cv.px = cv.im.load()


def soft_glow(cv, cx, cy, r, col, alpha_max=70):
    for y in range(int(cy - r), int(cy + r) + 1):
        for x in range(int(cx - r), int(cx + r) + 1):
            d = math.hypot(x - cx, y - cy) / r
            if d <= 1:
                a = int(alpha_max * (1 - d) ** 2)
                if a > 0:
                    cv.im.alpha_composite(Image.new("RGBA", (1, 1), (col[0], col[1], col[2], a)), (x, y))
    cv.px = cv.im.load()


def cloud(cv, cx, cy, w, h, col, seed):
    rng = random.Random(seed)
    for i in range(w // 6):
        x = cx - w // 2 + i * 6 + rng.randrange(0, 4)
        r = 4 + rng.randrange(0, 6)
        cv.ell(x, cy - rng.randrange(0, h), r, r * 0.7, col)


def main():
    meta = json.load(open(os.path.join(ASSETS, "assets.json"), encoding="utf-8"))
    cv = Canvas(W, H)

    # ---- 天空 ----
    top = C("243c66"); mid = C("5a7fa8"); low = C("e0a878"); warm = C("f2c98a")
    for y in range(HORIZON):
        t = y / HORIZON
        if t < 0.55:
            c = mix(top, mid, t / 0.55)
        elif t < 0.82:
            c = mix(mid, low, (t - 0.55) / 0.27)
        else:
            c = mix(low, warm, (t - 0.82) / 0.18)
        cv.rect(0, y, W, 1, c)
    # 星点
    for i in range(60):
        x = hash2(i, 1, 7) * W
        y = hash2(i, 2, 7) * HORIZON * 0.45
        a = int(60 + hash2(i, 3, 7) * 120)
        cv.im.alpha_composite(Image.new("RGBA", (1, 1), (255, 250, 230, a)), (int(x), int(y)))
    # 落日
    sx, sy = 452, 168
    soft_glow(cv, sx, sy, 120, C("f2c98a"), 42)
    soft_glow(cv, sx, sy, 60, C("f8dca4"), 70)
    cv.ell(sx, sy, 30, 30, C("f7dfae"))
    cv.ell(sx - 6, sy - 8, 18, 16, C("fdf0cc"))
    # 云
    cloud(cv, 160, 92, 130, 22, (250, 232, 204, 90), 3)
    cloud(cv, 470, 70, 170, 26, (250, 224, 190, 110), 5)
    cloud(cv, 320, 118, 110, 18, (240, 200, 170, 80), 9)
    cloud(cv, 560, 130, 120, 20, (240, 190, 160, 70), 11)

    # ---- 远山 ----
    for layer, (col, amp, base) in enumerate((
            (C("4a5f7a"), 34, 118), (C("3c5068"), 26, 148), (C("2f4256"), 18, 176))):
        for x in range(W):
            n = (math.sin(x * 0.011 + layer) * 0.6 + math.sin(x * 0.027 + layer * 2) * 0.3 +
                 math.sin(x * 0.05 + layer) * 0.1)
            y = base + int(n * amp)
            for yy in range(y, HORIZON + 2):
                if yy >= 0:
                    cv.set(x, yy, mix(col, C("e0a878"), max(0, (yy - y) / 120) * 0.25))

    # ---- 地面 ----
    grass, gm = tile_atlas("grass", meta)
    fill_tiles(cv, grass, gm, 0, HORIZON - 6, W, H)
    # 前景深色草地
    for y in range(HORIZON + 60, H):
        for x in range(W):
            t = (y - HORIZON - 60) / 100
            if hash2(x, y, 21) > 0.55:
                cv.set(x, y, mix(cv.get(x, y), C("20301e"), t * 0.5))

    # 一条土路（用自动拼接格，边缘才自然）
    dirt, dm = tile_atlas("dirt", meta)
    from terrain import DIRS
    pw, ph = 4, 7
    px0, py0 = 268, HORIZON + 4
    cells = set()
    for cy in range(ph):
        for cx in range(pw):
            cells.add((cx, cy))
    for cy in range(ph):
        for cx in range(pw):
            mask = 0
            for dx, dy, bit in DIRS:
                if (cx + dx, cy + dy) in cells:
                    mask |= bit
            idx = dm["mask"].get(str(mask), 0)
            tile = dirt.crop(((idx % 16) * 16, (idx // 16) * 16, (idx % 16) * 16 + 16, (idx // 16) * 16 + 16))
            cv.im.alpha_composite(tile, (px0 + cx * 16, py0 + cy * 16))
    cv.px = cv.im.load()

    # ---- 建筑 ----
    bl = meta["buildings"]
    base_y = HORIZON + 46

    def put(name, cx, by, alpha=255):
        b = bl[name]
        img = load(os.path.join(ASSETS, "buildings", b["file"]))
        if alpha < 255:
            img.putalpha(img.getchannel("A").point(lambda a: a * alpha // 255))
        cv.im.alpha_composite(img, (int(cx - b["ax"]), int(by - b["h"] + 1)))
        cv.px = cv.im.load()

    put("gate_arch", 62, base_y + 4, 235)
    put("house", 168, base_y)
    put("shop", 246, base_y + 2)
    put("temple", 356, base_y - 6)
    put("school", 512, base_y + 2)
    put("barn", 588, base_y + 4, 245)

    # ---- 树与灌木 ----
    sp = meta["sprites"]

    def prop(name, cx, by, alpha=255):
        s = sp[name]
        img = load(os.path.join(ASSETS, "props", s["file"]))
        if alpha < 255:
            img.putalpha(img.getchannel("A").point(lambda a: a * alpha // 255))
        cv.im.alpha_composite(img, (int(cx - s["ax"]), int(by - s["ay"] + 1 - (s["h"] - 1 - s["ay"]))))
        cv.px = cv.im.load()

    for (nm, cx, by, a) in (("tree_a", 30, HORIZON + 50, 235), ("tree_b", 96, HORIZON + 40, 245),
                            ("tree_pine", 214, HORIZON + 34, 235), ("tree_a", 430, HORIZON + 30, 225),
                            ("tree_b", 604, HORIZON + 44, 240), ("tree_pine", 536, HORIZON + 34, 230)):
        prop(nm, cx, by, a)
    for (nm, cx, by) in (("bush_a", 130, HORIZON + 58), ("bush_a", 470, HORIZON + 46),
                         ("bush_b", 292, HORIZON + 52), ("bush_b", 400, HORIZON + 56)):
        prop(nm, cx, by)
    for (nm, cx, by) in (("stone_lantern", 300, HORIZON + 40), ("stone_lantern", 412, HORIZON + 40),
                         ("lantern_post", 232, HORIZON + 44), ("lantern_post", 470, HORIZON + 42)):
        prop(nm, cx, by)
    prop("sign_board", 330, HORIZON + 66)
    prop("fence_h", 120, HORIZON + 78)

    # ---- 农田前景 ----
    for i, x in enumerate(range(20, 200, 16)):
        prop("water_lily", x, H  - 8) if False else None
    soil, sm = tile_atlas("soil", meta)
    fill_tiles(cv, soil, sm, 8, HORIZON + 96, 210, HORIZON + 144)
    for i, x in enumerate(range(16, 200, 22)):
        for j, y in enumerate(range(HORIZON + 104, HORIZON + 140, 18)):
            kind = "crop_cabbage_3" if (i + j) % 2 == 0 else "crop_radish_3"
            prop(kind, x, y)

    # ---- 主角（2 倍） ----
    info = meta["chars"]
    sk = info["skins"][2]

    def tint(gray_img, hexcol):
        h = hexcol.lstrip("#")
        col = (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
        im = gray_img.convert("RGBA")
        px = im.load()
        for y in range(im.height):
            for x in range(im.width):
                r, g, b, a = px[x, y]
                if a:
                    px[x, y] = (r * col[0] // 255, g * col[1] // 255, b * col[2] // 255, a)
        return im

    def frame_of(img, d, f):
        return img.crop((f * 16, d * 32, f * 16 + 16, d * 32 + 32))

    layers = [load(os.path.join(ASSETS, "chars", sk["body"])),
              tint(load(os.path.join(ASSETS, "chars", info["pants"][0]["file"])), "#4a5568"),
              tint(load(os.path.join(ASSETS, "chars", info["shirts"][1]["file"])), "#c9503a"),
              load(os.path.join(ASSETS, "chars", sk["arm"])),
              tint(load(os.path.join(ASSETS, "chars", info["sleeves"][0]["file"])), "#c9503a"),
              tint(load(os.path.join(ASSETS, "chars", info["hair"][0]["file"])), "#2b2420"),
              load(os.path.join(ASSETS, "chars", info["hats"][0]["file"]))]
    fig = Image.new("RGBA", (16, 32), (0, 0, 0, 0))
    for l in layers:
        fig.alpha_composite(frame_of(l, 0, 0))
    big = fig.resize((32, 64), Image.NEAREST)
    # 影子
    cv.ell(336, base_y + 74, 14, 4, (24, 40, 24, 90))
    cv.im.alpha_composite(big, (336 - 16, base_y + 74 - 62))
    cv.px = cv.im.load()

    # ---- 前景草丛 & 萤火 ----
    for i in range(90):
        x = int(hash2(i, 5, 41) * W)
        y = int(HORIZON + 20 + hash2(i, 6, 41) * (H - HORIZON - 20))
        if hash2(i, 7, 41) > 0.5:
            prop("grass_tuft_a", x, y, 200) if abs(x - 336) > 20 else None
    for i in range(26):
        x = hash2(i, 8, 51) * W
        y = HORIZON + 10 + hash2(i, 9, 51) * 120
        soft_glow(cv, x, y, 5, C("f7e0a0"), 90)
        cv.set(int(x), int(y), (255, 246, 210, 220))

    # ---- 暗角 ----
    vig = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    vp = vig.load()
    for y in range(H):
        for x in range(W):
            d = max(abs(x - W / 2) / (W / 2), abs(y - H / 2) / (H / 2))
            a = int(max(0, (d - 0.55)) ** 1.6 * 320)
            if a:
                vp[x, y] = (12, 8, 6, min(150, a))
    cv.im.alpha_composite(vig)
    cv.px = cv.im.load()

    out = os.path.join(ASSETS, "cover.png")
    cv.save(out)
    print("cover ->", out, cv.im.size)


if __name__ == "__main__":
    main()
