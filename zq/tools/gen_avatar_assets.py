# -*- coding: utf-8 -*-
"""
捏脸素材生成器（v3）
  python tools/gen_avatar_assets.py
输出 assets/avatar/*.png：128×128 透明底。
  · 灰度部件（face / hair / brow / iris）运行时按色板 multiply 上色
  · 其它部件是成品色，直接贴
画法：4 倍超采样 + 阈值化；轮廓用显式多边形，方便像手绘一样调。
"""
import os
import math
from PIL import Image, ImageDraw, ImageFilter, ImageChops

SS = 4
SIZE = 128
S = SIZE * SS
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'avatar')

WH = '#ffffff'
L3 = '#f4f4f4'
L2 = '#e2e2e2'
L1 = '#cccccc'
M2 = '#adadad'
M1 = '#8b8b8b'
D2 = '#666666'
D1 = '#434343'
OU = '#232323'

C_SCLERA = '#fdfaf3'
C_SCLERA_SH = '#cfd6e2'
C_LASH = '#3a221c'
C_LID = '#8a5c50'
C_LID_SH = '#e5b0a3'
C_LIP = '#b25c55'
C_MOUTH = '#6f2b2b'
C_TEETH = '#fffdf7'
C_TONGUE = '#c97a71'
C_SHIRT = '#f8f9fb'
C_SHIRT_SH = '#d9dee7'
C_SHIRT_LN = '#aab3c2'
C_COAT = '#38465f'
C_COAT_L = '#4e617e'
C_STRAP = '#2b3750'
C_STRAP_L = '#4b5c7d'
C_BLUSH = '#df8b7a'


def M():
    return Image.new('L', (S, S), 0)


def P(pts):
    return [(x * SS, y * SS) for x, y in pts]


def poly(m, pts, v=255):
    if len(pts) >= 3:
        ImageDraw.Draw(m).polygon(P(pts), fill=v)


def ell(m, cx, cy, rx, ry, v=255):
    ImageDraw.Draw(m).ellipse(
        [(cx - rx) * SS, (cy - ry) * SS, (cx + rx) * SS, (cy + ry) * SS], fill=v)


def band(m, x0f, x1f, y0, y1, v=255):
    a, b = [], []
    y = y0
    while y <= y1:
        a.append((x0f(y), y))
        b.append((x1f(y), y))
        y += 0.25
    poly(m, a + b[::-1], v)


def dil(m, px):
    k = int(round(px * SS))
    return m if k < 1 else m.filter(ImageFilter.MaxFilter(k * 2 + 1))


def ero(m, px):
    k = int(round(px * SS))
    return m if k < 1 else m.filter(ImageFilter.MinFilter(k * 2 + 1))


def inter(a, b):
    return ImageChops.multiply(a, b)


def sub(a, b):
    return ImageChops.subtract(a, b)


def smooth(tbl, y):
    if y <= tbl[0][0]:
        return tbl[0][1]
    if y >= tbl[-1][0]:
        return tbl[-1][1]
    for i in range(1, len(tbl)):
        if y <= tbl[i][0]:
            y0, h0 = tbl[i - 1]
            y1, h1 = tbl[i]
            t = (y - y0) / max(1e-6, y1 - y0)
            return h0 + (h1 - h0) * (t * t * (3 - 2 * t))
    return tbl[-1][1]


def prof_poly(tbl, inset=0.0, y0=None, y1=None, cx=64.0, step=0.2):
    y0 = tbl[0][0] if y0 is None else y0
    y1 = tbl[-1][0] if y1 is None else y1
    left, right = [], []
    y = y0
    while y <= y1:
        h = max(0.0, smooth(tbl, y) - inset)
        left.append((cx - h, y))
        right.append((cx + h, y))
        y += step
    return left + right[::-1]


def bez(p, n=26):
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = p
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append((u**3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t**3 * x3,
                    u**3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t**3 * y3))
    return out


def lock(p, w0, w1, n=26):
    sp = bez(p, n)
    a, b = [], []
    for i, (x, y) in enumerate(sp):
        t = i / n
        w = w0 + (w1 - w0) * t
        if i + 1 < len(sp):
            dx, dy = sp[i + 1][0] - x, sp[i + 1][1] - y
        else:
            dx, dy = x - sp[i - 1][0], y - sp[i - 1][1]
        ln = math.hypot(dx, dy) or 1
        nx, ny = -dy / ln, dx / ln
        a.append((x + nx * w / 2, y + ny * w / 2))
        b.append((x - nx * w / 2, y - ny * w / 2))
    return a + b[::-1]


