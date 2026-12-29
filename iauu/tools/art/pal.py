"""像素美术基础库：调色板 / 画布 / 噪声 / 描边。所有尺寸按 1 像素 = 1 个设备像素生成，
游戏里再用最近邻放大，保证像素对齐。"""
from PIL import Image, ImageDraw
import math
import random


# ============================ 调色板 ============================
def C(h):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


def mix(a, b, t):
    return (int(a[0] + (b[0] - a[0]) * t), int(a[1] + (b[1] - a[1]) * t),
            int(a[2] + (b[2] - a[2]) * t), 255)


def shade(c, f):
    return (max(0, min(255, int(c[0] * f))), max(0, min(255, int(c[1] * f))),
            max(0, min(255, int(c[2] * f))), c[3] if len(c) > 3 else 255)


def hue(c, hshift=0.0, s=1.0, v=1.0):
    r, g, b = c[0] / 255, c[1] / 255, c[2] / 255
    mx, mn = max(r, g, b), min(r, g, b)
    l = (mx + mn) / 2
    if mx == mn:
        hh = 0
    elif mx == r:
        hh = (60 * ((g - b) / (mx - mn)) + 360) % 360
    elif mx == g:
        hh = 60 * ((b - r) / (mx - mn)) + 120
    else:
        hh = 60 * ((r - g) / (mx - mn)) + 240
    ss = 0 if l in (0, 1) else (mx - mn) / (1 - abs(2 * l - 1))
    hh = (hh + hshift) % 360
    ss = min(1, ss * s)
    l = min(1, max(0, l * v))
    cc = (1 - abs(2 * l - 1)) * ss
    x = cc * (1 - abs((hh / 60) % 2 - 1))
    m = l - cc / 2
    if hh < 60:
        rgb = (cc, x, 0)
    elif hh < 120:
        rgb = (x, cc, 0)
    elif hh < 180:
        rgb = (0, cc, x)
    elif hh < 240:
        rgb = (0, x, cc)
    elif hh < 300:
        rgb = (x, 0, cc)
    else:
        rgb = (cc, 0, x)
    return (int((rgb[0] + m) * 255), int((rgb[1] + m) * 255), int((rgb[2] + m) * 255), c[3] if len(c) > 3 else 255)


# 草地
G_DEEP = C("2f4a26"); G_DARK = C("4c7a36"); G_BASE = C("5f9040"); G_LIGHT = C("7aac52")
G_HL = C("93c064"); G_DRY = C("8a9a48")
# 泥土 / 小路
D_DEEP = C("6b4a2c"); D_DARK = C("8a6138"); D_BASE = C("a87b4a"); D_LIGHT = C("c1935c"); D_HL = C("d3a870")
# 石板
S_DARK = C("5f676d"); S_BASE = C("828c92"); S_LIGHT = C("a3adb2"); S_HL = C("c0c9cd")
# 水
W_DEEP = C("1d4763"); W_DARK = C("2b6485"); W_BASE = C("3d84a8"); W_LIGHT = C("63a8c8"); W_FOAM = C("c8e6f0")
# 木头
W_DEEP = W_DEEP; WD_DEEP = C("4a2f1c"); WD_DARK = C("6b4225"); WD_BASE = C("8a5732"); WD_LIGHT = C("a97449"); WD_HL = C("c69263")
# 屋顶 / 砖
R_DARK = C("5e3327"); R_BASE = C("8a4a34"); R_LIGHT = C("a85c40"); R_HL = C("c27452")
TILE_DARK = C("3d4b53"); TILE_BASE = C("56686f"); TILE_LIGHT = C("6f848b")
# 墙
P_DARK = C("b9ab8e"); P_BASE = C("ded0b0"); P_LIGHT = C("f0e6cc")
# 树叶
L_DEEP = C("23451f"); L_DARK = C("2f5d28"); L_BASE = C("3f7a33"); L_LIGHT = C("5aa044"); L_HL = C("78bf58")
# 朱漆 / 金 / 灯
RED_D = C("6d2318"); RED_B = C("a4341f"); RED_L = C("c9503a")
GOLD_D = C("8a6a2a"); GOLD = C("c9a44b"); GOLD_L = C("e8cd7c")
INK = C("241c18"); INK_SOFT = C("3b2d26")
LANTERN = C("e8613c"); LANTERN_L = C("f8a173")
# UI
UI_BG = C("1a1512"); UI_PANEL = C("2c2318"); UI_WOOD = C("6b4a2e"); UI_WOOD_L = C("8f6540")
UI_CREAM = C("f2e4c4"); UI_TEXT = C("f6ecd4"); UI_DIM = C("b9a887")
UI_GOLD = C("d8b35a")
SKY_TOP = C("3a6ea8"); SKY_LOW = C("8fc4dd")
WHITE = (255, 255, 255, 255); CLEAR = (0, 0, 0, 0)


