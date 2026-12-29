"""地形层：每种地表生成 47 格自动拼接图集（8 邻位掩码 → 图集索引）。

掩码位：N=1 E=2 S=4 W=8 NE=16 SE=32 SW=64 NW=128
同一套掩码在 JS 侧用同样的位序计算，图集与索引表一起写入 assets/tiles/index.json。
"""
import json
import os
import random
from PIL import Image

from pal import (Canvas, C, mix, shade, jitter, hash2, make_value_noise, CLEAR,
                 G_DEEP, G_DARK, G_BASE, G_LIGHT, G_HL, G_DRY,
                 D_DEEP, D_DARK, D_BASE, D_LIGHT, D_HL,
                 S_DARK, S_BASE, S_LIGHT, S_HL,
                 W_DEEP, W_DARK, W_BASE, W_LIGHT, W_FOAM,
                 WD_DEEP, WD_DARK, WD_BASE, WD_LIGHT, WD_HL,
                 P_DARK, P_BASE, P_LIGHT, GOLD_D, GOLD)

TS = 16
DIRS = [(0, -1, 1), (1, 0, 2), (0, 1, 4), (-1, 0, 8),
        (1, -1, 16), (1, 1, 32), (-1, 1, 64), (-1, -1, 128)]


def alpha_from_mask(mask, seed, amp=3.6):
    """有机边缘：缺邻居的一侧被两层噪声侵蚀成不规则边带，两卡位同时缺时成圆角；
    斜位有邻居时圆角收窄，形成自然的内凹拼接。"""
    n = make_value_noise(seed, period=4, cell=4)      # 4px 颗粒
    n2 = make_value_noise(seed + 31, period=2, cell=8)  # 8px 团块
    hasN, hasE, hasS, hasW = bool(mask & 1), bool(mask & 2), bool(mask & 4), bool(mask & 8)
    hasNE, hasSE, hasSW, hasNW = bool(mask & 16), bool(mask & 32), bool(mask & 64), bool(mask & 128)
    grid = [[True] * TS for _ in range(TS)]
    for y in range(TS):
        for x in range(TS):
            px = x + 0.5
            py = y + 0.5
            v = n(x, y) * 0.72 + n2(x, y) * 0.28
            band = 0.9 + v * 2.7 + (hash2(x, y, seed + 7) - 0.5) * 1.5
            if not hasN and py < band:
                grid[y][x] = False
            if not hasS and py > TS - band:
                grid[y][x] = False
            if not hasW and px < band:
                grid[y][x] = False
            if not hasE and px > TS - band:
                grid[y][x] = False
            corners = [(not hasN and not hasW, hasNW, px, py),
                       (not hasN and not hasE, hasNE, TS - px, py),
                       (not hasS and not hasW, hasSW, px, TS - py),
                       (not hasS and not hasE, hasSE, TS - px, TS - py)]
            for cut, diag, dx, dy in corners:
                if not cut:
                    continue
                r = 2.0 + v * 3.4
                if diag:
                    r *= 0.42
                if dx * dx + dy * dy < r * r:
                    grid[y][x] = False
    return grid


def apply_alpha(cv, alpha):
    for y in range(TS):
        for x in range(TS):
            if not alpha[y][x]:
                cv.px[x, y] = CLEAR


def rim(cv, alpha, mask, top=None, bottom=None, side_dark=None, side_light=None):
    cont_n = bool(mask & 1); cont_e = bool(mask & 2); cont_s = bool(mask & 4); cont_w = bool(mask & 8)
    for y in range(TS):
        for x in range(TS):
            if not alpha[y][x]:
                continue
            c = cv.get(x, y)
            up = alpha[y - 1][x] if y > 0 else cont_n
            dn = alpha[y + 1][x] if y < TS - 1 else cont_s
            lf = alpha[y][x - 1] if x > 0 else cont_w
            rt = alpha[y][x + 1] if x < TS - 1 else cont_e
            n_up, n_dn, n_lf, n_rt = not up, not dn, not lf, not rt
            cnt = int(n_up) + int(n_dn) + int(n_lf) + int(n_rt)
            if cnt == 0:
                continue
            if n_up and top is not None:
                cv.set(x, y, mix(c, top, 0.42))
            if n_dn and bottom is not None:
                cv.set(x, y, mix(c, bottom, 0.45))
            if n_lf and side_dark is not None:
                cv.set(x, y, mix(c, side_dark, 0.22))
            if n_rt and side_light is not None:
                cv.set(x, y, mix(c, side_light, 0.14))


