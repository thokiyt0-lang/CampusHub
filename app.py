"""CampusHub - Student Schemes & Offers Portal.

Run:  python app.py   then open http://127.0.0.1:5000
"""
import os
import secrets
from pathlib import Path

from flask import (Flask, abort, flash, jsonify, redirect, render_template,
                   request, session, url_for)

import database as db
from admin import admin_bp
from eligibility import INCOME_RANGES, recommend
from init_db import DB_PATH, init_tables, set_admin
from seed_data import seed

# Vercel sets the VERCEL variable. Only /tmp can be written there, and it is wiped often.
ON_VERCEL = bool(os.environ.get("VERCEL"))

# Words shown in the filter drop-downs
STATES = ["All India", "Tamil Nadu"]
USER_STATES = ["Tamil Nadu", "Andhra Pradesh", "Karnataka", "Kerala", "Maharashtra",
               "Telangana", "Delhi", "Other state / UT"]
LEVELS = ["UG", "PG", "Diploma", "ITI", "PhD"]
COURSES = ["Engineering", "Polytechnic", "Arts and Science", "Medical", "Law", "Management", "Other"]
INSTITUTIONS = ["Government", "Government-aided", "Private / self-financing", "Deemed / central university"]
CATEGORIES = {
    "scheme": ["education-assistance", "post-matric", "skill-development", "national-portal", "women"],
    "scholarship": ["government", "private", "merit", "need", "technical", "economically-disadvantaged"],
    "offer": ["electronics", "software", "entertainment", "education", "shopping", "travel", "productivity"],
    "resource": ["programming", "artificial-intelligence", "cybersecurity", "web-development",
                 "graphic-design", "game-development", "communication-skills"],
}
PAGES = {
    "schemes": ("scheme", "Government Schemes", "Central and Tamil Nadu programmes for college students."),
    "scholarships": ("scholarship", "Scholarships", "Government and private scholarships with deadlines and official links."),
    "offers": ("offer", "Student ID Offers", "Benefits you can unlock with a college ID or institutional email."),
    "resources": ("resource", "Free Learning Resources", "Free courses and tools. Certificate costs are shown separately."),
}


def secret_key(folder: Path) -> str:
    """Use the SECRET_KEY environment variable, or create a random one once."""
    if os.environ.get("SECRET_KEY"):
        return os.environ["SECRET_KEY"]
    path = folder / "secret_key"
    if not path.exists():
        folder.mkdir(parents=True, exist_ok=True)
        path.write_text(secrets.token_hex(32))
    return path.read_text().strip()


