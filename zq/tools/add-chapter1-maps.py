# 把第一章六张战役地图写进 data/db.json 与 data/db.orig.json
# 用法：python tools/add-chapter1-maps.py
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def blank(w, h, ch='.'):
    return [[ch for _ in range(w)] for _ in range(h)]

def fill(g, x0, y0, x1, y1, ch):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if 0 <= y < len(g) and 0 <= x < len(g[0]):
                g[y][x] = ch

def put(g, pts, ch):
    for (x, y) in pts:
        g[y][x] = ch

def rows(g):
    return [''.join(r) for r in g]

def zone(w, h, x0, y0, x1, y1):
    return [''.join('1' if (x0 <= x <= x1 and y0 <= y <= y1) else '0' for x in range(w)) for y in range(h)]

def build_yidu():
    w, h = 18, 12
    g = blank(w, h)
    fill(g, 1, 9, 5, 10, 'f')
    fill(g, 12, 0, 17, 1, 'C')
    fill(g, 17, 2, 17, 3, 'C')
    fill(g, 2, 1, 4, 2, 'f')
    put(g, [(3, 2)], 'v')
    put(g, [(2, 3), (4, 3)], 'f')
    fill(g, 8, 0, 9, 11, '~')
    fill(g, 8, 5, 9, 5, '=')
    for x in range(0, 8):
        g[5][x] = ','
    for x in range(10, 15):
        g[5][x] = ','
    return w, h, g

def build_lishan():
    w, h = 14, 10
    g = blank(w, h)
    fill(g, 0, 0, 13, 0, '^')
    fill(g, 0, 1, 3, 1, '^')
    fill(g, 10, 1, 13, 1, '^')
    fill(g, 0, 4, 2, 6, 'f')
    fill(g, 12, 7, 13, 8, 'f')
    put(g, [(9, 1)], 'v')
    for x in range(0, 9):
        g[7][x] = ','
    put(g, [(5, 4), (6, 5), (7, 4)], 'f')
    return w, h, g

def build_linzi():
    w, h = 14, 10
    g = blank(w, h)
    fill(g, 6, 2, 8, 3, 'C')
    fill(g, 6, 6, 8, 7, 'C')
    fill(g, 12, 1, 13, 2, 'C')
    fill(g, 0, 1, 1, 2, 'f')
    for x in range(4, 14):
        g[4][x] = ','
    for y in range(1, 10):
        g[y][4] = ','
    put(g, [(10, 1)], 'v')
    return w, h, g

def build_duyou():
    w, h = 14, 10
    g = blank(w, h)
    fill(g, 2, 1, 4, 2, '^')
    fill(g, 10, 0, 13, 1, 'f')
    put(g, [(7, 3)], 'v')
    for x in range(0, 14):
        g[5][x] = ','
    put(g, [(0, 3), (1, 7), (12, 8)], 'f')
    return w, h, g

def build_handan():
    w, h = 16, 11
    g = blank(w, h)
    fill(g, 10, 0, 15, 1, 'C')
    fill(g, 0, 0, 1, 2, 'f')
    fill(g, 6, 3, 7, 4, 'f')
    put(g, [(4, 2)], 'v')
    for y in range(2, 10):
        g[y][8] = ','
    for x in range(0, 8):
        g[6][x] = ','
    return w, h, g

def build_yangzhou():
    w, h = 16, 11
    g = blank(w, h)
    fill(g, 0, 0, 15, 1, 's')
    fill(g, 0, 2, 2, 2, 's')
    fill(g, 4, 0, 7, 1, '^')
    fill(g, 0, 0, 1, 1, 'f')
    put(g, [(3, 2)], 'v')
    for x in range(0, 9):
        g[6][x] = ','
    put(g, [(9, 9), (10, 10)], 's')
    return w, h, g

