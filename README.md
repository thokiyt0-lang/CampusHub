# CampusHub – Student Schemes & Offers Portal

**One Student ID. Countless Opportunities.**

Flask + SQLite + HTML/CSS/JavaScript. No student login, no payments, no ID uploads.
Fonts, icons and Chart.js are included in `public/static/vendor`, so the site itself works without internet
(only the links to official websites need it).

## Run it in VS Code

1. Install [Python 3.10 or newer](https://www.python.org/downloads/) (on Windows tick **Add Python to PATH**) and VS Code with the *Python* extension.
2. Unzip, then in VS Code choose **File → Open Folder → CampusHub**.
3. Open **Terminal → New Terminal** and create a virtual environment:

   | Windows (PowerShell) | macOS / Linux |
   |---|---|
   | `python -m venv venv` | `python3 -m venv venv` |
   | `venv\Scripts\Activate.ps1` | `source venv/bin/activate` |

   If PowerShell blocks the script, run `Set-ExecutionPolicy -Scope Process Bypass` first.
4. Then:

   ```
   pip install -r requirements.txt
   python init_db.py       # creates the database and asks you to choose the admin password
   python seed_data.py     # loads the listings
   python app.py
   ```
5. Open http://127.0.0.1:5000. The admin area is at http://127.0.0.1:5000/admin/login.

Tests: `python -m unittest discover tests`

To reload the original listings (removes admin edits to listings): `python seed_data.py --reset`.
To change the admin password: run `python init_db.py` again with the same username.

## Deploy on Vercel

1. In Vercel, import this repository. Leave the Root Directory as the repository root.
2. Under **Settings → Environment Variables** add:
   - `SECRET_KEY`: a long random text (run `python -c "import secrets; print(secrets.token_hex(32))"`)
   - `ADMIN_PASSWORD`: at least 8 characters, only if you want the admin login
   - `ADMIN_USERNAME`: optional, default `admin`
3. Redeploy.

**Limit:** Vercel only offers temporary storage, so admin edits and feedback do not last. For permanent
changes, edit `seed_data.py` and push. For a demo of the admin features, run the site on your computer.

Upload with `git push` or GitHub Desktop. Uploading loose files through the GitHub website loses the folders.

## Project structure

| File | What it does |
|---|---|
| `app.py` | Public pages, search and filters, APIs, security headers, CSRF |
| `admin.py` | Admin login, dashboard, add / edit / delete |
| `database.py` | Table definitions and the status (open / closing / closed) logic |
| `eligibility.py` | Eligibility matching rules |
| `init_db.py` | Database initialisation and admin account |
| `seed_data.py` | Starting listings with sources |
| `templates/` | Jinja HTML pages |
| `public/static/` | Design, browser behaviour, logo |
| `tests/` | Automated tests |

## How the data was checked (28 December 2026)

Each listing shows one of these labels:

- **Official**: facts seen in text from the provider's or government's website (read through web search; not every page was opened in full).
- **Third-party**: taken from other websites. Confirm before relying on it. This includes Spotify, YouTube, Adobe, Apple, Samsung and travel fares.
- **Not verified**: only the link is listed (for example freeCodeCamp, Khan Academy, PM Vidyalaxmi).

**Before your presentation**

- Open every *Third-party* and *Not verified* link, confirm it, and update the listing in the admin area.
- The central scholarship deadlines are **31 December 2026**. After that date they show as *Closed* automatically. Add the next cycle's dates when announced.
- Only a date confirmed on an official source gets a countdown. For the AICTE scholarships the date is from third-party reports.
- Add your team's contact details in `templates/base.html`.

Brand logos: icons from Font Awesome are used where one exists, otherwise initials.

## Viva notes

- **One table for listings.** Schemes, scholarships, offers and resources share the `listings` table, separated by `type`.
- **Automatic expiry.** Status is calculated from the deadline and today's date (IST) on each request, so no scheduled job is needed.
- **Filtering.** The browser sends the filters in the web address; Flask filters and returns the cards. JavaScript swaps them in without reloading.
- **Bookmarks.** Only listing ID numbers are kept in Local Storage.
- **Privacy.** Eligibility answers are used for one request and never written to the database.
- **Security.** Hashed passwords, `?` placeholders against SQL injection, Jinja auto-escaping against XSS, CSRF tokens, HttpOnly session cookie, 30-minute admin timeout, login attempt limit, Content Security Policy.
- **Limits.** This runs on Flask's development server. Public hosting would need a production server, HTTPS and secure cookies.

## Other versions

- `react/`: a single-component React version (`CampusHub.jsx`, uses Tailwind CSS and Lucide React). `react/index.html` is a ready-built copy you can open in a browser.
- `simple/`: a small HTML, CSS and JavaScript version for learning. Open `simple/index.html`.

Their listings are separate copies, so edits in one version do not change the others.
