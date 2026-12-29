"""16×32 分层角色：body / pants / shirt / arm / sleeve / hair / hat 各自一张 144×96 图集
（3 行 = 下/上/侧，9 列 = 1 帧站立 + 8 帧行走；朝左用水平翻转）。

灰阶层（裤/衣/袖/发/帽）在运行时按调色板 multiply 上色，所以一套素材能出任意配色；
皮肤层按 6 种肤色各出一套（脸、耳、颈、腿与手都在这个层里）。
"""
import json
import math
import os
from PIL import Image

from pal import Canvas, C, mix, shade, CLEAR

FW, FH, COLS, ROWS = 16, 32, 9, 3
DOWN, UP, SIDE = 0, 1, 2

# 行走相位：0 站立，1..8 为一个完整步频（左右各一步）
LIFT_L = [0, 0, 1, 1, 0, 0, 0, 0, 0]
LIFT_R = [0, 0, 0, 0, 0, 0, 1, 1, 0]
BOB = [0, 0, 1, 1, 0, 0, 1, 1, 0]
STRIDE = [0, 0, 1, 2, 0, 0, -1, -2, 0]


def G(v):
    g = max(0, min(255, int(255 * v)))
    return (g, g, g, 255)


W0, W1, W2, W3, W4 = G(1.0), G(0.90), G(0.78), G(0.60), G(0.34)
SKINS = [
    ("杏白", "#f2d3ba"), ("暖米", "#e8bf9c"), ("小麦", "#d9a375"),
    ("蜜色", "#c58a5c"), ("褐肤", "#a06b46"), ("深褐", "#7d5436"),
]


def skin_ramp(hexcol):
    base = C(hexcol)
    dark = mix(base, C("6d3f2a"), 0.20)
    line = mix(base, C("4a2a1c"), 0.42)
    hi = mix(base, (255, 255, 255, 255), 0.18)
    return dict(base=base, dark=dark, line=line, hi=hi)


# ============================ 通用绘制工具 ============================
def box(cv, x0, y0, x1, y1, c):
    cv.rect(x0, y0, x1 - x0 + 1, y1 - y0 + 1, c)


def px(cv, x, y, c):
    cv.set(x, y, c)


def shade_col(cv, x0, y0, x1, y1, base, dark, line, right=True, bottom=True, top_hi=None):
    """块状着色：右/下各 1px 暗边，左上 1px 亮边"""
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            c = base
            if right and x == x1:
                c = dark
            if bottom and y == y1:
                c = dark
            if top_hi and (y == y0 or x == x0):
                c = top_hi
            cv.set(x, y, c)


