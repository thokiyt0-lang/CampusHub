"""Small helper layer around SQLite, shared by all the other files."""
import sqlite3
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from flask import current_app, g

BASE_DIR = Path(__file__).parent
IST = timezone(timedelta(hours=5, minutes=30))  # Indian Standard Time
CLOSING_SOON_DAYS = 30

TYPES = {
    "scheme": "Government Scheme",
    "scholarship": "Scholarship",
    "offer": "Student Offer",
    "resource": "Free Resource",
}

SCHEMA = """
CREATE TABLE IF NOT EXISTS listings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL CHECK (type IN ('scheme','scholarship','offer','resource')),
    title TEXT NOT NULL,
    provider TEXT NOT NULL,
    icon TEXT DEFAULT '',
    description TEXT NOT NULL,
    benefits TEXT DEFAULT '',
    eligibility TEXT DEFAULT '',
    documents TEXT DEFAULT '',
    procedure TEXT DEFAULT '',
    deadline_type TEXT NOT NULL DEFAULT 'ongoing'
        CHECK (deadline_type IN ('date','ongoing','unannounced')),
    deadline TEXT,
    deadline_confirmed INTEGER NOT NULL DEFAULT 0,  -- 1 = date seen on an official source
    official_url TEXT NOT NULL,
    state TEXT DEFAULT 'All India',
    levels TEXT DEFAULT '',
    categories TEXT DEFAULT '',
    benefit_type TEXT DEFAULT 'free',
    highlight TEXT DEFAULT '',
    original_price TEXT DEFAULT '',
    student_price TEXT DEFAULT '',
    verification_method TEXT DEFAULT '',
    validity TEXT DEFAULT '',
    certificate_info TEXT DEFAULT '',
    source_url TEXT DEFAULT '',
    verification TEXT NOT NULL DEFAULT 'unverified'
        CHECK (verification IN ('official','secondary','unverified','demo')),
    verified_on TEXT,
    featured INTEGER NOT NULL DEFAULT 0,
    -- rules used only by the eligibility checker
    min_age INTEGER,
    max_age INTEGER,
    max_income INTEGER,
    courses TEXT DEFAULT '',
    gender TEXT DEFAULT '',
    needs_govt_school INTEGER NOT NULL DEFAULT 0,
    needs_student_id INTEGER NOT NULL DEFAULT 0,
    needs_inst_email INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT DEFAULT '',
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
"""


def today() -> date:
    return datetime.now(IST).date()


def get_db():
    """One database connection per web request."""
    if "db" not in g:
        g.db = sqlite3.connect(current_app.config["DATABASE"])
        g.db.row_factory = sqlite3.Row
    return g.db


def close_db(_error=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def decorate(row):
    """Turn a database row into a dict and work out its status for today.
    Expiry is calculated every time, so nobody has to mark items expired by hand."""
    item = dict(row)
    item["days_left"] = None
    if item["deadline"]:
        item["days_left"] = (date.fromisoformat(item["deadline"]) - today()).days
    if item["days_left"] is not None and item["days_left"] < 0:
        item["status"] = "closed"
    elif item["deadline_type"] == "date":
        item["status"] = "closing" if item["days_left"] <= CLOSING_SOON_DAYS else "open"
    else:
        item["status"] = item["deadline_type"]  # 'ongoing' or 'unannounced'
    item["category_list"] = [c for c in item["categories"].split(",") if c]
    item["level_list"] = [c for c in item["levels"].split(",") if c]
    return item


def fetch(where="1=1", params=()):
    rows = get_db().execute(f"SELECT * FROM listings WHERE {where} ORDER BY id", params)
    return [decorate(r) for r in rows]