MAPS = [
    dict(key='ch1_yidu', name='郢都之战', section='ch1s1', builder=build_yidu,
         sutitle='第一章 1.1 · 吴起', maxTurns=20,
         intro='楚悼王新丧，郢都旧贵族围杀吴起。大河横在中间，吴起在对面。',
         goals=['保住吴起（这一节注定失败）'],
         shu=(1, 4, 3, 7), wei=(12, 2, 17, 9),
         forces=[
             dict(name='楚国旧贵族', cls='retainer', count=1, place=[[5, 5]]),
             dict(name='楚国旧贵族', cls='retainer', count=1, leader=True, place=[[16, 5]]),
             dict(name='宗室大臣', cls='scholar', count=5,
                  place=[[14, 4], [14, 6], [17, 4], [17, 6], [14, 5]]),
         ]),
    dict(key='ch1_lishan', name='骊山之战', section='ch1s2', builder=build_lishan,
         sutitle='第一章 1.2 · 救扁鹊', maxTurns=16,
         intro='李醯带着秦国刺客追到骊山脚下，扁鹊的药箱翻在路边。',
         goals=['保住扁鹊', '击破李醯'],
         shu=(1, 4, 2, 7), wei=(9, 2, 13, 8),
         forces=[
             dict(name='李醯', cls='advisor', count=1, leader=True, place=[[11, 4]]),
             dict(name='秦国刺客', cls='spy', count=1, place=[[10, 6]]),
             dict(name='秦国刺客', cls='spy', count=1, place=[[12, 6]]),
         ]),
    dict(key='ch1_linzi', name='临淄之战', section='ch1s3', builder=build_linzi,
         sutitle='第一章 1.3 · 病救田司马', maxTurns=18,
         intro='临淄的巷子里，鲍氏、高氏的车驾堵住了田司马的府门。',
         goals=['扁鹊解毒', '保住田司马', '击破鲍氏'],
         shu=(1, 4, 2, 7), wei=(9, 2, 13, 8),
         forces=[
             dict(name='鲍氏', cls='retainer', count=1, leader=True, place=[[10, 3]]),
             dict(name='高氏', cls='advisor', count=1, place=[[10, 6]]),
             dict(name='齐国贵族', cls='scholar', count=4,
                  place=[[9, 2], [9, 5], [11, 4], [11, 7]]),
         ]),
    dict(key='ch1_duyou', name='杜邮之战', section='ch1s4', builder=build_duyou,
         sutitle='第一章 1.4 · 抢险白起', maxTurns=20,
         intro='杜邮亭外都是秦军。赐剑已经摆在案上。',
         goals=['抢在赐剑之前救下白起', '击破范雎'],
         shu=(1, 4, 2, 7), wei=(8, 2, 13, 8),
         forces=[
             dict(name='范雎', cls='strategist', count=1, leader=True, place=[[12, 4]]),
             dict(name='秦国将士', cls='infantry', count=4,
                  place=[[9, 3], [9, 5], [10, 2], [10, 7]]),
             dict(name='秦国将士', cls='archer', count=4,
                  place=[[11, 3], [11, 6], [12, 2], [12, 7]]),
         ]),
    dict(key='ch1_handan', name='邯郸之战', section='ch1s5', builder=build_handan,
         sutitle='第一章 1.5 · 抢险李牧', maxTurns=22,
         intro='邯郸城外的赵军，围的是自己最后一位大将。',
         goals=['保住李牧', '击破郭开'],
         shu=(1, 5, 3, 9), wei=(9, 2, 14, 9),
         forces=[
             dict(name='郭开', cls='advisor', count=1, leader=True, place=[[12, 5]]),
             dict(name='赵国将士', cls='heavyinf', count=6,
                  place=[[9, 3], [9, 6], [11, 2], [11, 7], [13, 4], [13, 8]]),
             dict(name='赵国将士', cls='archer', count=3,
                  place=[[10, 4], [10, 8], [12, 2]]),
             dict(name='赵国将士', cls='cavalry', count=3,
                  place=[[13, 2], [14, 5], [13, 9]]),
         ]),
    dict(key='ch1_yangzhou', name='阳周之战', section='ch1s6', builder=build_yangzhou,
         sutitle='第一章 1.6 · 蒙恬', maxTurns=24,
         intro='阳周的雪没到膝盖。伪诏在赵高手里，蒙恬在囚车里。',
         goals=['保住蒙恬', '击破赵高'],
         shu=(1, 5, 3, 9), wei=(8, 2, 14, 9),
         forces=[
             dict(name='赵高', cls='strategist', count=1, leader=True, place=[[13, 5]]),
             dict(name='秦国将士', cls='heavyinf', count=6,
                  place=[[8, 3], [8, 6], [10, 2], [10, 8], [12, 3], [12, 8]]),
             dict(name='秦国将士', cls='crossbow', count=5,
                  place=[[9, 4], [9, 7], [11, 2], [11, 6], [13, 2]]),
             dict(name='秦国将士', cls='cavalry', count=4,
                  place=[[14, 3], [14, 5], [14, 7], [13, 9]]),
         ]),
]

def main():
    for path in ('data/db.json', 'data/db.orig.json'):
        full = os.path.join(ROOT, path)
        with open(full, encoding='utf-8') as f:
            db = json.load(f)
        maps = db.setdefault('maps', [])
        for spec in MAPS:
            w, h, g = spec['builder']()
            for y, row in enumerate(rows(g)):
                assert len(row) == w, f'{spec["key"]} row {y} 宽度 {len(row)} != {w}'
            rec = {
                'key': spec['key'],
                'name': spec['name'],
                'section': spec['section'],
                'chapter': 'ch1',
                'subtitle': spec['sutitle'],
                'intro': spec['intro'],
                'goals': spec['goals'],
                'maxTurns': spec['maxTurns'],
                'rows': rows(g),
                'deploy': {
                    'shu': zone(w, h, *spec['shu']),
                    'wei': zone(w, h, *spec['wei']),
                },
                'spawns': {'shu': [], 'wei': []},
                'channels': [],
                'beasts': None,
                'forces': [
                    dict(
                        name=f['name'], cls=f['cls'], count=f.get('count', 1),
                        leader=bool(f.get('leader')),
                        place=[{'x': p[0], 'y': p[1]} for p in f.get('place', [])],
                    )
                    for f in spec.get('forces', [])
                ],
            }
            idx = next((i for i, m in enumerate(maps) if m.get('key') == spec['key']), None)
            if idx is None:
                maps.append(rec)
            else:
                maps[idx] = rec
            # 地形合法性自查：把我方出生区落在非水域/高山上
            for y in range(h):
                for x in range(w):
                    if rec['deploy']['shu'][y][x] == '1':
                        assert g[y][x] not in '~M', f'{spec["key"]} 己方出生点 ({x},{y}) 落在 {g[y][x]}'
        with open(full, 'w', encoding='utf-8') as f:
            json.dump(db, f, ensure_ascii=False, indent=2)
            f.write('\n')
        print(path, 'ok · maps =', len(maps))

if __name__ == '__main__':
    main()