def create_app(database=DB_PATH):
    # Vercel serves the public/ folder itself; on your computer Flask serves it.
    app = Flask(__name__, static_folder="public/static", static_url_path="/static")
    app.config.update(
        DATABASE=str(database),
        SECRET_KEY=secret_key(Path(database).parent),
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
        MAX_CONTENT_LENGTH=64 * 1024,
        SESSION_COOKIE_SECURE=ON_VERCEL,  # HTTPS only when hosted
        TEMPORARY=ON_VERCEL,  # shows a warning that saved data will not last
    )
    init_tables(database)
    app.teardown_appcontext(db.close_db)
    app.register_blueprint(admin_bp)
    app.jinja_env.globals["TYPES"] = db.TYPES  # also visible inside imported macros

    # ---------- security ----------
    def csrf_token():
        session.setdefault("csrf", secrets.token_hex(16))
        return session["csrf"]

    @app.before_request
    def check_csrf():
        if request.method == "POST":
            sent = request.form.get("csrf") or request.headers.get("X-CSRF-Token", "")
            if not secrets.compare_digest(sent.encode(), session.get("csrf", "-").encode()):
                abort(400, "Your form expired. Reload the page and try again.")

    @app.after_request
    def security_headers(response):
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; img-src 'self' data:; object-src 'none'; "
            "base-uri 'self'; form-action 'self'; frame-ancestors 'none'")
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

    @app.context_processor
    def shared_values():
        return {"csrf_token": csrf_token, "today": db.today()}

    @app.template_filter("nice")
    def nice(value):
        return value.replace("-", " ").title()

    @app.template_filter("dmy")
    def dmy(value):
        from datetime import date
        return date.fromisoformat(value).strftime("%d %b %Y") if value else ""

    # ---------- searching and filtering ----------
    def search(kind=None):
        """Apply the filters found in the web address, e.g. ?q=girls&state=Tamil+Nadu"""
        a = request.args
        items = db.fetch("type = ?", (kind,)) if kind else db.fetch()
        words = a.get("q", "").lower().split()
        if words:
            def text(i):
                return " ".join([i["title"], i["provider"], i["description"], i["categories"],
                                 i["benefits"], i["state"], db.TYPES[i["type"]]]).lower()
            items = [i for i in items if all(w in text(i) for w in words)]
        if a.get("state"):
            items = [i for i in items if i["state"] in ("All India", a["state"])]
        if a.get("level"):
            items = [i for i in items if not i["level_list"] or a["level"] in i["level_list"]]
        if a.get("category"):
            items = [i for i in items if a["category"] in i["category_list"]]
        if a.get("type") in db.TYPES:
            items = [i for i in items if i["type"] == a["type"]]
        if a.get("benefit"):
            items = [i for i in items if i["benefit_type"] == a["benefit"]]
        status = a.get("status")
        if status == "open":
            items = [i for i in items if i["status"] != "closed"]
        elif status:
            items = [i for i in items if i["status"] == status]

        sort = a.get("sort")
        if sort == "az":
            items.sort(key=lambda i: i["title"].lower())
        elif sort == "recent":
            items.sort(key=lambda i: (i["created_at"], i["id"]), reverse=True)
        elif sort == "deadline":
            items.sort(key=lambda i: (i["status"] == "closed", i["deadline"] or "9999"))
        else:  # open items first, featured before the rest
            items.sort(key=lambda i: (i["status"] == "closed", -i["featured"]))
        return items

    def listing_page(kind, title, intro, endpoint):
        items = search(kind)
        if request.headers.get("X-Partial"):  # JavaScript only wants the cards
            return render_template("partials/results.html", items=items)
        categories = CATEGORIES.get(kind) or sorted({c for v in CATEGORIES.values() for c in v})
        return render_template("listing.html", items=items, kind=kind, title=title, intro=intro,
                               endpoint=endpoint, categories=categories, states=STATES, levels=LEVELS)

    # ---------- pages ----------
    @app.route("/")
    def home():
        items = db.fetch()
        live = [i for i in items if i["status"] != "closed"]
        by_type = lambda k: [i for i in live if i["type"] == k]
        newest = lambda k: sorted(by_type(k), key=lambda i: i["id"], reverse=True)
        counts = {k: sum(i["type"] == k for i in items) for k in db.TYPES}
        stats = [("Total listings", len(items)), ("Open right now", len(live)),
                 ("Checked on official sites", sum(i["verification"] == "official" for i in items)),
                 ("Free benefits", sum(i["benefit_type"] == "free" for i in live))]
        return render_template(
            "home.html", counts=counts, stats=stats,
            featured=[i for i in by_type("offer") if i["featured"]][:3],
            schemes=newest("scheme")[:3],
            scholarships=newest("scholarship")[:3],
            deadlines=sorted((i for i in live if i["deadline"]), key=lambda i: i["deadline"])[:5],
            resources=[i for i in by_type("resource") if i["featured"]][:4],
            chart={"labels": [db.TYPES[k] + "s" for k in counts], "values": list(counts.values())})

    @app.route("/<any(schemes, scholarships, offers, resources):page>")
    def listings(page):
        return listing_page(*PAGES[page], endpoint=url_for("listings", page=page))

    @app.route("/search")
    def search_page():
        return listing_page(None, "Search Benefits", "Everything in one place.", url_for("search_page"))

    @app.route("/benefit/<int:item_id>")
    def detail(item_id):
        found = db.fetch("id = ?", (item_id,))
        if not found:
            abort(404)
        return render_template("detail.html", item=found[0])

    @app.route("/eligibility")
    def eligibility_page():
        return render_template("eligibility.html", states=USER_STATES, levels=LEVELS, courses=COURSES,
                               institutions=INSTITUTIONS, incomes=INCOME_RANGES)

    @app.route("/saved")
    def saved():
        return render_template("saved.html")

    @app.route("/about", methods=["GET", "POST"])
    def about():
        values = {}
        if request.method == "POST":
            values = {k: request.form.get(k, "").strip() for k in ("name", "email", "message")}
            email = values["email"]
            if not 2 <= len(values["name"]) <= 60:
                flash("Please enter your name (2 to 60 characters).", "error")
            elif email and ("@" not in email or len(email) > 120):
                flash("That email address does not look right.", "error")
            elif not 10 <= len(values["message"]) <= 1000:
                flash("Your message should be 10 to 1000 characters.", "error")
            else:
                con = db.get_db()
                con.execute("INSERT INTO feedback (name, email, message) VALUES (?,?,?)",
                            (values["name"], email, values["message"]))
                con.commit()
                flash("Thank you! This demo site keeps feedback only temporarily." if ON_VERCEL
                      else "Thank you! Your feedback has been saved.", "success")
                return redirect(url_for("about") + "#feedback")
        return render_template("about.html", values=values)

    @app.route("/<any(privacy, terms, disclaimer):page>")
    def legal(page):
        return render_template("legal.html", page=page)

    # ---------- small APIs used by JavaScript ----------
    @app.route("/api/suggest")
    def suggest():
        q = request.args.get("q", "").strip().lower()
        if len(q) < 2:
            return jsonify([])
        hits = [i for i in db.fetch() if q in f"{i['title']} {i['provider']} {i['categories']}".lower()]
        hits.sort(key=lambda i: not i["title"].lower().startswith(q))
        return jsonify([{"title": i["title"], "type": db.TYPES[i["type"]],
                         "url": url_for("detail", item_id=i["id"])} for i in hits[:7]])

    @app.route("/api/saved")
    def saved_cards():
        ids = [int(x) for x in request.args.get("ids", "").split(",") if x.isdigit()][:200]
        items = db.fetch(f"id IN ({','.join('?' * len(ids))})", ids) if ids else []
        return render_template("partials/results.html", items=items, empty_saved=True)

    @app.route("/api/eligibility", methods=["POST"])
    def eligibility_api():
        f = request.form
        profile = {k: f.get(k, "") for k in ("state", "course", "level", "year", "income",
                                             "institution", "has_id", "has_email", "gender", "govt_school")}
        try:
            profile["age"] = int(f.get("age", ""))
        except ValueError:
            profile["age"] = 0
        valid = (profile["state"] in USER_STATES and profile["course"] in COURSES
                 and profile["level"] in LEVELS and profile["year"] in {"1", "2", "3", "4", "5"}
                 and profile["income"] in INCOME_RANGES and profile["institution"] in INSTITUTIONS
                 and profile["has_id"] in {"yes", "no"} and profile["has_email"] in {"yes", "no"}
                 and 15 <= profile["age"] <= 60)
        if not valid:
            return jsonify(error="Please fill in every required field. Age must be 15 to 60."), 400
        return render_template("partials/matches.html", results=recommend(db.fetch(), profile))

    # ---------- errors ----------
    @app.errorhandler(400)
    @app.errorhandler(404)
    @app.errorhandler(500)
    def error_page(error):
        return render_template("error.html", error=error), getattr(error, "code", 500)

    return app


def build_app():
    """Make the app that both `python app.py` and Vercel use."""
    if not ON_VERCEL:
        return create_app()
    database = Path("/tmp/campushub.db")
    seed(database)  # fills the table only if it is empty
    password = os.environ.get("ADMIN_PASSWORD", "")
    if len(password) >= 8:
        set_admin(os.environ.get("ADMIN_USERNAME", "admin"), password, database)
    return create_app(database)


app = build_app()  # Vercel looks for this top-level name

if __name__ == "__main__":
    app.run(debug=os.environ.get("FLASK_DEBUG") == "1")
