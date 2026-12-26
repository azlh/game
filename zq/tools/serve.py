"""开发用静态服务器 + 一个最小的存档接口。

比 python -m http.server 多两件事：
1. 关掉缓存，改 JS/CSS 后刷新就生效
2. 提供 /api/db 的读写（调试界面用它保存 data/db.json）

用法：python tools/serve.py [端口]
"""
import functools
import http.server
import json
import os
import socketserver
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = os.path.join(ROOT, "data", "db.json")
DB_ORIG = os.path.join(ROOT, "data", "db.orig.json")
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
SLOTS = 4  # 手动存档槽 1..4；槽 0 是自动存档


def save_dir():
    """存档放在玩家的本地 AppData\\Roaming 下（Windows），其它系统退到用户目录。"""
    base = os.environ.get("APPDATA") or os.path.join(os.path.expanduser("~"), ".config")
    d = os.path.join(base, "NiZhuanYingJieZhuan", "saves")
    os.makedirs(d, exist_ok=True)
    return d


def slot_path(slot):
    return os.path.join(save_dir(), "slot%d.json" % slot)


def read_meta(slot):
    p = slot_path(slot)
    if not os.path.exists(p):
        return {"slot": slot, "exists": False}
    try:
        with open(p, "r", encoding="utf-8") as f:
            data = json.load(f)
        leader = next((u for u in data.get("units", []) if u.get("leader")), None)
        return {
            "slot": slot,
            "exists": True,
            "at": data.get("at"),
            "turn": data.get("turn"),
            "mapName": data.get("mapName"),
            "player": data.get("player"),
            "hero": (leader.get("name") if leader else "") or data.get("hero") or "",
            "clsName": data.get("clsName") or (leader.get("cls") if leader else ""),
            "scene": data.get("scene") or "battle",
            "size": os.path.getsize(p),
        }
    except Exception as e:
        return {"slot": slot, "exists": False, "error": str(e)}


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".css": "text/css",
        ".json": "application/json",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, fmt, *args):  # 少刷屏
        pass

    # ---------- 存档接口 ----------
    def _json(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_db(self, path):
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as e:  # 文件丢了也别让服务器崩
            self._json({"error": str(e)}, 500)
            return None

    def do_GET(self):
        path = self.path.split("?")[0]
        query = dict(pair.split("=", 1) for pair in self.path.split("?")[1].split("&")) if "?" in self.path else {}
        if path == "/api/db":
            db = self._read_db(DB)
            if db is not None:
                self._json(db)
            return
        if path == "/api/saves":
            self._json({"dir": save_dir(), "slots": [read_meta(i) for i in range(0, SLOTS + 1)]})
            return
        if path == "/api/save":
            try:
                slot = int(query.get("slot", "1"))
            except ValueError:
                self._json({"error": "bad slot"}, 400)
                return
            p = slot_path(slot)
            if not os.path.exists(p):
                self._json({"error": "empty"}, 404)
                return
            try:
                with open(p, "r", encoding="utf-8") as f:
                    self._json({"ok": True, "data": json.load(f)})
            except Exception as e:
                self._json({"error": str(e)}, 500)
            return
        super().do_GET()

    def do_POST(self):
        path = self.path.split("?")[0]
        query = dict(pair.split("=", 1) for pair in self.path.split("?")[1].split("&")) if "?" in self.path else {}
        if path in ("/api/db", "/api/db/reset"):
            try:
                n = int(self.headers.get("Content-Length") or 0)
                raw = self.rfile.read(n) if n else b"{}"
                payload = json.loads(raw.decode("utf-8") or "{}")
            except Exception as e:
                self._json({"error": f"bad json: {e}"}, 400)
                return

            if self.path.endswith("/reset"):
                db = self._read_db(DB_ORIG)
                if db is None:
                    return
                with open(DB, "w", encoding="utf-8") as f:
                    json.dump(db, f, ensure_ascii=False, indent=2)
                self._json({"ok": True, "reset": True})
                return

            # 基本结构校验，防止把游戏数据写坏
            need = ["classes", "skills", "items", "heroes", "maps"]
            missing = [k for k in need if not isinstance(payload.get(k), list)]
            if missing:
                self._json({"error": f"missing fields: {missing}"}, 400)
                return

            with open(DB, "w", encoding="utf-8") as f:
                json.dump(payload, f, ensure_ascii=False, indent=2)
            counts = {k: len(payload[k]) for k in need}
            if isinstance(payload.get("dj"), list):
                counts["dj"] = len(payload["dj"])
            self._json({"ok": True, "counts": counts})
            return

        # ---- 存档槽 ----
        if path == "/api/save":
            try:
                n = int(self.headers.get("Content-Length") or 0)
                raw = self.rfile.read(n) if n else b"{}"
                payload = json.loads(raw.decode("utf-8") or "{}")
            except Exception as e:
                self._json({"error": f"bad json: {e}"}, 400)
                return
            try:
                slot = int(query.get("slot", "1"))
            except ValueError:
                self._json({"error": "bad slot"}, 400)
                return
            if slot < 0 or slot > SLOTS:
                self._json({"error": "slot out of range"}, 400)
                return

            if payload.get("action") == "delete":
                p = slot_path(slot)
                if os.path.exists(p):
                    os.remove(p)
                self._json({"ok": True, "deleted": slot})
                return

            data = payload.get("data") or payload
            if not isinstance(data.get("units"), list):
                self._json({"error": "missing units"}, 400)
                return
            with open(slot_path(slot), "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False, indent=1)
            self._json({"ok": True, "slot": slot, "meta": read_meta(slot), "dir": save_dir()})
            return

        self.send_error(404)


if __name__ == "__main__":
    handler = functools.partial(Handler, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.ThreadingTCPServer(("127.0.0.1", PORT), handler) as httpd:
        print(
            f"serving {ROOT}\n  game : http://127.0.0.1:{PORT}/index.html\n"
            f"  debug: http://127.0.0.1:{PORT}/debug.html\n  api  : /api/db (GET/POST)\n"
            f"  saves: {save_dir()}  （4 个存档槽，存在本机 AppData\\Roaming）"
        )
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass