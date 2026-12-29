"""植被 / 道具 / 家具素材。每张图都记录锚点（脚底中心）、占地碰撞格与是否遮挡变透明。"""
import math
import os
import random

from pal import (Canvas, C, mix, shade, hash2, CLEAR,
                 G_DARK, G_BASE, G_LIGHT, G_HL, G_DEEP,
                 D_DARK, D_BASE, D_LIGHT, D_HL, D_DEEP,
                 S_DARK, S_BASE, S_LIGHT, S_HL,
                 WD_DEEP, WD_DARK, WD_BASE, WD_LIGHT, WD_HL,
                 R_DARK, R_BASE, R_LIGHT, R_HL,
                 L_DEEP, L_DARK, L_BASE, L_LIGHT, L_HL,
                 P_DARK, P_BASE, P_LIGHT,
                 RED_D, RED_B, RED_L, GOLD_D, GOLD, GOLD_L,
                 INK, LANTERN, LANTERN_L, W_BASE, W_LIGHT)

REG = {}


def sprite(name, w, h, ax, ay, solid=None, occl=True, bias=0, shadow=True, tags=""):
    def deco(fn):
        REG[name] = dict(fn=fn, w=w, h=h, ax=ax, ay=ay, solid=solid or [],
                         occl=occl, bias=bias, shadow=shadow, tags=tags)
        return fn
    return deco


# ---------------- 通用画法 ----------------
def lumpy_disc(cv, cx, cy, rx, ry, cols, seed, rough=1.5):
    """不规则圆形（树冠/灌木）"""
    base, light, hl, dark, deep = cols
    rng = random.Random(seed)
    for y in range(int(cy - ry - 2), int(cy + ry + 3)):
        for x in range(int(cx - rx - 2), int(cx + rx + 3)):
            dx = (x + 0.5 - cx) / rx
            dy = (y + 0.5 - cy) / ry
            d = math.sqrt(dx * dx + dy * dy)
            n = hash2(x, y, seed) * rough / max(rx, 1)
            if d <= 1.0 + n - 0.02:
                if d < 0.55:
                    c = mix(base, light, 0.65)
                    if hash2(x, y, seed + 1) > 0.85:
                        c = hl
                elif d < 0.85:
                    c = base
                    if dy < -0.2:
                        c = mix(base, light, 0.35)
                else:
                    c = mix(base, dark, 0.5)
                cv.set(x, y, c)
    # 底部阴影
    for y in range(int(cy + ry * 0.55), int(cy + ry + 2)):
        for x in range(int(cx - rx), int(cx + rx)):
            if cv.alpha_at(x, y):
                cv.set(x, y, mix(cv.get(x, y), deep, 0.35))


def trunk(cv, cx, ybase, ytop, w, cols=(WD_DARK, WD_BASE, WD_DEEP)):
    dark, base, deep = cols
    half = w // 2
    for y in range(ytop, ybase + 1):
        for x in range(cx - half, cx + half + 1):
            c = base
            if x == cx - half:
                c = mix(base, WD_HL, 0.3)
            if x == cx + half:
                c = dark
            if hash2(x, y, 3) > 0.86:
                c = mix(c, deep, 0.4)
            cv.set(x, y, c)


def soft_shadow(cv, cx, cy, rx, ry):
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            dx = (x + 0.5 - cx) / rx
            dy = (y + 0.5 - cy) / ry
            if dx * dx + dy * dy <= 1:
                if cv.alpha_at(x, y) == 0:
                    cv.set(x, y, (24, 40, 24, 60))


def wood_box(cv, x, y, w, h, base=WD_BASE, seam=3, vertical=False):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if vertical and (xx - x) % seam == seam - 1:
                c = WD_DEEP
            elif not vertical and (yy - y) % seam == seam - 1:
                c = WD_DEEP
            else:
                c = shade(base, 0.94 + hash2(xx, yy, 7) * 0.12)
                if not vertical and yy == y:
                    c = mix(c, WD_HL, 0.3)
            cv.set(xx, yy, c)


# ============================ 植被 ============================
@sprite("grass_tuft_a", 16, 16, 8, 15)
def _(cv):
    rng = random.Random(11)
    for i in range(7):
        x = 3 + rng.randrange(0, 10)
        h = 3 + rng.randrange(0, 4)
        c = mix(G_DARK, G_BASE, rng.random() * 0.6)
        for k in range(h):
            cv.set(x + (1 if k > 1 and i % 2 else 0), 14 - k, c if k else mix(c, G_HL, 0.5))


@sprite("grass_tuft_b", 16, 16, 8, 15)
def _(cv):
    rng = random.Random(29)
    for i in range(5):
        x = 4 + rng.randrange(0, 8)
        h = 2 + rng.randrange(0, 3)
        for k in range(h):
            cv.set(x, 14 - k, mix(G_BASE, G_LIGHT, 0.4 + rng.random() * 0.4))
    cv.set(7, 13, G_DEEP); cv.set(8, 13, G_DARK)


