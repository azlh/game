# -*- coding: utf-8 -*-
"""v0.5：菜单交互改回「QE 换页 + 方向键动光标」、战斗十字、点击寻路、楼梯落点、学生卡重排、朝向修正。
用法： python -X utf8 tools/patch_v05.py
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

MENU_ROWS = [
    ["部位", "操作", "说明"],
    ["唤出 / 关闭", "R / Home /手柄 Start 唤出；X / Esc / Backspace 关闭", "窗口直接落在上一次的栏目里，不再有「先选栏」这一层"],
    ["换页", "Q / PageUp、E / PageDown（滚轮、RB/LB）", "五页循环；背包页里 Q/E 换的是丹药 / 符箓 / 心法 / 法宝"],
    ["页内光标", "↑↓ 上下选；符箓组是 3×2 网格，←→ 也走光标", "方向键只在当前页里动光标，不会换页"],
    ["确认 / 改值", "Z / Enter / 空格", "设置页 ←→ 改值，Z 执行"],
    ["点选", "鼠标或触屏点标签、点条目", "点标签直接跳页，点条目直接定位"],
]

BATTLE_ROWS = [
    ["区域", "操作 / 位置", "说明"],
    ["战斗菜单", "↑招式　←换兽　→背包　↓逃走", "四项摆成十字，按方向直接指到那一项，A 确认；鼠标/触屏点格子也行"],
    ["招式表", "↑第1招　→第2招　↓第3招　←第4招", "同样是十字；中心格显示 PP，右栏显示威力 / 命中 / 类型 / 相性"],
    ["对话框", "底部 (2,100) 240×58 的奶油纸面", "招式十字占满这块面板，不再压到立绘"],
]

MOVE_ROWS = [
    ["对象", "规则"],
    ["鼠标 / 触屏点击", "点地图上的任意可走格，角色自动按最短路径走过去（4 向 BFS），不用一下一下点"],
    ["点到人或门", "点到 NPC、告示牌、门口这类不可站立的格子，会走到最近的可站格，再自动朝它按一次确认"],
    ["打断", "按下任何方向键立即取消自动行走；遇敌、进入对话、切图也会中止"],
    ["楼梯落点", "上楼 / 下楼后直接落在楼梯格上，并朝背离楼梯的方向站；站在楼梯格上按「回去」的方向即可再走一次"],
]

CARD_ROWS = [
    ["区域", "内容位置"],
    ["头像", "左侧 34×38 框，画主角正面像"],
    ["左列", "姓名 / 编号 No.200-0417 / 资格 / 灵铢，四行竖排"],
    ["右列", "时间 / 图鉴进度，两行竖排，与左列分离"],
    ["道印", "底部单独一条：8 个 17×17 方格，x 从 30 起、间距 19，不再和文字重叠"],
]

DOC_ROWS = [
    ["问题", "原因", "改法"],
    ["左右朝向相反", "侧面贴图是按朝右画的，dir=3（右）时做了镜像，等于把左右调了个头", "镜像条件改成 dir=2（左），基图保持朝右"],
    ["点一次只走一步", "点击只当一次方向键用", "改成 BFS 寻路 + 队列逐格移动"],
    ["菜单要先选栏再进栏", "v0.4 把菜单做成两级", "改回：唤出即进页，Q/E 换页，方向键只动光标"],
    ["学生卡信息重叠", "道印 8 格压在「灵铢 / 图鉴」两行上", "信息两列分开，道印独立成一条"],
    ["上下楼来回跳", "上楼后落在楼梯上方一格，再按同一方向又踩到楼梯", "落点改到楼梯格本身，并记住「回去」的方向"],
    ["战斗菜单要按四下才轮到", "4 项排成 2×2，方向键是循环移动", "改成十字：方向即选项，A 确认"],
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
            row[1].value = "设定录 v0.5 · 2026-12-25 · 菜单/战斗十字、点击寻路、楼梯落点、学生卡重排"
    rewrite_sheet(wb, "17 菜单交互", MENU_ROWS, [16, 46, 62])
    rewrite_sheet(wb, "18 战斗十字", BATTLE_ROWS, [14, 44, 66])
    rewrite_sheet(wb, "19 移动与落点", MOVE_ROWS, [18, 86])
    rewrite_sheet(wb, "20 学生卡布局", CARD_ROWS, [12, 60])
    rewrite_sheet(wb, "21 v0.5 修正记录", DOC_ROWS, [22, 46, 52])
    wb.save(XLSX)
    print("xlsx ok")


NEW = [
    ("交互修正（v0.5）", True),
    ("朝向：侧身贴图是照朝右画的，v0.4 却在朝右时才镜像，等于把左右调了个头。现在只对朝左镜像，基图保持朝右，走路方向和脸的方向一致。", False),
    ("点击自动寻路：以前点一下只走一步，理由是「点哪儿走哪儿」，实际用起来很烦。现在点地图上任意可走格，角色按四向最短路自己走过去；点到人、告示牌、门口这类站不住的格子，会走到最近的可站格，再自动转身按一次确认。按下方向键、遇敌、进对话都会立刻打断这条路。", False),
    ("菜单改回单层：v0.4 试过「先选栏、确认进入」的两级结构，实测每次换页都要多按一次确认，反而慢。现在菜单键唤出即落在页面里，Q/E（或滚轮、手柄 RB/LB）换页，方向键只负责在当前页里移光标；符箓组是 3×2 网格，左右也能走光标；背包页里 Q/E 换的是丹药、符箓、心法、法宝。标签仍然可以点。", False),
    ("学生卡重排：头像在左，姓名、编号、资格、灵铢在左列，时间与图鉴在右列，八枚道印单独挪到底部一条——上一版八格道印压在「灵铢、图鉴」两行上，糊成一团。", False),
    ("楼梯落点：上楼、下楼后直接站在楼梯格上，并且朝背离楼梯的方向。站在楼梯上按「回去」的方向就能再走一次，不会出现「刚上来又自己下去」。", False),
    ("战斗菜单改十字：↑招式、←换兽、→背包、↓逃走，按哪个方向就把光标指到哪一项，A 确认，不必再循环挪。招式表也是十字：↑第 1 招、→第 2 招、↓第 3 招、←第 4 招，中心格显示这一招的 PP，右栏是威力、命中、类型与相性。十字占满底部面板，不再压住立绘。", False),
]


def patch_docx():
    d = docx.Document(DOCX)
    for p in d.paragraphs:
        t = p.text.strip()
        if t.startswith("版本 v0.4") or t.startswith("版本 v0.3") or t.startswith("版本 v0.1"):
            for r in p.runs[1:]:
                r._element.getparent().remove(r._element)
            if p.runs:
                p.runs[0].text = "版本 v0.5 · 2026-12-25 · 项目路径 C:\\Users\\admin\\Documents\\GitHub\\game\\iauu"
            else:
                p.add_run("版本 v0.5 · 2026-12-25")
        elif t.startswith("v0.3 曾把灵讯做成常驻右侧栏"):
            for r in p.runs[1:]:
                r._element.getparent().remove(r._element)
            run = p.runs[0] if p.runs else p.add_run("")
            run.text = ("灵讯窗口的结构试过两版：v0.3 是常驻右侧栏（内容区只剩 170 像素，卡面全挤扁）；"
                        "v0.4 改成「先选栏、确认进入」的两级窗口（每次换页多按一次确认）；"
                        "v0.5 定型为单层——唤出即进页，Q/E 换页，方向键只动光标。")
        elif t.startswith("菜单改成独立窗口，两级结构"):
            for r in p.runs[1:]:
                r._element.getparent().remove(r._element)
            run = p.runs[0] if p.runs else p.add_run("")
            run.text = ("菜单是独立窗口（占满屏幕），但只有一层：唤出就落在页面里，Q/E 换页，"
                        "方向键在当前页里移光标，取消键直接关窗。详见「交互修正（v0.5）」一节。")
    anchor = None
    for p in d.paragraphs:
        if p.text.strip() == "收集":
            anchor = p
            break
    if anchor is None:
        raise SystemExit("找不到插入锚点")
    if any(p.text.strip().startswith("交互修正（v0.5") for p in d.paragraphs):
        print("docx: 已有 v0.5 章节")
    else:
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
    d["version"] = "v0.5"
    d["menu"] = {
        "style": "fullWindow", "levels": ["page"],
        "tabs": ["符箓组", "妖兽录", "背包", "学生卡", "存档设置"], "slotCount": 6,
        "bagCats": ["丹药", "符箓", "心法", "法宝"],
        "open": "菜单键唤出即进入上次的页面；Q/E 换页；方向键只动光标；背包页 Q/E 换分类",
        "close": "X / Esc / Backspace 直接关窗",
        "grid": {"slots": [3, 2], "note": "符箓组 3 列 2 行，←→ 也走光标"},
    }
    d["input"]["mouse"] = {"click": "a", "clickBlank": "b", "clickMap": "自动寻路到该格",
                           "clickObject": "走到最近可站格并自动确认", "wheelUp": "prev", "wheelDown": "next",
                           "hover": "选中", "hudButton": "menu"}
    d["autoWalk"] = {"algo": "4 向 BFS 最短路", "speed": "与键盘同速（疾行减半）",
                     "cancel": ["方向键", "遇敌", "对话", "切图"],
                     "objectClick": "走到最近可站格后 faceTo + interact"}
    d["stairs"] = {"land": "落在楼梯格本身", "face": "背离楼梯", "reuse": "站在楼梯格按回去的方向可再次使用"}
    d["battle"]["menu"] = {"layout": "cross", "arms": {"up": "招式", "left": "换兽", "right": "背包", "down": "逃走"},
                           "confirm": "a"}
    d["battle"]["moves"] = {"layout": "cross", "arms": {"up": 0, "right": 1, "down": 2, "left": 3},
                            "center": "PP", "panel": [2, 100, 236, 58]}
    d["battle"]["panel"] = [2, 100, 236, 58]
    d["cardLayout"] = {"avatar": [8, 18, 34, 38], "leftCol": 52, "rightCol": 164,
                       "badges": {"x": 30, "y": 74, "step": 19, "size": 17}}
    io.open(UIJSON, "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, indent=1))
    print("ui.json ok")


if __name__ == "__main__":
    patch_xlsx()
    patch_docx()
    patch_ui()
