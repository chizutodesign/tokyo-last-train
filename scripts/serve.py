"""手元で表示するためのサーバー。Cloudflare Pages と同じURL（/map や /station/shinjuku）で開ける。

使い方: python3 scripts/serve.py [ポート番号]
"""
import io
import re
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

    def send_head(self):
        # /station/<駅> では、functions/station/[[id]].js と同じように、HTMLの中のパスを深さの分だけ戻す
        path = self.path.split("?")[0]
        if not path.startswith("/station/"):
            return super().send_head()
        up = "../" * (path.count("/") - 1)
        html = (PUBLIC / "index.html").read_text(encoding="utf-8")
        body = re.sub(r'(<(?:link|a|script)\b[^>]*?\b(?:href|src)=")(?![a-z]+:|/|#)', rf"\g<1>{up}", html).encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        return io.BytesIO(body)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print(f"http://localhost:{port}/")
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
