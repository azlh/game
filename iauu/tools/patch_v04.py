# -*- coding: utf-8 -*-
"""把 v0.4（贴图 / 家具通行 / 独立菜单窗口 / 战斗界面）同步进 docx 与 xlsx。
用法： python -X utf8 tools/patch_v04.py
可重复运行。
"""
import io, json, os
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
import docx

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XLSX = os.path.join(ROOT, "妖灵纪元 · 设定数据表.xlsx")
DOCX = os.path.join(ROOT, "妖灵纪元 · 游戏设定录.docx")

HDR_FILL = PatternFill("solid", fgColor="FF2F3A38")
HDR_FONT = Font(bold=True, size=11, color="FFFFFFFF")
THIN = Border(bottom=Side(style="thin"))

FURN_ROWS = [
    ["家具 id", "占地", "可通行", "出现位置", "画法 / 说明"],
    ["bed1 单人床", "1×2", "否", "自己房间", "床头板、枕头、灵气青被子、床尾垫"],
    ["bed2 双人床", "2×2", "否", "预留（父母房）", "两个枕头并排，横铺被子"],
    ["desk2 长桌 / 书桌", "2×1", "否", "家一楼、自己房间、伪符工坊", "桌面板 + 抽屉 + 铜拉手"],
    ["desk1 学堂小桌", "1×1", "否", "第一中学（五张一排）", "桌面留刻痕，桌下两条腿"],
    ["chair 椅子", "1×1", "是", "家、第一中学", "靠背 + 坐面 + 两条腿，能踩过去"],
    ["podium 讲台", "2×1", "否", "第一中学", "台面高出一截，正面金色横条"],
    ["shelf 书架", "1×2", "否", "家、符店、自己房间", "三格书脊，颜色错开"],
    ["altar 香案", "2×1", "否", "云溪观", "红布 + 铜香炉 + 三支香"],
    ["counter 柜台", "可指定（符店 6×1）", "否", "符店", "木台面包铜皮，可隔着柜台点单"],
    ["stove 丹炉 / 熔炉", "2×2", "否", "铸金观、伪符工坊", "石砌炉体 + 炉口火光"],
    ["anvil 铁砧", "1×1", "否", "铸金观", "木墩 + 铁砧 + 高光白印"],
    ["crate 木箱", "1×1", "否", "符店、铸金观、伪符工坊", "交叉木板条"],
    ["rug 地毡", "可指定（家一楼 4×3、房间 2×2）", "是", "家一楼、自己房间", "金边 + 中央纹样；这就是以前误看成「红方块」的那片"],
    ["pot 花盆", "1×1", "否", "家、云溪观", "瓦盆 + 快枯的草"],
    ["device 鉴定仪", "1×1", "否", "第一中学", "屏 + 八个彩色小灯"],
]

SPRITE_ROWS = [
    ["对象", "尺寸", "朝向 / 帧", "说明"],
    ["主角", "16×24（脚下仍是 16×16 格）", "上 / 下 / 左 / 右 4 向 × 走路 2 帧", "正面双眼与嘴、背面整片后发、侧面单眼，深色描边；手臂与腿随行走交替"],
    ["NPC", "16×24", "默认朝下，可单独配 dir", "同一套画法换配色：母亲、柳青禾、鉴定师、符店老板、老蝠、铁铸"],
    ["妖物立绘", "约 32×30 起，随卦象变", "敌方朝左（水平镜像）、我方朝右", "按卦象生成体型，16 级以上加尖刺；战斗、卡面、图鉴共用一套画法"],
]

BATTLE_ROWS = [
    ["区域", "位置（240×160）", "内容"],
    ["敌人信息框", "左上 x8 y6，110×26", "名字、Lv、体力条、异常状态标签"],
    ["敌人立绘", "右上 (172,58)，水平镜像朝左", "乾 / 离 / 震 四足，兑 双足草木，坎 鱼，坤 蛇，巽 鸟，艮 石块"],
    ["我方立绘", "左下 (62,112)，1.4 倍", "同一画法朝右，脚下一圈阴影"],
    ["我方信息框", "右下 x120 y62，114×36", "名字、Lv、体力条、体力数值、经验条"],
    ["对话框", "底部 y117，240×43", "奶油色纸面 + 打字机文本 + 红色闪烁提示；点击或按键翻页"],
    ["战斗菜单", "对话框右半 2×2", "招式 / 符箓 / 队友 / 逃走，金色光标"],
    ["招式表", "对话框左侧四行", "名字、卦象色块、PP；右侧固定显示威力 / 命中 / 类型 / 相性"],
    ["背景", "三层色带", "室外：天 + 远山 + 草地（草叶随风）；室内：墙 + 地板线"],
    ["进场演出", "开场 12 帧", "敌人从右滑入、我方从左滑入"],
]