class Part:
    def __init__(self, name, tint=None, fixed=False):
        self.name = name
        self.tint = tint
        self.fixed = fixed
        self.ops = []

    def add(self, color, fn, outline=None, ol=1.0, alpha=255):
        m = M()
        fn(m)
        if outline:
            self.ops.append((dil(m, ol), outline, 255))
        self.ops.append((m, color, alpha))
        return m

    def raw(self, m, color, alpha=255):
        self.ops.append((m, color, alpha))

    def image(self):
        img = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
        for m, color, alpha in self.ops:
            mm = m.resize((SIZE, SIZE), Image.BOX).point(lambda v: 255 if v >= 110 else 0)
            if alpha < 255:
                mm = mm.point(lambda v, a=alpha: int(v * a / 255))
            lay = Image.new('RGBA', (SIZE, SIZE),
                            tuple(int(color[i:i + 2], 16) for i in (1, 3, 5)) + (255,))
            lay.putalpha(mm)
            img.alpha_composite(lay)
        return img

    def save(self):
        os.makedirs(OUT, exist_ok=True)
        img = self.image()
        img.save(os.path.join(OUT, self.name + '.png'))
        return img


# ================= 脸 =================
FACE_TBL = {
    'round':   [(10, 0), (13, 12), (18, 22), (26, 30), (36, 34), (47, 35), (58, 34), (70, 31), (80, 27), (88, 22), (93, 16), (96, 9), (99, 0)],
    'oval':    [(10, 0), (13, 11), (18, 20), (26, 28), (36, 33), (47, 34), (58, 33.5), (69, 31), (79, 27), (87, 21), (93, 14), (96, 7), (98, 0)],
    'pointed': [(9, 0), (12, 10), (17, 19), (25, 26), (35, 31), (46, 33), (57, 31.5), (68, 27), (78, 21), (87, 14), (93, 7), (97, 0)],
    'square':  [(11, 0), (14, 12), (19, 23), (27, 30), (37, 34), (49, 35), (62, 35), (74, 34), (84, 31), (91, 26), (96, 18), (99, 8), (101, 0)],
}
EYE_CY = 64.0
EYE_DX = 20.5


def face_part(shape):
    tbl = FACE_TBL[shape]
    chin = tbl[-1][0]
    p = Part('face_' + shape, tint='skin')

    # 脖子（先画，被下巴压住）
    nb = M()
    poly(nb, [(57.6, 92), (70.4, 92), (72.0, 128), (56.0, 128)])
    p.raw(dil(nb, 1.0), OU)
    p.raw(nb, WH)
    sh = M(); ell(sh, 64, 90.5, 9.6, 7.4)
    p.raw(inter(sh, nb), M1)
    p.raw(inter(M(), M()), WH)
    p.add(L1, lambda m: poly(m, [(67.6, 96), (72.0, 96), (72.6, 128), (68.4, 128)]))

    base = M()
    poly(base, prof_poly(tbl))
    p.raw(dil(base, 1.0), OU)
    p.raw(base, WH)

    m = M(); band(m, lambda y: 64 + smooth(tbl, y) - 6.0, lambda y: 64 + smooth(tbl, y) + 1, 28, chin - 3)
    p.raw(inter(m, base), L2)
    # 下颌暗
    m = M(); band(m, lambda y: 64 - smooth(tbl, y), lambda y: 64 + smooth(tbl, y), chin - 8, chin)
    inner = M(); band(inner, lambda y: 64 - smooth(tbl, y) + 3.0, lambda y: 64 + smooth(tbl, y) - 3.0, chin - 10, chin - 0.5)
    p.raw(sub(m, inner), L2)

    # 耳朵
    for s in (-1, 1):
        x = 64 + s * (smooth(tbl, 66) - 1.4)
        p.add(WH, lambda m, x=x: ell(m, x, 66, 5.0, 7.6), outline=OU, ol=0.8)
        p.add(L2, lambda m, x=x, s=s: ell(m, x + s * 0.9, 66.5, 2.4, 4.6))
        p.add(M2, lambda m, x=x, s=s: poly(m, [(x + s * 1.0, 63.4), (x + s * 1.9, 65.4), (x + s * 1.0, 67.6)]))

    # 鼻
    p.add(M2, lambda m: poly(m, [(62.6, 75.6), (64.9, 74.6), (65.5, 77.2), (63.2, 77.8)]))
    p.add(WH, lambda m: poly(m, [(62.4, 75.2), (64.3, 74.4), (64.7, 75.2), (62.8, 75.8)]))
    return p


