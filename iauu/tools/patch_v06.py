# -*- coding: utf-8 -*-
"""v0.6：渲染分辨率升级（2 倍超采样 + 整数倍贴合）+ 招式十字 12px 加粗、格子 20px。
用法： python -X utf8 tools/patch_v06.py
"""
import io, json, os
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
import docx

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XLSX = os.path.join(ROOT, "妖灵纪元 · 设定数据表.xlsx")
DOCX = os.path.join(ROOT, "妖灵纪元 · 游戏设定录.docx")
UIJSON = os.path.join(ROOT, "data", "ui.json")

HDR_FILL = PatternFill("solid", fgColor="FF2F3A38")
HDR_FONT = Font(bold=True, size=11, color="FFFFFFFF")
THIN = Border(bottom=Side(style="thin"))

RENDER_ROWS = [
    ["项", "v0.5 及以前", "v0.6"],
    ["逻辑坐标", "240×160", "240×160（不变，所有地图与 UI 坐标继续沿用）"],
    ["画布像素", "240×160", "480×320（PX=2 倍超采样）"],
    ["屏幕缩放", "CSS 固定 768×512（=3.2 倍，小数倍，像素忽粗忽细）", "按窗口取整数倍 1/2/3（480×320 的 1、2、3 倍），每格像素等宽"],
    ["文字", "11px 位图放大，笔画糊", "同字号在 2 倍画布上绘制，实际 22 像素字形，边缘干净"],
    ["渐变 / 椭圆", "只能画色带", "可用线性渐变与椭圆（天空渐变、软云、角色软影）"],
    ["战斗天空", "三条纯色带", "天顶→地平线渐变 + 两团半透明软云 + 地平线雾带"],
    ["草地", "每格两个小点，成片死绿", "按格子坐标哈希：明暗起伏块 + 三撮草叶 + 偶发小花"],
    ["角色", "脚下 1 像素黑线", "脚下 6×2 椭圆软影"],
]

MOVE_ROWS = [
    ["项", "规格"],
    ["面板", "(2,98) 236×62，占满对话框区域"],
    ["十字行高", "20px（v0.5 是 18px）"],
    ["↑ 第1招", "(62,99) 64×20"],
    ["→ 第2招", "(128,119) 50×20"],
    ["↓ 第3招", "(62,139) 64×20"],
    ["← 第4招", "(2,119) 58×20"],
    ["中心 PP", "(62,119) 64×20，黑底金字"],
    ["右栏", "(180,99) 58×60：威力 / 命中 / 类型色块 / 相性"],
    ["招式名", "bold 12px 微软雅黑，居中，最多 4 字"],
    ["主菜单十字", "整体上移到 118/131/144，底板改为两条米色条"],
    ["我方立绘", "上移到 y=98，避免被招式面板切掉腿"],
    ["我方 HP 框", "上移到 (120,60)，底边不再被面板压住"],
]

DOC_ROWS = [
    ["问题", "原因", "改法"],
    ["画面糊、像素忽粗忽细", "CSS 把 240 宽拉到 768，正好 3.2 倍，不是整数", "改成 2 倍超采样画布 + 整数倍贴合（1/2/3 倍）"],
    ["招式名像被切掉", "11px 字形在放大后笔画粘连", "招式名改 12px 加粗、格子抬到 20px、文字居中"],
    ["战斗天空是一块块色带", "只有 fillRect 纯色", "换线性渐变 + 软云 + 地平线雾"],
    ["草地成片死绿", "每格只有两个点", "按格子哈希做明暗块、草叶、偶发小花"],
]

NEW = [
    ("渲染升级（v0.6）", True),
    ("核心是「逻辑不变、像素变细」。游戏内部还是 240×160 的坐标——所有地图、家具、UI 的写法一行没改；但画布现在按两倍尺寸（480×320）绘制，再以整数倍贴到屏幕上。以前 CSS 直接写死 768×512，240 拉到 768 正好是 3.2 倍，一个逻辑像素一会儿占 3 个屏幕像素、一会儿占 4 个，边缘忽粗忽细，这是画面发糊的真正原因，不是像素风的锅。现在按窗口大小自动挑 1、2、3 倍，每格永远等宽。", False),
    ("顺带能画的东西也多了：两倍画布下可以用线性渐变和椭圆，所以战斗背景的天空改成从天顶到地平线的渐变，加了两团半透明软云和一条地平线雾带；草地按格子坐标做哈希，长出明暗起伏块、三撮草叶和偶发的小花，不再是一片死绿；角色脚下从一像素黑线换成 6×2 的椭圆软影。", False),
    ("招式十字也重新排了：格子从 18px 抬到 20px，招式名改 12px 加粗、居中显示、最多四个字，面板下压到对话框区域（2,98）占满 236×62，三行正好落下。顺带把战斗主菜单十字上移两像素、我方立绘上移到 y=98、我方体力框上移到 y=60——之前面板一展开就把立绘的腿和体力框的底边切掉了。", False),
]