MENU2_ROWS = [
    ["层", "操作", "表现"],
    ["第一层 · 选栏", "←→（或 Q/E）选栏，Z 进入，X 关闭窗口", "顶部一排五个标签，金色下划线 + ▸ 光标，下方内容压暗到 62%"],
    ["第二层 · 栏内", "↑↓ 选条目，Z 确认，X 退回选栏", "内容恢复亮度；背包页 Q/E 换四分类，设置页 ←→ 改值"],
    ["窗口", "菜单键唤出，占满 240×160", "独立窗口（宣纸边 + 金线框），不覆盖地图——因为它是窗口而不是侧栏，进出都靠按键，不再常驻"],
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
    return ws


def patch_xlsx():
    wb = openpyxl.load_workbook(XLSX)
    ws0 = wb["00 总览"]
    for row in ws0.iter_rows(min_row=1, max_row=ws0.max_row):
        if row[0].value == "版本":
            row[1].value = "设定录 v0.4 · 2026-12-25 · 贴图 / 家具通行 / 菜单窗口 / 战斗界面"
    rewrite_sheet(wb, "15 家具与通行", FURN_ROWS, [22, 26, 9, 26, 52])
    rewrite_sheet(wb, "16 贴图与战斗界面", SPRITE_ROWS + [[]] + BATTLE_ROWS, [16, 26, 26, 56])
    rewrite_sheet(wb, "17 菜单两层结构", MENU2_ROWS, [16, 44, 62])
    # 13 表：菜单操作要点改成两层写法
    if "13 菜单与背包" in wb.sheetnames:
        ws13 = wb["13 菜单与背包"]
        hdr = [c.value for c in ws13[1]]
        col = hdr.index("操作要点") + 1 if "操作要点" in hdr else 5
        for r in range(2, ws13.max_row + 1):
            v = ws13.cell(row=r, column=col).value
            if isinstance(v, str) and v.strip():
                ws13.cell(row=r, column=col,
                          value="先选栏按确认进入 → " + v)
        ws13.cell(row=1, column=col, value="操作要点（v0.4：先选栏，确认键进入）")
    wb.save(XLSX)
    print("xlsx ok:", XLSX)


NEW = [
    ("贴图、家具与战斗界面（v0.4 改版）", True),
    ("角色贴图：主角改成 16×24 的四向两帧贴图。正面双眼与嘴、背面一整片后发、侧面单眼，走路时手臂与腿交替摆动，另加了一圈深色描边。上一版只有一种朝向，正反分不出来，才会出现「站在地上的背包上却不知道朝哪边」这种问题。", False),
    ("家具和地面分成两层：地面只管铺装（木地板、草地、地毡），家具单独按真实占地摆放，通行判定按家具外形算，不再用一整块不可通行的方块代替。单人床 1×2、双人床 2×2、长桌与讲台 2×1、学堂小桌与铁砧 1×1；椅子和地毡可以踩过去。家里客厅那片暗红块其实不是地毯，是四面不通的方块，现在换成了真地毡，踩得上去。", False),
    ("家具可以对着按 Z 互动：自己房间对着床是睡一觉（回满全队），对着书架翻《灵枢录》，对着鉴定仪看那八个灯，隔着柜台也能跟符店老板点单。地上的物件改成走过去自动捡起，不用再对准方向。", False),
    ("菜单改成独立窗口，两级结构：菜单键打开一张占满屏幕的灵讯窗口，先在最上面一排选栏，按确认键才真正进入栏内；栏内按取消键退回选栏，再按一次关闭窗口。原来的常驻侧栏作废——侧栏是为了不打断走路，代价是内容区只剩 170 像素，卡面和列表都挤得难受。现在先看清，再决定。", False),
    ("战斗界面按绿宝石重排：左上敌人信息框，右上敌人立绘（水平镜像朝左），左下我方立绘，右下我方信息框带经验条，底部奶油色对话框；招式表是左侧四行（名字、卦象色块、PP），右侧固定四行显示威力、命中、类型、相性。进场时敌人从右滑入、我方从左滑入。", False),
    ("妖物立绘按卦象生成体型：乾、离、震是四足，兑是双足草木（细腰、叶冠、尾巴），坎是鱼，坤是蛇，巽是鸟，艮是石块。战斗立绘、符箓组卡面、图鉴详情共用同一套画法，只是缩放不同。这样做是为了在还没画完 24 只逐只立绘之前，先把界面和手感跑通。", False),
    ("镇南草坡：云溪镇南边开了一片 3×3 的草丛，二阶到四阶的低阶妖物，旁边立一块牌子。这是留给测试的场地——选完初始妖物就能走进去，把战斗界面从头到尾试一遍。", False),
]


def patch_docx():
    d = docx.Document(DOCX)
    # 版本行
    for p in d.paragraphs:
        t = p.text.strip()
        if t.startswith("版本 v0.3") or t.startswith("版本 v0.1"):
            for r in p.runs[1:]:
                r._element.getparent().remove(r._element)
            if p.runs:
                p.runs[0].text = "版本 v0.4 · 2026-12-25 · 项目路径 C:\\Users\\admin\\Documents\\GitHub\\game\\iauu"
            else:
                p.add_run("版本 v0.4 · 2026-12-25")
    # 改写 v0.3 那段「侧栏常驻」的取舍说明
    for p in d.paragraphs:
        if p.text.strip().startswith("界面上有一处必须坚持的取舍"):
            for r in p.runs[1:]:
                r._element.getparent().remove(r._element)
            run = p.runs[0] if p.runs else p.add_run("")
            run.text = ("v0.3 曾把灵讯做成常驻右侧栏，理由是菜单要反复开、全屏会打断走路。"
                        "实测下来侧栏只留 170 像素给内容，卡面和列表都挤，而且「菜单」变成了一个不用确认就能翻的抽屉。"
                        "v0.4 改为独立窗口 + 两级结构：先选栏、按确认进入，取消退回、再取消关窗。")
        elif p.text.strip().startswith("菜单键打开灵讯，右侧栏五栏"):
            for r in p.runs[1:]:
                r._element.getparent().remove(r._element)
            run = p.runs[0] if p.runs else p.add_run("")
            run.text = "菜单键打开灵讯窗口（独立窗口，两级：先选栏、确认键进入），五栏：符箓组、妖兽录、背包、学生卡、存档设置。"
    # 插入新章节
    anchor = None
    for p in d.paragraphs:
        if p.text.strip() == "收集":
            anchor = p
            break
    if anchor is None:
        raise SystemExit("找不到插入锚点")
    if any(p.text.strip().startswith("贴图、家具与战斗界面（v0.4") for p in d.paragraphs):
        print("docx: 已有 v0.4 章节，跳过插入")
    else:
        for text, bold in NEW:
            np = anchor.insert_paragraph_before("")
            run = np.add_run(text)
            run.bold = bold
            if bold:
                run.font.size = docx.shared.Pt(12)
    # 下一步
    repl = {
        "美术资源与卡面动画：妖物 32 × 32 战斗立绘、玄符封印动画（卡面亮起→样貌压进卡心→背面符纹逐笔点亮）、右侧栏 UI 全套。":
            "美术资源：24 只妖物逐只手绘立绘（现在按卦象共用体型）、玄符封印动画（卡面亮起→样貌压进卡心→背面符纹逐笔点亮）。",
        "纵切片已可通关：":
            "纵切片已可通关（v0.4 已把贴图、家具通行、菜单窗口、战斗界面重做）：",
    }
    for p in d.paragraphs:
        t = p.text.strip()
        for k, v in repl.items():
            if t.startswith(k):
                for r in p.runs[1:]:
                    r._element.getparent().remove(r._element)
                run = p.runs[0] if p.runs else p.add_run("")
                run.text = v + t[len(k):]
    d.save(DOCX)
    print("docx ok:", DOCX)


if __name__ == "__main__":
    patch_xlsx()
    patch_docx()
