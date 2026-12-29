"""24 只妖物的战斗立绘（48×48，两帧呼吸）+ 32×32 图鉴小图 + 战斗背景。
造型完全按 data/types.json 的属性形状族来画，保证同一系有家族感、不同系一眼能分。
"""
import json
import math
import os
import random

from pal import (Canvas, C, mix, shade, hue, hash2, CLEAR, INK,
                 G_DEEP, G_DARK, G_BASE, G_LIGHT, G_HL, G_DRY,
                 SKY_TOP, SKY_LOW, WD_DARK, WD_BASE, P_BASE, P_DARK,
                 UI_CREAM, W_BASE, W_LIGHT, W_FOAM)

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))

TYPE_COLOR = {"乾": "#c9b07a", "兑": "#6fae5a", "坎": "#4f8fb5", "离": "#c9542f",
              "坤": "#b08a52", "震": "#d9b83c", "巽": "#7fb9ae", "艮": "#8a8578"}
SHAPE = {"乾": "quad", "兑": "biped", "坎": "fish", "离": "quad",
         "坤": "serpent", "震": "quad", "巽": "bird", "艮": "blob"}


def pal_of(t):
    base = C(TYPE_COLOR.get(t, "#8a8578"))
    return dict(base=base, light=shade(hue(base, 0, 1.02, 1.14), 1.0), dark=shade(base, 0.72),
                deep=shade(base, 0.5), belly=mix(base, C("f6ecd4"), 0.55),
                eye=C("241c18"), white=C("fbf6e6"), hot=mix(base, C("fff2c0"), 0.6))


def E(cv, cx, cy, rx, ry, c, K=1.0):
    cv.ell(cx, cy, max(1.0, rx * K), max(1.0, ry * K), c)


def R(cv, x, y, w, h, c, K=1.0):
    cv.rect(int(x), int(y), max(1, int(w * K)), max(1, int(h * K)), c)


# ---------------------------- 脸 ----------------------------
def face(cv, P, K, cx, cy, seed, span=4.0, fierce=False):
    ex = span * K
    for s in (-1, 1):
        x = cx + s * ex
        E(cv, x, cy, 1.6, 1.9, P["eye"], K)
        cv.set(int(x - s * 0.6), int(cy - 0.9), P["white"]) if K >= 1 else None
    if fierce:
        for s in (-1, 1):
            cv.line(cx + s * (ex - 2 * K), cy - 3.0 * K, cx + s * (ex + 1.5 * K), cy - 1.6 * K, P["dark"])
    # 嘴
    cv.line(cx - 1.4 * K, cy + 3.2 * K, cx + 1.4 * K, cy + 3.2 * K, P["deep"])