def rewrite_sheet(wb, name, rows, widths):
    if name in wb.sheetnames:
        del wb[name]
    ws = wb.create_sheet(name)
    for r in rows:
        ws.append(r)
    for c in ws[1]:
        c.fill = HDR_FILL
        c.font = HDR_FONT
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        c.border = THIN
    ws.freeze_panes = "A2"
    for i, w in enumerate(widths, start=1):
        ws.column_dimensions[openpyxl.utils.get_column_letter(i)].width = w
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.alignment = Alignment(vertical="top", wrap_text=True)


def patch_xlsx():
    wb = openpyxl.load_workbook(XLSX)
    ws0 = wb["00 总览"]
    for row in ws0.iter_rows(min_row=1, max_row=ws0.max_row):
        if row[0].value == "版本":
            row[1].value = "设定录 v0.6 · 2026-12-25 · 2 倍超采样渲染、招式十字 12px 加粗"
    rewrite_sheet(wb, "22 渲染分辨率", RENDER_ROWS, [14, 46, 62])
    rewrite_sheet(wb, "23 招式十字规格", MOVE_ROWS, [16, 72])
    rewrite_sheet(wb, "24 v0.6 修正记录", DOC_ROWS, [22, 40, 56])
    wb.save(XLSX)
    print("xlsx ok")


def patch_docx():
    d = docx.Document(DOCX)
    for p in d.paragraphs:
        t = p.text.strip()
        if t.startswith("版本 v0.5") or t.startswith("版本 v0.4"):
            for r in p.runs[1:]:
                r._element.getparent().remove(r._element)
            run = p.runs[0] if p.runs else p.add_run("")
            run.text = "版本 v0.6 · 2026-12-25 · 项目路径 C:\\Users\\admin\\Documents\\GitHub\\game\\iauu"
    if any(p.text.strip().startswith("渲染升级（v0.6") for p in d.paragraphs):
        print("docx: 已有 v0.6 章节")
    else:
        anchor = None
        for p in d.paragraphs:
            if p.text.strip() == "收集":
                anchor = p
                break
        if anchor is None:
            raise SystemExit("找不到插入锚点")
        for text, bold in NEW:
            np = anchor.insert_paragraph_before("")
            run = np.add_run(text)
            run.bold = bold
            if bold:
                run.font.size = docx.shared.Pt(12)
    d.save(DOCX)
    print("docx ok")


def patch_ui():
    d = json.load(io.open(UIJSON, encoding="utf-8"))
    d["version"] = "v0.6"
    d["render"] = {"logical": [240, 160], "canvas": [480, 320], "px": 2,
                   "cssZoom": "整数倍 1/2/3，按窗口宽高自动挑选",
                   "note": "内部坐标不变，画布 2 倍超采样后再整数倍贴屏"}
    d["battle"]["moves"] = {"layout": "cross", "arms": {"up": 0, "right": 1, "down": 2, "left": 3},
                            "center": "PP", "panel": [2, 98, 236, 62], "cellH": 20,
                            "cells": {"up": [62, 99, 64, 20], "right": [128, 119, 50, 20],
                                      "down": [62, 139, 64, 20], "left": [2, 119, 58, 20]},
                            "stats": [180, 99, 58, 60], "nameFont": "bold 12px", "nameMax": 4}
    d["battle"]["menu"]["cells"] = {"招式": [98, 118, 48, 14], "换兽": [50, 131, 48, 14],
                                    "背包": [142, 131, 48, 14], "逃走": [98, 144, 48, 14]}
    d["battle"]["own"] = {"beast": [62, 98], "hpBox": [120, 60, 114, 36]}
    io.open(UIJSON, "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, indent=1))
    print("ui.json ok")


if __name__ == "__main__":
    patch_xlsx()
    patch_docx()
    patch_ui()