def blush_part():
    p = Part('face_blush', fixed=True)
    for s in (-1, 1):
        p.add(C_BLUSH, lambda m, s=s: ell(m, 64 + s * 23.0, 76.5, 6.4, 3.4), alpha=64)
        p.add(C_BLUSH, lambda m, s=s: ell(m, 64 + s * 22.6, 76.0, 3.6, 1.9), alpha=48)
        for dx, dy in [(-2.2, -1.0), (0.2, 0.8), (2.2, -0.6)]:
            p.add('#a24a37', lambda m, s=s, dx=dx, dy=dy: ell(m, 64 + s * 24.0 + dx, 76.4 + dy, 0.65, 0.65), alpha=140)
    return p


# ================= 眼 =================
EYE = {
    'round':   dict(w=11.2, h=9.2, lift=0.0, tail=2.0, ir=6.8),
    'almond':  dict(w=12.0, h=7.8, lift=-1.2, tail=2.6, ir=6.6),
    'phoenix': dict(w=12.4, h=6.2, lift=-2.8, tail=3.4, ir=6.1),
    'droop':   dict(w=11.6, h=7.6, lift=1.8, tail=1.6, ir=6.5),
    'slim':    dict(w=12.2, h=5.4, lift=-0.8, tail=2.2, ir=5.6),
    'star':    dict(w=11.4, h=9.6, lift=0.6, tail=2.2, ir=7.0),
}


def eye_parts(key):
    e = EYE[key]
    w, h, lift, tail, ir = e['w'], e['h'], e['lift'], e['tail'], e['ir']
    ir = min(ir, h * 0.92)
    scl = Part('eye_%s_sclera' % key, fixed=True)
    iris = Part('eye_%s_iris' % key, tint='eye')
    lash = Part('eye_%s_lash' % key, fixed=True)

    for s in (-1, 1):
        cx, cy = 64 + s * EYE_DX, EYE_CY
        inx, iny = cx - s * w, cy + 1.2
        outx, outy = cx + s * w, cy - lift
        up = bez([(inx, iny), (cx - s * w * 0.45, cy - h * 1.32),
                  (cx + s * w * 0.50, cy - h * 1.40), (outx, outy)], 24)
        lo = bez([(outx, outy), (cx + s * w * 0.55, cy + h * 0.92),
                  (cx - s * w * 0.45, cy + h * 0.86), (inx, iny)], 24)
        almond = up + lo

        scl.add(C_SCLERA, lambda m, a=almond: poly(m, a))
        bm = M()
        poly(bm, up + [(x, y + 2.6) for x, y in up[::-1]])
        scl.add(C_SCLERA_SH, lambda m, bm=bm: m.paste(255, (0, 0), bm))
        scl.add(C_LID, lambda m, lo=lo: poly(m, [(x, y) for x, y in lo] + [(x, y + 1.0) for x, y in lo[::-1]]))
        scl.add(C_LID_SH, lambda m, lo=lo: poly(m, [(x, y + 1.1) for x, y in lo[5:-6]] + [(x, y + 2.0) for x, y in lo[5:-6][::-1]]),
                alpha=45)

        icx, icy = cx - s * 0.7, cy - 0.3
        iris.add(M1, lambda m: ell(m, icx, icy, ir + 0.5, ir + 0.6))
        iris.add(WH, lambda m: ell(m, icx, icy, ir - 0.9, ir - 0.8))
        iris.add(L3, lambda m: ell(m, icx, icy + ir * 0.42, ir * 0.60, ir * 0.28))
        iris.add('#0e0e0e', lambda m: ell(m, icx, icy - 0.3, 3.7, 4.1))
        iris.add('#ffffff', lambda m: poly(m, [(icx - 4.6, icy - 4.4), (icx - 2.0, icy - 5.0),
                                               (icx - 1.4, icy - 2.4), (icx - 4.0, icy - 2.0)]))
        iris.add('#ffffff', lambda m: ell(m, icx + 3.6, icy + 2.8, 1.2, 1.2))
        if key == 'star':
            iris.add('#ffffff', lambda m: ell(m, icx + 2.2, icy - 3.8, 0.95, 0.95))

        def lash_fn(m, up=up, s=s, outx=outx, outy=outy):
            top = [(x, y - 1.2) for x, y in up]
            bot = [(x, y + 2.3) for x, y in up]
            poly(m, top + bot[::-1])
            poly(m, [(outx - s * 0.5, outy - 1.0), (outx + s * tail, outy - tail * 0.9),
                     (outx + s * (tail - 0.9), outy + 1.2), (outx - s * 0.9, outy + 1.5)])
            ell(m, up[0][0] + s * 0.5, up[0][1] + 0.5, 0.9, 0.9)
        lash.add(C_LASH, lash_fn)
        lash.add('#ab7364', lambda m, up=up: poly(
            m, [(x, y - 2.4) for x, y in up[5:-7]] + [(x, y - 1.9) for x, y in up[5:-7][::-1]]), alpha=160)
    return scl, iris, lash


