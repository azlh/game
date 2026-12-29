"""拼接测试图：验证 blob 自动拼接的边缘是否自然，顺便当素材总览。"""
import os
import random
from PIL import Image, ImageDraw

from terrain import DIRS, TS


def load_atlases(meta, assets):
    out = {}
    for name, m in meta["materials"].items():
        ims = []
        for f in m["files"]:
            p = os.path.join(assets, "tiles", f)
            if os.path.exists(p):
                ims.append(Image.open(p).convert("RGBA"))
        out[name] = (m, ims)
    return out


def tile_img(atlas, idx, cols):
    x = (idx % cols) * TS
    y = (idx // cols) * TS
    return atlas.crop((x, y, x + TS, y + TS))


def mask_for(grid, x, y, mat):
    h = len(grid); w = len(grid[0])
    m = 0
    for dx, dy, bit in DIRS:
        nx, ny = x + dx, y + dy
        if 0 <= nx < w and 0 <= ny < h and grid[ny][nx] == mat:
            m |= bit
    if not (0 <= x < w and 0 <= y < h):
        m = 0
    return m


def render_map(grid, atlas, frame=0):
    h = len(grid); w = len(grid[0])
    out = Image.new("RGBA", (w * TS, h * TS), (0, 0, 0, 255))
    mats = list(atlas.keys())
    order = ["grass"] + [m for m in mats if m != "grass"]
    for mat in order:
        if mat not in atlas:
            continue
        m, ims = atlas[mat]
        if not ims:
            continue
        atlas_img = ims[min(frame, len(ims) - 1)]
        cols = m["cols"]
        for y in range(h):
            for x in range(w):
                if mat == "grass":
                    mk = 255
                elif grid[y][x] != mat:
                    continue
                else:
                    mk = 255 if mat in ("plank", "tilefloor", "stonefloor") else mask_for(grid, x, y, mat)
                idx = m["mask"].get(str(mk), m["mask"].get(mk, 0))
                if idx is None:
                    idx = 0
                out.alpha_composite(tile_img(atlas_img, idx, cols), (x * TS, y * TS))
    return out


def contact_sheet(meta, out_path, assets):
    atlas = load_atlases(meta, assets)
    W, H = 44, 24
    grid = [["grass"] * W for _ in range(H)]
    rnd = random.Random(7)
    # 主路：横向土路
    for x in range(0, W):
        for y in (10, 11):
            grid[y][x] = "dirt"
    # 石板广场
    for y in range(5, 10):
        for x in range(8, 20):
            grid[y][x] = "stone"
    # 农田
    for y in range(14, 19):
        for x in range(4, 15):
            grid[y][x] = "soil"
    # 水塘（带圆角）
    for y in range(3, 9):
        for x in range(30, 43):
            dx = (x - 36.5) / 6.0
            dy = (y - 5.5) / 2.8
            if dx * dx + dy * dy < 1:
                grid[y][x] = "water"
    # 沙岸
    for y in range(H):
        for x in range(W):
            if grid[y][x] == "water":
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = y + dy, x + dx
                        if 0 <= ny < H and 0 <= nx < W and grid[ny][nx] == "grass" and rnd.random() < 0.7:
                            grid[ny][nx] = "sand"
    # 木桥
    for x in range(28, 30):
        for y in range(3, 9):
            grid[y][x] = "wood"

    img = render_map(grid, atlas, 0)
    big = img.resize((img.width * 3, img.height * 3), Image.NEAREST)
    big.save(out_path)
    print("preview ->", out_path)
