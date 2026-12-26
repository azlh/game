# -*- coding: utf-8 -*-
"""全站版本号一键升级

用法：
    python tools/bump-version.py 54          # 把 src/**、index.html、style.css 里的 ?v=NN 全换成 ?v=54
    python tools/bump-version.py 54 --check  # 只体检：列出还没有升到目标版本的文件

顺带把 index.html 顶栏的 vNN 与那句「看不到 vNN 说明…」一起改掉。
debug.html / editor.* 是调试台自己的版本号，不动。
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def targets():
    out = []
    for base, _dirs, files in os.walk(os.path.join(ROOT, 'src')):
        for f in files:
            if f.endswith(('.js', '.css')):
                out.append(os.path.join(base, f))
    for name in ('index.html', 'style.css'):
        out.append(os.path.join(ROOT, name))
    return out


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    check = '--check' in sys.argv
    if not args:
        print('用法：python tools/bump-version.py <版本号> [--check]')
        return 1
    ver = args[0].lstrip('v')
    pat = re.compile(r'\?v=\d+')
    changed, stale = [], []
    for p in targets():
        with open(p, 'r', encoding='utf-8', newline='') as f:
            s = f.read()
        if pat.search(s) and '?v=' + ver not in s:
            stale.append(os.path.relpath(p, ROOT))
        n = pat.sub('?v=' + ver, s)
        if n != s:
            if not check:
                with open(p, 'w', encoding='utf-8', newline='') as f:
                    f.write(n)
            changed.append(os.path.relpath(p, ROOT))

    idx = os.path.join(ROOT, 'index.html')
    with open(idx, 'r', encoding='utf-8', newline='') as f:
        s = f.read()
    n = re.sub(r'看不到 v\d+ 说明', '看不到 v%s 说明' % ver, s)
    n = re.sub(r'>v\d+</span>', '>v%s</span>' % ver, n)
    if n != s and not check:
        with open(idx, 'w', encoding='utf-8', newline='') as f:
            f.write(n)

    if check:
        print({'version': ver, 'stale': stale})
        return 0 if not stale else 2
    print({'version': ver, 'files_changed': len(changed)})
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