# ================= 眉 =================
BROW = {
    'natural': dict(w=9.8, y=46.0, arch=2.6, th=2.4, tilt=0.0),
    'thin':    dict(w=10.0, y=45.0, arch=3.2, th=2.0, tilt=-0.8),
    'straight': dict(w=9.6, y=46.6, arch=0.7, th=2.0, tilt=0.5),
    'sword':   dict(w=10.4, y=45.8, arch=1.2, th=2.2, tilt=-1.8),
    'thick':   dict(w=10.2, y=46.8, arch=2.0, th=3.2, tilt=0.3),
}


def brow_part(key):
    b = BROW[key]
    p = Part('brow_' + key, tint='brow')
    for s in (-1, 1):
        cx = 64 + s * EYE_DX

        def fn(m, s=s, cx=cx, b=b):
            x0, x1 = cx - s * b['w'], cx + s * b['w'] * 0.94
            sp = bez([(x0, b['y'] + 1.2), (cx - s * b['w'] * 0.4, b['y'] - b['arch']),
                      (cx + s * b['w'] * 0.35, b['y'] - b['arch'] * 0.85 + b['tilt']),
                      (x1, b['y'] + b['tilt'] * 1.4)], 22)
            top, bot = [], []
            for i, (x, y) in enumerate(sp):
                t = i / (len(sp) - 1)
                th = b['th'] * (1.25 - 0.6 * t)
                if t > 0.78:
                    th *= max(0.15, 1 - (t - 0.78) / 0.22)
                top.append((x, y - th / 2))
                bot.append((x, y + th / 2))
            poly(m, top + bot[::-1])
        p.add(OU, fn)

        def core(m, s=s, cx=cx, b=b):
            sp = bez([(cx - s * b['w'] * 0.85, b['y'] + 0.7),
                      (cx - s * b['w'] * 0.35, b['y'] - b['arch'] * 0.8),
                      (cx + s * b['w'] * 0.3, b['y'] - b['arch'] * 0.65 + b['tilt']),
                      (cx + s * b['w'] * 0.7, b['y'] + b['tilt'] * 1.1)], 18)
            poly(m, [(x, y - b['th'] * 0.16) for x, y in sp] + [(x, y + b['th'] * 0.1) for x, y in sp[::-1]])
        p.add(D1, core)
    return p


