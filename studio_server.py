"""Local portfolio preview and message store for the existing studio editor."""
import argparse
from contextlib import closing, contextmanager
import hashlib
import hmac
import json
import os
from pathlib import Path
import posixpath
import re
import secrets
import socket
import sqlite3
import threading
import time
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from http.cookies import SimpleCookie
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent
DATA_DIR = Path(os.environ.get("LOCALAPPDATA", Path.home() / ".local" / "share")) / "PortfolioStudio"
DB = DATA_DIR / "messages.sqlite3"
SESSION_TTL = 8 * 60 * 60
SESSIONS = {}
SESSION_LOCK = threading.RLock()
LOGIN_FAILURES = {}
LOGIN_FAILURE_LIMIT = 8
LOGIN_FAILURE_WINDOW = 15 * 60
PASSWORD_ITERATIONS = 310_000


@contextmanager
def database():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("""CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
        subject TEXT NOT NULL, service TEXT NOT NULL, message TEXT NOT NULL,
        created_at TEXT NOT NULL, read INTEGER NOT NULL DEFAULT 0,
        replied INTEGER NOT NULL DEFAULT 0, archived INTEGER NOT NULL DEFAULT 0
    )""")
    connection.execute("CREATE TABLE IF NOT EXISTS portfolio_content (id INTEGER PRIMARY KEY, content TEXT NOT NULL)")
    connection.execute("CREATE TABLE IF NOT EXISTS portfolio_draft (id INTEGER PRIMARY KEY, content TEXT NOT NULL)")
    connection.execute("CREATE TABLE IF NOT EXISTS portfolio_media (id TEXT PRIMARY KEY, mime TEXT NOT NULL, data BLOB NOT NULL)")
    connection.execute("""CREATE TABLE IF NOT EXISTS admin_credentials (
        id INTEGER PRIMARY KEY CHECK (id=1), username TEXT NOT NULL,
        salt TEXT NOT NULL, password_hash TEXT NOT NULL
    )""")
    with closing(connection), connection:
        yield connection


def message_record(row):
    result = dict(row)
    for key in ("read", "replied", "archived"):
        result[key] = bool(result[key])
    return result


def password_hash(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, PASSWORD_ITERATIONS)


def configure_admin(force_reset=False):
    username = os.environ.get("PORTFOLIO_ADMIN_USERNAME", "").strip()
    password = os.environ.get("PORTFOLIO_ADMIN_PASSWORD", "")
    if bool(username) != bool(password):
        raise RuntimeError("Set both PORTFOLIO_ADMIN_USERNAME and PORTFOLIO_ADMIN_PASSWORD, or unset both.")
    generated = False
    with database() as db:
        existing = db.execute("SELECT username FROM admin_credentials WHERE id=1").fetchone()
        if username and password:
            pass
        elif existing and not force_reset:
            return
        else:
            username = "admin"
            password = secrets.token_urlsafe(24)
            generated = True
        salt = secrets.token_bytes(16)
        digest = password_hash(password, salt)
        db.execute("INSERT OR REPLACE INTO admin_credentials VALUES (1,?,?,?)",
                   (username, salt.hex(), digest.hex()))
    if generated:
        print("\nInitial admin login (save the password now):", flush=True)
        print("Login ID: " + username, flush=True)
        print("Password: " + password + "\n", flush=True)
    elif username and os.environ.get("PORTFOLIO_ADMIN_PASSWORD"):
        print("Admin login configured from PORTFOLIO_ADMIN_USERNAME / PORTFOLIO_ADMIN_PASSWORD.", flush=True)


