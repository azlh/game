"""角色预览：把分层素材按调色板合成，输出全方向全帧的大图，用来肉眼校对。"""
import json
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.abspath(os.path.join(HERE, "..", "..", "assets"))
CH = os.path.join(ASSETS, "chars")
FW, FH, COLS = 16, 32, 9


def tint(gray_img, hexcol):
    h = hexcol.lstrip("#")
    col = (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
    img = gray_img.convert("RGBA")
    px = img.load()
    w, hh = img.size
    for y in range(hh):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a:
                px[x, y] = (r * col[0] // 255, g * col[1] // 255, b * col[2] // 255, a)
    return img


def load(name):
    return Image.open(os.path.join(CH, name)).convert("RGBA")


def compose(body, pant, shirt, arm, sleeve, hair, hat, pal):
    layers = [
        load(body), tint(load(pant), pal["pants"]), tint(load(shirt), pal["shirt"]),
        load(arm), tint(load(sleeve), pal["shirt"]), tint(load(hair), pal["hair"]), load(hat),
    ]
    out = Image.new("RGBA", layers[0].size, (0, 0, 0, 0))
    for l in layers:
        out.alpha_composite(l)
    return out


def main():
    meta = json.load(open(os.path.join(ASSETS, "assets.json"), encoding="utf-8"))
    info = meta["chars"]
    pals = [
        dict(skin=0, hair=2, hat=1, shirt="c9503a", pants="3f4a52", hairC="2f2a26"),
        dict(skin=1, hair=3, hat=3, shirt="5c8fa8", pants="6b4a2e", hairC="8a4a2a"),
        dict(skin=3, hair=1, hat=0, shirt="d8c48a", pants="4a3a2a", hairC="1f1f24"),
        dict(skin=5, hair=4, hat=2, shirt="6b7f5a", pants="2f2a24", hairC="3a3a3a"),
    ]
    pad = 4
    W = len(pals) * (COLS * FW + pad * 2)
    H = 3 * (FH + pad) + pad
    canvas = Image.new("RGBA", (W, H), (28, 34, 30, 255))
    x0 = 0
    for pal in pals:
        sk = info["skins"][pal["skin"]]
        img = compose(sk["body"], info["pants"][pal["pants"] if isinstance(pal["pants"], int) else 0]["file"],
                      info["shirts"][0]["file"], sk["arm"], info["sleeves"][0]["file"],
                      info["hair"][pal["hair"]]["file"], info["hats"][pal["hat"]]["file"],
                      dict(pants="#" + pal["pants"], shirt="#" + pal["shirt"], hair="#" + pal["hairC"]))
        canvas.alpha_composite(img, (x0, pad))
        x0 += COLS * FW + pad * 2
    big = canvas.resize((canvas.width * 5, canvas.height * 5), Image.NEAREST)
    out = os.path.join(HERE, "_chars.png")
    big.save(out)
    print("chars preview ->", out)


if __name__ == "__main__":
    main()
