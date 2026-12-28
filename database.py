import sqlite3
from pathlib import Path

DB = Path(__file__).with_name("urls.db")

def run(sql, args=()):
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