@sprite("flower_y", 16, 16, 8, 15)
def _(cv):
    for (x, y) in ((6, 12), (10, 10), (8, 13)):
        cv.set(x, y, G_DARK); cv.set(x, y - 1, G_BASE)
        cv.set(x, y - 2, C("f2d24b")); cv.set(x - 1, y - 2, C("e8b93a")); cv.set(x + 1, y - 2, C("e8b93a"))
        cv.set(x, y - 3, C("f7e07a"))


@sprite("flower_w", 16, 16, 8, 15)
def _(cv):
    for (x, y) in ((6, 12), (10, 11)):
        cv.set(x, y, G_DARK); cv.set(x, y - 1, G_BASE); cv.set(x, y - 2, G_LIGHT)
        cv.set(x - 1, y - 3, C("f4f0e2")); cv.set(x + 1, y - 3, C("f4f0e2"))
        cv.set(x, y - 3, C("fffdf2")); cv.set(x, y - 4, C("eae4d0"))


@sprite("flower_r", 16, 16, 8, 15)
def _(cv):
    for (x, y) in ((7, 12), (10, 9)):
        cv.set(x, y, G_DARK); cv.set(x, y - 1, G_BASE); cv.set(x, y - 2, RED_L)
        cv.set(x - 1, y - 2, RED_B); cv.set(x + 1, y - 2, RED_B); cv.set(x, y - 3, RED_L)


@sprite("flower_p", 16, 16, 8, 15)
def _(cv):
    for (x, y) in ((5, 12), (9, 11), (12, 13)):
        cv.set(x, y, G_DARK); cv.set(x, y - 1, G_BASE)
        cv.set(x, y - 2, C("9a6fb0")); cv.set(x + 1, y - 2, C("7d5793")); cv.set(x, y - 3, C("b98ac9"))