def check_credentials(username, password):
    with database() as db:
        row = db.execute("SELECT username,salt,password_hash FROM admin_credentials WHERE id=1").fetchone()
    if not row:
        return False
    try:
        salt = bytes.fromhex(row["salt"])
        expected = bytes.fromhex(row["password_hash"])
    except ValueError:
        return False
    actual = password_hash(password, salt)
    return hmac.compare_digest(username.encode("utf-8"), row["username"].encode("utf-8")) and hmac.compare_digest(actual, expected)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def respond(self, code, value, extra_headers=None):
        body = json.dumps(value).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        for key, header_value in (extra_headers or {}).items():
            self.send_header(key, header_value)
        self.end_headers()
        self.wfile.write(body)

    def session(self):
        cookie = SimpleCookie()
        try:
            cookie.load(self.headers.get("Cookie", ""))
            morsel = cookie.get("portfolio_admin")
            token = morsel.value if morsel else ""
        except Exception:
            token = ""
        with SESSION_LOCK:
            value = SESSIONS.get(token)
            if value and value["expires"] <= time.time():
                SESSIONS.pop(token, None)
                value = None
            return token, value

    def require_admin(self, csrf=False):
        _, current = self.session()
        if not current:
            self.respond(401, {"error": "Admin login required"})
            return False
        if csrf and not hmac.compare_digest(self.headers.get("X-Admin-CSRF", ""), current["csrf"]):
            self.respond(403, {"error": "Invalid admin request token"})
            return False
        return True

    def redirect_login(self):
        self.send_response(303)
        self.send_header("Location", "/admin/login.html")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()

    def body(self):
        size = int(self.headers.get("Content-Length", "0"))
        if size < 1 or size > 32000:
            raise ValueError("Invalid request size")
        value = json.loads(self.rfile.read(size))
        if not isinstance(value, dict):
            raise ValueError("Expected an object")
        return value

    def do_GET(self):
        path = posixpath.normpath(unquote(urlsplit(self.path).path))
        if path == "/api/admin/session":
            _, current = self.session()
            if not current:
                return self.respond(200, {"authenticated": False})
            return self.respond(200, {"authenticated": True, "csrfToken": current["csrf"]})
        if path == "/api/admin/login":
            return self.respond(405, {"error": "Use POST to sign in"}, {"Allow": "POST"})
        if path.startswith("/admin/dashboard") and not self.session()[1]:
            return self.redirect_login()
        if path.startswith("/api/admin/") and not self.require_admin():
            return
        if path == "/api/admin/portfolio":
            with database() as db:
                row = db.execute("SELECT content FROM portfolio_draft WHERE id=1").fetchone()
            return self.respond(200, json.loads(row["content"])) if row else self.respond(404, {"error": "No saved draft"})
        if path == "/api/portfolio":
            with database() as db:
                row = db.execute("SELECT content FROM portfolio_content WHERE id=1").fetchone()
            return self.respond(200, json.loads(row["content"])) if row else self.respond(404, {"error": "No saved portfolio"})
        media = re.fullmatch(r"/api/media/([a-f0-9]{32})", path)
        if media:
            with database() as db:
                row = db.execute("SELECT mime,data FROM portfolio_media WHERE id=?", (media.group(1),)).fetchone()
            if not row:
                return self.respond(404, {"error": "Media not found"})
            self.send_response(200)
            self.send_header("Content-Type", row["mime"])
            self.send_header("Content-Length", str(len(row["data"])))
            self.end_headers()
            self.wfile.write(row["data"])
            return
        if path == "/api/admin/messages":
            with database() as db:
                rows = db.execute("SELECT * FROM messages ORDER BY id DESC").fetchall()
            return self.respond(200, {"messages": [message_record(row) for row in rows]})
        if path.startswith("/api/"):
            return self.respond(404, {"error": "Not found"})
        return super().do_GET()

    def do_POST(self):
        path = urlsplit(self.path).path
        if path == "/api/admin/login":
            return self.login()
        if path == "/api/admin/logout":
            if not self.require_admin(csrf=True):
                return
            token, _ = self.session()
            with SESSION_LOCK:
                SESSIONS.pop(token, None)
            return self.respond(200, {"loggedOut": True}, {
                "Set-Cookie": "portfolio_admin=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0"
            })
        if path in ("/api/admin/portfolio", "/api/admin/media"):
            if not self.require_admin(csrf=True):
                return
            try:
                size = int(self.headers.get("Content-Length", "0"))
                limit = 100 * 1024 * 1024 if path.endswith("media") else 64 * 1024 * 1024
                if not 0 < size <= limit:
                    raise ValueError("Invalid size")
                raw = self.rfile.read(size)
                if path.endswith("media"):
                    import uuid
                    mime = self.headers.get("Content-Type", "").split(";")[0]
                    if not (mime.startswith("image/") or mime.startswith("video/")):
                        raise ValueError("Invalid media type")
                    media_id = uuid.uuid4().hex
                    with database() as db:
                        db.execute("INSERT INTO portfolio_media VALUES (?,?,?)", (media_id, mime, raw))
                    return self.respond(201, {"src": "/api/media/" + media_id})
                payload = json.loads(raw)
                content = payload.get("published", {})
                draft = payload.get("draft", {})
                if not isinstance(content, dict) or not isinstance(content.get("projects"), list) or not isinstance(draft, dict):
                    raise ValueError("Invalid portfolio")
                with database() as db:
                    db.execute("INSERT OR REPLACE INTO portfolio_content VALUES (1,?)", (json.dumps(content),))
                    db.execute("INSERT OR REPLACE INTO portfolio_draft VALUES (1,?)", (json.dumps(draft),))
                return self.respond(200, {"saved": True})
            except (ValueError, sqlite3.Error):
                return self.respond(400, {"error": "Could not save portfolio data"})
        if path != "/api/contact/messages":
            return self.respond(404, {"error": "Not found"})
        try:
            data = self.body()
            limits = {"name": 120, "email": 254, "phone": 40, "subject": 160,
                      "service": 200, "message": 5000}
            values = {}
            for key, limit in limits.items():
                value = data.get(key, "")
                if not isinstance(value, str):
                    raise ValueError("Invalid field")
                value = value.strip()
                if len(value) > limit or (key != "message" and not value):
                    raise ValueError("Invalid field")
                values[key] = value
            if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", values["email"]):
                raise ValueError("Invalid email")
            values["created_at"] = datetime.now(timezone.utc).isoformat()
            with database() as db:
                db.execute("""INSERT INTO messages
                    (name,email,phone,subject,service,message,created_at)
                    VALUES (:name,:email,:phone,:subject,:service,:message,:created_at)""", values)
            return self.respond(201, {"saved": True})
        except (ValueError, json.JSONDecodeError):
            return self.respond(400, {"error": "Check the form fields"})
        except sqlite3.Error:
            return self.respond(500, {"error": "Could not save message"})

    def login(self):
        address = self.client_address[0]
        now = time.time()
        failures, started = LOGIN_FAILURES.get(address, (0, now))
        if now - started >= LOGIN_FAILURE_WINDOW:
            failures, started = 0, now
        if failures >= LOGIN_FAILURE_LIMIT:
            return self.respond(429, {"error": "Too many attempts. Restart the local server or wait before trying again."})
        try:
            data = self.body()
            username = data.get("username", "")
            password = data.get("password", "")
            if not isinstance(username, str) or not isinstance(password, str) or not username or not password:
                raise ValueError("Missing credentials")
            if len(username) > 160 or len(password) > 1024:
                raise ValueError("Invalid credentials")
        except (ValueError, json.JSONDecodeError):
            return self.respond(400, {"error": "Enter the admin login ID and password."})
        if not check_credentials(username, password):
            LOGIN_FAILURES[address] = (failures + 1, started)
            return self.respond(401, {"error": "Login ID or password is incorrect."})
        LOGIN_FAILURES.pop(address, None)
        token = secrets.token_urlsafe(32)
        csrf = secrets.token_urlsafe(32)
        with SESSION_LOCK:
            for old_token, value in list(SESSIONS.items()):
                if value["expires"] <= now:
                    SESSIONS.pop(old_token, None)
            SESSIONS[token] = {"csrf": csrf, "expires": now + SESSION_TTL}
        return self.respond(200, {"authenticated": True}, {
            "Set-Cookie": f"portfolio_admin={token}; Path=/; HttpOnly; SameSite=Strict; Max-Age={SESSION_TTL}"
        })

    def do_PATCH(self):
        if urlsplit(self.path).path.startswith("/api/admin/") and not self.require_admin(csrf=True):
            return
        match = re.fullmatch(r"/api/admin/messages/(\d+)", urlsplit(self.path).path)
        if not match:
            return self.respond(404, {"error": "Not found"})
        try:
            data = self.body()
            changes = {k: v for k, v in data.items()
                       if k in ("read", "replied", "archived") and isinstance(v, bool)}
            if not changes:
                raise ValueError("No changes")
            with database() as db:
                assignments = ",".join(k + "=?" for k in changes)
                cursor = db.execute("UPDATE messages SET " + assignments + " WHERE id=?",
                                    [*changes.values(), int(match.group(1))])
            return self.respond(200 if cursor.rowcount else 404, {"updated": bool(cursor.rowcount)})
        except ValueError:
            return self.respond(400, {"error": "Invalid changes"})

    def do_DELETE(self):
        if urlsplit(self.path).path.startswith("/api/admin/") and not self.require_admin(csrf=True):
            return
        match = re.fullmatch(r"/api/admin/messages/(\d+)", urlsplit(self.path).path)
        if not match:
            return self.respond(404, {"error": "Not found"})
        with database() as db:
            cursor = db.execute("DELETE FROM messages WHERE id=?", (int(match.group(1)),))
        return self.respond(200 if cursor.rowcount else 404, {"deleted": bool(cursor.rowcount)})


class IPv6Server(ThreadingHTTPServer):
    address_family = socket.AF_INET6


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--reset-admin", action="store_true",
                        help="Generate a new admin login ID/password unless environment credentials are set")
    args = parser.parse_args()
    configure_admin(force_reset=args.reset_admin)
    ipv4 = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    try:
        import threading
        ipv6 = IPv6Server(("::1", args.port), Handler)
        threading.Thread(target=ipv6.serve_forever, daemon=True).start()
    except OSError:
        print("IPv6 localhost unavailable; IPv4 preview is still running.", flush=True)
    print(f"Local studio: http://localhost:{args.port}/", flush=True)
    print("Local editor only. Do not expose this preview server to the internet.", flush=True)
    try:
        ipv4.serve_forever()
    finally:
        ipv4.server_close()


if __name__ == "__main__":
    main()
