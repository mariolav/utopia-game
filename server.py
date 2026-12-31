#!/usr/bin/env python3
import json
import mimetypes
import os
import sqlite3
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

APP_DIR = os.environ.get("APP_DIR", "/app")
DB_PATH = os.environ.get("DB_PATH", "/data/utopia.db")
os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)


def get_db():
    conn = sqlite3.connect(DB_PATH, timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    return conn


def init_db():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS saves (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE NOT NULL,
                state_json TEXT NOT NULL,
                settings_json TEXT,
                thumbnail TEXT,
                year INTEGER DEFAULT 1,
                turn INTEGER DEFAULT 1,
                gold INTEGER DEFAULT 0,
                pop INTEGER DEFAULT 0,
                updated_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS app_settings (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                settings_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
        """)


class UtopiaHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def _send_json(self, data, status=200):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/saves":
            with get_db() as conn:
                rows = conn.execute(
                    "SELECT id, name, thumbnail, year, turn, gold, pop, updated_at "
                    "FROM saves ORDER BY updated_at DESC"
                ).fetchall()
            return self._send_json({"saves": [dict(r) for r in rows]})

        if path.startswith("/api/saves/"):
            save_id = path.split("/")[-1]
            if not save_id.isdigit():
                return self._send_json({"error": "Invalid save ID"}, 400)
            with get_db() as conn:
                row = conn.execute("SELECT * FROM saves WHERE id = ?", (int(save_id),)).fetchone()
            if not row:
                return self._send_json({"error": "Save not found"}, 404)
            return self._send_json({
                "id": row["id"],
                "name": row["name"],
                "state": json.loads(row["state_json"]),
                "settings": json.loads(row["settings_json"]) if row["settings_json"] else None,
                "thumbnail": row["thumbnail"],
                "updated_at": row["updated_at"],
            })

        if path == "/api/settings":
            with get_db() as conn:
                row = conn.execute("SELECT settings_json FROM app_settings WHERE id = 1").fetchone()
            if not row:
                return self._send_json({"settings": None})
            return self._send_json({"settings": json.loads(row["settings_json"])})

        # Static file serving
        rel = "index.html" if path in ("/", "/index.html", "/utopia_game.html") else path.lstrip("/")
        full = os.path.normpath(os.path.join(APP_DIR, rel))
        if not full.startswith(os.path.normpath(APP_DIR)) or not os.path.isfile(full):
            self.send_error(404, "Not found")
            return

        mimetypes.add_type("image/webp", ".webp")
        ctype, _ = mimetypes.guess_type(full)
        with open(full, "rb") as f:
            content = f.read()
        self.send_response(200)
        self.send_header("Content-Type", ctype or "application/octet-stream")
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(content)

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path
        try:
            payload = self._read_json()
        except Exception as e:
            return self._send_json({"error": f"Invalid JSON: {e}"}, 400)

        now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        if path == "/api/saves":
            name = str(payload.get("name") or "").strip()[:80]
            state = payload.get("state")
            settings = payload.get("settings")
            thumbnail = payload.get("thumbnail") or ""
            if not name or not isinstance(state, dict):
                return self._send_json({"error": "Name and state are required"}, 400)

            year = int(state.get("year") or 1)
            turn = int(state.get("turn") or 1)
            gold = int(round(float(state.get("gold") or 0)))
            pop = int(round(float(state.get("pop") or 0)))

            with get_db() as conn:
                conn.execute("""
                    INSERT INTO saves (name, state_json, settings_json, thumbnail, year, turn, gold, pop, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(name) DO UPDATE SET
                        state_json = excluded.state_json,
                        settings_json = excluded.settings_json,
                        thumbnail = excluded.thumbnail,
                        year = excluded.year,
                        turn = excluded.turn,
                        gold = excluded.gold,
                        pop = excluded.pop,
                        updated_at = excluded.updated_at
                """, (name, json.dumps(state), json.dumps(settings) if settings else None,
                      thumbnail, year, turn, gold, pop, now))
                row = conn.execute("SELECT id, name, updated_at FROM saves WHERE name = ?", (name,)).fetchone()
            return self._send_json({"ok": True, "save": dict(row)})

        if path == "/api/settings":
            settings = payload.get("settings")
            if not isinstance(settings, dict):
                return self._send_json({"error": "Settings object required"}, 400)
            with get_db() as conn:
                conn.execute("""
                    INSERT INTO app_settings (id, settings_json, updated_at)
                    VALUES (1, ?, ?)
                    ON CONFLICT(id) DO UPDATE SET
                        settings_json = excluded.settings_json,
                        updated_at = excluded.updated_at
                """, (json.dumps(settings), now))
            return self._send_json({"ok": True, "updated_at": now})

        return self._send_json({"error": "Unknown endpoint"}, 404)

    def do_DELETE(self):
        parsed = urlparse(self.path)
        path = parsed.path
        if path.startswith("/api/saves/"):
            save_id = path.split("/")[-1]
            if not save_id.isdigit():
                return self._send_json({"error": "Invalid save ID"}, 400)
            with get_db() as conn:
                conn.execute("DELETE FROM saves WHERE id = ?", (int(save_id),))
            return self._send_json({"ok": True})
        return self._send_json({"error": "Unknown endpoint"}, 404)


if __name__ == "__main__":
    init_db()
    server = ThreadingHTTPServer(("0.0.0.0", 80), UtopiaHandler)
    print("Utopia SQLite server listening on :80", flush=True)
    server.serve_forever()
