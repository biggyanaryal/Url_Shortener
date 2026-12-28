import json, os, sqlite3, urllib.request
from pathlib import Path

DB = Path(__file__).with_name("urls.db")
URL = os.getenv("TURSO_DATABASE_URL", "").replace("libsql://", "https://").rstrip("/")
TOKEN = os.getenv("TURSO_AUTH_TOKEN", "")

def _value(cell):
    if cell["type"] == "null":
        return None
    return int(cell["value"]) if cell["type"] == "integer" else cell["value"]

def _remote(sql, args):
    stmt = {"sql": sql, "args": [{"type": "text", "value": str(a)} for a in args]}
    body = {"requests": [{"type": "execute", "stmt": stmt}, {"type": "close"}]}
    req = urllib.request.Request(URL + "/v2/pipeline", json.dumps(body).encode(),
        {"Authorization": "Bearer " + TOKEN, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=10) as res:
        out = json.load(res)["results"][0]
    if out["type"] == "error":
        msg = out["error"]["message"]
        kind = sqlite3.IntegrityError if "constraint" in msg.lower() else sqlite3.OperationalError
        raise kind(msg)
    result = out["response"]["result"]
    names = [c["name"] for c in result["cols"]]
    rows = [dict(zip(names, map(_value, row))) for row in result["rows"]]
    return rows, result["affected_row_count"]

def run(sql, args=()):
    if URL:
        return _remote(sql, args)
    if os.getenv("VERCEL"):
        raise RuntimeError("Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in Vercel.")
    con = sqlite3.connect(DB, timeout=10)
    con.row_factory = sqlite3.Row
    try:
        with con:
            cur = con.execute(sql, args)
            return [dict(r) for r in cur.fetchall()], cur.rowcount
    finally:
        con.close()

def init():
    run("""CREATE TABLE IF NOT EXISTS links(
      code TEXT PRIMARY KEY COLLATE NOCASE, url TEXT NOT NULL,
      clicks INTEGER NOT NULL DEFAULT 0,
      created TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')))""")
    run("CREATE INDEX IF NOT EXISTS links_created ON links(created)")
    # Add the owner column to databases created before links were private
    columns, _ = run("SELECT name FROM pragma_table_info('links')")
    if "owner" not in [c["name"] for c in columns]:
        run("ALTER TABLE links ADD COLUMN owner TEXT")
