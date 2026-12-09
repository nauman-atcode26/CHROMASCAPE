"""Zero-dependency local HTTP server & optional Pexels API proxy for CHROMASCAPE."""

import http.server
import json
import os
import socketserver
import urllib.error
import urllib.request
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
PORT = int(os.environ.get("PORT", "8765"))


def load_pexels_key() -> str:
    env_key = os.environ.get("PEXELS_API_KEY", "").strip()
    if env_key:
        return env_key

    env_file = ROOT_DIR / ".env"
    if env_file.exists():
        for raw_line in env_file.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            if k.strip() == "PEXELS_API_KEY":
                return v.strip().strip('"').strip("'")
    return ""


class ChromascapeHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".svg": "image/svg+xml",
        ".json": "application/json; charset=utf-8",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT_DIR), **kwargs)

    def do_GET(self):
        if self.path == "/api/status":
            self._handle_status()
            return

        if self.path.startswith("/api/pexels/"):
            self._handle_pexels_proxy()
            return

        super().do_GET()

    def _handle_status(self):
        key = load_pexels_key()
        payload = json.dumps({"hasServerKey": bool(key)}).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def _handle_pexels_proxy(self):
        key = load_pexels_key()
        if not key:
            self.send_error(401, "PEXELS_API_KEY not configured on server")
            return

        pexels_path = self.path[len("/api/pexels"):]
        target_url = f"https://api.pexels.com/v1{pexels_path}"
        req = urllib.request.Request(
            target_url,
            headers={
                "Authorization": key,
                "User-Agent": "ChromascapeStudio/1.0",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=12) as resp:
                body = resp.read()
                self.send_response(resp.status)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                for h in ("X-Ratelimit-Limit", "X-Ratelimit-Remaining", "X-Ratelimit-Reset"):
                    val = resp.headers.get(h)
                    if val is not None:
                        self.send_header(h, val)
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
        except urllib.error.HTTPError as err:
            body = err.read()
            self.send_response(err.code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        except Exception as exc:
            msg = json.dumps({"error": str(exc)}).encode("utf-8")
            self.send_response(502)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(msg)))
            self.end_headers()
            self.wfile.write(msg)


class ThreadingTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True


if __name__ == "__main__":
    with ThreadingTCPServer(("127.0.0.1", PORT), ChromascapeHandler) as httpd:
        print(f"CHROMASCAPE running at http://127.0.0.1:{PORT}")
        httpd.serve_forever()
