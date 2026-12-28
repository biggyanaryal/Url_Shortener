# TinyLink
A small URL shortener: random or custom links, click counts, QR codes, search, sort, delete, light and dark themes.

**Stack:** Python, Flask, SQLite, HTML, CSS, vanilla JavaScript.

## Run
```bash
cd url-shortener
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python app.py
```
Open http://127.0.0.1:5000

## Structure
`app.py` routes, `database.py` storage, `templates/` page, `static/` CSS and JS, `urls.db` data.

## Screenshots
Add your own here.

## Before going public
There are no accounts, so every visitor can see and delete every link. Add authentication, rate limiting and a production server first.

## Future improvements
Accounts, link expiry, click history over time.
