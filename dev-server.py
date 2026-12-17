#!/usr/bin/env python3
"""
Local Full-Stack Development Server for Academic Appeal Desk.
Serves both static portals (Client at / and Admin at /admin) AND the live REST API (/api/*)
using the exact same backend router deployed to Vercel.
"""

import argparse
import os
import socket
import sys
import threading
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT_DIR = Path(__file__).resolve().parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.config import get_admin_diagnostics
from backend.db import ensure_initialized
from backend.router import handle_api_request


class ThreadingHTTPServerV6(ThreadingHTTPServer):
    address_family = socket.AF_INET6


class FullStackDevHandler(SimpleHTTPRequestHandler):
    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        self.send_header("Referrer-Policy", "no-referrer-when-downgrade")
        self.send_header("Cross-Origin-Opener-Policy", "same-origin-allow-popups")
        super().end_headers()

    def _is_api(self) -> bool:
        return urlparse(self.path).path.startswith("/api")

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        host_hdr = (self.headers.get("Host") or "").strip()
        if not parsed.path.startswith("/api") and (
            host_hdr.startswith("127.0.0.1") or host_hdr.startswith("[::1]")
        ):
            port_part = f":{getattr(self.server, 'server_port', 8000)}"
            if ":" in host_hdr and not host_hdr.startswith("["):
                port_part = ":" + host_hdr.split(":", 1)[1]
            elif "]:" in host_hdr:
                port_part = ":" + host_hdr.split("]:", 1)[1]
            self.send_response(302)
            self.send_header("Location", f"http://localhost{port_part}{self.path}")
            self.end_headers()
            return
        if parsed.path.startswith("/api"):
            handle_api_request(self, "GET")
            return
        if parsed.path in ("/admin", "/admin/"):
            self.path = "/admin.html"
        # Block direct static download of private files (.env, data/, backend/)
        blocked_prefixes = ("/.env", "/data/", "/backend/", "/api/")
        if any(parsed.path.lower().startswith(p) for p in blocked_prefixes):
            self.send_error(403, "Forbidden")
            return
        super().do_GET()

    def do_POST(self) -> None:
        if self._is_api():
            handle_api_request(self, "POST")
            return
        self.send_error(405, "Method Not Allowed")

    def do_PUT(self) -> None:
        if self._is_api():
            handle_api_request(self, "PUT")
            return
        self.send_error(405, "Method Not Allowed")

    def do_DELETE(self) -> None:
        if self._is_api():
            handle_api_request(self, "DELETE")
            return
        self.send_error(405, "Method Not Allowed")

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()

    def log_message(self, format: str, *args) -> None:
        sys.stdout.write(f"[dev-server] {self.address_string()} - {format % args}\n")
        sys.stdout.flush()


def main() -> None:
    parser = argparse.ArgumentParser(description="Run local full-stack server for Academic Appeal Desk.")
    parser.add_argument("--host", default="localhost", help="Host interface (default: localhost)")
    parser.add_argument("--port", type=int, default=8000, help="Port number (default: 8000)")
    parser.add_argument("--open", action="store_true", help="Open the client portal in the default browser")
    args = parser.parse_args()

    ensure_initialized()
    cfg = get_admin_diagnostics()

    is_loopback = args.host.lower() in ("localhost", "127.0.0.1", "::1")
    bind_host = "127.0.0.1" if is_loopback else args.host
    public_host = "localhost" if is_loopback else args.host

    handler = partial(FullStackDevHandler, directory=str(ROOT_DIR))
    server = ThreadingHTTPServer((bind_host, args.port), handler)
    v6_server = None
    if is_loopback:
        try:
            v6_server = ThreadingHTTPServerV6(("::1", args.port), handler)
            threading.Thread(target=v6_server.serve_forever, daemon=True).start()
        except OSError:
            v6_server = None

    url = f"http://{public_host}:{args.port}"

    print("=" * 72)
    print("  Academic Appeal Desk - Full-Stack Local Server (Vercel-Compatible)")
    print(f"  Client Portal : {url}/")
    print(f"  Admin Portal  : {url}/admin")
    print(f"  Database Mode : {cfg['databaseMode'].upper()}  |  Mail: {cfg['mailProvider'].upper() if cfg['mailConfigured'] else 'Instant Signup (no SMTP set)'}")
    print(f"  Google OAuth  : {'ON' if cfg['googleConfigured'] else 'Hidden until GOOGLE_CLIENT_ID set'}  |  Yoco Checkout: {'ON' if cfg['yocoConfigured'] else 'Sandbox (.env)'}")
    print("  Press Ctrl+C to stop.")
    print("=" * 72, flush=True)

    if args.open:
        webbrowser.open(url)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[dev-server] Shutting down...")
    finally:
        if v6_server is not None:
            v6_server.server_close()
        server.server_close()


if __name__ == "__main__":
    main()
