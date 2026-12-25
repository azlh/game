# -*- coding: utf-8 -*-
"""把「交互改版 v0.3」同步进两个设定文件（docx / xlsx），并输出 data/ui.json。
可重复运行：已存在的表会被覆盖，不会重复插入。
用法： python -X utf8 tools/update_spec_docs.py
"""
import io, json, os, copy
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
import docx

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XLSX = os.path.join(ROOT, "妖灵纪元 · 设定数据表.xlsx")
DOCX = os.path.join(ROOT, "妖灵纪元 · 游戏设定录.docx")
UIJSON = os.path.join(ROOT, "data", "ui.json")

# ---------------- 数据 ----------------
INPUT_ROWS = [
    ["动作", "键盘", "手柄", "鼠标", "触屏", "作用"],
    ["up 上", "W / ↑", "十字键上、左摇杆上", "指针移到上方选项", "点上方 / 左侧方向盘↑", "移动、在列表里往上选"],
    ["down 下", "S / ↓", "十字键下、左摇杆下", "指针移到下方选项", "点下方 / 方向盘↓", "移动、往下选"],
    ["left 左", "A / ←", "十字键左、左摇杆左", "指针移到左侧选项", "点左侧 / 方向盘←", "移动、向左换栏"],
    ["right 右", "D / →", "十字键右、左摇杆右", "指针移到右侧选项", "点右侧 / 方向盘→", "移动、向右换栏"],
    ["a 确认", "Z / Enter / 空格", "A（0 号键）", "左键点击选项", "点按选项", "交互、说话、确认、选招"],
    ["b 取消", "X / Esc / Backspace", "B（1 号键）、X（2 号键）", "点选项或对话框以外", "点空白", "返回、关闭菜单、退出对话"],
    ["menu 菜单", "R / Home", "Start（9 号键）", "点顶栏右上角「符」按钮", "点顶栏右上角「符」按钮", "唤出右侧栏灵讯"],
    ["view 功能", "Tab / Delete", "Select（8 号键）", "—", "—", "直接翻到妖兽录"],
    ["prev 上一栏", "Q / PageUp", "RB（5）、RT（7）", "滚轮上滚", "上滑", "向左/上一栏，背包上一分类"],
    ["next 下一栏", "E / PageDown", "LB（4）、LT（6）", "滚轮下滚", "下滑", "向右/下一栏，背包下一分类"],
    ["run 疾行", "Shift（按住）", "—", "—", "—", "移动速度加倍"],
    ["mute 静音", "M", "—", "—", "—", "音效与背景乐总开关"],
]

MENU_ROWS = [
    ["序", "栏位", "内容", "解锁条件", "操作要点"],
    [1, "符箓组", "六个槽位的妖物卡面：名字、等级、卦象、体力条、异常状态", "初始可用",
     "↑↓ 选槽，Z 看详情，详情里再按 Z 把这只排到第一格出战"],
    [2, "妖兽录", "24 只妖物的登记册，标注「目击 / 已封印」，详情含特性、招式、正文描述", "初始可用",
     "信息兽自动填充；目击即登记，封印后标记为已捕获"],
    [3, "背包", "分页：丹药 / 符箓 / 心法 / 法宝", "二楼自己房间床边拾起书包后解锁",
     "Q/E（或滚轮、RB/LB）换分类；没背书包出门会被母亲拦下"],
    [4, "学生卡", "编号 No.200-0417、姓名、资格、灵铢、图鉴进度、游戏时间、八枚道印格", "鉴定通过后盖章",
     "进无人区要刷这张卡；未鉴定时显示「（未鉴定）」"],
    [5, "存档/设置", "保存进度、读取进度、文字速度、战斗动画、音效、背景乐", "初始可用",
     "Z 执行或切换，←→ 改值；设置与存档一起写入浏览器 localStorage"],
]

BAG_ROWS = [
    ["分栏", "收纳内容", "代表道具", "说明"],
    ["丹药", "回复、解除异常", "灵砂（+20）、灵膏（+60）、醒神香、解麻针、火浣布、归元丹", "在背包里直接对队伍中第一只受伤的妖物生效"],
    ["符箓", "封印用", "素符（1.0×）、赤符（1.5×）、玄符（2.0×）、天篆符（4.0×）、残符（0.5×）", "只能在战斗菜单的「符箓」里甩出去"],
    ["心法", "可读文本", "鉴定手册、碎符残页、八象歌", "打开即阅读，走的是全屏书页"],
    ["法宝", "道印与装备", "青穗印、炉心印、界桩令、符匣扩容件、护腕·青穗", "看说明；八印集齐方可入无人区纵深"],
]

