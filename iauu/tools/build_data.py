"""把 assets.json / world.json 包成可直接用 <script src> 引用的 JS（file:// 下 fetch 会被拦）"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))


def wrap(obj, name, out_path, banner):
    body = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("/* %s */\nwindow.%s=%s;\n" % (banner, name, body))
    print("%-28s %8.1f KB" % (os.path.basename(out_path), len(body) / 1024))


wrap(json.load(open(os.path.join(ROOT, "assets", "assets.json"), encoding="utf-8")),
     "ASSETS", os.path.join(ROOT, "assets", "assets.js"), "由 tools/build_data.py 生成，勿手改")
wrap(json.load(open(os.path.join(ROOT, "data", "world.json"), encoding="utf-8")),
     "WORLD", os.path.join(ROOT, "data", "world.js"), "由 tools/build_data.py 生成，勿手改")