# ================= 嘴 =================
def mouth_part(key):
    p = Part('mouth_' + key, fixed=True)
    cx, cy = 64.0, 85.0
    if key == 'smile':
        c = bez([(cx - 6.0, cy - 1.4), (cx - 2.8, cy + 3.4), (cx + 2.8, cy + 3.4), (cx + 6.0, cy - 1.4)], 24)
        shape = [(x, y - 0.7) for x, y in c] + [(x, y + 1.4) for x, y in c[::-1]]
        m = M(); poly(m, shape)
        p.raw(dil(m, 0.9), OU)
        p.raw(m, OU)
        lip = M()
        poly(lip, [(x, y + 0.6) for x, y in c] + [(x, y + 1.2) for x, y in c[::-1]])
        p.raw(lip, C_LIP)
    elif key == 'open':
        up = bez([(cx - 6.4, cy - 1.0), (cx - 3.0, cy + 1.6), (cx + 3.0, cy + 1.6), (cx + 6.4, cy - 1.0)], 22)
        lo = bez([(cx + 6.4, cy - 1.0), (cx + 4.0, cy + 7.4), (cx - 4.0, cy + 7.4), (cx - 6.4, cy - 1.0)], 22)
        outer = up + lo
        m = M(); poly(m, outer)
        p.raw(dil(m, 0.9), OU)
        p.raw(m, C_MOUTH)
        # 上齿
        teeth = M()
        poly(teeth, up + [(x, y + 2.6) for x, y in up[::-1]])
        p.raw(inter(teeth, ero(m, 1.0)), C_TEETH)
        # 舌
        t = M(); ell(t, cx, cy + 5.0, 3.4, 1.9)
        p.raw(inter(t, m), C_TONGUE)
        # 下唇内阴影
        d = M()
        poly(d, [(x, y - 1.4) for x, y in lo] + [(x, y) for x, y in lo[::-1]])
        p.raw(inter(d, m), '#5a2222')
    elif key == 'tight':
        c = bez([(cx - 5.4, cy + 0.4), (cx - 2.4, cy + 1.8), (cx + 2.4, cy + 1.8), (cx + 5.4, cy + 0.4)], 20)
        shape = [(x, y - 0.6) for x, y in c] + [(x, y + 1.3) for x, y in c[::-1]]
        m = M(); poly(m, shape)
        p.raw(dil(m, 0.9), OU)
        p.raw(m, OU)
        lip = M(); poly(lip, [(x, y + 0.4) for x, y in c] + [(x, y + 0.9) for x, y in c[::-1]])
        p.raw(lip, C_LIP)
    elif key == 'fang':
        up = bez([(cx - 6.0, cy - 1.0), (cx - 2.8, cy + 2.0), (cx + 2.8, cy + 2.0), (cx + 6.0, cy + 0.2)], 20)
        lo = bez([(cx + 6.0, cy + 0.2), (cx + 3.6, cy + 6.2), (cx - 3.6, cy + 6.2), (cx - 6.0, cy - 1.0)], 20)
        m = M(); poly(m, up + lo)
        p.raw(dil(m, 0.9), OU)
        p.raw(m, C_MOUTH)
        t = M()
        poly(t, [(cx + 0.2, cy - 0.4), (cx + 2.6, cy - 0.4), (cx + 2.4, cy + 3.6), (cx + 1.0, cy + 2.9)])
        p.raw(inter(t, m), C_TEETH)
    else:
        m = M(); ell(m, cx, cy + 1.0, 3.4, 2.8)
        p.raw(dil(m, 0.9), OU)
        p.raw(m, '#a95b57')
        hl = M(); ell(hl, cx - 0.4, cy + 0.1, 1.3, 0.7)
        p.raw(hl, '#dc948c')
    return p


# ================= 身体 =================
def body_part():
    p = Part('body_school', fixed=True)
    coat = M()
    poly(coat, [(64 - 14, 101), (64 - 24, 104), (64 - 37, 112), (64 - 45, 128),
                (64 + 45, 128), (64 + 37, 112), (64 + 24, 104), (64 + 14, 101)])
    p.raw(dil(coat, 1.0), OU)
    p.raw(coat, C_COAT)
    m = M()
    poly(m, [(64 - 35, 113), (64 - 24, 105), (64 - 14, 102), (64 - 19, 106), (64 - 29, 115)])
    p.raw(inter(m, coat), C_COAT_L)

    shirt = M()
    poly(shirt, [(64 - 12, 100), (64 - 17, 104), (64 - 22, 128), (64 + 22, 128), (64 + 17, 104), (64 + 12, 100)])
    p.raw(shirt, C_SHIRT)
    m = M()
    poly(m, [(64 + 8, 108), (64 + 20, 128), (64 + 11, 128)])
    p.raw(inter(m, shirt), C_SHIRT_SH)
    # 领口 V（露一点脖子）
    m = M()
    poly(m, [(64 - 6.4, 100), (64, 107), (64 + 6.4, 100), (64 + 4.2, 99), (64, 104), (64 - 4.2, 99)])
    p.raw(m, '#e8d3be')
    # 翻领
    for s in (-1, 1):
        flap = M()
        poly(flap, [(64 + s * 2.2, 100.5), (64 + s * 12.5, 101.5), (64 + s * 10.2, 108.5), (64 + s * 1.4, 107.0)])
        p.raw(flap, C_SHIRT)
        m = M()
        poly(m, [(64 + s * 8.8, 101.6), (64 + s * 12.0, 101.8), (64 + s * 10.4, 107.6), (64 + s * 7.6, 107.0)])
        p.raw(inter(m, flap), C_SHIRT_SH)
        p.add(C_SHIRT_LN, lambda m, s=s: poly(
            m, [(64 + s * 12.4, 101.5), (64 + s * 12.9, 101.6), (64 + s * 10.6, 108.5), (64 + s * 10.1, 108.3)]),
            alpha=170)
    # 门襟 + 扣子
    p.add(C_SHIRT_LN, lambda m: poly(m, [(63.6, 110), (64.5, 110), (64.5, 128), (63.6, 128)]), alpha=150)
    for y in (114.0, 121.0):
        p.add('#b6c0ce', lambda m, y=y: ell(m, 64.05, y, 1.1, 1.1))
    # 背包带
    strap = M()
    poly(strap, [(64 + 9, 99), (64 + 18.5, 99), (64 + 23.5, 128), (64 + 13.5, 128)])
    p.raw(dil(strap, 0.9), OU)
    p.raw(strap, C_STRAP)
    m = M()
    poly(m, [(64 + 10.4, 100), (64 + 13.6, 100), (64 + 17.2, 128), (64 + 13.6, 128)])
    p.raw(inter(m, strap), C_STRAP_L)
    return p


# ================= 头发 =================
def hair_side():
    """短发三七分：圆颅 + 平滑发际线 + 若干缕独立发束"""
    p = Part('hair_side', tint='hair')
    outer = [(21, 60), (21, 48), (23, 36), (27, 25), (34, 17), (43, 11), (54, 7), (65, 7),
             (76, 10), (86, 16), (93, 25), (98, 36), (101, 47), (102, 60)]
    hairline = [(24, 58), (27, 51), (31, 47), (36, 45), (41, 44), (46, 44), (51, 45),
                (56, 44), (61, 45), (66, 44), (70, 42), (73, 42), (76, 41),
                (80, 40), (85, 42), (89, 44), (94, 48), (98, 52), (100, 58)]
    cap = M()
    poly(cap, outer + hairline[::-1])
    p.raw(dil(cap, 1.0), OU)
    p.raw(cap, WH)

    # 后脑暗面
    m = M()
    ell(m, 78, 30, 32, 24)
    p.raw(inter(m, cap), L2, 130)

    # 发束：每缕带描边，压出层次
    locks = [
        ([(58, 22), (45, 34), (34, 43), (26, 49)], 13.0, 2.4),
        ([(70, 18), (62, 30), (52, 39), (44, 44)], 8.0, 1.6),
        ([(78, 31), (84, 37), (90, 41), (96, 45)], 9.0, 2.0),
    ]
    for pts, w0, w1 in locks:
        m = M(); poly(m, lock(pts, w0, w1))
        p.raw(dil(m, 0.75), '#5c5c5c')
        p.raw(m, WH)
        # 束内一道高光
        m2 = M(); poly(m2, lock([(pts[0][0] - 1.5, pts[0][1] + 2), (pts[1][0] - 1.0, pts[1][1] + 1),
                                 (pts[2][0] - 0.5, pts[2][1]), (pts[3][0], pts[3][1])], 1.5, 0.4))
        p.raw(inter(m2, m), L3)

    # 发际线阴影（刘海压在额头上的一圈暗）
    m = M()
    band(m, lambda y: 20, lambda y: 104, 20, 24)

    # 呆毛、鬓角
    for pts, w0, w1 in [
        ([(42, 14), (37, 6), (31, 2), (27, 4)], 5.0, 0.6),
        ([(27, 45), (25, 52), (25, 60), (27, 66)], 6.0, 1.4),
        ([(97, 45), (99, 51), (99, 58), (97, 63)], 4.6, 1.2),
    ]:
        m = M(); poly(m, lock(pts, w0, w1))
        p.raw(dil(m, 0.85), OU)
        p.raw(m, WH)
    return p


