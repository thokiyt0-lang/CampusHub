"""Rule-based matching used by the Smart Eligibility Checker.

Nothing here is saved: the answers live only for the length of one request.
"""

INCOME_RANGES = {
    # value: (label, lowest income in the range)
    "1": ("Up to ₹2.5 lakh", 0),
    "2": ("₹2.5 lakh to ₹8 lakh", 250001),
    "3": ("₹8 lakh to ₹15 lakh", 800001),
    "4": ("Above ₹15 lakh", 1500001),
}


def check(item, p):
    """Return (reasons, things_to_confirm), or None if the student clearly does not match."""
    reasons, confirm = [], []

    if item["status"] == "closed":
        return None

    if item["state"] != "All India":
        if item["state"] != p["state"]:
            return None
        reasons.append(f"Available to students in {item['state']}")

    if item["level_list"]:
        if p["level"] not in item["level_list"]:
            return None
        reasons.append(f"Open to {p['level']} students")

    if item["courses"]:
        if p["course"] not in item["courses"].split(","):
            return None
        reasons.append(f"Covers {p['course']} courses")

    if item["min_age"] and p["age"] < item["min_age"]:
        return None
    if item["max_age"] and p["age"] > item["max_age"]:
        return None
    if item["min_age"]:
        reasons.append(f"You meet the minimum age of {item['min_age']}")

    if item["max_income"]:
        if INCOME_RANGES[p["income"]][1] > item["max_income"]:
            return None
        limit = f"₹{item['max_income'] / 100000:g} lakh"
        if p["income"] == "1":
            reasons.append(f"Your income range is within the {limit} limit")
        else:
            confirm.append(f"Family income must be within {limit} a year")

    if item["gender"]:
        if p["gender"] and p["gender"] != item["gender"]:
            return None
        who = "female" if item["gender"] == "female" else "male"
        (reasons if p["gender"] else confirm).append(f"For {who} students only")

    if item["needs_govt_school"]:
        if p["govt_school"] == "no":
            return None
        (reasons if p["govt_school"] == "yes" else confirm).append(
            "Requires Classes 6–12 in an eligible government / government-aided school")

    if item["needs_inst_email"]:
        if p["has_email"] != "yes":
            return None
        reasons.append("You have an institutional email for verification")

    if item["needs_student_id"]:
        if p["has_id"] != "yes" and p["has_email"] != "yes":
            return None
        reasons.append("You can prove your student status")

    if p["year"] != "1" and "First-year" in item["eligibility"]:
        return None
    if item["type"] in ("scheme", "scholarship"):
        confirm.append("Read the full rules (marks, community, institution type, year of study)")
    if not reasons:
        reasons.append("No restriction in our records rules you out")
    return reasons, confirm


def recommend(items, profile):
    results = []
    for item in items:
        if item["type"] == "resource":
            continue
        match = check(item, profile)
        if match:
            results.append({"item": item, "reasons": match[0], "confirm": match[1]})
    # most specific matches first
    results.sort(key=lambda r: -len(r["reasons"]))
    return results