SET_ROWS = [
    ["设置项", "取值", "默认", "影响"],
    ["文字速度", "慢 / 普通 / 快", "普通", "打字机每帧推进 0.45 / 0.8 / 1.6 个字"],
    ["战斗动画", "开 / 关", "开", "受击抖动、拔群闪白；关掉后战斗更快"],
    ["音效", "开 / 关", "开", "WebAudio 方波短音（确认、命中、升级、道印）"],
    ["背景乐", "开 / 关", "开", "五声音阶 8bit 循环，两轨，音量很低"],
    ["存档", "localStorage", "—", "键名 iauu_save_v3，含队伍、图鉴、灵铢、道印、已拾道具、书包状态"],
    ["设置存档", "localStorage", "—", "键名 iauu_set_v1，单独存，换存档不丢设置"],
]

UI_JSON = {
    "version": "v0.3",
    "input": {
        "actions": ["up", "down", "left", "right", "a", "b", "menu", "view", "prev", "next", "run", "mute"],
        "keyboard": {
            "up": ["ArrowUp", "w", "W"], "down": ["ArrowDown", "s", "S"],
            "left": ["ArrowLeft", "a", "A"], "right": ["ArrowRight", "d", "D"],
            "a": ["z", "Z", "Enter", " "], "b": ["x", "X", "Escape", "Backspace"],
            "menu": ["r", "R", "Home"], "view": ["Tab", "Delete"],
            "prev": ["q", "Q", "PageUp"], "next": ["e", "E", "PageDown"],
            "run": ["Shift"], "mute": ["m", "M"]
        },
        "gamepad": {
            "dpad": {"12": "up", "13": "down", "14": "left", "15": "right"},
            "leftStick": "axes[0..1] 阈值 0.55",
            "buttons": {"0": "a", "1": "b", "2": "b", "3": "view", "8": "view",
                        "9": "menu", "5": "prev", "7": "prev", "4": "next", "6": "next"}
        },
        "mouse": {"click": "a", "clickBlank": "b", "wheelUp": "prev", "wheelDown": "next",
                  "hover": "选中", "hudButton": "menu"},
        "touch": {"tap": "a", "tapBlank": "b", "dpad": "左下虚拟方向盘", "ab": "右下 A/B", "hudButton": "menu"}
    },
    "menu": {"side": "right", "tabs": ["符箓组", "妖兽录", "背包", "学生卡", "存档/设置"],
             "slotCount": 6, "bagCats": ["丹药", "符箓", "心法", "法宝"]},
    "itemCat": {"灵砂": "丹药", "灵膏": "丹药", "醒神香": "丹药", "解麻针": "丹药",
                "火浣布": "丹药", "归元丹": "丹药",
                "素符": "符箓", "赤符": "符箓", "玄符": "符箓", "天篆符": "符箓", "残符": "符箓",
                "鉴定手册": "心法", "碎符残页": "心法", "八象歌": "心法",
                "青穗印": "法宝", "炉心印": "法宝", "界桩令": "法宝",
                "符匣扩容件": "法宝", "护腕·青穗": "法宝"},
    "settings": {"textSpeed": ["慢", "普通", "快"], "anim": True, "sfx": True, "bgm": True},
    "saveKeys": {"save": "iauu_save_v3", "settings": "iauu_set_v1"},
    "map": {"bagUnlock": "home2 床边书包", "bagUnlockFlag": "hasBag",
            "bagGate": "没背书包从家门出门会被母亲拦下"}
}

# ---------------- xlsx ----------------
HDR_FILL = PatternFill("solid", fgColor="FF2F3A38")
HDR_FONT = Font(bold=True, size=11, color="FFFFFFFF")
THIN = Border(bottom=Side(style="thin"))

def style_header(ws):
    for c in ws[1]:
        c.fill = HDR_FILL
        c.font = HDR_FONT
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        c.border = THIN
    ws.freeze_panes = "A2"

def set_widths(ws, widths):
    for i, w in enumerate(widths, start=1):
        ws.column_dimensions[openpyxl.utils.get_column_letter(i)].width = w

def rewrite_sheet(wb, name, rows, widths):
    if name in wb.sheetnames:
        del wb[name]
    ws = wb.create_sheet(name)
    for r in rows:
        ws.append(r)
    style_header(ws)
    set_widths(ws, widths)
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.alignment = Alignment(vertical="top", wrap_text=True)
    return ws

