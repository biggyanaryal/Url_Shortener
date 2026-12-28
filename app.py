import os, re, io, secrets, sqlite3, string
from urllib.parse import urlsplit
import segno
from flask import Flask, g, request, jsonify, redirect, render_template, abort, Response
import database as db

app = Flask(__name__, static_folder="public/static", static_url_path="/static")
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024
db.init()
RESERVED = {"api", "static", "qr"}

@app.before_request
def identify():
    # Each browser gets a random private ID; it only sees its own links.
    cookie = request.cookies.get("owner", "")
    g.new = not re.fullmatch(r"[A-Za-z0-9_-]{43}", cookie)
    g.owner = secrets.token_urlsafe(32) if g.new else cookie

@app.after_request
def remember(res):
    if request.path == "/" or request.path.startswith("/api/"):
        res.headers["Cache-Control"] = "private, no-store"
        if g.new:
            res.set_cookie("owner", g.owner, max_age=31536000, httponly=True,
                           samesite="Lax", secure=bool(os.getenv("VERCEL")))
    return res

def valid_url(u):
    if len(u) > 2048 or any(c.isspace() or ord(c) < 32 or c == "\\" for c in u):
        return False
    try:
        p = urlsplit(u); p.port
        return p.scheme in ("http", "https") and bool(p.hostname) and not p.username \
            and p.hostname != urlsplit(request.host_url).hostname
    except ValueError:
        return False

def shape(row):
    row.pop("owner", None)
    return {**row, "short": request.host_url + row["code"]}

def find(code):
    rows, _ = db.run("SELECT * FROM links WHERE code=?", (code,))
    return rows[0] if rows else abort(404)

def error(msg, status=400):
    return jsonify(error=msg), status

@app.get("/")
def home():
    return render_template("index.html")

@app.get("/api/links")
def links():
    rows, _ = db.run("SELECT * FROM links WHERE owner=? ORDER BY created DESC, rowid DESC", (g.owner,))
    return jsonify([shape(r) for r in rows])

@app.post("/api/links")
def create():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error("Send a JSON object.")
    url, alias = str(data.get("url") or "").strip(), str(data.get("alias") or "").strip()
    if not valid_url(url):
        return error("Enter a full http:// or https:// address that isn't a TinyLink link.")
    if alias and (not re.fullmatch(r"[A-Za-z0-9_-]{3,32}", alias) or alias.lower() in RESERVED):
        return error("Alias needs 3–32 letters, numbers, - or _ and can't be a reserved word.")
    for _ in range(8):
        code = alias or "".join(secrets.choice(string.ascii_lowercase + string.digits) for _ in range(4))
        try:
            db.run("INSERT INTO links(code,url,owner) VALUES(?,?,?)", (code, url, g.owner))
            return jsonify(shape(find(code))), 201
        except sqlite3.IntegrityError:
            if alias:
                return error("That alias is taken. Try another.", 409)
    return error("Couldn't generate a code. Try again.", 503)

@app.delete("/api/links/<code>")
def delete(code):
    _, n = db.run("DELETE FROM links WHERE code=? AND owner=?", (code, g.owner))
    return ("", 204) if n else error("Link not found.", 404)

@app.get("/qr/<code>.svg")
def qr(code):
    out = io.BytesIO()
    segno.make(request.host_url + find(code)["code"]).save(out, kind="svg", scale=5, light="white")
    return Response(out.getvalue(), mimetype="image/svg+xml")

@app.get("/<code>")
def go(code):
    url = find(code)["url"]
    if request.method == "GET":
        db.run("UPDATE links SET clicks=clicks+1 WHERE code=?", (code,))
    res = redirect(url, 302)
    res.headers["Cache-Control"] = "no-store"
    return res

if __name__ == "__main__":
    app.run(debug=os.getenv("FLASK_DEBUG") == "1")
