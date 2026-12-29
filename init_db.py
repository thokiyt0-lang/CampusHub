"""Create the database tables and the admin account.

Run:  python init_db.py
"""
import getpass
import os
import sqlite3
from pathlib import Path

from werkzeug.security import generate_password_hash

from database import BASE_DIR, SCHEMA

DB_PATH = Path(os.environ.get("CAMPUSHUB_DB", BASE_DIR / "instance" / "campushub.db"))


def init_tables(path=DB_PATH):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(path)
    con.executescript(SCHEMA)
    con.commit()
    con.close()


def set_admin(username, password, path=DB_PATH):
    con = sqlite3.connect(path)
    con.execute(
        "INSERT INTO admins (username, password_hash) VALUES (?, ?) "
        "ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash",
        (username, generate_password_hash(password)),
    )
    con.commit()
    con.close()


if __name__ == "__main__":
    init_tables()
    print(f"Database ready: {DB_PATH}")
    username = input("Choose an admin username [admin]: ").strip() or "admin"
    while True:
        password = getpass.getpass("Choose an admin password (8+ characters, hidden while typing): ")
        if len(password) < 8:
            print("Too short, try again.")
        elif password != getpass.getpass("Type it again: "):
            print("Passwords do not match, try again.")
        else:
            break
    set_admin(username, password)
    print(f"Admin '{username}' saved. Next: python seed_data.py")
