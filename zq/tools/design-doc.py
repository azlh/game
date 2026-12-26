# -*- coding: utf-8 -*-
"""
《逆转英杰传》游戏设定总表生成器
用法（项目根目录）：python tools/design-doc.py

流程：
  1. 调 tools/design-export.mjs 把 db.json + src/** 的设定抽成 tools/_design.json
  2. 用 openpyxl 生成 游戏设定总表.xlsx（14 个工作表）
  3. 计算数据指纹；指纹或版本变化时，往 tools/design-doc-history.json 追加一条更新记录
每次改完游戏本体代码，跑这一条命令，设定文档和更新记录就跟着更新。
"""
import hashlib
import json
import os
import subprocess
import sys
from datetime import datetime, timedelta, timezone

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.cell.cell import MergedCell

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOC = os.path.join(ROOT, '游戏设定总表.xlsx')
DATA = os.path.join(ROOT, 'tools', '_design.json')
HISTORY = os.path.join(ROOT, 'tools', 'design-doc-history.json')

CN = '微软雅黑'
EN = 'Arial'
INK = '1F2A37'
HEAD_FILL = PatternFill('solid', fgColor='E7ECF3')
SUB_FILL = PatternFill('solid', fgColor='F4F6F9')
LINE = Side(style='thin', color='C9D2DD')
THIN_BOTTOM = Border(bottom=LINE)


def run_export():
    from pathlib import Path
    hook = Path(os.path.join(ROOT, 'tools', '_vstrip-register.mjs')).as_uri()
    script = os.path.join(ROOT, 'tools', 'design-export.mjs')
    r = subprocess.run(['node', '--import', hook, script], cwd=ROOT,
                       capture_output=True, text=True, encoding='utf-8')
    if r.returncode != 0:
        print(r.stdout)
        print(r.stderr)
        sys.exit('导出失败：tools/design-export.mjs')
    return json.loads(r.stdout.strip().splitlines()[-1])


def dwidth(v):
    import unicodedata
    return sum(2 if unicodedata.east_asian_width(ch) in ('F', 'W') else 1 for ch in str(v or ''))


def fit_width(ws, col, values, min_w=8, max_w=43, bold=False, size=10):
    base = max((dwidth(v) for v in values), default=0)
    factor = max(1, size / 10) * (1.08 if bold else 1) * 1.12
    w = max(min_w, min(base * factor, max_w))
    letter = get_column_letter(col)
    cdim = ws.column_dimensions.get(letter)
    cur = (cdim.width or 0) if (cdim is not None and cdim.customWidth) else 0
    ws.column_dimensions[letter].width = max(cur, w)


def put_title(ws, row, text, span, sub=None):
    c = ws.cell(row=row, column=1, value=text)
    c.font = Font(name=CN, size=15, bold=True, color=INK)
    c.alignment = Alignment(vertical='center')
    if span > 1:
        ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=span)
    ws.row_dimensions[row].height = 26
    if sub:
        s = ws.cell(row=row + 1, column=1, value=sub)
        s.font = Font(name=EN, size=9, color='6B7684')
        s.alignment = Alignment(vertical='center')
        if span > 1:
            ws.merge_cells(start_row=row + 1, start_column=1, end_row=row + 1, end_column=span)
        return row + 2
    return row + 1


def put_section(ws, row, text):
    c = ws.cell(row=row, column=1, value=text)
    c.font = Font(name=CN, size=12, bold=True, color=INK)
    return row + 1


def put_note(ws, row, text, span):
    c = ws.cell(row=row, column=1, value=text)
    c.font = Font(name=CN, size=9, color='6B7684')
    c.alignment = Alignment(wrap_text=True, vertical='top')
    if span > 1:
        ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=span)
    return row + 1


def put_table(ws, row, headers, rows, *, formats=None, long_cols=(), center_cols=(),
              filter_it=True, first_col_num=False, max_width=43):
    """写一张表：表头浅底加粗 + 表头下细线 + 冻结（调用方自己冻结）"""
    formats = formats or {}
    hr = row
    for j, h in enumerate(headers, start=1):
        c = ws.cell(row=hr, column=j, value=h)
        c.font = Font(name=CN, size=10, bold=True, color=INK)
        c.fill = HEAD_FILL
        c.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
        c.border = THIN_BOTTOM
    ws.row_dimensions[hr].height = 22
    r = hr
    for i, data in enumerate(rows):
        r = hr + 1 + i
        for j, h in enumerate(headers, start=1):
            v = data.get(h, '') if isinstance(data, dict) else data[j - 1]
            if isinstance(v, (list, tuple)):
                v = '、'.join(str(x) for x in v)
            c = ws.cell(row=r, column=j, value=v)
            fmt = formats.get(h)
            is_num = isinstance(v, (int, float)) and not isinstance(v, bool)
            c.font = Font(name=EN if (is_num or fmt) else CN, size=10, color=INK)
            if fmt:
                c.number_format = fmt
            if h in center_cols or (is_num and j > 1):
                c.alignment = Alignment(horizontal='center', vertical='center',
                                        wrap_text=(h in long_cols))
            else:
                c.alignment = Alignment(horizontal='left', vertical='top',
                                        wrap_text=(h in long_cols))
    last = hr + len(rows)
    for j, h in enumerate(headers, start=1):
        vals = [h] + [(d.get(h, '') if isinstance(d, dict) else d[j - 1]) for d in rows]
        fit_width(ws, j, vals, bold=(j == 1), max_w=max_width if h not in long_cols else 43)
    if filter_it and rows:
        ws.auto_filter.ref = f'A{hr}:{get_column_letter(len(headers))}{last}'
    return last + 1


def pct(v, nd=0):
    """把「15」这种百分数源值换成 0.15，交给 number_format 显示"""
    try:
        return round(float(v) / 100.0, 6)
    except (TypeError, ValueError):
        return v


def fmt_time(s):
    return s if s else ''