# ---------------------------- 属性装饰 ----------------------------
def orn(cv, P, t, K, by, seed, cx, cy):
    rng = random.Random(seed)
    if t == "乾":                      # 金属片
        for i in range(3):
            x = cx - 7 * K + i * 5.2 * K
            y = cy - 2 * K
            R(cv, x, y, 4.4, 2.6, P["light"], K)
            R(cv, x, y, 4.4, 0.9, P["white"] if False else mix(P["light"], C("ffffff"), .5), K)
    elif t == "兑":                    # 叶与藤
        for i in (-1, 1):
            cv.line(cx + i * 4 * K, cy - 2 * K, cx + i * 7.5 * K, cy - 6.5 * K, C("4c7a36"))
            E(cv, cx + i * 8 * K, cy - 7 * K, 3.2, 2.1, G_BASE, K)
            E(cv, cx + i * 8 * K, cy - 7.6 * K, 2.0, 1.1, G_HL, K)
    elif t == "坎":                    # 背鳍 + 水珠
        for i in range(3):
            for h in range(int(4 * K)):
                cv.set(int(cx - 2 * K + i * 3 * K + h * 0.3), int(cy - 4 * K - h), P["hot"] if h > 2 else P["light"])
        for i in (-1, 1):
            cv.set(int(cx + i * 9 * K), int(cy - 6 * K), W_FOAM)
    elif t == "离":                    # 火冠
        for i in range(-2, 3):
            h = int((5 - abs(i) * 1.4) * K)
            for y in range(h):
                c = P["hot"] if y > h * 0.55 else (C("f8a173") if y > h * 0.25 else C("e8613c"))
                cv.set(int(cx + i * 1.7 * K), int(cy - 3 * K - y), c)
    elif t == "坤":                    # 沙丘与砂砾
        E(cv, cx + 1 * K, cy + 1 * K, 8, 3.2, mix(P["base"], P["belly"], .35), K)
        for i in range(5):
            x = cx + (rng.uniform(-8, 8)) * K
            y = cy + (rng.uniform(-1, 4)) * K
            cv.set(int(x), int(y), P["deep"])
    elif t == "震":                    # 闪电
        pts = [(0, -6), (2.4, -3.2), (0.6, -3.2), (2.8, 0.4), (0.2, -1.6), (1.8, -1.6), (-0.6, -6)]
        for i in range(len(pts) - 1):
            cv.line(cx + (pts[i][0] + 9) * K, cy + pts[i][1] * K, cx + (pts[i + 1][0] + 9) * K, cy + pts[i + 1][1] * K, C("ffe066"))
    elif t == "巽":                    # 羽簇
        for i in range(3):
            cv.line(cx + (i - 1) * 3 * K, cy - 3 * K, cx + (i - 1) * 4.6 * K, cy - 8 * K, P["light"])
            E(cv, cx + (i - 1) * 4.6 * K, cy - 8.6 * K, 1.8, 1.4, P["white"] if False else mix(P["light"], C("ffffff"), .35), K)
        for i in range(2):
            cv.line(cx - 11 * K, cy + i * 2.2 * K - 1, cx - 6 * K, cy + i * 2.2 * K - 2, mix(P["light"], C("ffffff"), .4))
    elif t == "艮":                    # 背上的石头
        for i in range(2):
            x = cx + (-5 + i * 6) * K
            y = cy - 3 * K
            E(cv, x, y, 4.2, 3.0, P["dark"], K)
            E(cv, x, y - 0.9 * K, 3.2, 1.6, P["light"], K)


# ---------------------------- 体型 ----------------------------
def TL(cv, x0, y0, x1, y1, w, c, K=1):
    """粗线段：沿直线铺方块，用来画腿、尾、鳍这类有粗细的部件。"""
    n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
    for i in range(n + 1):
        t = i / float(n)
        x = x0 + (x1 - x0) * t
        y = y0 + (y1 - y0) * t
        cv.rect(int(round((x - w / 2.0) * K)), int(round((y - w / 2.0) * K)),
                max(1, int(round(w * K))), max(1, int(round(w * K))), c)


def face64(cv, P, K, hy, span=5.2, fierce=False):
    """64 空间的脸：2×3 竖眼 + 一点高光 + 口鼻。"""
    for s in (-1, 1):
        x = 32 + s * span
        cv.ell(x * K, hy * K, 2.0 * K, 2.8 * K, P["eye"])
        cv.set(int(round((x + 1.2) * K)), int(round((hy - 1.5) * K)), P["white"])
    if fierce:
        for s in (-1, 1):
            TL(cv, 32 + s * span - 1.6, hy - 5.2, 32 + s * span + 2.4, hy - 3.6, 1.6, P["dark"], K)


def muzzle(cv, P, K, hy, wide=1.0):
    cv.ell(32 * K, (hy + 6.0) * K, 5.0 * K * wide, 3.2 * K, mix(P["belly"], P["base"], .28))
    cv.ell(32 * K, (hy + 4.6) * K, 2.0 * K * wide, 1.4 * K, P["deep"])
    TL(cv, 32 - 1.8 * wide, hy + 7.6, 32 + 1.8 * wide, hy + 7.6, 1.0, P["deep"], K)


def ear_point(cv, P, K, hx, hy, s, big=1.0):
    """尖耳（三角），用两条粗线拼出实心三角。"""
    bx = hx + s * 7.0
    tipx = hx + s * 9.6 * big
    tipy = hy - 13.5 * big
    for i in range(4):
        t = i / 3.0
        TL(cv, bx - s * 1.6 + s * 0.6 * t, hy - 6.0, tipx, tipy + t * 3.6, 2.4 - 0.5 * i, P["dark"], K)
    TL(cv, bx - s * 0.6, hy - 6.2, tipx - s * 0.4, tipy + 2.2, 1.4, mix(P["dark"], P["light"], .45), K)


