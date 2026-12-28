# TinyLink

**Short links. Bigger possibilities.**

**Live demo:** https://tiny-url-shortener-ba.vercel.app/

TinyLink turns long URLs into short links and tracks their clicks.

## Features

- Random or custom short links
- Click tracking with a top-links chart
- QR code for every link
- Search, sort, copy and delete
- Light and dark themes

## Tech stack

Python, Flask, SQLite (local), Turso (production), HTML, CSS, vanilla JavaScript. Hosted on Vercel.

## Run locally

```bash
git clone https://github.com/biggyanaryal/Url_Shortener.git
cd Url_Shortener
python -m venv .venv
.venv\Scripts\activate        # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

Open http://127.0.0.1:5000. No database setup is needed locally.

## Deploy to Vercel

1. Create a database and token on [Turso](https://turso.tech).
2. Import this repository into Vercel.
3. Add the `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` environment variables.
4. Deploy. If you added the variables after deploying, redeploy.

## Project structure

```text
├── app.py              # Flask routes
├── database.py         # SQLite / Turso storage
├── requirements.txt
├── templates/
│   └── index.html
└── public/static/
    ├── style.css
    └── script.js
```

## Note

This is a demo with no user accounts: all links are visible to everyone and can be deleted by anyone. Don't shorten private URLs.