def patch_xlsx():
    wb = openpyxl.load_workbook(XLSX)
    # 00 总览 版本行
    ws0 = wb["00 总览"]
    for row in ws0.iter_rows(min_row=1, max_row=ws0.max_row):
        if row[0].value == "版本":
            row[1].value = "设定录 v0.3 · 2026-12-25 · 交互与菜单改版"
    # 07 道具：加背包分栏列 + 书包
    ws7 = wb["07 道具与符箓"]
    header = [c.value for c in ws7[1]]
    if "背包分栏" not in header:
        col = len(header) + 1
        ws7.cell(row=1, column=col, value="背包分栏")
        ws7.cell(row=1, column=col).fill = HDR_FILL
        ws7.cell(row=1, column=col).font = HDR_FONT
        ws7.cell(row=1, column=col).alignment = Alignment(horizontal="center", wrap_text=True)
        for r in range(2, ws7.max_row + 1):
            name = ws7.cell(row=r, column=1).value or ""
            cat = ws7.cell(row=r, column=2).value or ""
            if cat == "符箓":
                v = "符箓"
            elif cat == "药品":
                v = "丹药"
            elif cat in ("装备",):
                v = "法宝"
            elif name in ("鉴定手册", "碎符残页", "八象歌"):
                v = "心法"
            elif name in ("灵讯", "界桩令"):
                v = "法宝"
            else:
                v = "未分类"
            ws7.cell(row=r, column=col, value=v)
        ws7.column_dimensions[openpyxl.utils.get_column_letter(col)].width = 11
    names = [ws7.cell(row=r, column=1).value for r in range(2, ws7.max_row + 1)]
    if "书包" not in names:
        ws7.append(["书包", "关键", "母亲缝的旧书包，背上才解锁符囊（背包栏）",
                    "解锁背包", 0, "二楼自己房间床边"])
        r = ws7.max_row
        ws7.cell(row=r, column=len(header) + 1, value="法宝")

    rewrite_sheet(wb, "12 操作与输入", INPUT_ROWS, [12, 20, 24, 18, 20, 26])
    rewrite_sheet(wb, "13 菜单与背包", MENU_ROWS + [[]] + BAG_ROWS, [5, 11, 46, 26, 34])
    rewrite_sheet(wb, "14 设置与存档", SET_ROWS, [12, 14, 8, 60])
    # 13 表里 BAG_ROWS 的表头行加粗
    ws13 = wb["13 菜单与背包"]
    for row in ws13.iter_rows(min_row=1, max_row=ws13.max_row):
        if row[0].value == "分栏":
            for c in row:
                c.fill = HDR_FILL
                c.font = HDR_FONT
    wb.save(XLSX)
    print("xlsx ok:", XLSX)

# ---------------- docx ----------------
NEW_PARA = [
    ("交互与界面（v0.3 改版）", True),
    ("四个输入源统一成同一套动作，游戏里所有界面只认动作，不认设备。键盘、手柄、鼠标、触屏四路输入在同一个入口汇合，后续加设备不用改界面代码。", False),
    ("up / down / left / right：WASD 与方向键；手柄十字键与左摇杆；鼠标指到哪一项就选中哪一项；触屏点哪儿取哪儿，另配左下虚拟方向盘。鼠标或触屏点地图，角色朝点击方向走一步。", False),
    ("a 确认：Z、Enter、空格；手柄 A；鼠标左键；触屏点按。用于交互、说话、确认、选招。", False),
    ("b 取消：X、Esc、Backspace；手柄 B（备用 X）；点选项或对话框以外；触屏点空白。用于返回、关菜单、退出对话。", False),
    ("menu 菜单：R、Home；手柄 Start；点顶栏右上角的「符」按钮。唤出右侧栏灵讯。", False),
    ("view 功能：Tab、Delete；手柄 Select。直接翻到妖兽录，省两次按键。", False),
    ("prev / next 翻页：Q、PageUp / E、PageDown；手柄 RB、RT / LB、LT；鼠标滚轮上下；触屏上下滑。在背包里就是换分类，在别处就是换栏。", False),
    ("另外两个不占动作表的键：Shift 疾行（按住移动速度加倍），M 静音（音效与背景乐总开关）。", False),
    ("右侧栏结构（菜单键弹出，从上到下五项）：", True),
    ("一、符箓组：六个槽位，卡面直接读名字、等级、卦象、体力条与异常状态。Z 看详情，详情里再按 Z 把这只排到第一格出战。", False),
    ("二、妖兽录：24 只的登记册，分「目击」和「已封印」，条目里有特性、招式与那段正文描述。信息兽负责自动填充，玩家目击即登记。", False),
    ("三、背包：丹药、符箓、心法、法宝四栏，用 Q/E 换。这一栏开局是锁着的——书包在二楼自己房间的床边，背上才解锁；没背书包往门外走，母亲会把主角拦下来。这条设计是让「出门」这件事有一次仪式感，也顺势解释符匣放哪儿。", False),
    ("四、学生卡：编号 No.200-0417、姓名、资格、灵铢、图鉴进度、游戏时间，底下一排八格放道印。鉴定通过才盖章，没通过时显示「（未鉴定）」。进无人区要刷这张卡。", False),
    ("五、存档/设置：保存进度、读取进度、文字速度（慢 / 普通 / 快）、战斗动画开关、音效开关、背景乐开关。设置和存档一起写进浏览器本地，换存档不丢设置。", False),
    ("界面上有一处必须坚持的取舍：右侧栏常驻在右边，内容在左边，不做全屏覆盖式菜单。原因是这一作的菜单要被反复打开（换人、看属性、吃东西），全屏切换会打断走路的节奏；侧栏留着，地图还在余光里。", False),
]