# ============================ 各层绘制 ============================
class Painter:
    def __init__(self, cv):
        self.cv = cv

    # ---------- 身体（肤色） ----------
    def body(self, d, p, sk):
        cv = self.cv
        if d == DOWN:
            # 头
            box(cv, 5, 3, 10, 3, sk['base'])
            box(cv, 4, 4, 11, 10, sk['base'])
            box(cv, 5, 11, 10, 11, sk['base'])
            for y in range(4, 12):
                cv.set(11, y, sk['dark'])
            box(cv, 5, 11, 10, 11, sk['dark'])
            cv.set(4, 3, CLEAR); cv.set(11, 3, CLEAR)
            box(cv, 5, 5, 6, 5, sk['hi'])
            # 耳朵
            cv.set(3, 7, sk['base']); cv.set(3, 8, sk['dark'])
            cv.set(12, 7, sk['dark']); cv.set(12, 8, sk['dark'])
            # 脖子
            box(cv, 7, 12, 8, 12, sk['dark'])
            # 眼睛
            for ex in (5, 9):
                box(cv, ex, 7, ex + 1, 8, (42, 32, 30, 255))
                cv.set(ex, 7, (255, 255, 255, 230))
            # 嘴
            cv.set(7, 10, sk['line']); cv.set(8, 10, sk['line'])
            # 腿
            for lx in (4, 9):
                box(cv, lx, 23, lx + 2, 28, sk['base'])
                cv.set(lx + 2, 23, sk['dark'])
        elif d == UP:
            box(cv, 5, 3, 10, 3, sk['base'])
            box(cv, 4, 4, 11, 11, sk['base'])
            for y in range(4, 12):
                cv.set(11, y, sk['dark'])
                cv.set(4, y, sk['dark'])
            cv.set(3, 7, sk['dark']); cv.set(12, 7, sk['dark'])
            box(cv, 7, 12, 8, 12, sk['dark'])
            for lx in (4, 9):
                box(cv, lx, 23, lx + 2, 28, sk['base'])
                cv.set(lx + 2, 23, sk['dark'])
        else:  # SIDE 面向右
            box(cv, 5, 4, 12, 10, sk['base'])
            box(cv, 6, 3, 11, 3, sk['base'])
            for y in range(4, 11):
                cv.set(12, y, sk['dark'])
            box(cv, 5, 10, 12, 11, sk['dark'])
            cv.set(5, 4, CLEAR); cv.set(12, 3, CLEAR)
            cv.set(5, 7, sk['dark']); cv.set(5, 8, sk['line'])
            box(cv, 9, 7, 10, 8, (42, 32, 30, 255))
            cv.set(10, 7, (255, 255, 255, 230))
            cv.set(13, 8, sk['base']); cv.set(13, 9, sk['dark'])
            box(cv, 7, 12, 8, 12, sk['dark'])
            s = STRIDE[p]
            legb = 4 - max(0, -s) // 2
            box(cv, legb, 23, legb + 2, 28, sk['base'])
            box(cv, 9 + max(0, s) // 2, 23, 11 + max(0, s) // 2, 28, sk['base'])

    # ---------- 裤 + 鞋（灰阶） ----------
    def pants(self, d, p, style):
        cv = self.cv
        if d == DOWN:
            box(cv, 4, 20, 11, 22, W1)
            for y in range(20, 23):
                cv.set(11, y, W3); cv.set(4, y, W2)
            for lx in (4, 9):
                lift = LIFT_L[p] if lx == 4 else LIFT_R[p]
                box(cv, lx, 23, lx + 2, 28, W1)
                cv.set(lx + 2, 23, W3)
                cv.set(lx + 2, 24, W2)
                box(cv, lx - 1, 29 - lift, lx + 2, 31 - lift, W3)
                box(cv, lx - 1, 31 - lift, lx + 2, 31 - lift, W4)
                cv.set(lx, 30 - lift, W2)
        elif d == UP:
            box(cv, 4, 20, 11, 22, W1)
            for y in range(20, 23):
                cv.set(11, y, W3); cv.set(4, y, W3)
            for lx in (4, 9):
                lift = LIFT_L[p] if lx == 4 else LIFT_R[p]
                box(cv, lx, 23, lx + 2, 28, W1)
                box(cv, lx - 1, 29 - lift, lx + 2, 31 - lift, W3)
                box(cv, lx - 1, 31 - lift, lx + 2, 31 - lift, W4)
        else:
            s = STRIDE[p]
            box(cv, 5, 20, 11, 22, W1)
            box(cv, 5, 20, 5, 22, W3)
            bx = 4 - max(0, -s) // 2
            box(cv, bx, 23, bx + 2, 28, W2)
            box(cv, bx, 29, bx + 2, 31, W3)
            fx = 9 + max(0, s) // 2
            box(cv, fx, 23, fx + 2, 28, W1)
            box(cv, fx - 1, 29, fx + 2, 31, W3)
            box(cv, fx - 1, 31, fx + 2, 31, W4)
            cv.set(fx + 2, 24, W2)
        if style == 1:      # 短打：小腿绑带
            if d == DOWN:
                for lx in (4, 9):
                    lift = LIFT_L[p] if lx == 4 else LIFT_R[p]
                    box(cv, lx, 23, lx + 2, 25, W1)
                    box(cv, lx, 26, lx + 2, 28 - lift, W2)
            elif d == UP:
                for lx in (4, 9):
                    box(cv, lx, 23, lx + 2, 25, W1)
                    box(cv, lx, 26, lx + 2, 28, W2)
        elif style == 2:    # 宽腿裤
            if d == DOWN:
                for lx in (4, 9):
                    box(cv, lx - 1, 23, lx + 3, 28, W1)
                    cv.set(lx + 3, 23, W3)
            elif d == UP:
                for lx in (4, 9):
                    box(cv, lx - 1, 23, lx + 3, 28, W1)
            else:
                box(cv, 3, 23, 6, 28, W2); box(cv, 8, 23, 11, 28, W1)

    # ---------- 上衣（灰阶） ----------
    def shirt(self, d, p, style, bob):
        cv = self.cv
        y = 13 - bob
        if d == DOWN:
            box(cv, 4, y, 11, y + 6, W1)
            for yy in range(y, y + 7):
                cv.set(11, yy, W3)
                cv.set(4, yy, W2)
            cv.set(4, y + 6, W3); cv.set(5, y + 6, W2)
            cv.set(6, y, W4); cv.set(7, y, W4); cv.set(8, y, W4); cv.set(9, y, W4)
            cv.set(7, y + 1, W4); cv.set(8, y + 1, W4)
            if style == 1:      # 交领（中式）
                cv.set(5, y, W2); cv.set(10, y, W2)
                box(cv, 5, y + 1, 6, y + 1, W2)
                box(cv, 9, y + 1, 10, y + 1, W2)
                cv.set(6, y + 2, W3); cv.set(9, y + 2, W3)
                box(cv, 4, y + 5, 11, y + 5, W2)
            elif style == 2:    # 罩衫
                box(cv, 6, y + 2, 9, y + 6, W2)
                box(cv, 6, y + 6, 9, y + 6, W3)
            elif style == 3:    # 背心
                box(cv, 5, y, 10, y + 1, W3)
                box(cv, 4, y + 2, 11, y + 6, W1)
        elif d == UP:
            box(cv, 4, y, 11, y + 6, W1)
            for yy in range(y, y + 7):
                cv.set(11, yy, W3); cv.set(4, yy, W3)
            box(cv, 6, y, 9, y + 1, W2)
            if style == 1:
                box(cv, 4, y + 5, 11, y + 5, W2)
            elif style == 2:
                box(cv, 6, y + 2, 9, y + 6, W2)
            elif style == 3:
                box(cv, 5, y, 10, y + 1, W3)
        else:
            box(cv, 5, y, 11, y + 6, W1)
            box(cv, 5, y, 5, y + 6, W2)
            box(cv, 11, y, 11, y + 6, W3)
            box(cv, 7, y, 10, y, W3)
            if style == 1:
                cv.set(12, y + 1, W2); cv.set(13, y + 1, W2)
                box(cv, 5, y + 5, 11, y + 5, W2)
            elif style == 2:
                box(cv, 7, y + 2, 11, y + 6, W2)
                box(cv, 7, y + 6, 11, y + 6, W3)
            elif style == 3:
                box(cv, 6, y, 10, y + 1, W3)

    # ---------- 手臂（肤色） ----------
    def arms(self, d, p, sk):
        cv = self.cv
        b = BOB[p]
        y = 14 - b
        if d == DOWN:
            sw = LIFT_L[p]; sw2 = LIFT_R[p]
            box(cv, 2, y, 3, y + 5 - sw, sk['base'])
            cv.set(3, y, sk['dark']); cv.set(2, y + 5 - sw, sk['line'])
            box(cv, 2, y + 6 - sw, 3, y + 6 - sw, sk['hi'])
            box(cv, 12, y, 13, y + 5 - sw2, sk['base'])
            cv.set(13, y, sk['dark']); cv.set(12, y + 5 - sw2, sk['line'])
            box(cv, 12, y + 6 - sw2, 13, y + 6 - sw2, sk['hi'])
        elif d == UP:
            sw = LIFT_L[p]; sw2 = LIFT_R[p]
            box(cv, 2, y, 3, y + 5 - sw, sk['base'])
            cv.set(3, y, sk['dark'])
            box(cv, 12, y, 13, y + 5 - sw2, sk['base'])
            cv.set(12, y, sk['dark'])
        else:
            s = STRIDE[p]
            ax = 10 + (1 if s > 0 else (0 if s == 0 else -1))
            box(cv, ax, y, ax + 1, y + 5, sk['base'])
            cv.set(ax + 1, y, sk['dark'])
            box(cv, ax, y + 6, ax + 1, y + 6, sk['hi'])
            cv.set(ax, y + 6, sk['line'])

    # ---------- 袖子（灰阶，盖在手臂上段） ----------
    def sleeve(self, d, p, style):
        cv = self.cv
        b = BOB[p]
        y = 14 - b
        ln = 3 if style == 0 else 1
        if d == DOWN:
            for ax in (2, 12):
                box(cv, ax, y, ax + 1, y + ln, W1)
                cv.set(ax + (1 if ax == 2 else 0), y, W3)
        elif d == UP:
            for ax in (2, 12):
                box(cv, ax, y, ax + 1, y + ln, W1)
                cv.set(ax + (1 if ax == 2 else 0), y, W3)
        else:
            s = STRIDE[p]
            ax = 10 + (1 if s > 0 else (0 if s == 0 else -1))
            box(cv, ax, y, ax + 1, y + ln, W1)
            cv.set(ax + 1, y, W3)


    # ---------- 头发（灰阶） ----------
    def hair(self, d, p, style):
        cv = self.cv
        hl, base, mid, dark, line = W0, W1, W2, W3, W4

        def cap(ytop=2, ybot=6, xtra_l=0, xtra_r=0):
            box(cv, 4 - xtra_l, ytop, 11 + xtra_r, ybot, base)
            for x in range(4 - xtra_l, 12 + xtra_r):
                cv.set(x, ytop, mix(hl, base, 0.3))
            cv.set(4 - xtra_l, ybot, dark); cv.set(11 + xtra_r, ybot, dark)

        if d == DOWN:
            if style == 0:      # 短发
                box(cv, 4, 2, 11, 4, base)
                box(cv, 4, 5, 5, 7, base); box(cv, 10, 5, 11, 7, base)
                for x in range(4, 12):
                    cv.set(x, 2, mix(hl, base, 0.25))
                cv.set(5, 3, hl); cv.set(6, 3, hl)
                box(cv, 5, 5, 9, 5, base)             # 刘海
                cv.set(7, 5, dark); cv.set(8, 5, base)
                cv.set(4, 7, dark); cv.set(11, 7, line)
            elif style == 1:    # 齐耳波波头（两侧鬓发，脸留空）
                box(cv, 3, 2, 12, 4, mid)
                box(cv, 3, 5, 4, 9, mid)
                box(cv, 11, 5, 12, 9, mid)
                box(cv, 4, 5, 10, 5, base)
                for x in range(4, 11):
                    cv.set(x, 3, mix(hl, base, 0.2))
                cv.set(3, 9, line); cv.set(12, 9, line)
                box(cv, 4, 6, 9, 6, base)
                cv.set(5, 4, hl)
            elif style == 2:    # 长发
                box(cv, 2, 2, 13, 4, mid)
                box(cv, 2, 5, 4, 16, mid)
                box(cv, 11, 5, 13, 16, mid)
                box(cv, 4, 5, 11, 5, base)
                box(cv, 4, 2, 11, 3, base)
                for y in range(5, 16):
                    cv.set(2, y, dark); cv.set(13, y, line)
                cv.set(4, 4, hl); cv.set(5, 4, hl)
                box(cv, 4, 6, 9, 6, base)
            elif style == 3:    # 马尾
                box(cv, 4, 2, 11, 4, base)
                box(cv, 4, 5, 5, 7, base)
                box(cv, 10, 5, 11, 7, base)
                box(cv, 3, 5, 4, 12, mid)      # 侧边垂下的马尾
                cv.set(3, 12, dark)
                for x in range(4, 12):
                    cv.set(x, 2, mix(hl, base, 0.25))
                cv.set(4, 6, dark)
                box(cv, 5, 5, 9, 5, base)
            elif style == 4:    # 发髻
                box(cv, 4, 2, 11, 4, base)
                box(cv, 5, 0, 10, 1, mid)
                box(cv, 6, 0, 9, 0, base)
                box(cv, 4, 5, 5, 7, base); box(cv, 10, 5, 11, 7, base)
                for x in range(4, 12):
                    cv.set(x, 3, mix(hl, base, 0.2))
                box(cv, 5, 5, 9, 5, base)
                cv.set(9, 4, hl)
            elif style == 5:    # 双髻
                box(cv, 4, 2, 11, 4, base)
                box(cv, 2, 3, 3, 5, mid); box(cv, 12, 3, 13, 5, mid)
                box(cv, 4, 5, 5, 7, base); box(cv, 10, 5, 11, 7, base)
                box(cv, 5, 5, 9, 5, base)
                cv.set(4, 3, hl); cv.set(11, 3, hl)
        elif d == UP:
            if style in (0, 3, 4, 5):
                box(cv, 5, 1, 10, 2, base)
                box(cv, 4, 3, 11, 7, base)
                box(cv, 5, 8, 10, 8, dark)
                for x in range(5, 11):
                    cv.set(x, 1, mix(hl, base, 0.25))
                cv.set(4, 7, dark); cv.set(11, 7, line)
                if style == 3:
                    box(cv, 7, 9, 8, 14, mid); cv.set(8, 14, dark)
                if style == 4:
                    box(cv, 6, 0, 9, 1, mid)
                if style == 5:
                    box(cv, 2, 4, 3, 7, mid); box(cv, 12, 4, 13, 7, mid)
                box(cv, 6, 3, 8, 3, hl)
            elif style == 1:
                box(cv, 4, 1, 11, 2, mid)
                box(cv, 3, 3, 12, 8, mid)
                box(cv, 4, 3, 11, 7, base)
                for y in range(3, 9):
                    cv.set(3, y, dark); cv.set(12, y, line)
                box(cv, 5, 1, 9, 1, hl)
                box(cv, 5, 8, 10, 8, dark)
            elif style == 2:
                box(cv, 3, 1, 12, 15, mid)
                box(cv, 4, 2, 11, 9, base)
                for y in range(2, 16):
                    cv.set(3, y, dark); cv.set(12, y, line)
                box(cv, 4, 1, 10, 1, hl)
                cv.set(6, 8, dark)
        else:  # SIDE 面向右
            if style == 0:
                box(cv, 5, 2, 11, 4, base)
                box(cv, 4, 4, 5, 8, base)
                box(cv, 9, 4, 11, 5, base)      # 额前刘海
                for x in range(5, 12):
                    cv.set(x, 2, mix(hl, base, 0.25))
                cv.set(4, 8, line); cv.set(4, 5, dark)
                cv.set(7, 3, hl); cv.set(11, 4, dark)
                cv.set(9, 5, dark)
            elif style == 1:
                box(cv, 4, 2, 12, 4, mid)
                box(cv, 3, 5, 9, 9, mid)
                box(cv, 4, 5, 9, 6, base)
                box(cv, 5, 3, 11, 3, base)
                box(cv, 9, 4, 11, 5, base)
                for y in range(5, 10):
                    cv.set(3, y, dark)
                cv.set(9, 9, line)
                cv.set(6, 3, hl)
            elif style == 2:
                box(cv, 4, 2, 12, 4, mid)
                box(cv, 2, 5, 9, 16, mid)
                box(cv, 4, 5, 9, 6, base)
                box(cv, 9, 4, 11, 5, base)
                for y in range(5, 17):
                    cv.set(2, y, dark)
                for x in range(4, 11):
                    cv.set(x, 2, mix(hl, mid, 0.35))
                cv.set(5, 4, hl)
                cv.set(9, 16, line)
            elif style == 3:
                box(cv, 5, 2, 11, 4, base)
                box(cv, 4, 4, 5, 8, base)
                box(cv, 2, 6, 4, 14, mid)       # 马尾在脑后
                cv.set(2, 14, dark); cv.set(3, 14, dark)
                box(cv, 9, 4, 11, 5, base)
                for x in range(5, 12):
                    cv.set(x, 2, mix(hl, base, 0.25))
                cv.set(4, 5, dark)
            elif style == 4:
                box(cv, 5, 2, 11, 4, base)
                box(cv, 6, 0, 10, 1, mid)
                box(cv, 4, 4, 5, 8, base)
                box(cv, 9, 4, 11, 5, base)
                for x in range(5, 12):
                    cv.set(x, 3, mix(hl, base, 0.2))
                cv.set(8, 1, hl)
            elif style == 5:
                box(cv, 5, 2, 11, 4, base)
                box(cv, 2, 3, 4, 7, mid)        # 侧后髻
                box(cv, 4, 4, 5, 8, base)
                box(cv, 9, 4, 11, 5, base)
                cv.set(6, 3, hl)

    # ---------- 帽子 ----------
    def hat(self, d, p, style):
        cv = self.cv
        if style == 0:
            return
        if style == 1:      # 草帽
            if d == DOWN:
                box(cv, 2, 4, 13, 4, C("b8934f"))
                box(cv, 2, 3, 13, 3, C("efd79a"))
                box(cv, 5, 2, 10, 2, C("d8b46a"))
                box(cv, 6, 1, 9, 1, C("efd79a"))
                box(cv, 5, 3, 10, 3, C("a8834a"))
                cv.set(3, 4, C("d8b46a")); cv.set(12, 4, C("d8b46a"))
                cv.set(6, 2, C("c9a45c")); cv.set(9, 2, C("c9a45c"))
                cv.set(7, 1, C("f7e6b4")); cv.set(8, 1, C("f7e6b4"))
            elif d == UP:
                box(cv, 2, 4, 13, 4, C("a8834a"))
                box(cv, 3, 3, 12, 3, C("d8b46a"))
                box(cv, 5, 2, 10, 3, C("c9a45c"))
                box(cv, 6, 1, 9, 2, C("d8b46a"))
                box(cv, 6, 1, 9, 1, C("f7e6b4"))
                cv.set(3, 4, C("c9a45c")); cv.set(12, 4, C("c9a45c"))
            else:
                box(cv, 2, 4, 14, 4, C("b8934f"))
                box(cv, 2, 3, 14, 3, C("efd79a"))
                box(cv, 5, 2, 11, 2, C("d8b46a"))
                box(cv, 6, 1, 10, 1, C("efd79a"))
                box(cv, 5, 3, 11, 3, C("a8834a"))
                cv.set(13, 3, C("f7e6b4")); cv.set(14, 3, C("c9a45c"))
        elif style == 2:    # 斗笠
            if d == DOWN:
                box(cv, 7, 0, 8, 0, C("8d7040"))
                box(cv, 6, 1, 9, 1, C("a8834a"))
                box(cv, 5, 2, 10, 2, C("c9a45c"))
                box(cv, 4, 3, 11, 3, C("c9a45c"))
                box(cv, 2, 4, 13, 4, C("8d7040"))
                box(cv, 3, 4, 12, 4, C("6f5630"))
                cv.set(5, 2, C("d9b46c")); cv.set(6, 1, C("c9a45c"))
            elif d == UP:
                box(cv, 7, 0, 8, 0, C("8d7040"))
                box(cv, 6, 1, 9, 1, C("a8834a"))
                box(cv, 5, 2, 10, 2, C("c9a45c"))
                box(cv, 4, 3, 11, 3, C("b18f4c"))
                box(cv, 2, 4, 13, 4, C("7d6236"))
            else:
                box(cv, 7, 0, 8, 0, C("8d7040"))
                box(cv, 6, 1, 9, 1, C("a8834a"))
                box(cv, 5, 2, 11, 2, C("c9a45c"))
                box(cv, 4, 3, 12, 3, C("c9a45c"))
                box(cv, 2, 4, 14, 4, C("8d7040"))
                box(cv, 3, 4, 13, 4, C("6f5630"))
                cv.set(12, 3, C("d9b46c"))
        elif style == 3:    # 头巾/发带
            col = C("c9503a")
            if d == DOWN:
                box(cv, 3, 3, 12, 4, col)
                box(cv, 3, 3, 12, 3, mix(col, (255, 255, 255, 255), 0.2))
                cv.set(3, 4, C("8d3226")); cv.set(5, 4, C("8d3226"))
            elif d == UP:
                box(cv, 3, 3, 12, 4, col)
                box(cv, 4, 3, 11, 3, mix(col, (255, 255, 255, 255), 0.15))
                box(cv, 8, 5, 9, 8, col)      # 飘带
            else:
                box(cv, 3, 3, 13, 4, col)
                box(cv, 3, 3, 13, 3, mix(col, (255, 255, 255, 255), 0.2))
                box(cv, 2, 4, 3, 6, col)
        elif style == 4:    # 布帽
            col = C("6b7f8f"); col2 = C("4d5f6b")
            if d == DOWN:
                box(cv, 4, 1, 11, 3, col)
                box(cv, 4, 1, 11, 1, mix(col, (255, 255, 255, 255), 0.2))
                box(cv, 3, 3, 12, 3, col2)
                box(cv, 4, 3, 11, 3, col2)
            elif d == UP:
                box(cv, 4, 1, 11, 4, col)
                box(cv, 4, 1, 11, 1, mix(col, (255, 255, 255, 255), 0.2))
                box(cv, 3, 4, 12, 4, col2)
            else:
                box(cv, 5, 1, 12, 3, col)
                box(cv, 5, 1, 12, 1, mix(col, (255, 255, 255, 255), 0.2))
                box(cv, 4, 3, 13, 3, col2)
                box(cv, 12, 3, 13, 3, col2)


# ============================ 图集构建 ============================
def make_sheet(draw_fn):
    cv = Canvas(FW * COLS, FH * ROWS)
    tmp = Canvas(FW, FH)
    for d in range(ROWS):
        for p in range(COLS):
            tmp = Canvas(FW, FH)
            draw_fn(Painter(tmp), d, p)
            cv.blit(tmp.im, p * FW, d * FH)
    return cv


def sheet_gray(cv):
    """这张图集是否是灰阶（可以在运行时上色）"""
    im = cv.im.convert("RGBA")
    px = [p[:3] for p in im.getdata() if p[3] > 200]
    if not px:
        return True
    for r, g, b in px:
        if abs(r - g) > 6 or abs(g - b) > 6:
            return False
    return True


def build(out_dir, meta):
    info = {"fw": FW, "fh": FH, "cols": COLS, "dirs": ["down", "up", "side"],
            "idle": 0, "walk": list(range(1, 9)), "skins": [], "hair": [], "hats": [],
            "shirts": [], "pants": [], "sleeves": []}
    # 皮肤层
    for i, (name, col) in enumerate(SKINS):
        sk = skin_ramp(col)
        b = make_sheet(lambda P, d, p: P.body(d, p, sk))
        b.save(os.path.join(out_dir, f"body_{i}.png"))
        a = make_sheet(lambda P, d, p: P.arms(d, p, sk))
        a.save(os.path.join(out_dir, f"arm_{i}.png"))
        info["skins"].append({"name": name, "color": col, "body": f"body_{i}.png", "arm": f"arm_{i}.png",
                              "gray_body": sheet_gray(b), "gray_arm": sheet_gray(a)})
    # 头发（6 款）
    hair_names = ["短发", "齐耳", "长发", "马尾", "发髻", "双髻"]
    for i, nm in enumerate(hair_names):
        cv = make_sheet(lambda P, d, p, s=i: P.hair(d, p, s))
        cv.save(os.path.join(out_dir, f"hair_{i}.png"))
        info["hair"].append({"name": nm, "file": f"hair_{i}.png", "gray": sheet_gray(cv)})
    # 帽子（5 款）
    hat_names = ["不戴", "草帽", "斗笠", "发带", "布帽"]
    for i, nm in enumerate(hat_names):
        cv = make_sheet(lambda P, d, p, s=i: P.hat(d, p, s))
        cv.save(os.path.join(out_dir, f"hat_{i}.png"))
        info["hats"].append({"name": nm, "file": f"hat_{i}.png", "gray": sheet_gray(cv)})
    # 上衣（4 款）
    shirt_names = ["圆领", "交领", "罩衫", "背心"]
    for i, nm in enumerate(shirt_names):
        cv = make_sheet(lambda P, d, p, s=i: P.shirt(d, p, BOB[p], s))
        cv.save(os.path.join(out_dir, f"shirt_{i}.png"))
        info["shirts"].append({"name": nm, "file": f"shirt_{i}.png", "gray": sheet_gray(cv)})
    # 裤子（3 款）
    pant_names = ["长裤", "短打", "宽腿裤"]
    for i, nm in enumerate(pant_names):
        cv = make_sheet(lambda P, d, p, s=i: P.pants(d, p, s))
        cv.save(os.path.join(out_dir, f"pant_{i}.png"))
        info["pants"].append({"name": nm, "file": f"pant_{i}.png", "gray": sheet_gray(cv)})
    # 袖子（2 款）
    for i, nm in enumerate(["长袖", "短袖"]):
        cv = make_sheet(lambda P, d, p, s=i: P.sleeve(d, p, s))
        cv.save(os.path.join(out_dir, f"sleeve_{i}.png"))
        info["sleeves"].append({"name": nm, "file": f"sleeve_{i}.png", "gray": sheet_gray(cv)})
    meta["chars"] = info
    print(f"  [char] 肤色 {len(SKINS)} · 发型 {len(hair_names)} · 帽 {len(hat_names)} · "
          f"衣 {len(shirt_names)} · 裤 {len(pant_names)} · 袖 2 → {out_dir}")