def fingerprint(sources):
    h = hashlib.sha1()
    files = list(sources) + ['data/db.json', 'README.md']
    for rel in files:
        p = os.path.join(ROOT, rel)
        if not os.path.exists(p):
            continue
        h.update(rel.encode('utf-8'))
        with open(p, 'rb') as f:
            h.update(f.read())
    return h.hexdigest()


def load_history():
    if os.path.exists(HISTORY):
        try:
            with open(HISTORY, 'r', encoding='utf-8') as f:
                return json.load(f)
        except (OSError, ValueError):
            return []
    return []


def save_history(hist):
    with open(HISTORY, 'w', encoding='utf-8') as f:
        json.dump(hist, f, ensure_ascii=False, indent=1)


def delta_text(prev, cur):
    if not prev:
        return '首次生成'
    parts = []
    for k, label in (('classes', '兵种'), ('skills', '技能'), ('items', '道具'), ('heroes', '武将'),
                     ('dj', '敌将'), ('maps', '地图'), ('sections', '主线节'), ('quests', '任务'),
                     ('achievements', '成就'), ('rooms', '区块')):
        a, b = prev.get(k, 0), cur.get(k, 0)
        if a != b:
            parts.append(f'{label} {a}→{b}')
    return '、'.join(parts) if parts else '数值/文案调整（数量未变）'


