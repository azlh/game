"""建筑外立面（中式修仙小镇）：民居 / 符店 / 道观 / 学堂 / 谷仓 / 牌坊。
锚点统一在底部中心；door 记录门所在格（相对锚点格），world 数据据此配传送。"""
import math
import os
import random

from pal import (Canvas, C, mix, shade, hash2, CLEAR,
                 S_DARK, S_BASE, S_LIGHT, S_HL,
                 WD_DEEP, WD_DARK, WD_BASE, WD_LIGHT, WD_HL,
                 R_DARK, R_BASE, R_LIGHT, R_HL,
                 P_DARK, P_BASE, P_LIGHT,
                 RED_D, RED_B, RED_L, GOLD_D, GOLD, GOLD_L,
                 INK, LANTERN, LANTERN_L)

REG = {}


def building(name, w, h, solid=None, door=(0, 0), occl=True, bias=-4):
    def deco(fn):
        REG[name] = dict(fn=fn, w=w, h=h, solid=solid or [], door=door, occl=occl, bias=bias)
        return fn
    return deco


# ---------------- 通用部件 ----------------
def tile_roof(cv, x0, y0, w, h, cols, seed=1, ridge=True, curve=0):
    """中式瓦垄：竖向筒瓦 + 每行错缝，垄背高光、垄沟压暗。"""
    dark, base, light = cols
    rows = max(1, h // 5)
    for row in range(rows):
        yy = y0 + row * 5
        off = (row % 2) * 3
        for x in range(x0 - off, x0 + w + 5, 6):
            v = hash2(x // 6, row, seed) * 0.18 - 0.09
            col = shade(base, 1 + v)
            if x + 5 < x0 or x > x0 + w:
                continue
            for dx in range(0, 5):
                xx = x + dx
                if xx < x0 or xx >= x0 + w:
                    continue
                c = col
                if dx == 0:
                    c = mix(col, light, 0.35)
                elif dx == 1:
                    c = mix(col, light, 0.12)
                elif dx == 4:
                    c = mix(col, dark, 0.55)
                cv.set(xx, yy, c)
                cv.set(xx, yy + 1, c if dx < 3 else mix(c, dark, 0.2))
                cv.set(xx, yy + 2, mix(c, dark, 0.15) if dx < 3 else c)
                # 瓦片下缘圆头
                if row < rows - 1:
                    cv.set(xx, yy + 3, mix(c, dark, 0.35))
                    if dx in (0, 4):
                        cv.set(xx, yy + 3, CLEAR if cv.get(xx, yy + 3)[3] == 0 else mix(dark, INK, 0.2))
                else:
                    cv.set(xx, yy + 3, mix(c, dark, 0.25))
                    cv.set(xx, yy + 4, mix(dark, INK, 0.25))
    if ridge:
        cv.rect(x0, y0, w, 2, mix(base, light, 0.5))
        cv.rect(x0, y0 + 2, w, 1, mix(dark, INK, 0.2))
        # 瓦当
        for x in range(x0 + 3, x0 + w - 1, 9):
            cv.ell(x, y0 + 1, 1.6, 1.6, mix(light, base, 0.4))
    cv.rect(x0, y0 + h - 4, w, 2, mix(dark, INK, 0.15))
    cv.rect(x0, y0 + h - 2, w, 2, mix(dark, INK, 0.45))
    if curve:
        for i in range(curve):
            cv.set(x0 - i, y0 + h - 3 - i, dark)
            cv.set(x0 + w - 1 + i, y0 + h - 3 - i, dark)
            cv.set(x0 - i, y0 + h - 2 - i, mix(dark, INK, 0.5))
            cv.set(x0 + w - 1 + i, y0 + h - 2 - i, mix(dark, INK, 0.5))



def plaster(cv, x, y, w, h, seed=3, base=P_BASE, dark=P_DARK, lit=P_LIGHT):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            c = base
            v = hash2(xx, yy, seed)
            if v < 0.12:
                c = mix(base, dark, 0.22)
            elif v > 0.9:
                c = mix(base, lit, 0.5)
            if yy == y + h - 1:
                c = mix(base, dark, 0.45)
            if xx == x + w - 1:
                c = mix(base, dark, 0.3)
            cv.set(xx, yy, c)


def beam(cv, x, y, w, h, col=WD_DARK):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            c = col
            if xx == x or yy == y:
                c = mix(col, WD_LIGHT, 0.25)
            if yy == y + h - 1:
                c = share(col)
            cv.set(xx, yy, c)


def share(col):
    return mix(col, INK, 0.35)


def lattice_window(cv, x, y, w, h, frame=WD_DARK, glass=C("7fb8cc"), paper=True):
    cv.rect(x, y, w, h, frame)
    cv.rect(x + 2, y + 2, w - 4, h - 4, glass)
    if paper:
        for yy in range(y + 3, y + h - 3):
            for xx in range(x + 3, x + w - 3):
                if yy == y + h - 4:
                    cv.set(xx, yy, mix(glass, (255, 255, 255, 255), 0.3))
                elif hash2(xx, yy, 5) > 0.94:
                    cv.set(xx, yy, mix(glass, (255, 255, 255, 255), 0.35))
    step = max(4, (w - 4) // 3)
    for xx in range(x + 2, x + w - 2, step):
        cv.rect(xx, y + 2, 1, h - 4, frame)
    cv.rect(x + 2, y + h // 2, w - 4, 1, frame)
    cv.rect(x, y, w, 1, mix(frame, WD_LIGHT, 0.3))
    cv.rect(x - 1, y + h, w + 2, 2, mix(frame, P_DARK, 0.4))


def door(cv, x, y, w, h, col=(C("8a5a32"), C("a06a3a"))):
    cv.rect(x - 1, y - 1, w + 2, h + 1, WD_DEEP)
    cv.rect(x, y, w, h, col[0])
    cv.rect(x + 1, y + 1, w - 2, h - 2, col[1])
    for yy in range(y + 4, y + h - 2, 6):
        cv.rect(x + 2, yy, w - 4, 1, mix(col[0], INK, 0.3))
    cv.ell(x + w - 5, y + h // 2, 1.5, 1.5, GOLD)


def lantern_fixed(cv, x, y, scale=1):
    cv.ell(x, y, 4 * scale, 4.5 * scale, LANTERN)
    cv.ell(x - 1, y - 1, 1.6 * scale, 1.6 * scale, LANTERN_L)
    for yy in range(int(y - 5 * scale), int(y + 5 * scale)):
        cv.set(int(x - 4 * scale), yy, RED_D)
        cv.set(int(x + 4 * scale), yy, RED_D)
    cv.rect(int(x - 2), int(y - 6 * scale), 5, 1, GOLD)
    cv.rect(int(x - 2), int(y + 5 * scale), 5, 1, GOLD)


def stone_base(cv, x, y, w, h):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            c = S_BASE if (xx // 8 + yy // 4) % 2 == 0 else mix(S_BASE, S_DARK, 0.25)
            if yy == y:
                c = S_LIGHT
            if yy == y + h - 1:
                c = S_DARK
            cv.set(xx, yy, c)


def steps(cv, x, y, w, h, n=3):
    for i in range(n):
        yy = y + i * (h // n)
        width = w - i * 4
        xx = x + i * 2
        cv.rect(xx, yy, width, h // n, S_BASE if i % 2 == 0 else mix(S_BASE, S_LIGHT, 0.3))
        cv.rect(xx, yy, width, 1, S_HL)
        cv.rect(xx, yy + h // n - 1, width, 1, S_DARK)


def plaque(cv, x, y, w, h):
    cv.rect(x, y, w, h, WD_DEEP)
    cv.rect(x + 1, y + 1, w - 2, h - 2, C("3a2a20"))
    cv.rect(x + 2, y + 2, w - 4, 1, GOLD_D)
    for i in range(3):
        cx = x + 4 + i * (w - 8) // 3
        cv.rect(cx, y + 3, 3, h - 6, GOLD)


# ============================ 民居 ============================
@building("house", 96, 108, solid=[(-2, -3, 4, 2), (-3, -1, 6, 1)], door=(0, -1))
def _(cv):
    cv.rect(0, 0, 96, 108, CLEAR)
    # 屋顶（两层出檐）
    tile_roof(cv, 2, 0, 92, 30, (R_DARK, R_BASE, R_LIGHT), seed=2)
    cv.rect(0, 30, 96, 4, mix(R_DARK, INK, 0.2))
    cv.rect(0, 32, 96, 2, R_DARK)
    tile_roof(cv, 6, 34, 84, 18, (R_DARK, mix(R_BASE, R_LIGHT, 0.2), R_HL), seed=4, ridge=False)
    # 墙
    plaster(cv, 6, 52, 84, 46)
    for x in (6, 44, 84):
        beam(cv, x, 52, 5, 46)
    beam(cv, 6, 50, 84, 4)
    beam(cv, 6, 92, 84, 4)
    # 窗
    lattice_window(cv, 16, 62, 22, 20, paper=False, glass=C("6f9aa8"))
    lattice_window(cv, 60, 62, 22, 20, paper=False, glass=C("6f9aa8"))
    # 门
    door(cv, 42, 66, 14, 32)
    # 灯笼
    lantern_fixed(cv, 32, 60, 0.8)
    lantern_fixed(cv, 66, 60, 0.8)
    # 台阶与地基
    stone_base(cv, 4, 96, 88, 6)
    steps(cv, 38, 100, 22, 8, 2)


# ============================ 符店 ============================
@building("shop", 84, 92, solid=[(-2, -2, 5, 2)], door=(0, -1))
def _(cv):
    # 屋顶
    tile_roof(cv, 0, 0, 84, 26, (C("4a5f6b"), C("6b8494"), C("8fa8b4")), seed=6, curve=2)
    cv.rect(2, 26, 80, 3, mix(C("4a5f6b"), INK, 0.3))
    # 木墙
    for y in range(29, 74):
        for x in range(4, 80):
            c = shade(WD_BASE, 0.9 + hash2(x, y, 8) * 0.14)
            if (x - 4) % 8 == 7:
                c = WD_DEEP
            cv.set(x, y, c)
    cv.frame(4, 29, 76, 45, WD_DARK)
    # 遮阳棚
    for i in range(0, 78, 8):
        cv.rect(3 + i, 40, 8, 8, RED_B if (i // 8) % 2 == 0 else C("e8dcc0"))
    for i in range(0, 78, 8):
        cv.rect(3 + i, 47, 8, 1, mix(RED_D, INK, 0.3))
    cv.rect(2, 38, 80, 2, WD_DARK)
    # 招牌
    plaque(cv, 28, 30, 28, 9)
    # 门与窗
    lattice_window(cv, 10, 52, 18, 16, paper=False, glass=C("6f9aa8"))
    door(cv, 34, 54, 16, 28)
    lattice_window(cv, 56, 52, 18, 16, paper=False, glass=C("6f9aa8"))
    # 门口挂的符幡
    for x in (10, 74):
        cv.rect(x, 30, 1, 20, WD_DARK)
        for yy in range(32, 50):
            t = (yy - 32) % 6
            cv.set(x + 1, yy, C("e8c85a") if t < 3 else C("d8a83a"))
        cv.rect(x + 1, 50, 3, 1, GOLD_D)
    lantern_fixed(cv, 24, 44, 0.7)
    lantern_fixed(cv, 60, 44, 0.7)
    stone_base(cv, 2, 82, 80, 6)
    steps(cv, 32, 86, 24, 6, 2)


# ============================ 道观 ============================
@building("temple", 152, 132, solid=[(-4, -2, 3, 2), (2, -2, 3, 2), (-4, 0, 7, 1)], door=(0, -1))
def _(cv):
    # 双层大屋顶
    tile_roof(cv, 6, 0, 140, 26, (C("3d4f5e"), C("54697a"), C("6f8494")), seed=9, curve=4)
    cv.rect(2, 24, 148, 5, mix(C("3d4f5e"), INK, 0.25))
    # 上层墙 + 匾
    plaster(cv, 16, 28, 120, 12)
    plaque(cv, 52, 30, 48, 10)
    # 下层檐
    tile_roof(cv, 0, 40, 152, 24, (C("3d4f5e"), C("54697a"), C("6f8494")), seed=11, curve=4, ridge=True)
    # 主体：红柱 + 格扇门
    plaster(cv, 14, 64, 124, 50, base=C("d8c8a8"))
    for x in (14, 44, 104, 133):
        cv.rect(x, 64, 7, 50, RED_B)
        cv.rect(x, 64, 2, 50, RED_L)
        cv.rect(x + 5, 64, 2, 50, RED_D)
        cv.rect(x - 1, 64, 9, 2, GOLD_D)
    # 格扇门（三扇）
    for i, x in enumerate((53, 67, 81)):
        cv.rect(x, 68, 12, 44, WD_DEEP)
        cv.rect(x + 1, 69, 10, 42, C("b07a3f"))
        for yy in range(72, 106, 6):
            cv.rect(x + 2, yy, 8, 1, WD_DARK)
        cv.rect(x + 5, 69, 1, 42, WD_DARK)
    # 门楣
    cv.rect(48, 62, 52, 5, WD_DARK)
    cv.rect(48, 62, 52, 1, GOLD_D)
    # 侧窗
    lattice_window(cv, 24, 74, 14, 18, glass=C("7fb8cc"))
    lattice_window(cv, 110, 74, 14, 18, glass=C("7fb8cc"))
    # 灯笼
    lantern_fixed(cv, 34, 60, 0.85)
    lantern_fixed(cv, 116, 60, 0.85)
    # 台基与台阶
    stone_base(cv, 2, 112, 148, 8)
    steps(cv, 56, 118, 40, 12, 3)
    # 石栏
    for x in (10, 26, 124, 140):
        cv.rect(x, 104, 3, 10, S_LIGHT)
        cv.rect(x - 1, 104, 5, 2, S_HL)


# ============================ 学堂 ============================
@building("school", 104, 100, solid=[(-2, -2, 5, 2)], door=(0, -1))
def _(cv):
    tile_roof(cv, 0, 0, 104, 22, (C("5b4a3e"), C("7d6a56"), C("9a8770")), seed=13, curve=2)
    cv.rect(0, 20, 104, 2, C("3a2f26"))
    # 砖墙
    for y in range(22, 84):
        for x in range(2, 102):
            row = (y - 22) // 5
            off = 3 if row % 2 else 0
            if (y - 22) % 5 == 4:
                c = C("6b5a4a")
            elif (x + off) % 7 == 0:
                c = C("6b5a4a")
            else:
                c = mix(C("a89078"), C("c4ab90"), 0.3 + hash2(x, y, 15) * 0.4)
            cv.set(x, y, c)
    cv.frame(2, 22, 100, 62, C("4a3c30"))
    # 大窗
    for x in (10, 62):
        cv.rect(x, 34, 32, 26, WD_DARK)
        cv.rect(x + 2, 36, 28, 22, C("7fb8cc"))
        cv.rect(x + 2, 36, 28, 8, C("a8d4e0"))
        cv.rect(x + 16, 36, 2, 22, WD_DARK)
        cv.rect(x + 2, 46, 28, 1, WD_DARK)
        cv.rect(x - 2, 32, 36, 3, C("d8cbb0"))
    # 门
    door(cv, 45, 56, 16, 28, col=(C("6b4a2a"), C("8a5a34")))
    cv.rect(43, 52, 20, 4, WD_DARK)
    stone_base(cv, 2, 84, 100, 8)
    steps(cv, 40, 90, 26, 8, 2)
    # 檐下灯笼
    lantern_fixed(cv, 6, 30, 0.7)
    lantern_fixed(cv, 98, 30, 0.7)


# ============================ 谷仓 ============================
@building("barn", 88, 88, solid=[(-2, -2, 5, 2)], door=(0, -1))
def _(cv):
    # 双坡屋顶
    for i in range(20):
        w = 88 - i * 2
        cv.rect(i, 2 + i, w, 1, mix(C("5e3b2e"), C("8a4a34"), i / 20))
    tile_roof(cv, 0, 22, 88, 14, (C("5e3b2e"), C("8a4a34"), C("a85c40")), seed=17, ridge=False)
    # 木板墙
    for y in range(34, 80):
        for x in range(2, 86):
            c = shade(WD_DARK, 0.85 + hash2(x // 9, y, 19) * 0.2)
            if (y - 34) % 7 == 6:
                c = WD_DEEP
            cv.set(x, y, c)
    cv.frame(2, 34, 84, 46, C("3a2418"))
    for x in (2, 26, 62, 84):
        cv.rect(x, 34, 3, 46, C("4a2f1c"))
        cv.rect(x, 34, 1, 46, C("6b4225"))
    # 大门（双开 + X 撑）
    cv.rect(34, 46, 22, 34, C("3a2418"))
    cv.rect(35, 47, 20, 32, C("8a5732"))
    cv.rect(35, 47, 10, 32, C("9a6440"))
    for d in range(20):
        cv.set(35 + d, 47 + d * 32 // 20, C("4a2f1c"))
        cv.set(55 - d, 47 + d * 32 // 20, C("4a2f1c"))
    cv.rect(45, 47, 1, 32, C("2f1c12"))
    cv.rect(34, 44, 22, 3, C("3a2418"))
    # 干草与木箱
    cv.ell(14, 76, 8, 6, C("c9a44b"))
    cv.ell(13, 74, 5, 3.5, C("dcb85e"))
    stone_base(cv, 0, 80, 88, 6)
    steps(cv, 34, 84, 22, 4, 2)


# ============================ 牌坊 ============================
@building("gate_arch", 96, 88, solid=[(-3, 0, 2, 1), (2, 0, 2, 1)], door=(0, 0))
def _(cv):
    for px in (10, 78):
        cv.rect(px, 16, 9, 70, RED_B)
        cv.rect(px, 16, 3, 70, RED_L)
        cv.rect(px + 6, 16, 3, 70, RED_D)
        cv.rect(px - 3, 82, 15, 5, S_BASE)
        cv.rect(px - 3, 82, 15, 1, S_HL)
    # 横枋
    cv.rect(4, 20, 88, 8, WD_DARK)
    cv.rect(4, 20, 88, 2, WD_BASE)
    cv.rect(4, 26, 88, 2, INK)
    plaque(cv, 32, 30, 32, 12)
    # 顶
    tile_roof(cv, 2, 0, 92, 18, (C("3d4f5e"), C("54697a"), C("6f8494")), seed=23, curve=3)
    # 小额枋与花板
    cv.rect(14, 44, 68, 3, GOLD_D)
    for i in range(6):
        cv.rect(18 + i * 11, 48, 6, 6, mix(GOLD, GOLD_D, 0.4))
    # 灯笼
    lantern_fixed(cv, 26, 58, 0.85)
    lantern_fixed(cv, 70, 58, 0.85)


def build(out_dir, meta):
    bs = {}
    for name, b in REG.items():
        cv = Canvas(b["w"], b["h"])
        b["fn"](cv)
        fn = f"{name}.png"
        cv.save(os.path.join(out_dir, fn))
        bs[name] = {"file": fn, "w": b["w"], "h": b["h"], "ax": b["w"] // 2, "ay": b["h"] - 1,
                    "solid": b["solid"], "door": list(b["door"]), "occl": 1 if b["occl"] else 0,
                    "bias": b["bias"]}
    meta["buildings"] = bs
    print(f"  [build] {len(REG)} 栋建筑 → {out_dir}")
