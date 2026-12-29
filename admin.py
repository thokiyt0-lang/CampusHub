"""Admin login and dashboard (all addresses start with /admin)."""
import time
from datetime import date
from functools import wraps

from flask import (Blueprint, abort, flash, redirect, render_template, request,
                   session, url_for)
from werkzeug.security import check_password_hash, generate_password_hash

import database as db

admin_bp = Blueprint("admin", __name__, url_prefix="/admin")

# Fields shown in the add / edit form
TEXT_FIELDS = ["title", "provider", "icon", "description", "benefits", "eligibility", "documents",
               "procedure", "official_url", "source_url", "highlight", "original_price",
               "student_price", "verification_method", "validity", "certificate_info",
               "levels", "categories", "courses", "state"]
NUMBER_FIELDS = ["min_age", "max_age", "max_income"]
CHECKBOXES = ["featured", "deadline_confirmed", "needs_govt_school", "needs_student_id", "needs_inst_email"]
CHOICES = {
    "type": list(db.TYPES),
    "deadline_type": ["ongoing", "date", "unannounced"],
    "benefit_type": ["free", "discount", "money"],
    "verification": ["official", "secondary", "unverified", "demo"],
    "gender": ["", "female", "male"],
}

failed_logins = {}  # ip address -> list of times
DUMMY_HASH = generate_password_hash("not-a-real-password")