# ============================ 画布 ============================
class Canvas:
    def __init__(self, w, h, fill=CLEAR):
        self.w = w
        self.h = h
        self.im = Image.new("RGBA", (w, h), fill)
        self.px = self.im.load()

    def set(self, x, y, c):
        if c is None:
            return
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[x, y] = c if len(c) == 4 else (c[0], c[1], c[2], 255)

    def get(self, x, y):
        if 0 <= x < self.w and 0 <= y < self.h:
            return self.px[x, y]
        return CLEAR

    def alpha_at(self, x, y):
        return self.get(x, y)[3]

    def rect(self, x, y, w, h, c):
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                self.set(xx, yy, c)

    def frame(self, x, y, w, h, c):
        for xx in range(x, x + w):
            self.set(xx, y, c); self.set(xx, y + h - 1, c)
        for yy in range(y, y + h):
            self.set(x, yy, c); self.set(x + w - 1, yy, c)

    def rrect(self, x, y, w, h, r, c):
        """圆角矩形（像素化 8 向圆角）"""
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                dx = min(xx - x, x + w - 1 - xx)
                dy = min(yy - y, y + h - 1 - yy)
                if dx + dy < r:
                    continue
                self.set(xx, yy, c)

    def ell(self, cx, cy, rx, ry, c):
        for yy in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for xx in range(int(cx - rx) - 1, int(cx + rx) + 2):
                dx = (xx + 0.5 - cx) / max(rx, 0.001)
                dy = (yy + 0.5 - cy) / max(ry, 0.001)
                if dx * dx + dy * dy <= 1.0:
                    self.set(xx, yy, c)

    def line(self, x0, y0, x1, y1, c):
        x0, y0, x1, y1 = int(x0), int(y0), int(x1), int(y1)
        dx, dy = abs(x1 - x0), abs(y1 - y0)
        sx = 1 if x0 < x1 else -1
        sy = 1 if y0 < y1 else -1
        err = dx - dy
        while True:
            self.set(x0, y0, c)
            if x0 == x1 and y0 == y1:
                break
            e2 = 2 * err
            if e2 > -dy:
                err -= dy; x0 += sx
            if e2 < dx:
                err += dx; y0 += sy

    def blit(self, other, ox, oy):
        if isinstance(other, Canvas):
            other = other.im
        self.im.alpha_composite(other, (ox, oy))
        self.px = self.im.load()

    def mask_alpha(self):
        w, h = self.im.size
        a = self.im.getchannel("A")
        return [[a.getpixel((x, y)) > 0 for x in range(w)] for y in range(h)]

    def save(self, path):
        self.im.save(path)

    def copy(self):
        c = Canvas(self.w, self.h)
        c.im = self.im.copy()
        c.px = c.im.load()
        return c


# ============================ 噪声 ============================
def make_value_noise(seed, period=4, cell=4):
    """可平铺平滑噪声：period 个格子，返回 (fn(u,v)->0..1) 以像素为单位循环 cell*period"""
    rng = random.Random(seed)
    grid = [[rng.random() for _ in range(period)] for _ in range(period)]
    span = period * cell

    def f(x, y):
        u = (x % span) / cell
        v = (y % span) / cell
        x0 = int(u); y0 = int(v)
        fx = u - x0; fy = v - y0
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
        x1 = (x0 + 1) % period; y1 = (y0 + 1) % period
        a = grid[y0][x0]; b = grid[y0][x1]; c = grid[y1][x0]; d = grid[y1][x1]
        return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy
    return f


def hash2(x, y, seed=0):
    n = (x * 374761393 + y * 668265263 + seed * 1442695040) & 0xFFFFFFFF
    n = (n ^ (n >> 13)) * 1274126177 & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFFFF) / 0xFFFFFF


def rnd(rng, a, b):
    return a + rng.random() * (b - a)


def jitter(c, rng, amt=0.07):
    f = 1.0 + rng.uniform(-amt, amt)
    return shade(c, f)


# ---------- 像素字体（用于美术里的拉丁/数字，中文交给 HTML 层） ----------
FONT_3X5 = {}


def text3x5(cv, x, y, s, c, sp=1):
    glyphs = {
        "0": ["111", "101", "101", "101", "111"], "1": ["010", "110", "010", "010", "111"],
        "2": ["111", "001", "111", "100", "111"], "3": ["111", "001", "111", "001", "111"],
        "4": ["101", "101", "111", "001", "001"], "5": ["111", "100", "111", "001", "111"],
        "6": ["111", "100", "111", "101", "111"], "7": ["111", "001", "010", "010", "010"],
        "8": ["111", "101", "111", "101", "111"], "9": ["111", "101", "111", "001", "111"],
        "A": ["010", "101", "111", "101", "101"], "B": ["110", "101", "110", "101", "110"],
        "C": ["011", "100", "100", "100", "011"], "D": ["110", "101", "101", "101", "110"],
        "E": ["111", "100", "110", "100", "111"], "F": ["111", "100", "110", "100", "100"],
        "G": ["011", "100", "101", "101", "011"], "H": ["101", "101", "111", "101", "101"],
        "I": ["111", "010", "010", "010", "111"], "J": ["001", "001", "001", "101", "010"],
        "K": ["101", "101", "110", "101", "101"], "L": ["100", "100", "100", "100", "111"],
        "M": ["101", "111", "111", "101", "101"], "N": ["101", "111", "111", "111", "101"],
        "O": ["010", "101", "101", "101", "010"], "P": ["110", "101", "110", "100", "100"],
        "Q": ["010", "101", "101", "111", "011"], "R": ["110", "101", "110", "101", "101"],
        "S": ["011", "100", "010", "001", "110"], "T": ["111", "010", "010", "010", "010"],
        "U": ["101", "101", "101", "101", "111"], "V": ["101", "101", "101", "101", "010"],
        "W": ["101", "101", "111", "111", "101"], "X": ["101", "101", "010", "101", "101"],
        "Y": ["101", "101", "010", "010", "010"], "Z": ["111", "001", "010", "100", "111"],
        " ": ["000", "000", "000", "000", "000"], "-": ["000", "000", "111", "000", "000"],
        ".": ["000", "000", "000", "000", "010"], "·": ["000", "000", "010", "000", "000"],
    }
    cx = x
    for ch in s:
        g = glyphs.get(ch.upper())
        if g:
            for yy in range(5):
                for xx in range(3):
                    if g[yy][xx] == "1":
                        cv.set(cx + xx, y + yy, c)
        cx += 3 + sp
    return cx