def main():
    info = run_export()
    with open(DATA, 'r', encoding='utf-8') as f:
        d = json.load(f)

    meta = d['meta']
    meta['generatedAt'] = datetime.now(timezone(timedelta(hours=8))).strftime('%Y-%m-%d %H:%M')
    counts = meta['counts']
    fp = fingerprint(d['sources'])
    hist = load_history()
    prev = hist[-1] if hist else None
    changed = (prev is None) or (prev.get('fingerprint') != fp) or (prev.get('version') != meta['version'])
    if changed:
        rec = {
            'version': meta['version'],
            'generatedAt': meta['generatedAt'],
            'fingerprint': fp,
            'counts': counts,
            'note': delta_text((prev or {}).get('counts'), counts),
        }
        hist.append(rec)
        save_history(hist)
    cur = hist[-1]

    wb = Workbook()
    wb.remove(wb.active)

    # ============ 1. 总览与版本记录 ============
    ws = wb.create_sheet('总览与版本记录')
    ws.sheet_properties.tabColor = '2F4B7C'
    r = put_title(ws, 1, d['meta']['title'],
                  6, sub=f"自动生成 · 数据源见下表 · 生成于 {meta['generatedAt']}（{meta['version']}）")
    r += 1
    r = put_section(ws, r, '一、档案信息')
    kv = [
        {'项目': '游戏', '内容': '《逆转英杰传》· 像素战棋网页游戏（原生 HTML + ES Module）'},
        {'项目': '工程目录', '内容': r'C:\Users\carl\Documents\Github\Game\zq'},
        {'项目': '当前版本', '内容': f"{meta['version']}（index.html 顶栏同步显示）"},
        {'项目': '设定文档本版生成时间', '内容': meta['generatedAt']},
        {'项目': '数据档案版本', '内容': f"db.json version {meta['dbVersion']} · 更新于 {meta['dbUpdatedAt']}"},
        {'项目': '本次数据指纹', '内容': fp[:12]},
        {'项目': '规模', '内容': '兵种 {classes} · 技能 {skills} · 道具 {items} · 武将 {heroes} · 敌将 {dj} · 地图 {maps} · 主线节 {sections} · 任务 {quests} · 成就 {achievements} · 小世界区块 {rooms}'.format(**counts)},
    ]
    r = put_table(ws, r, ['项目', '内容'], kv, long_cols=('内容',), filter_it=False)
    r += 1

    r = put_section(ws, r, '二、工作簿导航')
    nav = [
        {'工作表': '世界观与序章', '内容': '河图 / 洛书 / 小世界 / 灵山 / 天数 / 正气 等核心设定，加序章全剧本', '关键': '序章台词 {} 条'.format(len(d['storyLines']))},
        {'工作表': '小世界·四合院', '内容': '7×7 地块网格、19 个区块、龙马神龟位置、大门与庭院范围', '关键': '起点 5,4'},
        {'工作表': '对话脚本·小世界', '内容': '龙马 / 神龟 / 议事堂 / 宅邸修缮 的全部分支台词', '关键': '{} 条'.format(len(d['estateLines']))},
        {'工作表': '主线·第一章', '内容': '第一章战国六节：年代、地图、目标、敌方构成、建议等级、经验、胜负台词', '关键': '6 节 · 1.1 必败'},
        {'工作表': '人物集', '内容': '52 名武将、4 名敌将、主角与两位小世界 NPC 的六维、兵种、技能、列传', '关键': '52 + 4'},
        {'工作表': '兵种设定', '内容': '24 个兵种的三级树、武器、攻击图案、移动与战斗系数、转职关系', '关键': '24 兵种 · 8 武器'},
        {'工作表': '技能设定', '内容': '60 个技能的八卦分类、分级、消耗、倍率、状态、地形加成', '关键': '60 技能'},
        {'工作表': '道具设定', '内容': '装备 / 消耗 / 材料 共 14 条，含背包分类', '关键': '14 条'},
        {'工作表': '数值与成长', '内容': '属性公式、等级与经验规则、转职门槛（唯一数值源 balance.js / config.js）', '关键': '改数值只看这里'},
        {'工作表': '成长曲线', '内容': '经验表 Lv1~20、敌我等级模板、第一章六节节奏、灵山妖兽成长', '关键': '一周目目标 Lv10'},
        {'工作表': '地图与战场', '内容': '10 张战局的尺寸、回合、目标、出生区、妖兽池、山道通道', '关键': '10 张图'},
        {'工作表': '任务与成就', '内容': '9 条任务（主线/支线）分点、6 个成就、洛书材料与天数说明', '关键': '9 任务'},
        {'工作表': '地形·天气·战斗', '内容': '12 种地形的移动消耗与防御、4 种天气、武器相克与伤害公式', '关键': '12 地形'},
        {'工作表': '操作与联调', '内容': '开局流程、操作键位、存档键、?admin=1 系列联调参数', '关键': '开发用'},
    ]
    r = put_table(ws, r, ['工作表', '内容', '关键'], nav, long_cols=('内容',), filter_it=False)
    r += 1

    r = put_section(ws, r, '三、更新记录（每次本体代码有改动、重新跑生成器就会追加一条）')
    hrows = []
    for i, h in enumerate(reversed(hist), start=1):
        hrows.append({
            '序号': len(hist) - i + 1,
            '生成时间': h['generatedAt'],
            '版本': h['version'],
            '数据指纹': (h['fingerprint'] or '')[:12],
            '规模变化': h['note'],
            '兵种': h['counts'].get('classes', ''),
            '技能': h['counts'].get('skills', ''),
            '武将': h['counts'].get('heroes', ''),
            '地图': h['counts'].get('maps', ''),
        })
    r = put_table(ws, r, ['序号', '生成时间', '版本', '数据指纹', '规模变化', '兵种', '技能', '武将', '地图'],
                  hrows, long_cols=('规模变化',), center_cols=('序号', '版本', '数据指纹'), filter_it=False)
    r = put_note(ws, r, '维护方式：改完代码后在项目根目录跑 `python tools/design-doc.py`（或双击「更新设定文档.bat」），本表会整份重建并在这里留下一条记录。', 9)
    r = put_note(ws, r, '数据指纹 = 下列源文件内容的 SHA1 前 12 位；指纹没变说明设定没动，不会重复追加记录。', 9)
    r += 1
    r = put_section(ws, r, '四、数据源文件')
    src = [{'文件': s, '作用': ''} for s in d['sources']]
    purpose = {
        'data/db.json': '兵种/技能/道具/武将/敌将/战局 的主档案，调试台读写的就是它',
        'src/config.js': '地形、天气、属性系数、战斗概率、相克、转职门槛',
        'src/data/balance.js': '等级/经验/敌方强度节奏（唯一数值源）',
        'src/data/chapter1.js': '第一章六节的剧情、目标、友军、敌force、胜负文案',
        'src/data/classes.js': '兵种表、武器表、攻击图案',
        'src/data/skills.js': '技能表与八卦元素',
        'src/data/quests.js': '任务定义（主线/支线 + 分点）',
        'src/data/estate.js': '小世界 7×7 区块与 NPC',
        'src/data/estateDialogue.js': '小世界对话脚本',
        'src/data/council.js': '议事堂章节与天数',
        'src/data/luoshu.js': '洛书解锁材料',
        'src/data/achievements.js': '成就',
        'src/view/story.js': '序章剧本',
    }
    for s in src:
        s['作用'] = purpose.get(s['文件'], '')
    r = put_table(ws, r, ['文件', '作用'], src, long_cols=('作用',), filter_it=False)
    ws.freeze_panes = None

    # ============ 2. 世界观与序章 ============
    ws = wb.create_sheet('世界观与序章')
    ws.sheet_properties.tabColor = '7A6A4F'
    r = put_title(ws, 1, '世界观与序章剧本', 6, sub='核心设定词条 + 序章全台词（从 src/view/story.js 抽取）')
    r += 1
    r = put_section(ws, r, '一、核心设定')
    lore = [
        {'词条': '河图', '设定': '黄河浮出的龙马背上的图。主角借它跳到有时空错误的节点，一条主线一节战役。河图上有一条「天数」进度：走完第六章最后一节才 100%。'},
        {'词条': '天数', '设定': d['daysNote'] + '（当前按第六章六节计：完成第六节最后一节即 100%）'},
        {'词条': '洛书', '设定': '洛水浮出的神龟背上的书。可回到已经完成的战役重打一遍（刷经验 / 补拿隐藏宝物）。开启需要先给神龟找一样材料。'},
        {'词条': '洛书之钥', '设定': '{}：{}'.format(d['luoMaterial']['name'], d['luoMaterial']['desc'])},
        {'词条': '正气值', '设定': '洛书上的一条刻度，随主角一路的取舍增减，影响最终结局；以「正气 +x（评价）」显示。'},
        {'词条': '小世界', '设定': '河图洛书里的一方小世界，一座 7×7 的四合院。主角的身体留在图书馆书架下，时间是龙马神龟按住的。'},
        {'词条': '灵山', '设定': '大门外的战场。仙顶在上、山脚在下，各有五条山道通道；八座灵山目前只有仙顶与山脚可去，其余封在云雾里。'},
        {'词条': '妖兽', '设定': '灵山上的敌人，等级随主角团等级成长、数量按出战人数的倍数生成；靠吞吃小世界的强者气息长大，神龟会这么提醒主角。'},
        {'词条': '主角', '设定': '从书架底下被卷进小世界的人。开局 Lv1、背包全空、武将全部未解锁，靠河图一节一节把人救回来。'},
        {'词条': '时空错误点', '设定': '主线：被人搅乱的时空裂缝。第一章六节都在战国，救下的人会加入队伍成为武将。'},
    ]
    r = put_table(ws, r, ['词条', '设定'], lore, long_cols=('设定',), filter_it=False)
    r += 1
    r = put_section(ws, r, '二、序章剧本（书架 → 小世界）')
    r = put_note(ws, r, '抽取规则：说话人取自剧本 who 字段（lm 龙马 / sg 神龟 / me 主角 / friend 陆晨 / lib 图书管理员），括号内文字为旁白；选项行以〔选项〕标注并给出跳转标记。', 6)
    r += 1
    rows = []
    for i, s in enumerate(d['storyLines'], start=1):
        rows.append({'序号': i, '场景': s['场景'], '说话人': s['说话人'], '台词': s['台词'],
                     '选项/跳转': (s['选项跳转'] or ''), '好感': s['好感']})
    r = put_table(ws, r, ['序号', '场景', '说话人', '台词', '选项/跳转', '好感'], rows,
                  long_cols=('台词',), center_cols=('序号', '场景', '说话人'), filter_it=False)
    ws.freeze_panes = None

    # ============ 3. 小世界·四合院 ============
    ws = wb.create_sheet('小世界·四合院')
    ws.sheet_properties.tabColor = '4F6F3E'
    cols = 8
    r = put_title(ws, 1, '小世界 · 四合院（7×7）', cols,
                  sub='地块 ID 不显示在游戏里，这里只用于沟通；5,4 是每次回到小世界的落点（庭院，无交互）')
    r += 1
    r = put_section(ws, r, '一、地块网格')
    grid_headers = ['行'] + [f'{c}' for c in range(1, 8)]
    grows = []
    for g in d['grid']:
        row = {'行': g['行']}
        for c in range(1, 8):
            row[str(c)] = g[f"{g['行']},{c}"]
        grows.append(row)
    r = put_table(ws, r, grid_headers, grows, center_cols=tuple(grid_headers), filter_it=False)
    r = put_note(ws, r, '★ = 主角每次返回小世界的落点（5,4）。格子里的「·龙马 / ·神龟」是 NPC 站位：走到该格再按确认（或点一次）才会说话。', cols)
    r += 1
    r = put_section(ws, r, '二、区块一览（19 个区块，可按多格合并）')
    r = put_table(ws, r, ['区块', '起始格', '覆盖', '交互', '可进入', '任务', '提示文本'],
                  d['rooms'], long_cols=('提示文本',), center_cols=('起始格', '覆盖', '可进入'), filter_it=False)
    r += 1
    r = put_section(ws, r, '三、NPC 与站位')
    r = put_table(ws, r, ['角色', 'id', '格子', '头像'], d['npcs'], center_cols=('id', '格子'), filter_it=False)
    r += 1
    r = put_section(ws, r, '四、小世界规则')
    rules = [
        '移动：方向键逐格移动；也可以用鼠标点击、触摸直接走到目标区块（每个区块之后都会有交互对象）。',
        'NPC 对话：格子上有 NPC 时，需要在该格再按一次确认键或点一次，才会弹出对话。',
        '庭院：以 5,4 为中心的九格是庭院（4,4~6,6 中的 3×3），只标一个「庭院」文本，本身没有任何交互。',
        '大门：7,3 / 7,4 / 7,5 三格划为大门区域，走过去按确认进入灵山战场。',
        '坐标显示：地块左上角的 ID 不在游戏里显示，顶栏只居中显示地图名称。',
        '任务归属：主线全部由龙马接取，支线全部由神龟接取（灵山巡视这条主线挂在神龟的教程里）。',
        '未修房屋：右后罩房、宅邸甲乙丙丁、左右倒座房共 7 处显示「房屋年久失修无法住人，也许可以修复？」，可接支线「修缮住房」。',
        '主角落点：每次从战场或主世界回到小世界，主角都落在 5,4（庭院），不是「归途」传送门。',
    ]
    for t in rules:
        r = put_note(ws, r, '· ' + t, cols)
    ws.freeze_panes = None

    # ============ 4. 对话脚本·小世界 ============
    ws = wb.create_sheet('对话脚本·小世界')
    ws.sheet_properties.tabColor = '8A7A5C'
    r = put_title(ws, 1, '小世界对话脚本', 5, sub='从 src/data/estateDialogue.js 抽取：龙马（主线）/ 神龟（支线）/ 议事堂 / 宅邸修缮')
    r += 1
    rows = []
    for i, s in enumerate(d['estateLines'], start=1):
        rows.append({'序号': i, '场景': s['场景'], '说话人': s['说话人'], '台词': s['台词'], '选项/跳转': s['选项跳转']})
    r = put_table(ws, r, ['序号', '场景', '说话人', '台词', '选项/跳转'], rows,
                  long_cols=('台词',), center_cols=('序号', '场景', '说话人'))
    ws.freeze_panes = 'A5'

    # ============ 5. 主线·第一章 ============
    ws = wb.create_sheet('主线·第一章')
    ws.sheet_properties.tabColor = '9E4A3A'
    hdr = ['章', '节', '标题', '战役', '年代', '地图key', '回合上限', '前置', '友军', '救援条件',
           '目标', '剧情', '敌方构成', '敌军总数', '建议Lv', '敌基准Lv', '通关经验', '失败经验', '奖励', '胜利台词', '失败台词']
    r = put_title(ws, 1, '主线 · 第一章「战国」', len(hdr),
                  sub='河图六节主线：1.1 必败（吴起救不下），1.2~1.6 逐节推进；每节经验与建议等级取自 balance.js 的 CH1_PACE')
    r += 1
    r = put_table(ws, r, hdr, d['sections'],
                  long_cols=('目标', '剧情', '敌方构成', '胜利台词', '失败台词', '救援条件'),
                  center_cols=('节', '回合上限', '敌军总数', '建议Lv', '敌基准Lv', '通关经验', '失败经验'),
                  filter_it=False)
    r = put_note(ws, r, '建议 Lv = 这一节开打时队伍大致应有的等级；敌基准 Lv 来自 CH1_PACE，主将再 +1~+2 级（敌基准 Lv≥4 的节 +2）。', len(hdr))
    r = put_note(ws, r, '1.1 是剧本指定的必死局：吴起阵亡即判负，但失败也算「有结果」，1.2 会解锁；失败经验 45 点保证一周目不会卡住。', len(hdr))
    ws.freeze_panes = 'D5'

    # ============ 6. 人物集 ============
    ws = wb.create_sheet('人物集')
    ws.sheet_properties.tabColor = '2F4B7C'
    hh = ['ID', '键', '姓名', '兵种', '等级', '主将', '武', '智', '体', '敏', '性', '德', '技能', '道具', '列传']
    r = put_title(ws, 1, '人物集 · 武将（52 名）', len(hh), sub='data/db.json → heroes；六维：武/智/体/敏/性/德')
    r += 1
    r = put_table(ws, r, hh, d['heroes'], long_cols=('技能', '道具', '列传'),
                  center_cols=('ID', '等级', '主将', '武', '智', '体', '敏', '性', '德'), filter_it=False)
    r += 1
    r = put_section(ws, r, '敌将（4 名，守护灵山山门的四灵兽）')
    dh = ['ID', '键', '姓名', '兵种', '等级', '武', '智', '体', '敏', '性', '德', '技能', '列传']
    r = put_table(ws, r, dh, d['foes'], long_cols=('列传',),
                  center_cols=('ID', '等级', '武', '智', '体', '敏', '性', '德'), filter_it=False)
    r += 1
    r = put_note(ws, r, '主角（步兵、开局 Lv1）与龙马 / 神龟（小世界 NPC）不在这份档案里，见「小世界·四合院」与「操作与联调」两页。', len(hh))
    ws.freeze_panes = 'D5'

    # ============ 7. 兵种 ============
    ws = wb.create_sheet('兵种设定')
    ws.sheet_properties.tabColor = '4F6F3E'
    ch_ = ['ID', 'key', '名称', '层级', '默认武器', '可持武器', '攻击图案', '移动', '攻击系数', '防御系数',
           '策略系数', '可转职至', '由谁转来', '不可进入地形', '描述']
    r = put_title(ws, 1, '兵种设定（24 个）', len(ch_), sub='data/db.json → classes；三级树：初级 Lv20 转中级、中级 Lv40 转高级（PROMOTE_LV）')
    r += 1
    r = put_table(ws, r, ch_, d['classes'],
                  formats={'攻击系数': '0.00', '防御系数': '0.00', '策略系数': '0.00'},
                  long_cols=('攻击图案', '可持武器', '可转职至', '由谁转来', '不可进入地形', '描述'),
                  center_cols=('ID', '层级', '移动'), filter_it=False)
    r += 1
    r = put_section(ws, r, '武器与相克')
    weapons = [
        {'武器': '短刃 dagger', '相克': '克 轻射 bow', '被克': '被 长刃 blade 克'},
        {'武器': '长刃 blade', '相克': '克 短刃 dagger', '被克': '被 轻射 bow 克'},
        {'武器': '轻射 bow', '相克': '克 长刃 blade', '被克': '被 短刃 dagger 克'},
        {'武器': '隐刃 x', '相克': '不参与相克', '被克': '—'},
        {'武器': '无刃', '相克': '不参与相克', '被克': '—'},
        {'武器': '飞刃', '相克': '不参与相克', '被克': '—'},
        {'武器': '重射', '相克': '不参与相克', '被克': '—'},
        {'武器': '坐骑 mount', '相克': '移动 +1（装备位）', '被克': '—'},
    ]
    r = put_table(ws, r, ['武器', '相克', '被克'], weapons, filter_it=False)
    r += 1
    r = put_section(ws, r, '攻击图案（射程形状）')
    pats = [{'图案': f"{k} {v['glyph']}", '覆盖': v['text']} for k, v in {
        'cross': {'glyph': '十', 'text': '上下左右 1 格'},
        'line2': {'glyph': '⁛', 'text': '上下左右第 2 格（隔一格）'},
        'xcross': {'glyph': 'X', 'text': '四个斜向 1 格'},
        'diag2': {'glyph': '∷', 'text': '四个斜向第 2 格'},
        'ring1': {'glyph': '米', 'text': '周围 8 格'},
        'ring2': {'glyph': '囗', 'text': '第二格一圈 16 格'},
        'line2x': {'glyph': '⁛X', 'text': '十字第 2 格 + 四个斜角'},
        'ring2line2': {'glyph': '囗⁛', 'text': '第二格一圈 + 十字第 2 格'},
        'range': {'glyph': '◎', 'text': '距离区间'},
    }.items()]
    r = put_table(ws, r, ['图案', '覆盖'], pats, long_cols=('覆盖',), filter_it=False)
    ws.freeze_panes = 'D5'

    # ============ 8. 技能 ============
    ws = wb.create_sheet('技能设定')
    ws.sheet_properties.tabColor = '8A5CD6'
    sh = ['key', '名称', '八卦', '类型', '分级', '解锁等级', '可用兵种', '精力', '倍率', '附加率',
          '持续回合', '射程', '范围半径', '吸血', '主状态', '复合状态', '目标', '地形加成', '地形削弱', '说明']
    r = put_title(ws, 1, '技能设定（60 个）', len(sh),
                  sub='src/data/skills.js；八卦八类：坎水/艮土/离火/巽风/震雷/兑木/乾金/坤迫；分级 初/中/高/超级')
    r += 1
    r = put_table(ws, r, sh, d['skills'],
                  formats={'倍率': '0.00', '附加率': '0%'},
                  long_cols=('可用兵种', '主状态', '复合状态', '地形加成', '地形削弱', '说明'),
                  center_cols=('八卦', '类型', '分级', '解锁等级', '精力', '持续回合', '射程', '范围半径', '吸血', '目标'),
                  filter_it=False)
    ws.freeze_panes = 'C5'

    # ============ 9. 道具 ============
    ws = wb.create_sheet('道具设定')
    ws.sheet_properties.tabColor = 'C9A227'
    ih = ['ID', 'key', '名称', '分类', '装备位', '武器', '攻', '防', '移', '说明']
    r = put_title(ws, 1, '道具设定（14 条）', len(ih), sub='data/db.json → items；背包分类：道具/武器/防具/宝物/礼物/材料')
    r += 1
    r = put_table(ws, r, ih, d['items'], long_cols=('说明',),
                  center_cols=('ID', '分类', '装备位', '攻', '防', '移'), filter_it=False)
    r += 1
    r = put_section(ws, r, '背包分类')
    kinds = [{'key': k, '分类': d['kinds']['KINDS'][k]} for k in d['kinds']['KIND_ORDER']]
    r = put_table(ws, r, ['key', '分类'], kinds, center_cols=('key',), filter_it=False)
    r = put_note(ws, r, '洛书之钥材料：{}（{}）'.format(d['luoMaterial']['name'], d['luoMaterial']['desc']), 10)
    ws.freeze_panes = 'D5'

    # ============ 10. 数值与成长 ============
    ws = wb.create_sheet('数值与成长')
    ws.sheet_properties.tabColor = '9E4A3A'
    r = put_title(ws, 1, '数值与成长', 8,
                  sub=f"唯一数值源 src/data/balance.js + src/config.js；主角开局 Lv{int(d['numbers']['LEVEL']['start'])}，一周目目标 大部分队员 Lv{int(d['numbers']['LEVEL']['goal'])}（硬上限 Lv{int(d['numbers']['LEVEL']['hardCap'])}）")
    r += 1
    r = put_section(ws, r, '一、属性 → 派生值')
    r = put_table(ws, r, ['派生值', '公式', '代入'], d['numbers']['STAT_ROWS'], long_cols=('公式', '代入'), filter_it=False)
    r += 1
    r = put_section(ws, r, '二、等级与经验')
    lv = d['numbers']['LEVEL']
    eg = d['numbers']['EXP_GAIN']
    lvrows = [
        {'项目': '经验曲线 expNeed(Lv)', '值': '24 + 12 × Lv', '说明': '升到下一级需要的经验'},
        {'项目': 'LEVEL.base / per', '值': f"{lv['base']} / {lv['per']}", '说明': '曲线基数与每级增量'},
        {'项目': 'LEVEL.growth', '值': lv['growth'], '说明': '每级属性 +4%'},
        {'项目': 'LEVEL.start / goal / hardCap', '值': f"{lv['start']} / {lv['goal']} / {lv['hardCap']}", '说明': '开局等级 / 一周目目标 / 硬上限'},
        {'项目': '每点伤害得经验', '值': eg['perDamage'], '说明': '打出多少伤害就按比例得多少经验'},
        {'项目': '每杀一个敌人', '值': eg['perKill'], '说明': '击杀奖励'},
        {'项目': '每受一点伤害', '值': eg['perHurt'], '说明': '挨打也有少量经验'},
        {'项目': '转职门槛', '值': '初级 Lv20 → 中级，中级 Lv40 → 高级', '说明': 'PROMOTE_LV'},
        {'项目': '回合上限', '值': d['numbers']['MAX_TURNS'], '说明': '超过判平局（各图可单独设 maxTurns）'},
    ]
    r = put_table(ws, r, ['项目', '值', '说明'], lvrows, long_cols=('说明',), filter_it=False)
    r += 1
    r = put_note(ws, r, '改数值只改 src/data/balance.js 与 src/config.js，改完跑一次本生成器，全表跟着变。', 8)
    ws.freeze_panes = None

    # ============ 10b. 成长曲线 ============
    ws = wb.create_sheet('成长曲线')
    ws.sheet_properties.tabColor = 'B06A3A'
    r = put_title(ws, 1, '成长曲线与敌人强度', 13,
                  sub='经验曲线 / 敌我等级模板 / 第一章节奏 / 灵山妖兽成长，全部来自 balance.js 与各战局档案')
    r += 1
    r = put_section(ws, r, '一、经验表（Lv1~Lv20）')
    r = put_table(ws, r, ['等级', '本级所需经验', '累计到本级'], d['numbers']['EXP_TABLE'],
                  center_cols=('等级', '本级所需经验', '累计到本级'), filter_it=False)
    r = put_note(ws, r, 'Lv1→Lv10 共 756 点经验；一周边打边涨（伤害/击杀/受伤都给经验），所以一周目到 Lv10 不需要额外刷。', 13)
    r += 1
    r = put_section(ws, r, '二、敌我等级模板（按等级直接算六维）')
    r = put_note(ws, r, '敌（主线 force / 妖兽）：武 8+1.2Lv，智 8+Lv，体 6+Lv，敏/性/德 8+Lv；友军（被救的武将）：武 9+Lv，智 10+2Lv，体 10+2Lv，敏/性 9+Lv，德 12+Lv。', 13)
    r = put_table(ws, r, ['等级', '敌武', '敌智', '敌体', '敌敏', '敌性', '敌德', '友武', '友智', '友体', '友敏', '友性', '友德'],
                  d['numbers']['ENEMY_LV'],
                  center_cols=('等级', '敌武', '敌智', '敌体', '敌敏', '敌性', '敌德', '友武', '友智', '友体', '友敏', '友性', '友德'),
                  filter_it=False)
    r += 1
    r = put_section(ws, r, '三、第一章六节节奏（CH1_PACE）')
    pace = []
    for k, v in d['numbers']['CH1_PACE'].items():
        pace.append({'节': k, '建议队伍Lv': v.get('expectLv'), '敌基准Lv': v.get('enemyLv'),
                     '通关经验': v.get('clearExp'), '失败经验': v.get('failExp', '')})
    r = put_table(ws, r, ['节', '建议队伍Lv', '敌基准Lv', '通关经验', '失败经验'], pace,
                  center_cols=('节', '建议队伍Lv', '敌基准Lv', '通关经验', '失败经验'), filter_it=False)
    r = put_note(ws, r, '追级：玩家刷过头时，敌方等级在基准上追加 min(2, floor((队伍平均Lv − 建议Lv) / 2))；主将在敌基准≥4 的节再 +2 级。', 13)
    r += 1
    r = put_section(ws, r, '四、灵山妖兽成长')
    r = put_table(ws, r, ['战场', '妖兽池', '数量', '等级', '说明'], [
        {'战场': m['名称'], '妖兽池': m['妖兽池'], '数量': m['妖兽参数'].split('，')[0].replace('数量=', ''),
         '等级': m['妖兽参数'].split('，')[1].replace('等级=', '') if '，' in m['妖兽参数'] else '',
         '说明': '清空妖兽也不结算，留在图上采材料、走山道；离开靠「退却」或山门通道'}
        for m in d['maps'] if m['妖兽池']
    ], long_cols=('妖兽池', '说明'), filter_it=False)
    ws.freeze_panes = None

    # ============ 11. 地图与战场 ============
    ws = wb.create_sheet('地图与战场')
    ws.sheet_properties.tabColor = '2F4B7C'
    mh = ['ID', 'key', '名称', '尺寸', '回合上限', '目标', '入场文本', '我方出生区格数', '敌方出生区格数',
          '我方默认站位', '敌方默认站位', '敌将构成', '妖兽池', '妖兽参数', '山道通道',
          '桥面格数', '山道格数', '树林格数', '山丘格数', '水域格数']
    r = put_title(ws, 1, '地图与战场（10 张）', len(mh),
                  sub='data/db.json → maps；行串只记地形，出生区与默认站位分开存（调试台可改）')
    r += 1
    r = put_table(ws, r, mh, d['maps'],
                  long_cols=('目标', '入场文本', '敌将构成', '山道通道'),
                  center_cols=('ID', '尺寸', '回合上限', '我方出生区格数', '敌方出生区格数', '我方默认站位',
                               '敌方默认站位', '桥面格数', '山道格数', '树林格数', '山丘格数', '水域格数'),
                  filter_it=False)
    r = put_note(ws, r, '灵山仙顶五通道：坎山（正上）/ 艮山（右上）/ 离山（正下）/ 巽山（右下）/ 下山通道（正右）→ 灵山脚；山脚五通道：乾山（正上）/ 坤山（正下）/ 震山（正右）/ 上山通道（正左）→ 仙顶 / 兑山（左下）。除上下山通道外其余八山暂时封着。', len(mh))
    ws.freeze_panes = 'D5'

    # ============ 12. 任务与成就 ============
    ws = wb.create_sheet('任务与成就')
    ws.sheet_properties.tabColor = '4F6F3E'
    qh = ['任务ID', '类型', '名称', '接取人', '介绍', '分点']
    r = put_title(ws, 1, '任务与成就', len(qh),
                  sub='src/data/quests.js + src/data/achievements.js；主线全归龙马，支线全归神龟')
    r += 1
    r = put_table(ws, r, qh, d['quests'], long_cols=('介绍', '分点'), center_cols=('任务ID', '类型'), filter_it=False)
    r += 1
    r = put_section(ws, r, '成就')
    for a in d['achievements']:
        r = put_note(ws, r, f"· {a['图标']} {a['名称']}（{a['ID']}）—— {a['说明']}", len(qh))
    r += 1
    r = put_section(ws, r, '洛书与天数')
    for t in (f"洛书解锁材料：{d['luoMaterial']['name']} —— {d['luoMaterial']['desc']}",
              f"天数：{d['daysNote']}",
              '正气值：随选择增减，正数偏善、负数偏恶，影响最终结局；显示为「正气 +x（评价）」'):
        r = put_note(ws, r, '· ' + t, len(qh))
    ws.freeze_panes = 'A5'

    # ============ 13. 地形·天气·战斗 ============
    ws = wb.create_sheet('地形·天气·战斗')
    ws.sheet_properties.tabColor = '62757F'
    r = put_title(ws, 1, '地形 · 天气 · 战斗参数', 6, sub='src/config.js（表格）+ engine/terrain.js（特殊规则）')
    r += 1
    r = put_section(ws, r, '一、地形（12 种）')
    tl = []
    for t in d['terrains']:
        tl.append({'符号': t['符号'], '名称': t['名称'], 'key': t['key'], '移动消耗': t['移动消耗'],
                   '防御加成': pct(t['防御加成'].replace('%', '')), '配色': t['配色']})
    r = put_table(ws, r, ['符号', '名称', 'key', '移动消耗', '防御加成', '配色'], tl,
                  formats={'防御加成': '0%'}, center_cols=('符号', '名称', 'key', '移动消耗', '配色'), filter_it=False)
    r = put_note(ws, r, '移动消耗 9 的「高山」即不可通行；山道 p 与道路参数一致，是灵山战场里连山门通道的人工石径。', 6)
    r += 1
    r = put_section(ws, r, '二、天气（每回合按概率变化，晴天是常态）')
    r = put_table(ws, r, ['天气', '信心', '策略修正', '说明'],
                  [{'天气': w['name'], '信心': w['morale'], '策略修正': w['strat'], '说明': w['desc']}
                   for w in d['numbers']['weathers']],
                  formats={'策略修正': '+0.00;-0.00'}, long_cols=('说明',), center_cols=('天气', '信心'), filter_it=False)
    r = put_note(ws, r, '变天概率：雨 {rain}、酷热 {heat}、大风 {wind}（其余回合维持晴天或按地形侵蚀规则变化）。'.format(**d['numbers']['WEATHER_CHANGE']), 6)
    r += 1
    r = put_section(ws, r, '三、伤害系数（MUL）')
    r = put_table(ws, r, ['参数', '值'], d['numbers']['MUL_ROWS'], center_cols=('参数', '值'), filter_it=False)
    r += 1
    r = put_section(ws, r, '四、命中 / 闪避 / 暴击 / 信心（COMBAT）')
    r = put_table(ws, r, ['参数', '值'], d['numbers']['COMBAT_ROWS'], center_cols=('参数', '值'), filter_it=False)
    r += 1
    r = put_section(ws, r, '五、关键公式（速查）')
    for t in (
        '物理伤害 =（武力 × 兵种 atkMod − 目标体质 × 0.75 × 兵种 defMod × defScale 0.75）× 克制(1.5 / 0.72) × 连击 × 暴击(1.45)',
        '策略伤害 =（智力 × 0.9 × 兵种 strat − 目标体质 × 0.75 × stratDefScale 0.5）× 技能倍率 × 八卦相性',
        '命中率 = baseHit 0.95 + 信心修正 − 敏捷差 × 0.006，夹在 35%~98%',
        '回击率 = 敏捷差 × 0.004（信心满档再 +0.06），回击伤害 × 0.7',
        '暴击率 = 幸运 × 0.005（信心满档再 +0.08），暴击伤害 × 1.45',
        '连击：敏捷差 ≥ 6 后每点 +4%，上限 30%，第二击 × 0.6',
        '策略命中 = 0.9 + 智力差 × 0.02，夹在 45%~98%；被闪避按幸运 × 0.003',
        '主将阵亡：LEADER_DEFEAT_ENDS = 真，主将阵亡直接判负',
    ):
        r = put_note(ws, r, '· ' + t, 6)
    ws.freeze_panes = None

    # ============ 14. 操作与联调 ============
    ws = wb.create_sheet('操作与联调')
    ws.sheet_properties.tabColor = 'B9C4CF'
    r = put_title(ws, 1, '操作 · 流程 · 开发联调', 4, sub='开发/测试用；正式玩法说明以 README 为准')
    r += 1
    r = put_section(ws, r, '一、游戏流程')
    r = put_table(ws, r, ['阶段', '内容'], [
        {'阶段': '① 开局', '内容': '主角命名 / 头像 → 大五人性格测试 → 得到初始兵种 → 序章（书架 → 被卷进小世界）'},
        {'阶段': '② 小世界', '内容': '7×7 四合院：找龙马领主线、找神龟领支线；正堂开议事堂（河图 / 洛书 / 唤灵）'},
        {'阶段': '③ 河图', '内容': '选一节主线 → 战斗准备（出阵人数上限 6）→ 战场'},
        {'阶段': '④ 结算', '内容': '胜负台词 + 本节经验；胜利招揽友军、解锁下一节'},
        {'阶段': '⑤ 灵山', '内容': '大门出去是灵山仙顶；踩下山通道到灵山脚；清空妖兽不结算，可继续采材料、走山道'},
    ], long_cols=('内容',), filter_it=False)
    r += 1
    r = put_section(ws, r, '二、操作键位（战斗中）')
    r = put_table(ws, r, ['按键', '作用'], [
        {'按键': '方向键 / WASD', '作用': '移动光标、小世界走格'},
        {'按键': 'Enter / 空格', '作用': '确认、推对话'},
        {'按键': 'X（小写 x）', '作用': '结束回合 / 返回'},
        {'按键': 'Esc', '作用': '取消、打开系统菜单'},
        {'按键': '鼠标点击 / 触摸', '作用': '直接点格子选中或移动'},
    ], filter_it=False)
    r += 1
    r = put_section(ws, r, '三、存档键（localStorage）')
    keys = [
        ('nz_party_v3', '队伍与武将档案'), ('nz_unlocked', '已解锁武将'), ('nz_chapter', '章节 cleared / failed'),
        ('nz_quests', '任务与分点进度'), ('nz_luo', '洛书解锁状态'), ('nz_zhengqi', '正气值'),
        ('nz_lingshan', '灵山足迹 seen/cleared/first'), ('nz_bag', '背包'), ('nz_wins', '胜利场次'),
        ('nz_ach', '成就'), ('nz_favor', '龙马/神龟好感'),
    ]
    r = put_table(ws, r, ['键', '内容'], [{'键': k, '内容': v} for k, v in keys], filter_it=False)
    r += 1
    r = put_section(ws, r, '四、联调参数（?admin=1 系列）')
    r = put_table(ws, r, ['参数', '作用'], [
        {'参数': '?admin=1', '作用': '清进度：主角步兵 Lv1、背包空、武将未解锁，直接落在庭院 5,4，跳过开局全部环节'},
        {'参数': '?admin=1&at=lingshan_peak', '作用': '直接开灵山仙顶战场'},
        {'参数': '?admin=1&at=lingshan_foot', '作用': '直接开灵山脚战场'},
        {'参数': '?admin=1&at=lingshan_peak&weak=1', '作用': '妖兽活力压到 1、我方血牛，用来验证「清空不结算」'},
        {'参数': '?admin=1&ch=ch1sN', '作用': '跳到第 N 节（自动补到该节建议等级的经验）'},
        {'参数': '?admin=1&ch=ch1sN&win=1', '作用': '直接判胜，看结算与招揽'},
        {'参数': '?admin=1&ch=ch1sN&lose=1', '作用': '直接判负，验证失败经验与解锁'},
    ], long_cols=('作用',), filter_it=False)
    r += 1
    r = put_section(ws, r, '五、维护命令')
    r = put_table(ws, r, ['命令', '作用'], [
        {'命令': 'python tools/design-doc.py', '作用': '重建本设定文档（先跑 node 导出，再出 xlsx，并在「总览与版本记录」里追一条记录）'},
        {'命令': 'node --import ./tools/_vstrip-register.mjs tools/design-export.mjs', '作用': '只导出 tools/_design.json（调试用）'},
        {'命令': 'node tools/dbcheck.mjs', '作用': '数据库自测：检查兵种/技能/武将引用的完整性'},
        {'命令': 'node tools/balance-sim.mjs', '作用': '数值双线核算：理想线 / 真实线的一周目等级'},
    ], long_cols=('作用',), filter_it=False)

    wb.save(DOC)
    print(json.dumps({
        'ok': True, 'file': DOC, 'sheets': len(wb.sheetnames), 'version': meta['version'],
        'appended': changed, 'records': len(hist),
    }, ensure_ascii=False))


if __name__ == '__main__':
    main()