def login_required(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        if not session.get("admin"):
            return redirect(url_for("admin.login"))
        if time.time() - session.get("seen", 0) > 30 * 60:
            session.clear()
            flash("You were signed out after 30 minutes of inactivity.", "error")
            return redirect(url_for("admin.login"))
        session["seen"] = time.time()
        return view(*args, **kwargs)
    return wrapper


@admin_bp.after_request
def no_cache(response):
    response.headers["Cache-Control"] = "no-store"
    return response


@admin_bp.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        ip = request.remote_addr or "?"
        recent = [t for t in failed_logins.get(ip, []) if time.time() - t < 300]
        if len(recent) >= 5:
            flash("Too many attempts. Wait five minutes and try again.", "error")
            return render_template("admin/login.html"), 429
        user = db.get_db().execute("SELECT * FROM admins WHERE username = ?",
                                   (request.form.get("username", ""),)).fetchone()
        stored = user["password_hash"] if user else DUMMY_HASH
        if check_password_hash(stored, request.form.get("password", "")) and user:
            failed_logins.pop(ip, None)
            session.clear()  # new session after login
            session["admin"], session["seen"] = user["username"], time.time()
            flash("Welcome back!", "success")
            return redirect(url_for("admin.dashboard"))
        failed_logins[ip] = recent + [time.time()]
        flash("Wrong username or password.", "error")
    return render_template("admin/login.html")


@admin_bp.route("/logout", methods=["POST"])
@login_required
def logout():
    session.clear()
    flash("You have signed out.", "success")
    return redirect(url_for("admin.login"))


@admin_bp.route("/")
@login_required
def dashboard():
    items = db.fetch()
    view = request.args.get("view", "all")
    kind = request.args.get("type", "")
    shown = [i for i in items
             if (not kind or i["type"] == kind)
             and (view != "active" or i["status"] != "closed")
             and (view != "expired" or i["status"] == "closed")]
    stats = {
        "Total": len(items),
        "Active": sum(i["status"] != "closed" for i in items),
        "Expired": sum(i["status"] == "closed" for i in items),
        "Closing soon": sum(i["status"] == "closing" for i in items),
        "Featured": sum(i["featured"] for i in items),
    }
    chart = {
        "labels": [db.TYPES[k] for k in db.TYPES],
        "active": [sum(i["type"] == k and i["status"] != "closed" for i in items) for k in db.TYPES],
        "expired": [sum(i["type"] == k and i["status"] == "closed" for i in items) for k in db.TYPES],
    }
    messages = db.get_db().execute("SELECT * FROM feedback ORDER BY id DESC LIMIT 50").fetchall()
    return render_template("admin/dashboard.html", items=shown, stats=stats, chart=chart,
                           view=view, kind=kind, messages=messages)


def read_form():
    """Collect and validate the form. Returns (data, errors)."""
    f, errors = request.form, []
    data = {k: f.get(k, "").strip() for k in TEXT_FIELDS}
    data["procedure"] = data["procedure"].replace("\r\n", "\n")
    for key in ("title", "provider", "description", "official_url"):
        if not data[key]:
            errors.append(f"{key.replace('_', ' ').title()} is required.")
    for key in ("official_url", "source_url"):
        if data[key] and not data[key].startswith(("https://", "http://")):
            errors.append("Links must start with https:// or http://")
    for key in ("levels", "categories", "courses"):
        data[key] = ",".join(p.strip() for p in data[key].split(",") if p.strip())
    data["state"] = data["state"] or "All India"
    for key, allowed in CHOICES.items():
        data[key] = f.get(key, "")
        if data[key] not in allowed:
            errors.append(f"Choose a valid {key.replace('_', ' ')}.")
    for key in NUMBER_FIELDS:
        raw = f.get(key, "").strip()
        data[key] = int(raw) if raw.isdecimal() else None
        if raw and data[key] is None:
            errors.append(f"{key.replace('_', ' ').title()} must be a whole number.")
    for key in CHECKBOXES:
        data[key] = 1 if f.get(key) else 0
    for key in ("deadline", "verified_on"):
        raw = f.get(key, "").strip()
        data[key] = None
        if raw:
            try:
                data[key] = date.fromisoformat(raw).isoformat()
            except ValueError:
                errors.append(f"{key.replace('_', ' ').title()} is not a valid date.")
    if data["deadline_type"] == "date" and not data["deadline"]:
        errors.append("Enter the deadline date, or change the deadline type.")
    if data["verification"] in ("official", "secondary") and not (data["verified_on"] and data["source_url"]):
        errors.append("A checked listing needs a source link and a verification date.")
    return data, errors


@admin_bp.route("/new", methods=["GET", "POST"], defaults={"item_id": None})
@admin_bp.route("/edit/<int:item_id>", methods=["GET", "POST"])
@login_required
def edit(item_id):
    item = {"type": request.args.get("type", "scheme"), "deadline_type": "ongoing",
            "benefit_type": "free", "verification": "unverified", "state": "All India"}
    if item_id:
        found = db.fetch("id = ?", (item_id,))
        if not found:
            abort(404)
        item = found[0]
    if request.method == "POST":
        data, errors = read_form()
        if not errors:
            con = db.get_db()
            if item_id:
                setters = ", ".join(f"{k} = ?" for k in data)
                con.execute(f"UPDATE listings SET {setters} WHERE id = ?", [*data.values(), item_id])
            else:
                con.execute(f"INSERT INTO listings ({', '.join(data)}) VALUES ({', '.join('?' * len(data))})",
                            list(data.values()))
            con.commit()
            flash("Listing saved.", "success")
            return redirect(url_for("admin.dashboard"))
        for message in errors:
            flash(message, "error")
        item = data
    return render_template("admin/form.html", item=item, item_id=item_id, choices=CHOICES)


@admin_bp.route("/action/<int:item_id>/<any(delete, feature, deadline):action>", methods=["POST"])
@login_required
def action(item_id, action):
    con = db.get_db()
    if action == "delete":
        con.execute("DELETE FROM listings WHERE id = ?", (item_id,))
        flash("Listing deleted.", "success")
    elif action == "feature":
        con.execute("UPDATE listings SET featured = 1 - featured WHERE id = ?", (item_id,))
        flash("Featured setting updated.", "success")
    else:
        raw = request.form.get("deadline", "")
        try:
            value = date.fromisoformat(raw).isoformat()
            con.execute("UPDATE listings SET deadline = ?, deadline_type = 'date', deadline_confirmed = 0 WHERE id = ?", (value, item_id))
            flash("Deadline updated. Tick 'confirmed' in Edit if you checked it officially.", "success")
        except ValueError:
            flash("Pick a valid date first.", "error")
    con.commit()
    return redirect(url_for("admin.dashboard"))


@admin_bp.route("/feedback/<int:message_id>/delete", methods=["POST"])
@login_required
def delete_feedback(message_id):
    con = db.get_db()
    con.execute("DELETE FROM feedback WHERE id = ?", (message_id,))
    con.commit()
    flash("Feedback deleted.", "success")
    return redirect(url_for("admin.dashboard") + "#feedback")
