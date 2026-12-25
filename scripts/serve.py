"""手元で表示するためのサーバー。Cloudflare Pages と同じURL（/map や /station/shinjuku）で開ける。

使い方: python3 scripts/serve.py [ポート番号]
"""
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PUBLIC = Path(__file__).resolve().parent.parent / "public"


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PUBLIC), **kwargs)

    def translate_path(self, path):
        file = Path(super().translate_path(path))
        if file.exists():
            return str(file)
        page = file.with_suffix(".html")
        return str(page if page.exists() else PUBLIC / "index.html")

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print(f"http://localhost:{port}/")
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