def body_quad(cv, P, K, by, seed):
    """四足兽：粗腿 + 立耳 + 尾巴，正侧面站姿。"""
    cy = 44 + by * 0.8
    # 后腿（先画远的）
    TL(cv, 40, cy + 4, 41, 58, 5.5, P["dark"], K)
    cv.rect(int(39 * K), int(56 * K), max(1, int(7 * K)), max(1, int(4 * K)), P["deep"])
    # 尾
    TL(cv, 45, cy - 1, 54, cy - 9, 3.4, P["dark"], K)
    cv.ell(55.5 * K, (cy - 10) * K, 3.0 * K, 2.6 * K, P["light"])
    # 身躯
    cv.ell(32 * K, cy * K, 14.0 * K, 11.6 * K, P["base"])
    cv.ell(32 * K, (cy + 5.0) * K, 9.0 * K, 5.4 * K, P["belly"])
    # 前腿
    TL(cv, 23, cy + 4, 23, 58, 5.5, P["base"], K)
    cv.rect(int(21 * K), int(56 * K), max(1, int(7 * K)), max(1, int(4 * K)), P["deep"])
    # 头
    hy = 26 + by
    cv.ell(32 * K, hy * K, 11.4 * K, 10.2 * K, P["base"])
    ear_point(cv, P, K, 32, hy, -1)
    ear_point(cv, P, K, 32, hy, 1)
    muzzle(cv, P, K, hy, 1.0)
    face64(cv, P, K, hy - 1)


def body_biped(cv, P, K, by, seed):
    """两足兽：直立、短臂、圆头。"""
    cy = 43 + by * 0.8
    for s in (-1, 1):
        TL(cv, 32 + s * 4.4, cy + 8, 32 + s * 4.8, 57, 5.2, P["dark"], K)
        cv.rect(int((32 + s * 4.8 - 3.4) * K), int(56 * K), max(1, int(7 * K)), max(1, int(4 * K)), P["deep"])
    # 手臂
    for s in (-1, 1):
        TL(cv, 32 + s * 9.4, cy - 3, 32 + s * 11.6, cy + 6, 4.0, P["dark"], K)
        cv.ell((32 + s * 12) * K, (cy + 7) * K, 2.6 * K, 2.2 * K, P["base"])
    cv.ell(32 * K, cy * K, 12.0 * K, 13.0 * K, P["base"])
    cv.ell(32 * K, (cy + 4.4) * K, 8.0 * K, 7.6 * K, P["belly"])
    # 头
    hy = 24 + by
    cv.ell(32 * K, hy * K, 10.4 * K, 9.4 * K, P["base"])
    for s in (-1, 1):
        TL(cv, 32 + s * 6.0, hy - 6.4, 32 + s * 6.6, hy - 11.2, 2.4, P["dark"], K)
    muzzle(cv, P, K, hy, 0.92)
    face64(cv, P, K, hy - 1, 4.8)


def body_fish(cv, P, K, by, seed):
    """水系鱼形：横向身体 + 大尾鳍 + 背鳍。"""
    cy = 34 + by * 0.7
    # 尾鳍
    for s in (-1, 1):
        TL(cv, 16, cy, 6, cy + s * 8.6, 3.2, P["light"], K)
        TL(cv, 11, cy + s * 4.2, 6, cy + s * 8.6, 2.2, mix(P["light"], P["white"], .4), K)
    # 背鳍
    for i in range(4):
        TL(cv, 28 + i * 3.0, cy - 8.6, 30 + i * 3.0, cy - 13.0 + i * 0.8, 2.0, P["light"], K)
    cv.ell(32 * K, cy * K, 16.0 * K, 10.4 * K, P["base"])
    cv.ell(33 * K, (cy + 3.6) * K, 12.0 * K, 4.6 * K, P["belly"])
    # 胸鳍
    cv.ell(24 * K, (cy + 3.4) * K, 4.4 * K, 2.4 * K, P["light"])
    # 眼与嘴
    cv.ell(42 * K, (cy - 1.4) * K, 2.8 * K, 3.0 * K, P["eye"])
    cv.set(int(43 * K), int((cy - 2.6) * K), P["white"])
    TL(cv, 45.6, cy + 3.6, 49.0, cy + 4.2, 1.4, P["deep"], K)


def body_serpent(cv, P, K, by, seed):
    """土系蛇形：三层盘身 + 吐信。"""
    rings = [(57, 11.6, 5.6), (45.5, 10.4, 5.2), (35, 8.8, 4.6)]
    for i, (y, rx, ry) in enumerate(rings):
        cv.ell((32 + (i % 2) * 2.0) * K, (y + by * 0.5) * K, rx * K, ry * K,
               P["base"] if i % 2 == 0 else P["light"])
        cv.ell((32 + (i % 2) * 2.0) * K, (y + ry * 0.55) * K, rx * 0.62 * K, ry * 0.44 * K, P["belly"])
    hy = 23 + by
    cv.ell(32 * K, hy * K, 10.0 * K, 8.6 * K, P["base"])
    TL(cv, 32, hy + 7.2, 32, hy + 10.6, 1.2, C("c9542f"), K)
    TL(cv, 32, hy + 10.4, 29.4, hy + 12.4, 1.0, C("c9542f"), K)
    TL(cv, 32, hy + 10.4, 34.6, hy + 12.4, 1.0, C("c9542f"), K)
    face64(cv, P, K, hy - 0.4, 4.8, True)


def body_bird(cv, P, K, by, seed):
    """鸟形：翅膀 + 尾羽 + 喙。"""
    cy = 40 + by * 0.9
    for s in (-1, 1):
        TL(cv, 32 + s * 3.2, cy + 11, 32 + s * 3.6, 54, 1.8, C("d9b83c"), K)
        TL(cv, 32 + s * 3.6, 54, 32 + s * 5.6, 55.4, 1.6, C("b8932c"), K)
    # 尾羽
    for i in (-1, 0, 1):
        TL(cv, 41, cy + 6, 50 + abs(i) * 1.2, cy + 12 - abs(i) * 3.0, 2.4, P["dark"], K)
    cv.ell(32 * K, cy * K, 10.4 * K, 12.0 * K, P["base"])
    cv.ell(32 * K, (cy + 3.2) * K, 6.6 * K, 7.4 * K, P["belly"])
    # 翅膀
    for s in (-1, 1):
        cv.ell((32 + s * 9.6) * K, (cy - 1.0) * K, 3.4 * K, 7.0 * K, P["light"])
        cv.ell((32 + s * 10.4) * K, (cy - 1.0) * K, 1.6 * K, 5.0 * K, P["dark"])
    hy = cy - 12.5
    cv.ell(32 * K, hy * K, 8.4 * K, 7.6 * K, P["base"])
    # 冠羽
    for i in (-1, 0, 1):
        TL(cv, 32 + i * 2.4, hy - 6.4, 32 + i * 3.4, hy - 10.4, 1.8, P["light"], K)
    # 喙
    TL(cv, 32, hy + 3.4, 32, hy + 7.0, 3.0, C("d9b83c"), K)
    TL(cv, 32, hy + 7.0, 32, hy + 7.0, 2.0, C("a8791f"), K)
    face64(cv, P, K, hy - 0.6, 3.6)


def body_blob(cv, P, K, by, seed):
    """岩石团形：扁圆石身 + 短臂短腿，眼睛长在身上。"""
    cy = 42 + by * 0.8
    for s in (-1, 1):
        cv.rect(int((32 + s * 8 - 3.0) * K), int(52 * K), max(1, int(6 * K)), max(1, int(8 * K)), P["dark"])
        cv.rect(int((32 + s * 8 - 3.6) * K), int(57 * K), max(1, int(7 * K)), max(1, int(3 * K)), P["deep"])
    cv.ell(32 * K, cy * K, 16.0 * K, 13.0 * K, P["base"])
    cv.rect(int(16 * K), int((cy + 6) * K), max(1, int(32 * K)), max(1, int(8 * K)), P["base"])
    cv.ell(32 * K, (cy + 1.2) * K, 12.4 * K, 8.6 * K, mix(P["light"], P["base"], .45))
    cv.ell(32 * K, (cy + 7.0) * K, 12.0 * K, 4.2 * K, P["belly"])
    for s in (-1, 1):
        cv.ell((32 + s * 15.4) * K, (cy + 2.0) * K, 4.0 * K, 3.6 * K, P["dark"])
        cv.ell((32 + s * 16.0) * K, (cy + 1.2) * K, 2.2 * K, 1.8 * K, P["light"])
    face64(cv, P, K, cy - 2.4, 6.0)