# ============================ 各地表绘制 ============================
def paint_grass(cv, alpha, frame, seed):
    n1 = make_value_noise(seed, 4, 4)
    rng = random.Random(seed)
    for y in range(TS):
        for x in range(TS):
            v = n1(x, y)
            c = mix(G_BASE, G_LIGHT, 0.05 + v * 0.16)
            if v < 0.18:
                c = mix(c, G_DARK, 0.14)
            cv.set(x, y, c)
    # 平面留给道具层的草簇，这里不加可识别的重复斑点


def paint_dirt(cv, alpha, frame, seed):
    n1 = make_value_noise(seed, 4, 4)
    rng = random.Random(seed)
    for y in range(TS):
        for x in range(TS):
            v = n1(x, y)
            c = mix(D_BASE, D_LIGHT, 0.10 + v * 0.22)
            if v < 0.22:
                c = mix(c, D_DARK, 0.22)
            h = hash2(x, y, seed + 9)
            if h < 0.05:
                c = shade(c, 0.95)
            elif h > 0.97:
                c = mix(c, D_HL, 0.5)
            cv.set(x, y, c)
    for _ in range(5):
        x = rng.randrange(0, 16); y = rng.randrange(0, 16)
        cv.set(x, y, mix(D_DARK, D_DEEP, 0.4))
        if rng.random() < 0.4:
            cv.set(x + 1, y, mix(D_HL, D_LIGHT, 0.5))


