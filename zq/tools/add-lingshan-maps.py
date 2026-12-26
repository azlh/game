# 一次性脚本：把灵山仙顶 / 灵山脚两张战局写进 data/db.json 与 data/db.orig.json
# 用法：python tools/add-lingshan-maps.py
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

PEAK_ROWS = [
    'MMMMMMMpMMMMMMM',
    'MM^^...p...^^MM',
    'M^..ff.p.ff..pM',
    'M^..f..p..f...M',
    'M..^^.p.^^....M',
    'M......p......M',
    'M......pppppppp',
    'M......p......M',
    'M..^^..p..^^..M',
    'M...f..p..f...M',
    'M^...f.p.f...pM',
    'M^^....p....^^M',
    'MMMMMMMpMMMMMMM',
]

FOOT_ROWS = [
    'MMMMMMMpMMMMMMM',
    'M^..ff.p.ff..^M',
    'M...f..p..f...M',
    'M..^^..p..^^..M',
    'M......p......M',
    'M.ff...p...ff.M',
    'p......p......p',
    'M.ff...p...ff.M',
    'M...f..p..f...M',
    'M^..f..p..f..^M',
    'M...ff.p.ff...M',
    'M.p..f.p.f...^M',
    'MMMMMMMpMMMMMMM',
]


def zone(rows, rects):
    h, w = len(rows), len(rows[0])
    grid = [['0'] * w for _ in range(h)]
    for x0, y0, x1, y1 in rects:
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if 0 <= y < h and 0 <= x < w:
                    grid[y][x] = '1'
    return [''.join(r) for r in grid]


def main():
    for name in PEAK_ROWS + FOOT_ROWS:
        assert len(name) == 15, name
    peak = {
        'id': 'zj003',
        'key': 'lingshan_peak',
        'name': '灵山仙顶',
        'intro': '大门一开，云海散在脚下。仙顶的妖兽靠吞吃小世界的强者气息长大，队伍越强，它们越壮。',
        'maxTurns': 60,
        'goals': [
            '击破山巅的妖兽，守住灵山仙顶这一段裂缝。',
            '踩上「下山通道」可以继续往灵山脚走。',
        ],
        'rows': PEAK_ROWS,
        'deploy': {
            'shu': zone(PEAK_ROWS, [(6, 10, 8, 11)]),
            'wei': zone(PEAK_ROWS, [(4, 1, 10, 3)]),
        },
        'spawns': {'shu': [], 'wei': []},
        'channels': [
            {'x': 7, 'y': 0, 'name': '坎山通道', 'note': '正上方的山口，云雾封着，暂时过不去。'},
            {'x': 13, 'y': 2, 'name': '艮山通道', 'note': '右上方的山口，云雾封着，暂时过不去。'},
            {'x': 7, 'y': 12, 'name': '离山通道', 'note': '正下方的山口，往下不是路。'},
            {'x': 13, 'y': 10, 'name': '巽山通道', 'note': '右下方的山口，云雾封着，暂时过不去。'},
            {'x': 14, 'y': 6, 'name': '下山通道', 'to': 'lingshan_foot', 'note': '顺着这条道下去，就是灵山脚。'},
        ],
        'beasts': {
            'pool': ['豪彘', '肥遗', '数斯', '当扈'],
            'perParty': 2,
            'lvScale': 1,
            'cls': 'beast',
            'skills': ['weibi'],
        },
    }
    foot = {
        'id': 'zj004',
        'key': 'lingshan_foot',
        'name': '灵山脚',
        'intro': '山道盘下来，正气已经淡了。这里离仙顶远，妖兽反而更多、更凶。',
        'maxTurns': 60,
        'goals': [
            '击破山脚的妖兽。',
            '左方「上山通道」可以回到灵山仙顶。',
        ],
        'rows': FOOT_ROWS,
        'deploy': {
            'shu': zone(FOOT_ROWS, [(1, 5, 3, 7)]),
            'wei': zone(FOOT_ROWS, [(8, 2, 13, 9)]),
        },
        'spawns': {'shu': [], 'wei': []},
        'channels': [
            {'x': 7, 'y': 0, 'name': '乾山通道', 'note': '正上方的山口，云雾封着，暂时过不去。'},
            {'x': 7, 'y': 12, 'name': '坤山通道', 'note': '正下方的山口，云雾封着，暂时过不去。'},
            {'x': 14, 'y': 6, 'name': '震山通道', 'note': '正右方的山口，云雾封着，暂时过不去。'},
            {'x': 0, 'y': 6, 'name': '上山通道', 'to': 'lingshan_peak', 'note': '顺着山道往上，回灵山仙顶。'},
            {'x': 2, 'y': 11, 'name': '兑山通道', 'note': '左下方的山口，云雾封着，暂时过不去。'},
        ],
        'beasts': {
            'pool': ['狌狌', '鹿蜀', '鯥', '羬羊'],
            'perParty': 3,
            'lvScale': 1.2,
            'cls': 'beast',
            'skills': ['weibi'],
        },
    }

    for fn in ('db.json', 'db.orig.json'):
        path = os.path.join(ROOT, 'data', fn)
        with open(path, encoding='utf-8') as f:
            db = json.load(f)
        maps = [m for m in db['maps'] if m.get('key') not in ('lingshan_peak', 'lingshan_foot')]
        maps.extend([peak, foot])
        db['maps'] = maps
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(db, f, ensure_ascii=False, indent=2)
            f.write('\n')
        print(f'{fn}: 战局 {len(maps)} 张 -> ' + ' / '.join(m['key'] for m in maps))


if __name__ == '__main__':
    sys.exit(main())
