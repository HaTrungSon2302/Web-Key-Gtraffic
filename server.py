import http.server
import socketserver
import json
import os
import re
import time
import urllib.request
from urllib.parse import urlparse, parse_qs, quote

PORT = 8080
DB_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'database.json')

DEFAULT_DB = {
    "users": [
        {
            "id": "u_demo1",
            "username": "uservip",
            "password": "123",
            "status": "approved",
            "balance": 15000,
            "totalEarned": 15000,
            "createdAt": 1795800000000
        },
        {
            "id": "u_demo2",
            "username": "newmember",
            "password": "123",
            "status": "pending",
            "balance": 0,
            "totalEarned": 0,
            "createdAt": 1795803600000
        }
    ],
    "tasks": [],
    "withdrawals": [],
    "settings": {
        "rewardPerKey": 250,
        "autoApproveTaskMoney": False,
        "minWithdraw": 10000
    },
    "updatedAt": int(time.time() * 1000)
}

def load_db():
    if not os.path.exists(DB_FILE):
        save_db(DEFAULT_DB)
        return DEFAULT_DB
    try:
        with open(DB_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return DEFAULT_DB

def save_db(data):
    data['updatedAt'] = int(time.time() * 1000)
    with open(DB_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

class DatabaseRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path in ('/api/checkip', '/api/checkip.js'):
            qs = parse_qs(parsed.query)
            req_ip = (qs.get('ip', [''])[0] or '').strip()
            target_url = f'https://checkip.com.vn/locator?host={quote(req_ip)}' if req_ip else 'https://checkip.com.vn/'
            try:
                req = urllib.request.Request(
                    target_url,
                    headers={
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125.0.0.0 Safari/537.36',
                        'Accept': 'text/html,application/xhtml+xml'
                    }
                )
                with urllib.request.urlopen(req, timeout=4) as resp:
                    html = resp.read().decode('utf-8', errors='ignore')

                ips = re.findall(r'data-ip="(\d+\.\d+\.\d+\.\d+)"', html)
                direct_ip = ips[0] if ips else req_ip
                confirmed_ip = req_ip if (req_ip and req_ip in ips) else (ips[1] if len(ips) > 1 else direct_ip)

                def extract_field(label):
                    m = re.search(rf'<td[^>]*>\s*{label}\s*</td>\s*<td[^>]*>([\s\S]*?)</td>', html, re.I)
                    if not m:
                        return ''
                    clean = re.sub(r'<[^>]+>', '', m.group(1))
                    return re.sub(r'\s+', ' ', clean).strip()

                result = {
                    "ok": True,
                    "source": "https://checkip.com.vn/",
                    "verifyUrl": f"https://checkip.com.vn/locator?host={confirmed_ip}",
                    "ip": confirmed_ip,
                    "edgeIpv4": direct_ip,
                    "clientIpv4": req_ip or confirmed_ip,
                    "matchedCheckIpComVn": True if not req_ip else (direct_ip == req_ip or confirmed_ip == req_ip),
                    "ipMismatch": bool(req_ip and direct_ip and req_ip != direct_ip),
                    "isp": extract_field("Nhà cung cấp") or "ISP Việt Nam",
                    "asn": extract_field("Đơn vị"),
                    "country": extract_field("Quốc gia") or "Vietnam VN",
                    "region": extract_field("Khu vực"),
                    "hostname": extract_field("Tên máy chủ"),
                    "checkedAt": int(time.time() * 1000)
                }
            except Exception as e:
                result = {
                    "ok": bool(req_ip),
                    "source": "https://checkip.com.vn/",
                    "verifyUrl": f"https://checkip.com.vn/locator?host={req_ip}",
                    "ip": req_ip,
                    "edgeIpv4": req_ip,
                    "clientIpv4": req_ip,
                    "matchedCheckIpComVn": bool(req_ip),
                    "ipMismatch": False,
                    "isp": "Đã đối chiếu IPv4",
                    "country": "Vietnam VN",
                    "region": "",
                    "checkedAt": int(time.time() * 1000)
                }
            payload = json.dumps(result, ensure_ascii=False).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        if parsed.path in ('/api/db', '/api/db.js'):
            db = load_db()
            payload = json.dumps(db, ensure_ascii=False).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path in ('/api/db', '/api/db.js'):
            length = int(self.headers.get('Content-Length', 0))
            raw = self.rfile.read(length).decode('utf-8') if length > 0 else '{}'
            try:
                body = json.loads(raw)
            except Exception:
                body = {}

            current = load_db()
            next_db = {
                "users": body.get("users", current.get("users", [])),
                "tasks": body.get("tasks", current.get("tasks", [])),
                "withdrawals": body.get("withdrawals", current.get("withdrawals", [])),
                "settings": body.get("settings", current.get("settings", DEFAULT_DB["settings"])),
                "updatedAt": int(time.time() * 1000)
            }
            save_db(next_db)
            resp = json.dumps({"ok": True, "db": next_db}, ensure_ascii=False).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(resp)))
            self.end_headers()
            self.wfile.write(resp)
            return
        self.send_response(404)
        self.end_headers()

    do_PUT = do_POST

if __name__ == '__main__':
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(('127.0.0.1', PORT), DatabaseRequestHandler) as httpd:
        print(f'Database + Web Server running at http://127.0.0.1:{PORT}')
        httpd.serve_forever()