def paint_stone(cv, alpha, frame, seed):
    """8x8 石板，错缝"""
    for y in range(TS):
        for x in range(TS):
            row = y // 8
            off = 4 if row % 2 else 0
            col = ((x + off) // 8) % 2
            gx = (x + off) % 8
            gy = y % 8
            if gx == 0 or gy == 0:
                c = S_DARK
            else:
                c = S_BASE if col == 0 else mix(S_BASE, S_LIGHT, 0.4)
                if gx == 1 or gy == 1:
                    c = mix(c, S_LIGHT, 0.5)
                if gx >= 6 or gy >= 6:
                    c = mix(c, S_DARK, 0.35)
                h = hash2(x, y, seed)
                if h < 0.12:
                    c = shade(c, 0.95)
            cv.set(x, y, c)
    rng = random.Random(seed + 1)
    for _ in range(4):
        x = rng.randrange(1, 15); y = rng.randrange(1, 15)
        cv.set(x, y, mix(S_DARK, S_HL, 0.3))


def paint_cobble(cv, alpha, frame, seed):
    rng = random.Random(seed)
    for y in range(TS):
        for x in range(TS):
            row = y // 5
            off = 3 if row % 2 else 0
            gx = (x + off) % 6
            gy = y % 5
            if gx == 0 or gy == 0:
                c = S_DARK
            else:
                c = mix(S_BASE, S_LIGHT, hash2(x // 6, y // 5, seed) * 0.7)
                if gx == 1 or gy == 1:
                    c = mix(c, S_HL, 0.35)
                if gy == 4:
                    c = mix(c, S_DARK, 0.3)
            cv.set(x, y, c)


def paint_wood(cv, alpha, frame, seed):
    """室外木台/桥面：横向木板"""
    for y in range(TS):
        plank = y // 4
        for x in range(TS):
            if y % 4 == 3:
                c = WD_DEEP
            else:
                f = 0.94 + hash2(x, plank, seed) * 0.12
                c = shade(mix(WD_BASE, WD_LIGHT, 0.35 if plank % 2 else 0.1), f)
                if y % 4 == 0:
                    c = mix(c, WD_HL, 0.25)
            cv.set(x, y, c)
    rng = random.Random(seed)
    for _ in range(6):
        x = rng.randrange(0, 16); y = rng.randrange(0, 16)
        cv.set(x, y, mix(cv.get(x, y), WD_DARK, 0.5))


def paint_sand(cv, alpha, frame, seed):
    n = make_value_noise(seed, 8, 2)
    for y in range(TS):
        for x in range(TS):
            v = n(x, y)
            c = mix(D_LIGHT, D_HL, 0.4 + v * 0.5)
            h = hash2(x, y, seed)
            if h < 0.1:
                c = shade(c, 0.94)
            cv.set(x, y, c)


def paint_soil(cv, alpha, frame, seed):
    """农田：4 像素一垄（周期能整格对齐，跨格才连续），垄脊带土块"""
    for y in range(TS):
        for x in range(TS):
            band = y % 4
            h = hash2(x, y, seed)
            if band == 0:
                c = mix(D_DEEP, C("35200f"), 0.6)
            elif band == 1:
                c = mix(D_BASE, D_LIGHT, 0.22 + h * 0.28)
            elif band == 2:
                c = mix(D_DEEP, D_BASE, 0.5 + h * 0.4)
            else:
                c = mix(D_DEEP, D_DARK, 0.45 + h * 0.35)
            cv.set(x, y, c)
    # 土块：垄脊上零星的小疙瘩
    rng = random.Random(seed + 7)
    for _ in range(14):
        x = rng.randrange(0, TS); y = rng.choice([1, 1, 2, 3])
        cv.set(x, y, mix(D_DARK, D_LIGHT, 0.55))


def paint_marble(cv, alpha, frame, seed):
    """道观地面：暖灰石板 + 金线（避免过白、过亮）"""
    MB = C("b2a68e")
    ML = C("c4b79c")
    MD = C("8a7e69")
    MG = C("a8905c")
    for y in range(TS):
        for x in range(TS):
            gx = x % 8; gy = y % 8
            c = mix(MB, ML, 0.15 + hash2(x // 8, y // 8, seed) * 0.35)
            if gx == 0 or gy == 0:
                c = mix(MD, MG, 0.30)
            elif gx == 1 or gy == 1:
                c = mix(ML, C("d8cbae"), 0.5)
            cv.set(x, y, c)
    # 云纹
    rng = random.Random(seed + 2)
    for _ in range(3):
        x = rng.randrange(2, 13); y = rng.randrange(2, 13)
        cv.set(x, y, mix(P_DARK, C("a89a80"), 0.4))
        cv.set(x + 1, y, mix(P_DARK, C("a89a80"), 0.25))
        cv.set(x + 1, y + 1, mix(P_DARK, C("a89a80"), 0.4))


def paint_plank(cv, alpha, frame, seed):
    """室内木地板：竖向窄板"""
    for y in range(TS):
        for x in range(TS):
            col = x // 4
            if x % 4 == 3:
                c = WD_DEEP
            else:
                f = 0.92 + hash2(col, y, seed) * 0.14
                c = shade(mix(WD_DARK, WD_BASE, 0.55 if col % 2 else 0.8), f)
                if x % 4 == 0:
                    c = mix(c, WD_LIGHT, 0.2)
            cv.set(x, y, c)


def paint_tilefloor(cv, alpha, frame, seed):
    """屋内方砖（符店/学堂）"""
    for y in range(TS):
        for x in range(TS):
            cx = (x // 8) + (y // 8) * 2
            if x % 8 == 0 or y % 8 == 0:
                c = mix(P_DARK, C("9a8a70"), 0.5)
            else:
                c = mix(C("cbbfa2"), C("e6dcc2"), 0.25 + (0.3 if cx % 2 else 0))
                if x % 8 == 1 or y % 8 == 1:
                    c = mix(c, P_LIGHT, 0.5)
            cv.set(x, y, c)


def paint_stonefloor(cv, alpha, frame, seed):
    n1 = make_value_noise(seed, 4, 4)
    for y in range(TS):
        for x in range(TS):
            v = n1(x, y)
            c = mix(C("8b8578"), C("a9a294"), v)
            if v < 0.25:
                c = mix(c, C("6f6a5f"), 0.5)
            cv.set(x, y, c)


def paint_water(cv, alpha, frame, seed):
    n1 = make_value_noise(seed, 4, 4)
    n2 = make_value_noise(seed + 5, 2, 8)
    for y in range(TS):
        for x in range(TS):
            v = n1(x, y) * 0.6 + n2(x, y) * 0.4
            if v < 0.28:
                c = mix(W_DEEP, W_DARK, 0.6)
            elif v < 0.5:
                c = mix(W_DARK, W_BASE, 0.7)
            else:
                c = mix(W_BASE, W_LIGHT, 0.35)
            cv.set(x, y, c)
    # 流动的亮斑：平移噪声采样形成缓慢漂移的水纹
    for y in range(TS):
        for x in range(TS):
            v = n2((x + frame * 4) % 16, (y + frame * 3) % 16)
            if 0.55 < v < 0.66:
                c = cv.get(x, y)
                cv.set(x, y, mix(c, W_FOAM, 0.22))
            elif v > 0.86:
                c = cv.get(x, y)
                cv.set(x, y, mix(c, W_FOAM, 0.3))


def paint_water_rim(cv, alpha, mask, seed):
    """水面边缘：浅色浪花"""
    for y in range(TS):
        for x in range(TS):
            if not alpha[y][x]:
                continue
            up = alpha[y - 1][x] if y > 0 else bool(mask & 1)
            dn = alpha[y + 1][x] if y < TS - 1 else bool(mask & 4)
            lf = alpha[y][x - 1] if x > 0 else bool(mask & 8)
            rt = alpha[y][x + 1] if x < TS - 1 else bool(mask & 2)
            if not (up and dn and lf and rt):
                c = cv.get(x, y)
                if not up:
                    cv.set(x, y, mix(c, W_FOAM, 0.7))
                else:
                    cv.set(x, y, mix(c, W_FOAM, 0.35))


def paint_wallp(cv, alpha, frame, seed):
    """室内的粉壁墙（下半截木裙板）"""
    for y in range(TS):
        for x in range(TS):
            c = mix(C("d8c9a8"), C("e8dcc0"), hash2(x, y, seed) * 0.5)
            if y >= 12:
                c = mix(WD_DARK, WD_BASE, 0.5 + hash2(x // 4, y, seed + 3) * 0.3)
                if y == 12:
                    c = mix(WD_LIGHT, WD_BASE, 0.4)
            if y < 2:
                c = mix(c, P_DARK, 0.25)
            cv.set(x, y, c)


def paint_wallw(cv, alpha, frame, seed):
    """室内的木板墙"""
    for y in range(TS):
        for x in range(TS):
            c = shade(WD_DARK, 0.95 + hash2(x // 3, y, seed) * 0.16)
            if x % 7 == 6:
                c = WD_DEEP
            if y == 0:
                c = mix(WD_LIGHT, WD_BASE, 0.4)
            cv.set(x, y, c)


def paint_grasstall(cv, alpha, frame, seed):
    """高草：整格铺满的密集草叶，底压暗、叶尖提亮，走进去会遇妖物。"""
    for y in range(16):
        for x in range(16):
            n = hash2(x, y, seed) * 0.5 + hash2(x // 2, y // 2, seed + 51) * 0.5
            c = mix(G_DARK, G_BASE, 0.35 + n * 0.45)
            if n > 0.78:
                c = mix(c, G_LIGHT, 0.35)
            cv.set(x, y, c)
    # 竖直叶簇：底部深、尖端亮
    for i in range(5):
        cx = 1.5 + (i * 3.1 + hash2(i, 3, seed) * 2.2) % 13.5
        hgt = 7 + int(hash2(i, 7, seed) * 6)
        top = 15 - hgt
        lean = (hash2(i, 11, seed) - 0.5) * 2.0
        for t in range(hgt):
            xx = int(cx + lean * (t / max(hgt, 1)))
            yy = 15 - t
            c = G_DEEP if t < 2 else (G_DARK if t < hgt * 0.55 else (G_BASE if t < hgt - 2 else G_HL))
            if 0 <= xx < 16 and 0 <= yy < 16:
                cv.set(xx, yy, c)
            if t > hgt * 0.45 and 0 <= xx + 1 < 16:
                cv.set(xx + 1, yy, mix(c, G_DARK, 0.45))
    # 少量干草尖
    for i in range(3):
        cx = int(hash2(i, 21, seed) * 15)
        for t in range(4):
            yy = 15 - t
            if 0 <= yy < 16:
                cv.set(cx, yy, mix(G_DRY, G_LIGHT, t / 4))


MATS = {
    "grass":      dict(paint=paint_grass,      rim=(G_HL, G_DEEP, G_DARK, G_LIGHT), seed=101),
    "grasstall":  dict(paint=paint_grasstall,  rim=None, seed=131, variants=3),
    "dirt":       dict(paint=paint_dirt,       rim=(D_HL, D_DEEP, D_DARK, D_LIGHT), seed=211),
    "stone":      dict(paint=paint_stone,      rim=(S_HL, S_DARK, S_DARK, S_HL), seed=307),
    "cobble":     dict(paint=paint_cobble,     rim=(S_HL, S_DARK, S_DARK, S_LIGHT), seed=409),
    "wood":       dict(paint=paint_wood,       rim=(WD_HL, WD_DEEP, WD_DARK, WD_HL), seed=503),
    "sand":       dict(paint=paint_sand,       rim=(D_HL, D_DARK, D_DARK, D_HL), seed=601),
    "soil":       dict(paint=paint_soil,       rim=(D_LIGHT, D_DEEP, D_DARK, D_DARK), seed=701),
    "marble":     dict(paint=paint_marble,     rim=(P_LIGHT, P_DARK, P_DARK, P_LIGHT), seed=809),
    "plank":      dict(paint=paint_plank,      rim=None, seed=907),
    "tilefloor":  dict(paint=paint_tilefloor,  rim=None, seed=1009),
    "stonefloor": dict(paint=paint_stonefloor, rim=None, seed=1103),
    "wall_p":     dict(paint=paint_wallp,      rim=None, seed=1201),
    "wall_w":     dict(paint=paint_wallw,      rim=None, seed=1301),
    "water":      dict(paint=paint_water,      rim=None, seed=1409, frames=3, water=True),
}

# 部分地表连续铺满时不需要拼接（室内），仍然走统一管线，只是只产出 mask=255
FLAT = ("plank", "tilefloor", "stonefloor", "wall_p", "wall_w", "grasstall")


def build(out_dir, meta):
    os.makedirs(out_dir, exist_ok=True)
    names = {"grass": 3, "dirt": 2, "sand": 2}
    for name, spec in MATS.items():
        seed = spec["seed"]
        frames = spec.get("frames", 1)
        variants = names.get(name, spec.get("variants", 1))
        masks = [255] if name in FLAT else list(range(256))
        cols = 16
        files = []
        anon = {}
        order_n = 0
        for vi in range(variants):
            vseed = seed + vi * 977
            tiles = {}
            key_index = {}
            order = []
            for mask in masks:
                alpha = alpha_from_mask(mask, vseed)
                imgs = []
                for f in range(frames):
                    cv = Canvas(TS, TS)
                    spec["paint"](cv, alpha, f, vseed)
                    if spec.get("water"):
                        paint_water_rim(cv, alpha, mask, vseed)
                    if spec["rim"]:
                        top, bottom, sd, sl = spec["rim"]
                        rim(cv, alpha, mask, top, bottom, sd, sl)
                    apply_alpha(cv, alpha)
                    imgs.append(cv)
                key = tuple(im.im.tobytes() for im in imgs)
                if key in key_index:
                    anon[mask] = key_index[key]
                    continue
                idx = len(order)
                key_index[key] = idx
                anon[mask] = idx
                order.append(imgs)
            rows = (len(order) + cols - 1) // cols
            for f in range(frames):
                atlas = Image.new("RGBA", (cols * TS, rows * TS), CLEAR)
                for i, imgs in enumerate(order):
                    atlas.paste(imgs[f].im, ((i % cols) * TS, (i // cols) * TS))
                if variants == 1 and frames == 1:
                    fn = f"{name}.png"
                elif variants == 1:
                    fn = f"{name}_{f}.png"
                elif frames == 1:
                    fn = f"{name}_{vi}.png"
                else:
                    fn = f"{name}_{vi}_{f}.png"
                atlas.save(os.path.join(out_dir, fn))
                files.append(fn)
            order_n = len(order)
            meta["materials"][name] = {
                "frames": frames, "variants": variants, "cols": cols, "rows": rows,
                "files": files[:], "mask": anon,
            }
        print(f"  [tile] {name:11s} 唯一格 {order_n:3d} × {variants} 变体 → {files}")