@sprite("weed_a", 16, 16, 8, 15)
def _(cv):
    rng = random.Random(5)
    for i in range(4):
        x = 4 + rng.randrange(0, 8)
        h = 4 + rng.randrange(0, 3)
        for k in range(h):
            cv.set(x + (k // 2), 14 - k, mix(G_DARK, G_DEEP, 0.5))


@sprite("bush_a", 32, 32, 16, 31, solid=[(0, 0, 1, 1)])
def _(cv):
    soft_shadow(cv, 16, 29, 12, 3)
    lumpy_disc(cv, 16, 18, 13, 11, (L_BASE, L_LIGHT, L_HL, L_DARK, L_DEEP), 41)
    # 果实
    for (x, y) in ((10, 16), (20, 13), (23, 20), (13, 22)):
        cv.set(x, y, C("d2443a")); cv.set(x, y - 1, C("e86a52"))


@sprite("bush_b", 16, 24, 8, 23, solid=[(0, 0, 1, 1)])
def _(cv):
    soft_shadow(cv, 8, 22, 6, 2)
    lumpy_disc(cv, 8, 14, 7, 8, (L_BASE, L_LIGHT, L_HL, L_DARK, L_DEEP), 77)


@sprite("tree_a", 48, 64, 24, 63, solid=[(0, 0, 1, 1)], bias=-1)
def _(cv):
    soft_shadow(cv, 24, 61, 14, 4)
    trunk(cv, 24, 60, 30, 6)
    cv.set(21, 34, WD_DARK); cv.set(27, 33, WD_DARK)
    lumpy_disc(cv, 24, 22, 21, 19, (L_BASE, L_LIGHT, L_HL, L_DARK, L_DEEP), 101, rough=2.2)
    lumpy_disc(cv, 14, 30, 13, 11, (L_BASE, L_LIGHT, L_HL, L_DARK, L_DEEP), 133)
    lumpy_disc(cv, 34, 28, 12, 10, (L_BASE, L_LIGHT, L_HL, L_DARK, L_DEEP), 157)


@sprite("tree_b", 48, 72, 24, 71, solid=[(0, 0, 1, 1)], bias=-1)
def _(cv):
    soft_shadow(cv, 24, 69, 14, 4)
    trunk(cv, 24, 68, 26, 6)
    for (cy, rx, ry, sd) in ((28, 12, 10, 5), (40, 16, 13, 9), (52, 20, 15, 13)):
        lumpy_disc(cv, 24, cy, rx, ry, (L_DEEP, L_DARK, L_BASE, C("1d3a1a"), C("142a13")), sd)
    for (x, y) in ((18, 30), (30, 38), (12, 50), (34, 54)):
        cv.set(x, y, C("e0b04b")); cv.set(x + 1, y, C("c9922f"))


@sprite("tree_pine", 32, 56, 16, 55, solid=[(0, 0, 1, 1)], bias=-1)
def _(cv):
    soft_shadow(cv, 16, 53, 9, 3)
    trunk(cv, 16, 52, 40, 4)
    for i, (y, half) in enumerate(((44, 9), (34, 11), (24, 8), (14, 5))):
        for dy in range(0, 12 if i < 3 else 8):
            hw = max(1, int(half * (1 - dy / 13.0)))
            for x in range(16 - hw, 16 + hw + 1):
                c = mix(L_DARK, L_BASE, 0.3 + hash2(x, y + dy, 21) * 0.5)
                if x < 16 - hw + 2:
                    c = mix(c, L_BASE, 0.4)
                if x > 16 + hw - 2:
                    c = mix(c, L_DEEP, 0.4)
                cv.set(x, y - dy, c)


@sprite("bamboo", 32, 56, 16, 55, solid=[(0, 0, 1, 1)], bias=-1)
def _(cv):
    soft_shadow(cv, 16, 53, 8, 3)
    for (cx, top) in ((11, 12), (17, 6), (23, 18)):
        for y in range(top, 52):
            c = C("7fae4e") if (y % 9) else C("5f8a3a")
            cv.set(cx, y, c); cv.set(cx + 1, y, mix(c, C("4a6b2c"), 0.35))
        for k in range(4):
            yy = top + 4 + k * 9
            cv.line(cx - 5, yy, cx - 1, yy - 3, C("8fbe5c"))
            cv.line(cx + 2, yy + 2, cx + 7, yy - 1, C("8fbe5c"))
            cv.set(cx - 4, yy - 2, C("a8d375"))


@sprite("stump", 16, 16, 8, 15, solid=[(0, 0, 1, 1)])
def _(cv):
    soft_shadow(cv, 8, 14, 6, 2)
    wood_box(cv, 3, 6, 10, 8, WD_DARK)
    cv.ell(8, 6, 5, 2.5, WD_LIGHT)
    cv.ell(8, 6, 3, 1.5, mix(WD_LIGHT, WD_HL, 0.4))
    cv.set(8, 5, WD_DARK)


@sprite("log", 32, 16, 16, 15, solid=[(0, 0, 2, 1)])
def _(cv):
    soft_shadow(cv, 16, 14, 13, 2)
    for x in range(4, 29):
        for y in range(6, 14):
            cv.set(x, y, shade(WD_DARK, 0.92 + hash2(x, y, 13) * 0.15))
    cv.ell(5, 10, 2.5, 3.5, WD_LIGHT)
    cv.ell(5, 10, 1.2, 2, mix(WD_DARK, WD_HL, 0.3))


@sprite("rock_a", 16, 16, 8, 15, solid=[(0, 0, 1, 1)])
def _(cv):
    soft_shadow(cv, 8, 14, 6, 2)
    cv.ell(8, 11, 6, 4.5, S_BASE)
    cv.ell(6, 9, 3.5, 2.5, S_LIGHT)
    cv.set(10, 13, S_DARK); cv.set(9, 13, S_DARK)
    cv.set(5, 8, S_HL)


@sprite("rock_b", 32, 32, 16, 31, solid=[(0, 0, 1, 1)], bias=-1)
def _(cv):
    soft_shadow(cv, 16, 29, 12, 3)
    cv.ell(16, 20, 13, 10, S_BASE)
    cv.ell(13, 16, 8, 6, S_LIGHT)
    cv.ell(16, 25, 11, 5, shade(S_BASE, 0.86))
    for (x, y) in ((9, 14), (21, 18), (19, 24)):
        cv.set(x, y, S_HL); cv.set(x + 1, y, S_LIGHT)
    cv.line(6, 23, 12, 26, S_DARK)
    cv.line(20, 13, 26, 16, S_DARK)


@sprite("mushroom", 16, 16, 8, 15)
def _(cv):
    cv.set(7, 13, C("e8dcc0")); cv.set(8, 13, C("e8dcc0")); cv.set(8, 14, C("cbbfa2"))
    cv.ell(8, 9, 5.5, 3.5, C("c9564a"))
    cv.ell(6, 8, 2, 1.4, C("e07b66"))
    cv.set(10, 10, C("a33f37"))


# ============================ 农田 ============================
def crop_stage(cv, stage, kind):
    rng = random.Random(300 + kind)
    if stage == 0:
        cv.set(6, 13, D_DEEP); cv.set(9, 13, D_DEEP); cv.set(7, 12, mix(D_DARK, D_BASE, 0.4))
        cv.set(8, 12, mix(D_DARK, D_BASE, 0.4))
        return
    if kind == 0:      # 青菜
        if stage == 1:
            cv.set(8, 12, C("6a9c4a")); cv.set(8, 11, C("7fbb56"))
        elif stage == 2:
            for i in range(4):
                cv.set(6 + i, 12 - (i % 2), C("6a9c4a"))
            cv.set(8, 10, C("8fca63")); cv.set(8, 11, C("77ad4e"))
        else:
            cv.ell(8, 10, 5, 4, C("6fa84a"))
            cv.ell(7, 9, 3, 2.5, C("8fca63"))
            cv.set(8, 7, C("a8d97a"))
            for x in (4, 6, 10, 12):
                cv.set(x, 12, C("5c8f3c"))
    elif kind == 1:    # 萝卜
        if stage == 1:
            cv.set(8, 12, C("7fbb56"))
        elif stage == 2:
            cv.set(6, 12, C("6a9c4a")); cv.set(7, 11, C("7fbb56"))
            cv.set(9, 11, C("6a9c4a")); cv.set(10, 12, C("7fbb56"))
        else:
            cv.ell(8, 8, 4.5, 3.5, C("6fa84a"))
            cv.ell(7, 7, 2.5, 1.8, C("8fca63"))
            cv.set(8, 2, C("7fbb56")); cv.set(7, 3, C("6a9c4a")); cv.set(9, 3, C("6a9c4a"))
            for y in range(11, 14):
                cv.set(8, y, C("e8dfe6")); cv.set(9, y, C("cfc2ce"))
            cv.set(8, 14, C("b9a8b6"))
    else:              # 灵草（发光）
        if stage == 1:
            cv.set(8, 12, C("4a8f7a"))
        elif stage == 2:
            cv.line(8, 13, 6, 9, C("4a8f7a"))
            cv.line(8, 13, 10, 9, C("57a88f"))
            cv.set(8, 8, C("7ad4b4"))
        else:
            cv.line(8, 14, 5, 7, C("3f7a68"))
            cv.line(8, 14, 11, 7, C("4a8f7a"))
            cv.line(8, 14, 8, 6, C("57a88f"))
            cv.set(5, 7, C("9fe8cc")); cv.set(11, 7, C("9fe8cc")); cv.set(8, 5, C("c9f7e4"))
            cv.set(8, 6, C("7ad4b4"))


for kind, kname in ((0, "cabbage"), (1, "radish"), (2, "herb")):
    for st in range(4):
        @sprite(f"crop_{kname}_{st}", 16, 16, 8, 15, occl=False, shadow=False)
        def _(cv, st=st, kind=kind):
            crop_stage(cv, st, kind)


# ============================ 建筑小品 ============================
@sprite("fence_h", 16, 16, 8, 15, solid=[(0, 0, 1, 1)], occl=False)
def _(cv):
    wood_box(cv, 0, 6, 16, 2, WD_BASE)
    wood_box(cv, 0, 10, 16, 2, WD_BASE)
    wood_box(cv, 7, 2, 3, 13, WD_LIGHT, vertical=True)


@sprite("fence_v", 16, 16, 8, 15, solid=[(0, 0, 1, 1)], occl=False)
def _(cv):
    wood_box(cv, 7, 0, 3, 16, WD_LIGHT, vertical=True)
    wood_box(cv, 5, 6, 7, 2, WD_BASE)


@sprite("gate", 32, 32, 16, 31, solid=[(-1, 0, 1, 1), (1, 0, 1, 1)], bias=-1)
def _(cv):
    soft_shadow(cv, 16, 29, 12, 3)
    for px in (7, 22):
        wood_box(cv, px, 6, 4, 24, WD_DARK, vertical=True)
        cv.rect(px - 1, 4, 6, 3, WD_LIGHT)
    wood_box(cv, 3, 8, 26, 2, WD_BASE)
    wood_box(cv, 3, 14, 26, 2, WD_BASE)


@sprite("well", 32, 40, 16, 39, solid=[(-1, -1, 2, 2)], bias=-1)
def _(cv):
    soft_shadow(cv, 16, 37, 13, 3)
    for y in range(24, 38):
        for x in range(3, 29):
            c = S_BASE if (x + y) % 5 else S_DARK
            if y < 27:
                c = mix(c, S_LIGHT, 0.4)
            cv.set(x, y, c)
    cv.ell(16, 24, 13, 5, S_DARK)
    cv.ell(16, 24, 11, 3.6, C("2f5f7d"))
    cv.ell(16, 24, 8, 2.4, C("3d84a8"))
    # 木架 + 顶
    for px in (6, 25):
        wood_box(cv, px, 6, 2, 18, WD_DARK, vertical=True)
    wood_box(cv, 2, 4, 28, 3, R_BASE)
    wood_box(cv, 4, 1, 24, 3, R_LIGHT)
    cv.set(16, 10, WD_BASE); cv.set(16, 16, WD_LIGHT)


@sprite("sign", 16, 24, 8, 23, solid=[(0, 0, 1, 1)], occl=False)
def _(cv):
    wood_box(cv, 7, 12, 2, 11, WD_DARK, vertical=True)
    wood_box(cv, 2, 4, 12, 9, WD_BASE)
    cv.frame(2, 4, 12, 9, WD_DARK)
    for y in (6, 8, 10):
        cv.rect(4, y, 8, 1, WD_DARK)


@sprite("lantern_post", 16, 48, 8, 47, solid=[(0, 0, 1, 1)], bias=-1)
def _(cv):
    soft_shadow(cv, 8, 45, 6, 2)
    wood_box(cv, 7, 8, 2, 38, WD_DARK, vertical=True)
    wood_box(cv, 4, 10, 8, 2, WD_BASE)
    # 灯笼
    cv.ell(8, 6, 5, 5.5, LANTERN)
    cv.ell(6, 4, 2, 2, LANTERN_L)
    for y in range(1, 12):
        cv.set(3, y, RED_D); cv.set(12, y, RED_D)
    cv.rect(6, 0, 5, 1, GOLD)
    cv.rect(6, 12, 5, 1, GOLD)
    cv.set(8, 13, GOLD); cv.set(8, 14, GOLD_D)


@sprite("stone_lantern", 16, 40, 8, 39, solid=[(0, 0, 1, 1)], bias=-1)
def _(cv):
    soft_shadow(cv, 8, 37, 6, 2)
    cv.rect(5, 30, 6, 8, S_BASE)
    cv.rect(4, 28, 8, 2, S_LIGHT)
    cv.rect(5, 20, 6, 8, S_BASE)
    for y in range(12, 20):
        for x in range(3, 13):
            if y in (12, 19) or x in (3, 12):
                cv.set(x, y, S_DARK)
            else:
                cv.set(x, y, C("f0d79a") if 14 <= y <= 17 else S_LIGHT)
    cv.rect(2, 10, 12, 2, S_HL)
    cv.rect(6, 6, 4, 4, S_BASE)
    cv.rect(5, 4, 6, 2, S_LIGHT)


@sprite("bench", 32, 16, 16, 15, solid=[(0, 0, 2, 1)], occl=False)
def _(cv):
    soft_shadow(cv, 16, 14, 13, 2)
    wood_box(cv, 1, 4, 30, 3, WD_LIGHT)
    wood_box(cv, 1, 7, 30, 3, WD_BASE)
    for x in (3, 26):
        cv.rect(x, 10, 2, 4, WD_DARK)


@sprite("barrel", 16, 20, 8, 19, solid=[(0, 0, 1, 1)], occl=False)
def _(cv):
    soft_shadow(cv, 8, 18, 6, 2)
    cv.ell(8, 10, 6, 8.5, WD_BASE)
    for y in (5, 10, 15):
        cv.rect(2, y, 13, 1, S_DARK)
    cv.ell(8, 3, 5.5, 2, WD_LIGHT)
    cv.set(5, 8, WD_HL)


@sprite("crate", 16, 16, 8, 15, solid=[(0, 0, 1, 1)], occl=False)
def _(cv):
    wood_box(cv, 2, 2, 12, 13, WD_BASE, seam=6)
    cv.frame(2, 2, 12, 13, WD_DARK)
    cv.line(2, 2, 13, 14, WD_DARK)
    cv.line(13, 2, 2, 14, WD_DARK)


@sprite("haystack", 32, 32, 16, 31, solid=[(-1, 0, 2, 1)], bias=-1)
def _(cv):
    soft_shadow(cv, 16, 29, 13, 3)
    cv.ell(16, 22, 14, 10, C("c9a44b"))
    cv.ell(14, 19, 9, 6, C("dcb85e"))
    for i in range(12):
        cv.line(6 + i * 2, 26, 4 + i * 2, 20, C("a8833a"))
    cv.set(20, 15, C("f0d68c"))


@sprite("scarecrow", 16, 32, 8, 31, solid=[(0, 0, 1, 1)], bias=-1)
def _(cv):
    soft_shadow(cv, 8, 29, 5, 2)
    wood_box(cv, 7, 8, 2, 22, WD_DARK, vertical=True)
    wood_box(cv, 0, 12, 16, 2, WD_BASE)
    cv.rect(4, 6, 8, 6, C("d8c48a"))
    cv.set(6, 9, INK); cv.set(9, 9, INK)
    cv.rect(2, 1, 12, 2, C("8a6a3a"))
    cv.rect(4, 3, 8, 2, C("a8804a"))
    cv.rect(3, 14, 10, 5, C("8f6a4a"))
    cv.rect(4, 18, 8, 3, C("a87a54"))


@sprite("water_lily", 16, 16, 8, 15, occl=False, shadow=False)
def _(cv):
    cv.ell(8, 10, 6, 3.5, C("3f7a3a"))
    cv.set(8, 10, W_BASE)
    cv.set(8, 8, C("f0c9d8")); cv.set(7, 9, C("e8a8c0")); cv.set(9, 9, C("e8a8c0"))


@sprite("sign_board", 32, 32, 16, 31, solid=[(-1, 0, 2, 1)], bias=-1)
def _(cv):
    for px in (5, 24):
        wood_box(cv, px, 10, 3, 21, WD_DARK, vertical=True)
    wood_box(cv, 2, 2, 28, 16, C("c9a44b"))
    cv.frame(2, 2, 28, 16, C("8a6a2a"))
    cv.rect(6, 6, 20, 1, C("8a6a2a"))
    cv.rect(6, 10, 14, 1, C("8a6a2a"))
    cv.rect(6, 14, 17, 1, C("8a6a2a"))


# ============================ 室内家具 ============================
@sprite("rug", 48, 32, 24, 16, occl=False, shadow=False)
def _(cv):
    cv.rect(0, 4, 48, 24, C("a8443a"))
    cv.frame(0, 4, 48, 24, C("7d2f28"))
    cv.frame(3, 7, 42, 18, C("d8b35a"))
    for y in range(12, 20):
        for x in range(12, 36):
            if (x + y) % 4 == 0:
                cv.set(x, y, C("c2604a"))
    cv.rect(6, 10, 36, 1, C("7d2f28"))


@sprite("bed_double", 32, 48, 16, 47, solid=[(-1, -2, 2, 2)], bias=-2)
def _(cv):
    cv.rect(1, 2, 30, 45, WD_DARK)
    cv.rect(2, 3, 28, 43, P_LIGHT)
    cv.rect(2, 3, 28, 10, C("c9bfa8"))
    cv.rect(3, 4, 26, 3, C("ece4d0"))
    # 被子
    cv.rect(2, 14, 28, 31, C("6f8fb0"))
    cv.rect(3, 15, 26, 3, C("8aa8c4"))
    for y in range(20, 44, 6):
        cv.rect(4, y, 24, 1, C("5c7d9c"))
    # 枕头
    cv.rrect(5, 6, 9, 6, 2, C("f4eee0"))
    cv.rrect(18, 6, 9, 6, 2, C("f4eee0"))
    cv.set(6, 8, C("d9d2c0")); cv.set(19, 8, C("d9d2c0"))


@sprite("bed_single", 16, 32, 8, 31, solid=[(0, -1, 1, 2)], bias=-2)
def _(cv):
    cv.rect(1, 1, 14, 30, WD_DARK)
    cv.rect(2, 2, 12, 28, P_LIGHT)
    cv.rect(2, 2, 12, 6, C("c9bfa8"))
    cv.rrect(3, 3, 10, 4, 2, C("f4eee0"))
    cv.rect(2, 9, 12, 21, C("a8443a"))
    cv.rect(3, 10, 10, 2, C("c2604a"))


@sprite("nightstand", 16, 20, 8, 19, solid=[(0, 0, 1, 1)], occl=False)
def _(cv):
    wood_box(cv, 1, 3, 14, 16, WD_BASE)
    cv.frame(1, 3, 14, 16, WD_DARK)
    cv.rect(3, 7, 10, 1, WD_DARK)
    cv.rect(3, 12, 10, 1, WD_DARK)
    cv.set(8, 9, GOLD); cv.set(8, 14, GOLD)


@sprite("table", 32, 32, 16, 31, solid=[(-1, -1, 2, 2)], bias=-2)
def _(cv):
    wood_box(cv, 1, 4, 30, 16, WD_LIGHT)
    cv.frame(1, 4, 30, 16, WD_DARK)
    for x in (2, 27):
        wood_box(cv, x, 20, 3, 11, WD_DARK, vertical=True)
    cv.rect(4, 8, 24, 1, WD_HL)
    # 桌上：茶壶与杯
    cv.ell(11, 12, 3, 3, C("d8d2c4"))
    cv.set(8, 10, C("d8d2c4")); cv.set(14, 11, C("d8d2c4"))
    cv.ell(20, 13, 2, 1.6, C("f0ece0"))
    cv.ell(24, 13, 2, 1.6, C("f0ece0"))


@sprite("chair", 16, 24, 8, 23, solid=[(0, 0, 1, 1)], occl=False)
def _(cv):
    wood_box(cv, 3, 4, 10, 12, WD_BASE)
    wood_box(cv, 2, 15, 12, 3, WD_LIGHT)
    for x in (3, 11):
        cv.rect(x, 18, 2, 5, WD_DARK)
    cv.rect(4, 6, 8, 1, WD_HL)


@sprite("counter", 48, 24, 24, 23, solid=[(-1, -1, 3, 1)], bias=-2)
def _(cv):
    wood_box(cv, 0, 6, 48, 17, WD_DARK)
    wood_box(cv, 0, 4, 48, 4, WD_LIGHT)
    cv.rect(0, 4, 48, 1, WD_HL)
    for x in range(6, 48, 12):
        cv.rect(x, 10, 1, 10, WD_BASE)


@sprite("shelf", 32, 40, 16, 39, solid=[(-1, -1, 2, 1)], bias=-2)
def _(cv):
    wood_box(cv, 1, 2, 30, 36, WD_DARK)
    for sy in (8, 20, 32):
        wood_box(cv, 2, sy, 28, 3, WD_LIGHT)
    # 书
    rng = random.Random(9)
    for sy in (5, 17, 29):
        x = 5
        while x < 26:
            w = 3 + rng.randrange(0, 2)
            h = 4 + rng.randrange(0, 2)
            c = [C("8c3f36"), C("3f5f8c"), C("4a7a4a"), C("c9a44b")][rng.randrange(4)]
            cv.rect(x, sy - h + 3, w, h, c)
            cv.rect(x, sy - h + 3, 1, h, mix(c, (255, 255, 255, 255), 0.25))
            x += w + 1


@sprite("altar", 48, 48, 24, 47, solid=[(-1, -2, 3, 2)], bias=-2)
def _(cv):
    # 神龛：木座 + 红帐 + 金像
    wood_box(cv, 2, 30, 44, 16, WD_DARK)
    cv.rect(1, 28, 46, 3, WD_LIGHT)
    cv.rect(6, 10, 36, 20, RED_D)
    cv.rect(7, 11, 34, 18, RED_B)
    cv.rect(10, 14, 28, 14, C("2f2018"))
    # 金像
    cv.ell(24, 24, 4, 5, GOLD)
    cv.ell(24, 17, 3.5, 3.5, GOLD_L)
    cv.rect(20, 27, 9, 2, GOLD_D)
    # 烛台
    for x in (9, 37):
        cv.rect(x, 24, 2, 8, GOLD_D)
        cv.set(x, 22, C("f7e0a0")); cv.set(x + 1, 22, C("e8c46a"))
        cv.set(x, 21, C("fff3c4"))
    cv.rect(4, 4, 40, 3, R_BASE)
    cv.rect(6, 2, 36, 3, R_LIGHT)


@sprite("screen", 48, 32, 24, 31, solid=[(-1, 0, 3, 1)], bias=-1)
def _(cv):
    for i in (0, 1, 2):
        x = 2 + i * 15
        cv.rect(x, 4, 14, 27, C("2f2018"))
        cv.rect(x + 1, 5, 12, 25, C("d8cbb0"))
        for yy in range(8, 28, 6):
            cv.line(x + 2, yy, x + 12, yy + 3, C("8a7a62"))
        cv.rect(x, 4, 14, 1, GOLD_D)
    cv.rect(0, 1, 48, 2, WD_DARK)


@sprite("bookcase_wall", 64, 48, 32, 47, solid=[(-1, -1, 4, 1)], bias=-2)
def _(cv):
    wood_box(cv, 0, 0, 64, 48, WD_DARK)
    for sy in (2, 15, 28, 41):
        wood_box(cv, 1, sy, 62, 2, WD_LIGHT)
    rng = random.Random(31)
    for sy in (2, 15, 28, 41):
        x = 3
        while x < 58:
            w = 3 + rng.randrange(0, 3)
            h = 6 + rng.randrange(0, 4)
            c = [C("8c3f36"), C("3f5f8c"), C("4a7a4a"), C("c9a44b"), C("6b4a6b")][rng.randrange(5)]
            cv.rect(x, sy + 2 + (10 - h), w, h, c)
            x += w + 1


@sprite("stairs_up", 32, 32, 16, 31, solid=[(-1, -1, 2, 2)], bias=-3)
def _(cv):
    for i in range(6):
        y = 28 - i * 4
        w = 30 - i * 3
        x = (32 - w) // 2
        wood_box(cv, x, y, w, 4, WD_LIGHT if i % 2 == 0 else WD_BASE, seam=99)
        cv.rect(x, y, w, 1, WD_HL)
    cv.rect(1, 2, 30, 2, WD_DARK)
    wood_box(cv, 0, 2, 2, 28, WD_DARK, vertical=True)
    wood_box(cv, 30, 2, 2, 28, WD_DARK, vertical=True)


@sprite("stairs_down", 32, 32, 16, 31, solid=[(-1, -1, 2, 2)], bias=-3)
def _(cv):
    cv.rect(2, 4, 28, 26, C("1a1410"))
    for i in range(5):
        y = 6 + i * 5
        wood_box(cv, 4 + i, y, 24 - i * 2, 4, WD_DARK, seam=99)
    cv.rect(1, 2, 30, 2, WD_DARK)


@sprite("stove", 32, 24, 16, 23, solid=[(-1, -1, 2, 1)], bias=-2)
def _(cv):
    cv.rect(1, 4, 30, 18, C("4a4038"))
    cv.rect(2, 5, 28, 5, C("6b5f52"))
    for x in (8, 22):
        cv.ell(x, 8, 5, 3, C("2f2822"))
        cv.ell(x, 8, 3, 1.6, C("8a5a2a"))
        cv.set(x, 7, C("e8a23a"))
    cv.rect(10, 13, 12, 7, C("2f2822"))
    cv.rect(11, 14, 10, 3, C("8a5a2a"))
    cv.set(15, 15, C("e8a23a"))


@sprite("pot_plant", 16, 24, 8, 23, solid=[(0, 0, 1, 1)], occl=False)
def _(cv):
    cv.rect(4, 16, 8, 7, C("b06a4a"))
    cv.rect(3, 15, 10, 2, C("c97a56"))
    lumpy_disc(cv, 8, 9, 6, 6, (L_BASE, L_LIGHT, L_HL, L_DARK, L_DEEP), 55)


@sprite("vase", 16, 24, 8, 23, solid=[(0, 0, 1, 1)], occl=False)
def _(cv):
    cv.ell(8, 17, 5, 6, C("8fa8b8"))
    cv.rect(6, 6, 4, 6, C("8fa8b8"))
    cv.rect(5, 4, 6, 2, C("a8bfcc"))
    cv.line(6, 6, 4, 2, C("4a6b4a")); cv.line(9, 6, 11, 2, C("4a6b4a"))
    cv.set(4, 1, C("c9dcc4")); cv.set(11, 2, C("e8a8c0"))


@sprite("scroll_painting", 16, 24, 8, 12, occl=False, bias=-5)
def _(cv):
    cv.rect(3, 2, 11, 18, C("e8dcc0"))
    cv.rect(3, 2, 11, 1, C("8a6a3a")); cv.rect(3, 19, 11, 1, C("8a6a3a"))
    cv.rect(2, 1, 13, 2, WD_DARK); cv.rect(2, 19, 13, 2, WD_DARK)
    cv.line(6, 6, 10, 14, INK)
    cv.line(8, 5, 6, 12, mix(INK, (255, 255, 255, 255), 0.3))
    cv.set(9, 16, RED_B); cv.set(9, 15, RED_B)


@sprite("hanging_lantern", 16, 32, 8, 31, occl=False, bias=-2)
def _(cv):
    cv.rect(7, 0, 2, 6, WD_DARK)
    cv.ell(8, 13, 5.5, 6, LANTERN)
    cv.ell(6, 11, 2, 2.5, LANTERN_L)
    for y in range(7, 20):
        cv.set(3, y, RED_D); cv.set(12, y, RED_D)
    cv.rect(6, 6, 5, 1, GOLD); cv.rect(6, 19, 5, 1, GOLD)
    cv.rect(8, 20, 2, 4, GOLD)


@sprite("chest", 16, 20, 8, 19, solid=[(0, 0, 1, 1)], occl=False)
def _(cv):
    wood_box(cv, 1, 6, 14, 13, WD_BASE, seam=99)
    cv.rect(1, 2, 14, 5, WD_LIGHT)
    cv.rect(1, 2, 14, 1, WD_HL)
    cv.frame(1, 2, 14, 17, WD_DARK)
    cv.rect(7, 6, 2, 5, GOLD)
    cv.set(8, 8, GOLD_D)


@sprite("indoor_door", 32, 32, 16, 31, occl=False, bias=-4)
def _(cv):
    cv.rect(1, 1, 30, 30, WD_DARK)
    cv.rect(3, 3, 26, 28, C("8a5a32"))
    cv.rect(4, 4, 24, 26, C("a06a3a"))
    cv.rect(4, 4, 12, 26, C("a8703f"))
    for y in range(8, 28, 7):
        cv.rect(6, y, 20, 1, C("7a4a26"))
    cv.ell(24, 17, 2, 2, GOLD)


@sprite("window_int", 32, 32, 16, 31, occl=False, bias=-6)
def _(cv):
    cv.rect(1, 2, 30, 28, WD_DARK)
    cv.rect(3, 4, 26, 24, C("9fd0e0"))
    cv.rect(3, 4, 26, 6, C("b8e2ee"))
    cv.rect(3, 14, 26, 14, C("8fc0d2"))
    # 纸窗格
    for x in (11, 20):
        cv.rect(x, 4, 1, 24, WD_DARK)
    for y in (12, 20):
        cv.rect(3, y, 26, 1, WD_DARK)
    cv.rect(1, 2, 30, 1, WD_LIGHT)


@sprite("teapot_table", 16, 16, 8, 15, occl=False)
def _(cv):
    cv.ell(8, 9, 5, 4, C("d8d2c4"))
    cv.set(8, 4, C("b8b2a4")); cv.set(13, 9, C("c9c2b4")); cv.set(3, 9, C("c9c2b4"))
    cv.set(8, 3, C("e8e2d4"))


@sprite("cushion", 16, 16, 8, 15, occl=False)
def _(cv):
    cv.ell(8, 8, 6.5, 6, C("6b4a6b"))
    cv.ell(7, 7, 4, 3.5, C("83628a"))


@sprite("lectern", 16, 24, 8, 23, solid=[(0, 0, 1, 1)], occl=False)
def _(cv):
    wood_box(cv, 6, 10, 4, 13, WD_DARK, vertical=True)
    wood_box(cv, 1, 3, 14, 8, WD_BASE)
    cv.rect(1, 3, 14, 1, WD_LIGHT)
    cv.rect(4, 5, 8, 5, C("e8dcc0"))


def build(out_dir, meta):
    for name, s in REG.items():
        cv = Canvas(s["w"], s["h"])
        s["fn"](cv)
        fn = f"{name}.png"
        cv.save(os.path.join(out_dir, fn))
        meta["sprites"][name] = {
            "file": fn, "w": s["w"], "h": s["h"], "ax": s["ax"], "ay": s["ay"],
            "solid": s["solid"], "occl": 1 if s["occl"] else 0, "bias": s["bias"],
        }
    print(f"  [prop] {len(REG)} 个道具 → {out_dir}")