BODIES = {"quad": body_quad, "biped": body_biped, "fish": body_fish,
          "serpent": body_serpent, "bird": body_bird, "blob": body_blob}


def outline(cv, ink=INK):
    """给整张图上 4 邻位描边，得到干净的深色轮廓。"""
    w, h = cv.w, cv.h
    solid = [[cv.alpha_at(x, y) > 40 for x in range(w)] for y in range(h)]
    edge = []
    for y in range(h):
        for x in range(w):
            if solid[y][x]:
                continue
            if (x > 0 and solid[y][x - 1]) or (x < w - 1 and solid[y][x + 1]) or \
               (y > 0 and solid[y - 1][x]) or (y < h - 1 and solid[y + 1][x]):
                edge.append((x, y))
    for (x, y) in edge:
        cv.set(x, y, ink)


ORN_BACK = ("兑", "离", "巽", "坎")


def stage_marks(cv, P, K, by, stage, cx=32, cy=42):
    """阶数视觉标记：二阶加腰纹，三阶再加背刺。"""
    if stage >= 2:
        for i in range(2):
            y = (cy + 4 + i * 4 + by) * K
            for x in range(int((cx - 10) * K), int((cx + 10) * K)):
                if cv.alpha_at(x, int(y)) > 40:
                    cv.set(x, int(y), mix(P["dark"], P["deep"], 0.40))
    if stage >= 3:
        for i in (-1, 0, 1):
            bx = int((cx + i * 5) * K)
            for h in range(int(6 * K)):
                cv.set(bx - h // 3, int((cy - 9 + by) * K) - h, P["light"])


def polish(cv, P, t, K, by, seed):
    """形体润色：左上顶光、底部压暗、脸颊、爪尖、各系小细节。"""
    w, h = cv.w, cv.h
    solid = [[cv.alpha_at(x, y) > 40 for x in range(w)] for y in range(h)]
    writes = []
    for y in range(h):
        for x in range(w):
            if not solid[y][x]:
                continue
            up = (y == 0) or (not solid[y - 1][x])
            lf = (x > 0) and (not solid[y][x - 1])
            dn = (y == h - 1) or (not solid[y + 1][x])
            c = cv.get(x, y)
            if up:
                writes.append((x, y, mix(c, P["light"], .50)))
            elif lf:
                writes.append((x, y, mix(c, P["light"], .30)))
            elif dn:
                writes.append((x, y, mix(c, P["deep"], .40)))
    for (x, y, c) in writes:
        cv.set(x, y, c)

    # 脸颊红晕
    if t in ("兑", "坤", "离", "艮", "震"):
        for s in (-1, 1):
            cxh = int((32 + s * 7.6) * K)
            cyh = int((30.5 + by) * K)
            for dx in range(-2, 3):
                for dy in range(0, 2):
                    if cv.alpha_at(cxh + dx, cyh + dy) > 40:
                        cv.set(cxh + dx, cyh + dy, mix(cv.get(cxh + dx, cyh + dy), C("e8896f"), .30))

    # 前爪尖
    if t in ("离", "乾", "震"):
        for s in (-1, 1):
            for i in (-1, 0, 1):
                x = int((32 + s * 9.6 + i * 1.6) * K)
                y = int((58.4 + by * .2) * K)
                if cv.alpha_at(x, y) > 40:
                    cv.set(x, y, P["white"])

    # 系别细节
    if t == "巽":
        for i in range(3):
            x0 = int((27 + i * 2.0) * K)
            y0 = int((41 + by + i * 2.2) * K)
            cv.line(x0, y0, x0 + int(4 * K), y0 + int(1.2 * K), mix(P["light"], C("ffffff"), .30))
    if t == "坎":
        for i in range(3):
            x0 = int((28 + i * 3.4) * K)
            cv.line(x0, int((30 + by) * K), x0 + int(1.2 * K), int((34 + by) * K),
                    mix(P["base"], P["white"], .40))
    if t == "坤":
        for i in range(4):
            y = int((48 + by + i * 2.6) * K)
            for x in range(int(24 * K), int(30 * K)):
                if cv.alpha_at(x, y) > 40:
                    cv.set(x, y, mix(P["light"], P["base"], .45))
    if t == "艮":
        rng = random.Random(seed + 3)
        for i in range(8):
            x = int((32 + rng.uniform(-11, 11)) * K)
            y = int((34 + by + rng.uniform(-7, 3)) * K)
            if cv.alpha_at(x, y) > 40:
                cv.set(x, y, mix(P["dark"], C("4c7a36"), .50))
    if t in ("离", "乾", "震"):
        for i in range(5):
            x = int((26 + i * 3.2) * K)
            y = int((32.5 + by) * K)
            if cv.alpha_at(x, y) > 40:
                cv.set(x, y - 1, mix(P["dark"], P["base"], .30))


def draw_beast(cv, dex, frame, W=64, detail=True):
    """dex: {no,name,type,stage}"""
    K = W / 64.0
    P = pal_of(dex["type"])
    seed = int(dex["no"]) * 37 + 11
    shape = SHAPE.get(dex["type"], "quad")
    # 体型随阶数变大：一阶矮小、三阶壮实
    Kb = K * (0.9 + 0.07 * (dex["stage"] - 1))
    by = 1 if frame else 0
    fn = BODIES.get(shape, body_quad)
    if detail and dex["type"] in ORN_BACK:
        orn(cv, P, dex["type"], Kb, by, seed, 32 * K, (27 + by) * K)
    fn(cv, P, Kb, by, seed)
    if detail and dex["type"] not in ORN_BACK:
        orn(cv, P, dex["type"], Kb, by, seed, 32 * K, (27 + by) * K)
    if detail:
        stage_marks(cv, P, Kb, by, dex["stage"])
        polish(cv, P, dex["type"], K, by, seed)
    outline(cv)


# ---------------------------- 战斗背景 ----------------------------
def build_bg(out_dir):
    files = {}

    def meadow():
        cv = Canvas(480, 270)
        for y in range(270):
            if y < 130:
                c = mix(SKY_LOW, SKY_TOP, 1 - y / 130)
            else:
                c = mix(C("cfe6ef"), G_LIGHT, min(1, (y - 130) / 40))
            for x in range(480):
                j = (hash2(x, y, 7) - 0.5) * 6
                cv.set(x, y, shade(c, 1 + j / 100))
        # 远山三层
        for layer, (base_y, col, amp) in enumerate([(112, mix(G_BASE, SKY_LOW, .45), 16),
                                                    (126, mix(G_DARK, SKY_LOW, .35), 22),
                                                    (140, G_DARK, 12)]):
            for x in range(480):
                yy = base_y - int(amp * (0.6 + 0.4 * math.sin(x / (46 - layer * 9) + layer * 2)))
                for y in range(max(0, yy), 270):
                    cv.set(x, y, shade(col, 1 + (hash2(x, y, layer) - .5) * .05) if y - yy > 2 else col)
        # 草场纹理
        for i in range(1400):
            x = int(hash2(i, 3, 21) * 480)
            y = 142 + int(hash2(i, 9, 21) * 126)
            cv.set(x, y, G_HL if i % 3 == 0 else G_DEEP)
        # 敌方草台（右上）、我方草台（左下）：只做轻微明暗，不做出"盘子"感
        for (cx, cy, rx, ry) in [(366, 150, 96, 22), (110, 232, 122, 26)]:
            for y in range(int(cy - ry), int(cy + ry) + 1):
                for x in range(int(cx - rx), int(cx + rx) + 1):
                    dx, dy = (x - cx) / rx, (y - cy) / ry
                    d = dx * dx + dy * dy
                    if d <= 1:
                        k = 1 - min(1, d) ** 1.6
                        c = mix(G_BASE, G_HL, 0.10 + 0.16 * k)
                        cv.set(x, y, c)
        # 地平线灌木
        for i in range(9):
            bx = int(hash2(i, 5, 31) * 460) + 10
            by = 132 + int(hash2(i, 8, 31) * 12)
            r = 5 + int(hash2(i, 12, 31) * 4)
            for y in range(by - r, by + 3):
                for x in range(bx - r, bx + r + 1):
                    dx, dy = (x - bx) / r, (y - by) / (r * 0.8)
                    if dx * dx + dy * dy <= 1:
                        cv.set(x, y, mix(G_DARK, G_BASE, 0.35 + 0.3 * (1 - abs(dx))))
        # 草丛细节（V 形小叶）
        for i in range(150):
            gx = int(hash2(i, 17, 41) * 476) + 2
            gy = 150 + int(hash2(i, 23, 41) * 118)
            c = G_DEEP if i % 4 else G_HL
            cv.set(gx, gy, c)
            cv.set(gx - 1, gy - 1, c)
            cv.set(gx + 1, gy - 1, c)
        return cv

    def room():
        cv = Canvas(480, 270)
        for y in range(270):
            for x in range(480):
                if y < 190:
                    c = mix(C("6e4a30"), C("8a6544"), 0.35 + 0.25 * (1 - y / 190))
                else:
                    c = WD_BASE if (y // 8) % 2 == 0 else WD_DARK
                cv.set(x, y, shade(c, 1 + (hash2(x, y, 5) - .5) * .05))
        # 踢脚线 + 窗
        for x in range(480):
            for y in (186, 187, 188):
                cv.set(x, y, WD_DARK)
        for (wx, wy, ww, wh) in [(300, 46, 120, 96), (60, 60, 96, 80)]:
            for y in range(wy, wy + wh):
                for x in range(wx, wx + ww):
                    cx2, cy2 = wx + ww / 2, wy + wh / 2
                    dx, dy = (x - cx2) / (ww / 2), (y - cy2) / (wh / 2)
                    d = dx * dx + dy * dy
                    c = mix(C("cfe6ef"), C("f6ecd4"), 0.3 + 0.5 * (1 - d))
                    cv.set(x, y, c)
            for x in range(wx - 3, wx + ww + 3):
                cv.set(x, wy - 3, WD_DARK); cv.set(x, wy + wh + 2, WD_DARK)
            for y in range(wy - 3, wy + wh + 3):
                cv.set(wx - 3, y, WD_DARK); cv.set(wx + ww + 2, y, WD_DARK)
            for x in range(wx + ww // 2 - 1, wx + ww // 2 + 1):
                for y in range(wy, wy + wh):
                    cv.set(x, y, WD_DARK)
        return cv

    for name, fn in (("meadow", meadow), ("room", room)):
        cv = fn()
        files[name] = f"{name}.png"
        cv.save(os.path.join(out_dir, files[name]))
    return files


def build(assets_dir, meta):
    beasts_dir = os.path.join(assets_dir, "beasts")
    bg_dir = os.path.join(assets_dir, "battle")
    os.makedirs(beasts_dir, exist_ok=True)
    os.makedirs(bg_dir, exist_ok=True)
    dex = json.load(open(os.path.join(ROOT, "data", "yaowu.json"), encoding="utf-8"))
    out = {}
    for d in dex:
        rec = {"no": d["no"], "name": d["name"], "type": d["type"], "stage": d["stage"]}
        frames = []
        for f in (0, 1):
            cv = Canvas(64, 64)
            draw_beast(cv, rec, f, 64, True)
            fn = f"{d['no']}_{f}.png"
            cv.save(os.path.join(beasts_dir, fn))
            frames.append(fn)
        cv = Canvas(32, 32)
        draw_beast(cv, rec, 0, 32, False)
        icon = f"{d['no']}_icon.png"
        cv.save(os.path.join(beasts_dir, icon))
        out[d["no"]] = {"frames": frames, "icon": icon, "w": 64, "h": 64}
    meta["beasts"] = out
    meta["battle"] = build_bg(bg_dir)
    print(f"  [beast] {len(out)} 只妖物 ×2 帧 + 小图 → {beasts_dir}")
    print(f"  [battle] 背景 {list(meta['battle'].values())} → {bg_dir}")


if __name__ == "__main__":
    m = {"beasts": {}, "battle": {}}
    build(os.path.join(ROOT, "assets"), m)