def hair_twin():
    back = Part('hair_twin_back', tint='hair')
    front = Part('hair_twin_front', tint='hair')

    sk = M()
    ell(sk, 64, 42, 39, 36)
    back.raw(dil(sk, 1.0), OU)
    back.raw(sk, WH)

    for s in (-1, 1):
        tm = M()
        poly(tm, lock([(64 + s * 27, 34), (64 + s * 50, 46), (64 + s * 53, 84), (64 + s * 43, 122)], 24, 9))
        back.raw(dil(tm, 1.0), OU)
        back.raw(tm, WH)
        for i in range(3):
            m = M()
            poly(m, lock([(64 + s * 33 + s * i * 2, 44 + i * 5), (64 + s * 48, 62 + i * 8),
                          (64 + s * 49, 92 + i * 5), (64 + s * 43, 112)], 1.9, 0.55))
            back.raw(inter(m, tm), L1)
        m = M()
        poly(m, lock([(64 + s * 36, 40), (64 + s * 45, 56), (64 + s * 46, 80), (64 + s * 42, 102)], 1.5, 0.5))
        back.raw(inter(m, tm), L3, 170)
        # 发圈
        m = M()
        ell(m, 64 + s * 33, 40, 4.6, 3.4)
        back.raw(inter(m, tm), M1)

    outer = [(15, 66), (15, 48), (18, 32), (25, 20), (35, 11), (47, 5), (59, 3), (69, 4),
             (81, 9), (90, 18), (96, 31), (99, 46), (99, 66)]
    hairline = [(96, 60), (93, 50), (89, 43), (85, 41), (80, 44), (75, 41), (70, 36),
                (66, 34), (64, 31),
                (62, 34), (58, 38), (53, 42), (47, 44), (42, 41), (37, 45), (32, 50), (29, 58)]
    cap = M()
    poly(cap, outer + hairline)
    front.raw(dil(cap, 1.0), OU)
    front.raw(cap, WH)

    # 两侧分缕（带描边）
    for pts, w0, w1 in [
        ([(63, 14), (54, 24), (43, 32), (30, 41)], 9.0, 2.0),
        ([(66, 14), (76, 24), (87, 32), (99, 41)], 9.0, 2.0),
        ([(62, 20), (56, 30), (49, 38), (42, 43)], 4.6, 1.2),
        ([(67, 20), (73, 30), (80, 38), (87, 43)], 4.6, 1.2),
    ]:
        m = M(); poly(m, lock(pts, w0, w1))
        front.raw(dil(m, 0.75), '#5c5c5c')
        front.raw(m, WH)
        m2 = M(); poly(m2, lock([(pts[0][0], pts[0][1] + 2), (pts[1][0], pts[1][1]),
                                 (pts[2][0], pts[2][1]), (pts[3][0], pts[3][1])], 1.4, 0.4))
        front.raw(inter(m2, m), L3)
    # 贴脸两缕
    for s in (-1, 1):
        m = M()
        poly(m, lock([(64 + s * 32, 42), (64 + s * 36, 56), (64 + s * 35, 72), (64 + s * 31, 82)], 8.0, 1.8))
        front.raw(dil(m, 0.85), OU)
        front.raw(m, WH)
    return back, front


def hair_long_back():
    """中长直发：后发从头顶包到胸口"""
    p = Part('hair_long_back', tint='hair')
    m = M()
    poly(m, [(19, 40), (21, 26), (30, 14), (45, 7), (64, 5), (83, 7), (98, 14), (107, 26),
             (109, 40), (111, 96), (113, 128), (15, 128), (17, 96)])
    p.raw(dil(m, 1.0), OU)
    p.raw(m, WH)
    # 右侧暗面
    m2 = M()
    poly(m2, [(98, 30), (109, 40), (111, 96), (113, 128), (92, 128), (92, 60)])
    p.raw(inter(m2, m), L2)
    # 发丝凹槽
    for pts, w0, w1 in [
        ([(52, 8), (47, 40), (44, 80), (42, 124)], 3.4, 2.2),
        ([(70, 8), (72, 40), (73, 80), (74, 124)], 3.0, 2.0),
        ([(86, 12), (88, 46), (89, 86), (90, 124)], 2.4, 1.6),
        ([(34, 16), (32, 50), (30, 88), (29, 124)], 2.0, 1.2),
    ]:
        mm = M(); poly(mm, lock(pts, w0, w1))
        p.raw(inter(mm, m), L1)
    # 高光
    for pts, w in [
        ([(44, 14), (41, 46), (40, 78), (39, 104)], 1.8),
        ([(58, 10), (56, 40), (55, 70), (54, 96)], 1.4),
    ]:
        mm = M(); poly(mm, lock(pts, w, 0.5))
        p.raw(inter(mm, m), L3, 180)
    return p


