# -*- coding: utf-8 -*-
"""把生成出来的云海图压成硬边像素风，存成 assets/scenes/clouds.png"""
from PIL import Image

SRC = 'assets/scenes/_clouds_raw.png'
OUT = 'assets/scenes/clouds.png'

src = Image.open(SRC).convert('RGB')
w, h = src.size
# 先按 4px 一格降采样（颜色取平均），再用最近邻放大 4 倍 → 得到方块状像素
small_w = 384
small_h = max(1, round(small_w * h / w))
small = src.resize((small_w, small_h), Image.LANCZOS)
# 限色调色板，去掉渐变里的杂色
small = small.quantize(colors=48, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
out = small.resize((small_w * 4, small_h * 4), Image.NEAREST)
out.save(OUT, optimize=True)
print({'size': out.size, 'bytes': __import__('os').path.getsize(OUT)})