def patch_docx():
    d = docx.Document(DOCX)
    ps = d.paragraphs
    # 版本行
    for p in ps:
        if p.text.strip().startswith("版本 v0.1"):
            for r in p.runs[1:]:
                r._element.getparent().remove(r._element)
            if p.runs:
                p.runs[0].text = "版本 v0.3 · 2026-12-25 · 项目路径 C:\\Users\\admin\\Documents\\GitHub\\game\\iauu"
            else:
                p.add_run("版本 v0.3 · 2026-12-25")
    # 符机段落改写
    for p in d.paragraphs:
        t = p.text.strip()
        if t.startswith("菜单键打开灵讯，六个页签"):
            for r in p.runs[1:]:
                r._element.getparent().remove(r._element)
            run = p.runs[0] if p.runs else p.add_run("")
            run.text = "菜单键打开灵讯，右侧栏五栏：符箓组、妖兽录、背包、学生卡、存档/设置。"
        elif t.startswith("队伍页显示妖物卡面"):
            for r in p.runs[1:]:
                r._element.getparent().remove(r._element)
            run = p.runs[0] if p.runs else p.add_run("")
            run.text = "符箓组页显示六格卡面，可换人、看招式、喂食；背包分丹药、符箓、心法、法宝四栏（详见「交互与界面」一节）。"
    # 插入新章节：放在「收集」段之前
    anchor = None
    for p in d.paragraphs:
        if p.text.strip() == "收集":
            anchor = p
            break
    if anchor is None:
        raise SystemExit("找不到插入锚点")
    if any(p.text.strip().startswith("交互与界面（v0.3") for p in d.paragraphs):
        print("docx: 已有交互章节，跳过插入")
    else:
        for text, bold in NEW_PARA:
            np = anchor.insert_paragraph_before("")
            run = np.add_run(text)
            run.bold = bold
            if bold:
                run.font.size = docx.shared.Pt(12)
    # 下一步
    repl = {
        "可玩纵切片：一条可通关的路线，家、第一中学、云溪观、后山草甸、第一场道馆战，含三选一初始、遇敌、封印、手机菜单、存档。":
            "纵切片已可通关：家（一楼＋二楼）、第一中学、云溪观、一号道路、后山草甸、铁炉县、铸金观、伪符工坊，两场道馆战、一次失控事件，含三选一初始、遇敌、封印、右侧栏灵讯、背包解锁、存档与设置。",
        "战斗与数值调优：把 37 个招式和 24 只妖物放进同一张算表跑一遍，确认前二十级没有压倒性属性。":
            "战斗与数值调优：把 37 个招式和 24 只妖物放进同一张算表跑一遍，确认前二十级没有压倒性属性；伪符工坊的火系妖物是第一个明确的属性门槛。",
        "美术资源与卡面动画：妖物 32 × 32 战斗立绘、玄符封印动画、符机 UI 全套。":
            "美术资源与卡面动画：妖物 32 × 32 战斗立绘、玄符封印动画（卡面亮起→样貌压进卡心→背面符纹逐笔点亮）、右侧栏 UI 全套。",
    }
    for p in d.paragraphs:
        t = p.text.strip()
        if t in repl:
            for r in p.runs[1:]:
                r._element.getparent().remove(r._element)
            run = p.runs[0] if p.runs else p.add_run("")
            run.text = repl[t]
    d.save(DOCX)
    print("docx ok:", DOCX)

if __name__ == "__main__":
    patch_xlsx()
    patch_docx()
    os.makedirs(os.path.dirname(UIJSON), exist_ok=True)
    io.open(UIJSON, "w", encoding="utf-8").write(json.dumps(UI_JSON, ensure_ascii=False, indent=1))
    print("ui.json ok:", UIJSON)