def hair_buzz():
    """寸头：贴头皮的短发盖"""
    p = Part('hair_buzz', tint='hair')
    outer = [(21, 60), (21, 48), (23, 36), (27, 25), (34, 17), (43, 11), (54, 7), (65, 7),
             (76, 10), (86, 16), (93, 25), (98, 36), (101, 47), (102, 60)]
    hairline = [(24, 52), (28, 43), (33, 37), (40, 33), (48, 31), (56, 30), (64, 29),
                (72, 30), (80, 32), (87, 36), (93, 42), (97, 49), (100, 55)]
    cap = M()
    poly(cap, outer + hairline[::-1])
    p.raw(dil(cap, 1.0), OU)
    p.raw(cap, M2)
    # 顶部亮、两侧暗
    m = M()
    poly(m, [(30, 46), (36, 26), (58, 12), (70, 12), (48, 28), (40, 44)])
    p.raw(inter(m, cap), L1, 120)
    m = M()
    poly(m, [(92, 44), (98, 36), (101, 47), (102, 60), (94, 60), (93, 48)])
    p.raw(inter(m, cap), M1, 90)
    # 发际线上的短茬
    for x in range(30, 100, 7):
        p.add(OU, lambda m, x=x: ell(m, x, 30 + abs(x - 64) * 0.22, 1.4, 1.0), alpha=110)
    return p


# ================= 预览 =================
TINT = {
    'skin': (243, 220, 192),
    'hair': (58, 41, 32),
    'brow': (54, 38, 29),
    'eye': (96, 62, 40),
}


def tinted(img, key):
    if key not in TINT:
        return img
    flat = Image.new('RGBA', img.size, TINT[key] + (255,))
    rgb = ImageChops.multiply(img.convert('RGB'), flat.convert('RGB')).convert('RGBA')
    rgb.putalpha(img.getchannel('A'))
    return rgb


HAIR = {
    'side': (['hair_side'], []),
    'twin': (['hair_twin_back', 'hair_twin_front'], ['hair_twin_back']),
    'long': (['hair_long_back', 'hair_twin_front'], ['hair_long_back']),
    'buzz': (['hair_buzz'], []),
}


def compose(cfg, imgs):
    order = []
    hair_key = cfg.get('hair', 'side')
    fronts, backs = HAIR[hair_key]
    for n in backs:
        order.append((n, 'hair'))
    order += [('face_' + cfg['face'], 'skin'), ('face_blush', None),
              ('eye_%s_sclera' % cfg['eye'], None), ('eye_%s_iris' % cfg['eye'], 'eye'),
              ('eye_%s_lash' % cfg['eye'], None), ('mouth_' + cfg['mouth'], None),
              ('brow_' + cfg['brow'], 'brow'), ('body_school', None)]
    for n in fronts:
        if n not in backs:
            order.append((n, 'hair'))
    out = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    for name, key in order:
        if name in imgs:
            out.alpha_composite(tinted(imgs[name], key) if key else imgs[name])
    return out


def main():
    imgs = {}
    for shape in FACE_TBL:
        imgs['face_' + shape] = face_part(shape).save()
    imgs['face_blush'] = blush_part().save()
    for key in EYE:
        a, b, c = eye_parts(key)
        imgs['eye_%s_sclera' % key] = a.save()
        imgs['eye_%s_iris' % key] = b.save()
        imgs['eye_%s_lash' % key] = c.save()
    for key in BROW:
        imgs['brow_' + key] = brow_part(key).save()
    for key in ('smile', 'open', 'tight', 'fang', 'pout'):
        imgs['mouth_' + key] = mouth_part(key).save()
    imgs['body_school'] = body_part().save()
    imgs['hair_side'] = hair_side().save()
    b, f = hair_twin()
    imgs['hair_twin_back'] = b.save()
    imgs['hair_twin_front'] = f.save()
    imgs['hair_long_back'] = hair_long_back().save()
    imgs['hair_buzz'] = hair_buzz().save()

    def prev(cfg, name):
        img = compose(cfg, imgs)
        bg = Image.new('RGBA', (SIZE, SIZE), (16, 20, 28, 255))
        bg.alpha_composite(img)
        bg.resize((SIZE * 4, SIZE * 4), Image.NEAREST).save(os.path.join(OUT, name))

    prev(dict(face='round', eye='round', brow='natural', mouth='open', hair='side'), '_p_boy.png')
    prev(dict(face='pointed', eye='phoenix', brow='thin', mouth='open', hair='twin'), '_p_girl.png')
    prev(dict(face='oval', eye='almond', brow='natural', mouth='smile', hair='long'), '_p_long.png')
    prev(dict(face='square', eye='droop', brow='thick', mouth='tight', hair='buzz'), '_p_buzz.png')
    print('ok')


if __name__ == '__main__':
    main()
