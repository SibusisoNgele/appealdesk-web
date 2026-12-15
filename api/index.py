import os
import sys
from http.server import BaseHTTPRequestHandler

# Ensure workspace root is importable on Vercel serverless
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from backend.router import handle_api_request


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        handle_api_request(self, "GET")

    def do_POST(self):
        handle_api_request(self, "POST")

    def do_PUT(self):
        handle_api_request(self, "PUT")

    def do_DELETE(self):
        handle_api_request(self, "DELETE")

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()
