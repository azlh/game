"""UI 框件：九宫格木框、按钮、图标、光标。九宫格边框统一 10px。"""
import os

from pal import (Canvas, C, mix, shade, hash2, CLEAR,
                 WD_DEEP, WD_DARK, WD_BASE, WD_LIGHT, WD_HL,
                 P_BASE, P_LIGHT, P_DARK, GOLD, GOLD_D, GOLD_L,
                 INK, RED_B, RED_D, UI_CREAM, S_BASE, S_DARK, S_LIGHT)

B = 10


def wood_frame(cv, fill=P_BASE, frame=WD_DARK, hi=WD_LIGHT, seed=1):
    w, h = cv.w, cv.h
    cv.rect(0, 0, w, h, fill)
    # 内衬纸感
    for y in range(B, h - B):
        for x in range(B, w - B):
            if hash2(x, y, seed) > 0.965:
                cv.set(x, y, mix(fill, P_DARK, 0.18))
    # 木框
    cv.rect(0, 0, w, B, frame)
    cv.rect(0, h - B, w, B, frame)
    cv.rect(0, 0, B, h, frame)
    cv.rect(w - B, 0, B, h, frame)
    for i in range(B):
        c = mix(frame, hi, 0.35 * (1 - i / B))
        cv.rect(i, i, w - i * 2, 1, c)
        cv.rect(i, i, 1, h - i * 2, c)
    for i in range(B):
        c = mix(frame, INK, 0.55 * (1 - i / B))
        cv.rect(i, h - i - 1, w - i * 2, 1, c)
        cv.rect(w - i - 1, i, 1, h - i * 2, c)
    # 木纹
    for y in range(2, B - 2):
        for x in range(B, w - B):
            if hash2(x, y, 3) > 0.8:
                cv.set(x, y, mix(frame, WD_BASE, 0.4))
    # 金线
    cv.rect(B - 2, B - 2, w - (B - 2) * 2, 1, mix(GOLD_D, GOLD, 0.5))
    cv.rect(B - 2, h - B + 1, w - (B - 2) * 2, 1, mix(GOLD_D, INK, 0.3))


def build(out_dir, meta):
    # 面板
    p = Canvas(48, 48)
    wood_frame(p)
    p.save(os.path.join(out_dir, "panel.png"))
    meta["ui"]["panel"] = {"file": "panel.png", "w": 48, "h": 48, "border": B}

    d = Canvas(48, 48)
    d.rect(0, 0, 48, 48, C("2c2318"))
    for y in range(B, 38):
        for x in range(B, 38):
            d.set(x, y, C("1f1a14"))
    for i in range(B):
        c = mix(WD_DARK, WD_LIGHT, 0.3 * (1 - i / B))
        d.rect(i, i, 48 - i * 2, 1, c)
        d.rect(i, i, 1, 48 - i * 2, c)
    d.rect(2, 2, 44, 1, mix(GOLD_D, INK, 0.4))
    d.save(os.path.join(out_dir, "panel_dark.png"))
    meta["ui"]["panel_dark"] = {"file": "panel_dark.png", "w": 48, "h": 48, "border": B}

    # 按钮
    for name, fill, fc in (("btn", C("6b4a2e"), WD_DEEP), ("btn_on", C("a8443a"), C("6d2318"))):
        b = Canvas(48, 24)
        b.rect(0, 0, 48, 24, fill)
        for i in range(3):
            b.rect(i, i, 48 - i * 2, 1, mix(fill, (255, 255, 255, 255), 0.3))
            b.rect(i, i, 1, 24 - i * 2, mix(fill, (255, 255, 255, 255), 0.2))
        for i in range(3):
            b.rect(i, 23 - i, 48 - i * 2, 1, fc)
        b.frame(0, 0, 48, 24, fc)
        b.save(os.path.join(out_dir, f"{name}.png"))
        meta["ui"][name] = {"file": f"{name}.png", "w": 48, "h": 24, "border": 4}

    # 图标
    def icon(name, draw):
        c = Canvas(12, 12)
        draw(c)
        c.save(os.path.join(out_dir, f"{name}.png"))
        meta["ui"][name] = {"file": f"{name}.png", "w": 12, "h": 12}

    def coin(c):
        c.ell(6, 6, 5, 5, C("c9a44b"))
        c.ell(5, 5, 2.5, 2.5, C("e8cd7c"))
        c.rect(5, 3, 2, 6, C("8a6a2a"))
        c.set(4, 4, C("f7ecc0"))

    def clock(c):
        c.ell(6, 6, 5, 5, C("e8dcc0"))
        c.ell(6, 6, 4, 4, C("f6ecd4"))
        c.rect(6, 3, 1, 4, INK)
        c.rect(6, 6, 3, 1, INK)
        c.rect(6, 1, 1, 1, C("8a6a2a"))

    def energy(c):
        c.line(6, 0, 3, 6, C("e8c85a")); c.line(3, 6, 6, 6, C("e8c85a"))
        c.line(6, 6, 4, 11, C("e8c85a"))

    def seal(c):
        c.rect(1, 1, 10, 10, RED_B)
        c.frame(1, 1, 10, 10, RED_D)
        c.rect(3, 3, 2, 6, C("f2d3ba")); c.rect(7, 3, 2, 2, C("f2d3ba"))
        c.rect(7, 7, 2, 2, C("f2d3ba"))

    def heart(c):
        c.set(3, 3, RED_B); c.set(4, 3, RED_B); c.set(7, 3, RED_B); c.set(8, 3, RED_B)
        c.rect(2, 4, 8, 3, RED_B)
        c.rect(3, 7, 6, 2, RED_B)
        c.rect(4, 9, 4, 1, RED_B)
        c.set(3, 4, C("e88a72"))

    for nm, fn in (("icon_coin", coin), ("icon_clock", clock), ("icon_energy", energy),
                   ("icon_seal", seal), ("icon_heart", heart)):
        icon(nm, fn)

    # 光标（小手）
    cur = Canvas(12, 12)
    cur.rect(4, 1, 4, 6, C("f2e4c4"))
    cur.frame(3, 0, 6, 8, INK)
    cur.rect(4, 1, 4, 6, C("f2e4c4"))
    cur.rect(4, 7, 2, 4, C("f2e4c4")); cur.frame(3, 6, 4, 6, INK)
    cur.set(5, 2, C("ffffff")); cur.set(6, 2, C("ffffff"))
    cur.save(os.path.join(out_dir, "cursor.png"))
    meta["ui"]["cursor"] = {"file": "cursor.png", "w": 12, "h": 12}

    # 对话下箭头
    ar = Canvas(12, 8)
    for i in range(5):
        ar.rect(1 + i, 1 + i // 2, 10 - i * 2, 1, C("f6ecd4"))
    ar.save(os.path.join(out_dir, "arrow.png"))
    meta["ui"]["arrow"] = {"file": "arrow.png", "w": 12, "h": 8}

    print(f"  [ui] 框件 → {out_dir}")
